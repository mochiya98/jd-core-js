import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";

export class ZipFixtureLoader implements Loader {
  private readonly entries: ReadonlyMap<string, Uint8Array>;

  public constructor(path: string) {
    this.entries = readZipEntries(path);
  }

  public canLoad(internalName: string): boolean {
    return this.entries.has(`${internalName}.class`);
  }

  public load(internalName: string): Uint8Array | null {
    return this.entries.get(`${internalName}.class`) ?? null;
  }
}

function findEndOfCentralDirectory(data: Buffer): number {
  const minimumOffset = Math.max(0, data.length - 65_557);

  for (let offset = data.length - 22; offset >= minimumOffset; offset--) {
    if (data.readUInt32LE(offset) === 0x06054b50) {
      return offset;
    }
  }

  assert.fail("ZIP end-of-central-directory record not found");
}

function readZipEntries(path: string): ReadonlyMap<string, Uint8Array> {
  const data = readFileSync(path);
  const endOfCentralDirectory = findEndOfCentralDirectory(data);
  const entryCount = data.readUInt16LE(endOfCentralDirectory + 10);
  let centralOffset = data.readUInt32LE(endOfCentralDirectory + 16);
  const entries = new Map<string, Uint8Array>();

  for (let index = 0; index < entryCount; index++) {
    assert.equal(data.readUInt32LE(centralOffset), 0x02014b50);
    const flags = data.readUInt16LE(centralOffset + 8);
    const compressionMethod = data.readUInt16LE(centralOffset + 10);
    const compressedSize = data.readUInt32LE(centralOffset + 20);
    const uncompressedSize = data.readUInt32LE(centralOffset + 24);
    const fileNameLength = data.readUInt16LE(centralOffset + 28);
    const extraLength = data.readUInt16LE(centralOffset + 30);
    const commentLength = data.readUInt16LE(centralOffset + 32);
    const localHeaderOffset = data.readUInt32LE(centralOffset + 42);
    const fileName = data.toString(
      "utf8",
      centralOffset + 46,
      centralOffset + 46 + fileNameLength,
    );

    assert.equal(flags & 1, 0, `Encrypted ZIP entry is unsupported: ${fileName}`);
    assert.equal(data.readUInt32LE(localHeaderOffset), 0x04034b50);
    const localFileNameLength = data.readUInt16LE(localHeaderOffset + 26);
    const localExtraLength = data.readUInt16LE(localHeaderOffset + 28);
    const dataOffset =
      localHeaderOffset + 30 + localFileNameLength + localExtraLength;
    const compressed = data.subarray(dataOffset, dataOffset + compressedSize);
    let uncompressed: Uint8Array;

    if (compressionMethod === 0) {
      uncompressed = Uint8Array.from(compressed);
    } else if (compressionMethod === 8) {
      uncompressed = Uint8Array.from(inflateRawSync(compressed));
    } else {
      assert.fail(
        `Unsupported ZIP compression method ${compressionMethod}: ${fileName}`,
      );
    }

    assert.equal(
      uncompressed.length,
      uncompressedSize,
      `Unexpected uncompressed size for ${fileName}`,
    );
    entries.set(fileName, uncompressed);
    centralOffset += 46 + fileNameLength + extraLength + commentLength;
  }

  return entries;
}
