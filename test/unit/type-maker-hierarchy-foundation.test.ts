import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { ClassFileReader } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileReader.ts";

interface TypeMakerFoundation {
  classPathLoader: Loader;
  hierarchy: Map<string, (string | null)[]>;
  loadClassFile(
    internalTypeName: string,
    reader: ClassFileReader,
  ): (string | number | null)[] | null;
  loadConstants(reader: ClassFileReader): (string | number | null)[] | null;
  skipMembers(reader: ClassFileReader): void;
  skipAttributes(reader: ClassFileReader): void;
}

interface ReaderState {
  offset: number;
}

class RecordingLoader implements Loader {
  private readonly label: string;
  private readonly events: string[];
  private readonly canLoadResult: boolean;
  private readonly loadResult: Uint8Array | null;
  private readonly canLoadError: Error | null;

  public constructor(
    label: string,
    events: string[],
    canLoadResult: boolean,
    loadResult: Uint8Array | null,
    canLoadError: Error | null = null,
  ) {
    this.label = label;
    this.events = events;
    this.canLoadResult = canLoadResult;
    this.loadResult = loadResult;
    this.canLoadError = canLoadError;
  }

  public canLoad(internalName: string): boolean {
    this.events.push(`${this.label}.canLoad:${internalName}`);
    if (this.canLoadError !== null) {
      throw this.canLoadError;
    }
    return this.canLoadResult;
  }

  public load(internalName: string): Uint8Array | null {
    this.events.push(`${this.label}.load:${internalName}`);
    return this.loadResult;
  }
}

function u1(value: number): number[] {
  return [value & 0xff];
}

function u2(value: number): number[] {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function u4(value: number): number[] {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}

function utf8(value: string): number[] {
  const bytes = Buffer.from(value, "utf8");
  return [1, ...u2(bytes.length), ...bytes];
}

function classConstant(nameIndex: number): number[] {
  return [7, ...u2(nameIndex)];
}

function classBytes(): Uint8Array {
  const constants = [
    ...utf8("sample/Base"), // 1
    ...classConstant(1), // 2
    ...utf8("sample/One"), // 3
    ...classConstant(3), // 4
    ...utf8("sample/Two"), // 5
    ...classConstant(5), // 6
    5, ...new Array<number>(8).fill(0), // 7, reserves 8
    6, ...new Array<number>(8).fill(0), // 9, reserves 10
    15, ...new Array<number>(3).fill(0), // 11
    18, ...new Array<number>(4).fill(0), // 12
    19, ...new Array<number>(2).fill(0), // 13
  ];

  return Uint8Array.from([
    ...u4(0xcafebabe),
    ...u2(0),
    ...u2(52),
    ...u2(14),
    ...constants,
    ...u2(0), // access flags
    ...u2(0), // this class
    ...u2(2), // super class
    ...u2(2), // interfaces count
    ...u2(4),
    ...u2(6),
    ...u2(1), // fields count
    ...u2(0), ...u2(0), ...u2(0),
    ...u2(1), // field attributes
    ...u2(0), ...u4(3), 1, 2, 3,
    ...u2(1), // methods count
    ...u2(0), ...u2(0), ...u2(0),
    ...u2(1), // method attributes
    ...u2(0), ...u4(2), 4, 5,
    ...u2(0), // class attributes
  ]);
}

function foundation(typeMaker: TypeMaker): TypeMakerFoundation {
  return typeMaker as unknown as TypeMakerFoundation;
}

function offset(reader: ClassFileReader): number {
  return (reader as unknown as ReaderState).offset;
}

test("TypeMaker checks the supplied loader before the secondary loader and swallows source-caught errors", () => {
  const inertMaker = new TypeMaker(
    new RecordingLoader("primary", [], false, null),
  );
  assert.equal(
    foundation(inertMaker).classPathLoader.canLoad("sample/Unavailable"),
    false,
  );
  assert.equal(
    foundation(inertMaker).classPathLoader.load("sample/Unavailable"),
    null,
  );

  const events: string[] = [];
  const primaryHit = new RecordingLoader("primary", events, true, null);
  const maker = new TypeMaker(primaryHit);
  foundation(maker).classPathLoader = new RecordingLoader(
    "secondary",
    events,
    true,
    null,
  );

  maker.makeFromInternalTypeName("sample/Primary");
  assert.deepEqual(events, [
    "primary.canLoad:sample/Primary",
    "primary.load:sample/Primary",
  ]);

  events.length = 0;
  const primaryMiss = new RecordingLoader("primary", events, false, null);
  const secondaryMaker = new TypeMaker(primaryMiss);
  foundation(secondaryMaker).classPathLoader = new RecordingLoader(
    "secondary",
    events,
    true,
    null,
  );
  secondaryMaker.makeFromInternalTypeName("sample/Secondary");
  assert.deepEqual(events, [
    "primary.canLoad:sample/Secondary",
    "secondary.canLoad:sample/Secondary",
    "secondary.load:sample/Secondary",
  ]);

  events.length = 0;
  const failingMaker = new TypeMaker(
    new RecordingLoader(
      "primary",
      events,
      false,
      null,
      new Error("boom"),
    ),
  );
  foundation(failingMaker).classPathLoader = new RecordingLoader(
    "secondary",
    events,
    true,
    null,
  );
  const fallback = failingMaker.makeFromInternalTypeName("sample/Failure");
  assert.equal(fallback.getInternalName(), "sample/Failure");
  assert.deepEqual(events, ["primary.canLoad:sample/Failure"]);
});

test("TypeMaker parses constant widths, two-slot entries, and hierarchy order without consuming members", () => {
  const maker = new TypeMaker(new RecordingLoader("primary", [], false, null));
  const bytes = classBytes();
  const reader = new ClassFileReader(bytes);
  const constants = foundation(maker).loadClassFile("sample/Child", reader);

  assert.ok(constants !== null);
  assert.equal(constants.length, 14);
  assert.equal(constants[1], "sample/Base");
  assert.equal(constants[2], 1);
  assert.equal(constants[7], null);
  assert.equal(constants[8], null);
  assert.equal(constants[9], null);
  assert.equal(constants[10], null);
  assert.deepEqual(foundation(maker).hierarchy.get("sample/Child"), [
    "sample/Base",
    "sample/One",
    "sample/Two",
  ]);

  const membersOffset = offset(reader);
  foundation(maker).skipMembers(reader);
  foundation(maker).skipMembers(reader);
  foundation(maker).skipAttributes(reader);
  assert.equal(membersOffset < offset(reader), true);
  assert.equal(offset(reader), bytes.length);
});

test("TypeMaker private class-file helpers preserve invalid magic, invalid tag, and empty-pool behavior", () => {
  const maker = new TypeMaker(new RecordingLoader("primary", [], false, null));

  assert.throws(
    () =>
      foundation(maker).loadClassFile(
        "sample/Bad",
        new ClassFileReader(Uint8Array.from([...u4(0), 0, 0, 0, 0])),
      ),
    (error: unknown) =>
      error instanceof Error &&
      error.name === "ClassFileFormatException" &&
      error.message === "Invalid CLASS file",
  );

  assert.throws(
    () =>
      foundation(maker).loadConstants(
        new ClassFileReader(Uint8Array.from([...u2(2), ...u1(99)])),
      ),
    (error: unknown) =>
      error instanceof Error &&
      error.name === "ClassFileFormatException" &&
      error.message === "Invalid constant pool entry",
  );

  assert.equal(
    foundation(maker).loadConstants(
      new ClassFileReader(Uint8Array.from(u2(0))),
    ),
    null,
  );
});
