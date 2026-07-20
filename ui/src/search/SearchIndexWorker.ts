import { ZipArchive } from "../archive/ZipArchive.js";
import { classEntryFromPath } from "../loaders/ArchiveLoader.js";
import { extractClassFileSearchSymbols } from "./ClassFileSearchSymbols.js";
import { compileSearchMatcher } from "./SearchMatcher.js";
import {
  SEARCH_TARGET_TYPES,
  SEARCH_USAGES,
} from "./SearchIndexProtocol.js";
import type {
  SearchFilters,
  SearchIndexWorkerRequest,
  SearchIndexWorkerResponse,
  SearchResult,
  SearchTargetType,
  SearchUsage,
  SerializedSearchIndexError,
} from "./SearchIndexProtocol.js";

// Fixed trigrams narrow substring-search candidates without maintaining
// separate one-, two-, and three-gram indexes. Short queries use a filtered scan.
const GRAM_LENGTH = 3;
const INDEX_TIME_SLICE_MS = 8;
const INDEX_UPDATE_INTERVAL_MS = 100;

interface WorkerEndpoint {
  onmessage: ((event: MessageEvent<SearchIndexWorkerRequest>) => void) | null;
  postMessage(message: SearchIndexWorkerResponse): void;
}

interface IndexRecord {
  readonly artifactId: string;
  readonly filePath: string;
  readonly symbol: string;
  readonly targetType: SearchTargetType;
  readonly usage: SearchUsage;
}

interface IndexJobToken {
  readonly id: symbol;
}

const endpoint = globalThis as unknown as WorkerEndpoint;
const records = new Map<number, IndexRecord>();
const artifactRecordIds = new Map<string, Set<number>>();
const gramIndex = new Map<string, Set<number>>();
const targetTypeIndex = new Map<SearchTargetType, Set<number>>();
const usageIndex = new Map<SearchUsage, Set<number>>();
const indexJobs = new Map<string, IndexJobToken>();
let nextRecordId = 1;
let revision = 0;

function extensionOf(name: string): string {
  return name.toLowerCase().split(".").at(-1) ?? "";
}

