import type { Loader } from "jd-core-typescript-port";

import { ZipArchive } from "../archive/ZipArchive.js";

const JMOD_CACHE_PREFIX = "jd-core-js-openjdk-jmods";

interface JmodModuleIndexEntry {
  readonly file: string;
  readonly classCount: number;
  readonly byteLength: number;
}

interface JmodClassIndex {
  readonly schemaVersion: 1;
  readonly javaVersion: string;
  readonly classes: Readonly<Record<string, string>>;
  readonly modules: Readonly<Record<string, JmodModuleIndexEntry>>;
}

export interface JmodResolutionSummary {
  readonly requestedClasses: number;
  readonly loadedClasses: number;
  readonly loadedModules: readonly string[];
}

export type JmodProgress =
  | { readonly phase: "index"; readonly message: string }
  | { readonly phase: "module"; readonly moduleName: string; readonly message: string };

function assertIndex(value: unknown): JmodClassIndex {
  if (typeof value !== "object" || value === null) {
    throw new Error("Invalid OpenJDK jmod index");
  }

  const candidate = value as Partial<JmodClassIndex>;
  if (
    candidate.schemaVersion !== 1 ||
    typeof candidate.javaVersion !== "string" ||
    typeof candidate.classes !== "object" ||
    candidate.classes === null ||
    typeof candidate.modules !== "object" ||
    candidate.modules === null
  ) {
    throw new Error("Unsupported OpenJDK jmod index format");
  }

  return candidate as JmodClassIndex;
}

/**
 * Synchronous Loader facade over asynchronously fetched OpenJDK JMOD assets.
 * Missing indexed classes are queued during a decompiler pass. The caller then
 * resolves the queue and retries with the newly cached class bytes.
 */
export class OpenJdkJmodLoader implements Loader {
  private readonly assetBaseUrl: URL;
  private index: JmodClassIndex | null = null;
  private initializePromise: Promise<void> | null = null;
  private readonly classCache = new Map<string, Uint8Array>();
  private readonly unavailableClasses = new Set<string>();
  private readonly moduleArchives = new Map<string, ZipArchive>();
  private readonly modulePromises = new Map<string, Promise<ZipArchive>>();
  private readonly pendingClasses = new Map<string, Set<string>>();

  public constructor(assetBaseUrl: URL) {
    this.assetBaseUrl = assetBaseUrl;
  }

  public get javaVersion(): string | null {
    return this.index?.javaVersion ?? null;
  }

  public async initialize(onProgress?: (progress: JmodProgress) => void): Promise<void> {
    if (this.index !== null) {
      return;
    }

    if (this.initializePromise === null) {
      this.initializePromise = this.loadIndex(onProgress).catch((error: unknown) => {
        this.initializePromise = null;
        throw error;
      });
    }

    await this.initializePromise;
  }

  public canLoad(internalName: string): boolean {
    if (this.classCache.has(internalName)) {
      return true;
    }

    this.queueClass(internalName);
    return false;
  }

  public load(internalName: string): Uint8Array | null {
    const cached = this.classCache.get(internalName);
    if (cached !== undefined) {
      return cached;
    }

    this.queueClass(internalName);
    return null;
  }

  public discardPending(): void {
    this.pendingClasses.clear();
  }

  public async resolvePending(
    onProgress?: (progress: JmodProgress) => void,
  ): Promise<JmodResolutionSummary> {
    const pending = [...this.pendingClasses.entries()].map(
      ([moduleName, classes]) => [moduleName, [...classes]] as const,
    );
    this.pendingClasses.clear();

    if (pending.length === 0) {
      return {
        requestedClasses: 0,
        loadedClasses: 0,
        loadedModules: [],
      };
    }

    let requestedClasses = 0;
    let loadedClasses = 0;
    const loadedModules: string[] = [];

    for (const [moduleName, internalNames] of pending) {
      requestedClasses += internalNames.length;
      const archiveWasCached = this.moduleArchives.has(moduleName);
      const archive = await this.loadModule(moduleName, onProgress);
      if (!archiveWasCached) {
        loadedModules.push(moduleName);
      }

      for (const internalName of internalNames) {
        if (this.classCache.has(internalName)) {
          continue;
        }

        const entryName = `classes/${internalName}.class`;
        if (!archive.has(entryName)) {
          this.unavailableClasses.add(internalName);
          continue;
        }

        this.classCache.set(internalName, archive.extract(entryName));
        loadedClasses++;
      }
    }

    return {
      requestedClasses,
      loadedClasses,
      loadedModules,
    };
  }

