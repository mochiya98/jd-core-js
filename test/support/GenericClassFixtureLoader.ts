import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ZipFixtureLoader } from "./ZipFixtureLoader.ts";

const ARRAY_LIST_INTERNAL_NAME = "java/util/ArrayList";
const ARRAY_LIST_CLASS_BYTES = createArrayListClassBytes();

export class GenericClassFixtureLoader implements Loader {
  private readonly zipLoader: ZipFixtureLoader;

  public constructor(path: string) {
    this.zipLoader = new ZipFixtureLoader(path);
  }

  public canLoad(internalName: string): boolean {
    return (
      internalName === ARRAY_LIST_INTERNAL_NAME ||
      this.zipLoader.canLoad(internalName)
    );
  }

  public load(internalName: string): Uint8Array | null {
    if (internalName === ARRAY_LIST_INTERNAL_NAME) {
      return ARRAY_LIST_CLASS_BYTES;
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

function createArrayListClassBytes(): Uint8Array {
  const entries: number[][] = [];
  const utf8Indexes = new Map<string, number>();
  const classIndexes = new Map<string, number>();

  const utf8Index = (value: string): number => {
    const existing = utf8Indexes.get(value);

    if (existing !== undefined) {
      return existing;
    }

    const bytes = Buffer.from(value, "utf8");
    entries.push([1, ...unsignedShort(bytes.length), ...bytes]);
    const index = entries.length;
    utf8Indexes.set(value, index);
    return index;
  };

  const classIndex = (internalName: string): number => {
    const existing = classIndexes.get(internalName);

    if (existing !== undefined) {
      return existing;
    }

    const nameIndex = utf8Index(internalName);
    entries.push([7, ...unsignedShort(nameIndex)]);
    const index = entries.length;
    classIndexes.set(internalName, index);
    return index;
  };

  const thisClassIndex = classIndex(ARRAY_LIST_INTERNAL_NAME);
  const superClassIndex = classIndex("java/lang/Object");
  const listClassIndex = classIndex("java/util/List");
  const signatureNameIndex = utf8Index("Signature");
  const signatureIndex = utf8Index(
    "<E:Ljava/lang/Object;>Ljava/lang/Object;Ljava/util/List<TE;>;",
  );

  return Uint8Array.from([
    ...integer(0xcafebabe),
    ...unsignedShort(0),
    ...unsignedShort(51),
    ...unsignedShort(entries.length + 1),
    ...entries.flat(),
    ...unsignedShort(0x0021),
    ...unsignedShort(thisClassIndex),
    ...unsignedShort(superClassIndex),
    ...unsignedShort(1),
    ...unsignedShort(listClassIndex),
    ...unsignedShort(0),
    ...unsignedShort(0),
    ...unsignedShort(1),
    ...unsignedShort(signatureNameIndex),
    ...integer(2),
    ...unsignedShort(signatureIndex),
  ]);
}
