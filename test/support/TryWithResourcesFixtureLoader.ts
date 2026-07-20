import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ZipFixtureLoader } from "./ZipFixtureLoader.ts";

const FILE_INPUT_STREAM_INTERNAL_NAME = "java/io/FileInputStream";
const FILE_OUTPUT_STREAM_INTERNAL_NAME = "java/io/FileOutputStream";
const FILE_INPUT_STREAM_CLASS_BYTES = createClassBytes(
  FILE_INPUT_STREAM_INTERNAL_NAME,
  "java/io/InputStream",
);
const FILE_OUTPUT_STREAM_CLASS_BYTES = createClassBytes(
  FILE_OUTPUT_STREAM_INTERNAL_NAME,
  "java/io/OutputStream",
);

export class TryWithResourcesFixtureLoader implements Loader {
  private readonly zipLoader: ZipFixtureLoader;

  public constructor(path: string) {
    this.zipLoader = new ZipFixtureLoader(path);
  }

  public canLoad(internalName: string): boolean {
    return (
      internalName === FILE_INPUT_STREAM_INTERNAL_NAME ||
      internalName === FILE_OUTPUT_STREAM_INTERNAL_NAME ||
      this.zipLoader.canLoad(internalName)
    );
  }

  public load(internalName: string): Uint8Array | null {
    if (internalName === FILE_INPUT_STREAM_INTERNAL_NAME) {
      return FILE_INPUT_STREAM_CLASS_BYTES;
    }
    if (internalName === FILE_OUTPUT_STREAM_INTERNAL_NAME) {
      return FILE_OUTPUT_STREAM_CLASS_BYTES;
    }
    return this.zipLoader.load(internalName);
  }
}

function unsignedShort(value: number): number[] {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function integer(value: number): number[] {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}

function createClassBytes(
  internalName: string,
  superInternalName: string,
): Uint8Array {
  const entries: number[][] = [];

  const utf8Index = (value: string): number => {
    const bytes = Buffer.from(value, "utf8");
    entries.push([1, ...unsignedShort(bytes.length), ...bytes]);
    return entries.length;
  };

  const classIndex = (name: string): number => {
    const nameIndex = utf8Index(name);
    entries.push([7, ...unsignedShort(nameIndex)]);
    return entries.length;
  };

  const thisClassIndex = classIndex(internalName);
  const superClassIndex = classIndex(superInternalName);

  return Uint8Array.from([
    ...integer(0xcafebabe),
    ...unsignedShort(0),
    ...unsignedShort(51),
    ...unsignedShort(entries.length + 1),
    ...entries.flat(),
    ...unsignedShort(0x0021),
    ...unsignedShort(thisClassIndex),
    ...unsignedShort(superClassIndex),
    ...unsignedShort(0),
    ...unsignedShort(0),
    ...unsignedShort(0),
    ...unsignedShort(0),
  ]);
}