  private queueClass(internalName: string): void {
    if (
      this.index === null ||
      this.classCache.has(internalName) ||
      this.unavailableClasses.has(internalName)
    ) {
      return;
    }

    const moduleName = this.index.classes[internalName];
    if (typeof moduleName !== "string") {
      this.unavailableClasses.add(internalName);
      return;
    }

    let pending = this.pendingClasses.get(moduleName);
    if (pending === undefined) {
      pending = new Set();
      this.pendingClasses.set(moduleName, pending);
    }
    pending.add(internalName);
  }

  private async loadIndex(
    onProgress?: (progress: JmodProgress) => void,
  ): Promise<void> {
    onProgress?.({
      phase: "index",
      message: "Loading the OpenJDK class index…",
    });

    const response = await fetch(new URL("index.json", this.assetBaseUrl));
    if (!response.ok) {
      throw new Error(
        `Could not load the OpenJDK class index (${response.status} ${response.statusText})`,
      );
    }

    this.index = assertIndex(await response.json());
  }

  private async loadModule(
    moduleName: string,
    onProgress?: (progress: JmodProgress) => void,
  ): Promise<ZipArchive> {
    const cached = this.moduleArchives.get(moduleName);
    if (cached !== undefined) {
      return cached;
    }

    const inFlight = this.modulePromises.get(moduleName);
    if (inFlight !== undefined) {
      return inFlight;
    }

    const promise = this.fetchModule(moduleName, onProgress).catch(
      (error: unknown) => {
        this.modulePromises.delete(moduleName);
        throw error;
      },
    );
    this.modulePromises.set(moduleName, promise);
    return promise;
  }

  private async fetchModule(
    moduleName: string,
    onProgress?: (progress: JmodProgress) => void,
  ): Promise<ZipArchive> {
    const moduleEntry = this.index?.modules[moduleName];
    if (
      moduleEntry === undefined ||
      typeof moduleEntry.file !== "string" ||
      typeof moduleEntry.classCount !== "number" ||
      typeof moduleEntry.byteLength !== "number"
    ) {
      throw new Error(`OpenJDK module is missing from the index: ${moduleName}`);
    }

    onProgress?.({
      phase: "module",
      moduleName,
      message: `Loading ${moduleName}.jmod…`,
    });

    const moduleUrl = new URL(moduleEntry.file, this.assetBaseUrl);
    const response = await this.fetchJmod(moduleUrl);
    if (!response.ok) {
      throw new Error(
        `Could not load ${moduleName}.jmod (${response.status} ${response.statusText})`,
      );
    }

    const archive = new ZipArchive(new Uint8Array(await response.arrayBuffer()));
    this.moduleArchives.set(moduleName, archive);
    this.modulePromises.delete(moduleName);
    return archive;
  }

  private async fetchJmod(url: URL): Promise<Response> {
    const cacheStorage = globalThis.caches;
    if (cacheStorage === undefined) {
      return fetch(url);
    }

    let cache: Cache;
    try {
      cache = await cacheStorage.open(
        `${JMOD_CACHE_PREFIX}-${this.index?.javaVersion ?? "unknown"}`,
      );
      const cachedResponse = await cache.match(url.href);
      if (cachedResponse !== undefined) {
        return cachedResponse;
      }
    } catch {
      return fetch(url);
    }

    const response = await fetch(url);
    if (response.ok) {
      try {
        await cache.put(url.href, response.clone());
      } catch {
        // CacheStorage is an optimization; a quota or policy failure must not
        // prevent the downloaded module from being used for decompilation.
      }
    }
    return response;
  }
}