function serializeError(error: unknown): SerializedSearchIndexError {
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

function postIndexState(
  state: Extract<
    SearchIndexWorkerResponse,
    { readonly type: "index-state" }
  >["state"],
  artifactId: string | null,
): void {
  endpoint.postMessage({
    type: "index-state",
    revision,
    indexingArtifactCount: indexJobs.size,
    artifactId,
    state,
  });
}

function notifyIndexUpdated(artifactId: string): void {
  revision++;
  postIndexState("updated", artifactId);
}

function forEachGram(
  normalizedSymbol: string,
  action: (gram: string) => void,
): void {
  if (normalizedSymbol.length < GRAM_LENGTH) {
    return;
  }

  const seen = new Set<string>();
  for (
    let offset = 0;
    offset <= normalizedSymbol.length - GRAM_LENGTH;
    offset++
  ) {
    const gram = normalizedSymbol.slice(offset, offset + GRAM_LENGTH);
    if (!seen.has(gram)) {
      seen.add(gram);
      action(gram);
    }
  }
}

function addToIndex<Key>(
  index: Map<Key, Set<number>>,
  key: Key,
  recordId: number,
): void {
  const postings = index.get(key);
  if (postings === undefined) {
    index.set(key, new Set([recordId]));
  } else {
    postings.add(recordId);
  }
}

function removeFromIndex<Key>(
  index: Map<Key, Set<number>>,
  key: Key,
  recordId: number,
): void {
  const postings = index.get(key);
  if (postings === undefined) {
    return;
  }
  postings.delete(recordId);
  if (postings.size === 0) {
    index.delete(key);
  }
}

function addRecord(
  artifactId: string,
  filePath: string,
  symbol: string,
  targetType: SearchTargetType,
  usage: SearchUsage,
): void {
  const id = nextRecordId++;
  const normalizedSymbol = symbol.toLowerCase();
  const record: IndexRecord = {
    artifactId,
    filePath,
    symbol,
    targetType,
    usage,
  };
  records.set(id, record);

  let artifactIds = artifactRecordIds.get(artifactId);
  if (artifactIds === undefined) {
    artifactIds = new Set();
    artifactRecordIds.set(artifactId, artifactIds);
  }
  artifactIds.add(id);

  forEachGram(normalizedSymbol, (key) => {
    addToIndex(gramIndex, key, id);
  });
  addToIndex(targetTypeIndex, targetType, id);
  addToIndex(usageIndex, usage, id);
}

function removeArtifactRecords(artifactId: string): boolean {
  const ids = artifactRecordIds.get(artifactId);
  if (ids === undefined) {
    return false;
  }

  for (const id of ids) {
    const record = records.get(id);
    if (record === undefined) {
      continue;
    }
    records.delete(id);
    forEachGram(record.symbol.toLowerCase(), (key) => {
      removeFromIndex(gramIndex, key, id);
    });
    removeFromIndex(targetTypeIndex, record.targetType, id);
    removeFromIndex(usageIndex, record.usage, id);
  }
  artifactRecordIds.delete(artifactId);
  return true;
}

function cancelIndexJob(artifactId: string): void {
  indexJobs.delete(artifactId);
}

function removeArtifact(artifactId: string): void {
  cancelIndexJob(artifactId);
  if (removeArtifactRecords(artifactId)) {
    revision++;
  }
  postIndexState("removed", artifactId);
}

function clearIndex(): void {
  indexJobs.clear();
  records.clear();
  artifactRecordIds.clear();
  gramIndex.clear();
  targetTypeIndex.clear();
  usageIndex.clear();
  revision++;
  postIndexState("cleared", null);
}

function isCurrentJob(artifactId: string, token: IndexJobToken): boolean {
  return indexJobs.get(artifactId) === token;
}

function yieldToWorkerEventLoop(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

function indexClassBytes(
  artifactId: string,
  filePath: string,
  bytes: Uint8Array,
): boolean {
  const symbols = extractClassFileSearchSymbols(bytes);
  for (const item of symbols) {
    addRecord(
      artifactId,
      filePath,
      item.symbol,
      item.targetType,
      item.usage,
    );
  }
  return symbols.length > 0;
}

async function indexArtifact(
  artifactId: string,
  name: string,
  blob: Blob,
): Promise<void> {
  cancelIndexJob(artifactId);
  const removedExistingRecords = removeArtifactRecords(artifactId);
  if (removedExistingRecords) {
    revision++;
  }

  const token: IndexJobToken = { id: Symbol(artifactId) };
  indexJobs.set(artifactId, token);
  postIndexState("started", artifactId);

  try {
    const extension = extensionOf(name);
    if (
      extension === "jmod" ||
      (extension !== "class" && extension !== "jar" && extension !== "zip")
    ) {
      indexJobs.delete(artifactId);
      postIndexState("completed", artifactId);
      return;
    }

    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (!isCurrentJob(artifactId, token)) {
      return;
    }

    let changedSinceNotification = false;
    if (extension === "class") {
      changedSinceNotification = indexClassBytes(
        artifactId,
        name,
        bytes,
      );
    } else if (extension === "jar" || extension === "zip") {
      const archive = new ZipArchive(bytes, false);
      let sliceStarted = performance.now();
      let lastUpdateNotification = sliceStarted;

      for (const zipEntry of archive.entries) {
        if (!isCurrentJob(artifactId, token)) {
          return;
        }

        if (!zipEntry.directory) {
          const entry = classEntryFromPath(zipEntry.name, zipEntry);
          if (entry !== null) {
            try {
              changedSinceNotification =
                indexClassBytes(
                  artifactId,
                  entry.path,
                  archive.extract(zipEntry.name),
                ) || changedSinceNotification;
            } catch {
              // One malformed class must not prevent the rest of the archive
              // from becoming searchable.
            }
          }
        }

        const now = performance.now();
        if (now - sliceStarted >= INDEX_TIME_SLICE_MS) {
          if (
            changedSinceNotification &&
            now - lastUpdateNotification >= INDEX_UPDATE_INTERVAL_MS
          ) {
            notifyIndexUpdated(artifactId);
            changedSinceNotification = false;
            lastUpdateNotification = now;
          }
          await yieldToWorkerEventLoop();
          sliceStarted = performance.now();
        }
      }
    }

    if (changedSinceNotification) {
      notifyIndexUpdated(artifactId);
    }
  } catch (error) {
    if (!isCurrentJob(artifactId, token)) {
      return;
    }
    indexJobs.delete(artifactId);
    endpoint.postMessage({
      type: "index-failed",
      revision,
      indexingArtifactCount: indexJobs.size,
      artifactId,
      error: serializeError(error),
    });
    return;
  }

  if (isCurrentJob(artifactId, token)) {
    indexJobs.delete(artifactId);
    postIndexState("completed", artifactId);
  }
}

function selectedPostings<Key>(
  index: ReadonlyMap<Key, Set<number>>,
  selectedKeys: readonly Key[],
  allKeyCount: number,
): Set<number> | null {
  if (selectedKeys.length === allKeyCount) {
    return null;
  }
  if (selectedKeys.length === 1) {
    return index.get(selectedKeys[0]!) ?? new Set<number>();
  }

  const combined = new Set<number>();
  for (const key of selectedKeys) {
    const postings = index.get(key);
    if (postings !== undefined) {
      for (const id of postings) {
        combined.add(id);
      }
    }
  }
  return combined;
}

function candidatePostingSets(
  normalizedQuery: string,
  filters: SearchFilters,
): readonly Set<number>[] {
  const postings: Set<number>[] = [];
  const targetPostings = selectedPostings(
    targetTypeIndex,
    filters.targetTypes,
    SEARCH_TARGET_TYPES.length,
  );
  if (targetPostings !== null) {
    postings.push(targetPostings);
  }
  const usagePostings = selectedPostings(
    usageIndex,
    filters.usages,
    SEARCH_USAGES.length,
  );
  if (usagePostings !== null) {
    postings.push(usagePostings);
  }

  if (normalizedQuery.length >= GRAM_LENGTH) {
    const grams = new Set<string>();
    for (
      let offset = 0;
      offset <= normalizedQuery.length - GRAM_LENGTH;
      offset++
    ) {
      grams.add(normalizedQuery.slice(offset, offset + GRAM_LENGTH));
    }

    for (const gram of grams) {
      const values = gramIndex.get(gram);
      if (values === undefined) {
        return [new Set<number>()];
      }
      postings.push(values);
    }
  }

  return postings.sort((left, right) => left.size - right.size);
}

function selectedFilter(
  filters: SearchFilters,
): {
  readonly targetTypes: ReadonlySet<SearchTargetType>;
  readonly usages: ReadonlySet<SearchUsage>;
} {
  return {
    targetTypes: new Set(filters.targetTypes),
    usages: new Set(filters.usages),
  };
}

function candidateIds(postingSets: readonly Set<number>[]): Iterable<number> {
  if (postingSets.length === 0) {
    return records.keys();
  }

  const [smallest, ...remaining] = postingSets;
  if (smallest === undefined || remaining.length === 0) {
    return smallest ?? [];
  }

  return {
    *[Symbol.iterator](): Iterator<number> {
      for (const id of smallest) {
        if (remaining.every((postings) => postings.has(id))) {
          yield id;
        }
      }
    },
  };
}

function compareResults(
  left: SearchResult & { readonly rank: number; readonly start: number; readonly span: number },
  right: SearchResult & { readonly rank: number; readonly start: number; readonly span: number },
): number {
  return (
    left.rank - right.rank ||
    left.start - right.start ||
    left.span - right.span ||
    left.symbol.length - right.symbol.length ||
    Number(left.usage === "reference") - Number(right.usage === "reference") ||
    left.symbol.localeCompare(right.symbol, undefined, { sensitivity: "base" }) ||
    left.filePath.localeCompare(right.filePath, undefined, { sensitivity: "base" })
  );
}

function search(query: string, filters: SearchFilters): readonly SearchResult[] {
  if (
    query.length === 0 ||
    filters.targetTypes.length === 0 ||
    filters.usages.length === 0
  ) {
    return [];
  }

  const matcher = compileSearchMatcher(query);
  const postingSets = candidatePostingSets(matcher.normalizedQuery, filters);
  const selected = selectedFilter(filters);
  const matchesByKey = new Map<
    string,
    SearchResult & { readonly rank: number; readonly start: number; readonly span: number }
  >();

  for (const id of candidateIds(postingSets)) {
    const record = records.get(id);
    if (
      record === undefined ||
      !selected.targetTypes.has(record.targetType) ||
      !selected.usages.has(record.usage)
    ) {
      continue;
    }

    const match = matcher.match(record.symbol);
    if (match === null) {
      continue;
    }
    const result = {
      id,
      artifactId: record.artifactId,
      filePath: record.filePath,
      symbol: record.symbol,
      targetType: record.targetType,
      usage: record.usage,
      matchRanges: match.ranges,
      rank: match.rank,
      start: match.start,
      span: match.span,
    } satisfies SearchResult & {
      readonly rank: number;
      readonly start: number;
      readonly span: number;
    };
    const resultKey = `${record.artifactId}\u0000${record.filePath}\u0000${record.targetType}\u0000${record.symbol}`;
    const existing = matchesByKey.get(resultKey);
    if (
      existing === undefined ||
      (existing.usage === "reference" && result.usage === "declaration")
    ) {
      matchesByKey.set(resultKey, result);
    }
  }

  const matches = [...matchesByKey.values()].sort(compareResults);
  return matches.map(({ rank: _rank, start: _start, span: _span, ...result }) => result);
}

function handleSearch(
  requestId: number,
  query: string,
  filters: SearchFilters,
): void {
  try {
    const results = search(query, filters);
    endpoint.postMessage({
      type: "search-results",
      requestId,
      revision,
      response: {
        results,
        total: results.length,
      },
    });
  } catch (error) {
    endpoint.postMessage({
      type: "search-failed",
      requestId,
      error: serializeError(error),
    });
  }
}

endpoint.onmessage = (event): void => {
  const request = event.data;
  switch (request.type) {
    case "index-artifact":
      void indexArtifact(
        request.artifactId,
        request.name,
        request.blob,
      );
      return;
    case "remove-artifact":
      removeArtifact(request.artifactId);
      return;
    case "clear":
      clearIndex();
      return;
    case "search":
      handleSearch(request.requestId, request.query, request.filters);
  }
};
