import {
  ClassFileToJavaSourceDecompiler,
  type Loader,
} from "jd-core-typescript-port";

import { ZipArchive } from "../archive/ZipArchive.js";
import {
  ArchiveLoader,
  SingleClassLoader,
  type ArchiveClassEntry,
} from "../loaders/ArchiveLoader.js";
import { FallbackLoader } from "../loaders/FallbackLoader.js";
import {
  OpenJdkJmodLoader,
  type JmodProgress,
} from "../loaders/OpenJdkJmodLoader.js";
import type {
  DecompilerWorkerRequest,
  DecompilerWorkerResponse,
  SerializedClassReference,
  SerializedError,
} from "./DecompilerProtocol.js";
import { SourcePrinter, type DecompiledSource } from "./SourcePrinter.js";

const MAX_RESOLUTION_PASSES = 24;

interface WorkerEndpoint {
  onmessage: ((event: MessageEvent<DecompilerWorkerRequest>) => void) | null;
  postMessage(message: DecompilerWorkerResponse): void;
}

interface RegisteredArtifact {
  readonly name: string;
  readonly blob: Blob;
  loaded: Promise<LoadedWorkerArtifact> | null;
}

type LoadedWorkerArtifact =
  | {
      readonly kind: "archive";
      readonly loader: ArchiveLoader;
      readonly classesByPath: ReadonlyMap<string, ArchiveClassEntry>;
    }
  | {
      readonly kind: "class";
      readonly bytes: Uint8Array;
    }
  | {
      readonly kind: "unsupported";
    };

const endpoint = globalThis as unknown as WorkerEndpoint;
const artifacts = new Map<string, RegisteredArtifact>();
let standardLibrary: OpenJdkJmodLoader | null = null;
let queue: Promise<void> = Promise.resolve();

function progressMessage(progress: JmodProgress): string {
  return progress.message;
}

function serializeError(error: unknown): SerializedError {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack ?? null,
    };
  }
  return {
    name: "Error",
    message: String(error),
    stack: null,
  };
}

function acknowledge(requestId: number): void {
  endpoint.postMessage({ type: "acknowledged", requestId });
}

function reportProgress(requestId: number, message: string): void {
  endpoint.postMessage({
    type: "progress",
    requestId,
    progress: { message },
  });
}

function extensionOf(name: string): string {
  return name.toLowerCase().split(".").at(-1) ?? "";
}

async function loadArtifact(
  artifactId: string,
  artifact: RegisteredArtifact,
): Promise<LoadedWorkerArtifact> {
  if (artifact.loaded === null) {
    artifact.loaded = artifact.blob.arrayBuffer().then((buffer) => {
      const bytes = new Uint8Array(buffer);
      switch (extensionOf(artifact.name)) {
        case "jar":
        case "jmod":
        case "zip": {
          const loader = new ArchiveLoader(new ZipArchive(bytes));
          return {
            kind: "archive" as const,
            loader,
            classesByPath: new Map(
              loader.getClasses().map((entry) => [entry.path, entry] as const),
            ),
          };
        }
        case "class":
          return { kind: "class" as const, bytes };
        default:
          return { kind: "unsupported" as const };
      }
    }).catch((error: unknown) => {
      const current = artifacts.get(artifactId);
      if (current === artifact) {
        artifact.loaded = null;
      }
      throw error;
    });
  }
  return artifact.loaded;
}

async function createPrimaryLoader(
  reference: SerializedClassReference,
): Promise<Loader> {
  const artifact = artifacts.get(reference.artifactId);
  if (artifact === undefined) {
    throw new Error(`Artifact is not registered: ${reference.artifactId}`);
  }

  const loaded = await loadArtifact(reference.artifactId, artifact);
  switch (loaded.kind) {
    case "archive": {
      const entry = loaded.classesByPath.get(reference.entryPath);
      if (entry === undefined) {
        throw new Error(
          `Class entry is not present in ${artifact.name}: ${reference.entryPath}`,
        );
      }
      return loaded.loader.scopedTo(entry);
    }
    case "class":
      return new SingleClassLoader(reference.internalName, loaded.bytes);
    case "unsupported":
      throw new Error(`Artifact cannot contain Java classes: ${artifact.name}`);
  }
}

async function decompile(
  requestId: number,
  reference: SerializedClassReference,
): Promise<DecompiledSource> {
  if (standardLibrary === null) {
    throw new Error("Decompiler worker is not configured");
  }

  standardLibrary.discardPending();
  await standardLibrary.initialize((progress) => {
    reportProgress(requestId, progressMessage(progress));
  });

  const loader = new FallbackLoader(
    await createPrimaryLoader(reference),
    standardLibrary,
  );
  // TypeMaker retains its loader, so reuse it only for retries of this job.
  // Passing the same configuration map lets the converter cache TypeMaker
  // while the fallback loader is hydrated between resolution passes.
  const configuration = new Map<string, unknown>();

  for (let pass = 1; pass <= MAX_RESOLUTION_PASSES; pass++) {
    reportProgress(
      requestId,
      pass === 1
        ? `Decompiling ${reference.displayName}…`
        : `Resolving standard classes (pass ${pass})…`,
    );

    const printer = new SourcePrinter();
    let decompileError: unknown = null;

    try {
      new ClassFileToJavaSourceDecompiler().decompile(
        loader,
        printer,
        reference.internalName,
        configuration,
      );
    } catch (error) {
      decompileError = error;
    }

    const resolution = await loader.resolveFallback((progress) => {
      reportProgress(requestId, progressMessage(progress));
    });

    if (resolution.loadedClasses === 0) {
      if (decompileError !== null) {
        throw decompileError;
      }
      return printer.toResult();
    }
  }

  throw new Error(
    `Standard-class resolution did not converge after ${MAX_RESOLUTION_PASSES} passes`,
  );
}

async function handleRequest(request: DecompilerWorkerRequest): Promise<void> {
  switch (request.type) {
    case "configure":
      standardLibrary = new OpenJdkJmodLoader(
        new URL(request.standardLibraryBaseUrl),
      );
      acknowledge(request.requestId);
      return;
    case "register-artifact":
      artifacts.set(request.artifactId, {
        name: request.name,
        blob: request.blob,
        loaded: null,
      });
      acknowledge(request.requestId);
      return;
    case "unregister-artifact":
      artifacts.delete(request.artifactId);
      acknowledge(request.requestId);
      return;
    case "clear-artifacts":
      artifacts.clear();
      acknowledge(request.requestId);
      return;
    case "decompile": {
      const result = await decompile(request.requestId, request.reference);
      endpoint.postMessage({
        type: "decompiled",
        requestId: request.requestId,
        source: result.source,
        locations: result.locations,
        folds: result.folds,
      });
    }
  }
}

endpoint.onmessage = (event): void => {
  const request = event.data;
  const job = queue.then(() => handleRequest(request));
  // Every operation, including registration and removal, is sequenced through
  // this Promise chain so no decompiler state can overlap another request.
  queue = job.then(
    () => undefined,
    () => undefined,
  );
  void job.catch((error: unknown) => {
    endpoint.postMessage({
      type: "failed",
      requestId: request.requestId,
      error: serializeError(error),
    });
  });
};
