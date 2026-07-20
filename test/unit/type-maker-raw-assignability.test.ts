import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { WildcardTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardTypeArgument.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

interface RawAssignableTypeMaker {
  assignableRawTypes: Map<bigint, boolean>;
  isRawTypeAssignable(left: ObjectType, right: ObjectType): boolean;
}

class RecordingLoader implements Loader {
  public readonly events: string[] = [];
  private readonly classes: ReadonlyMap<string, Uint8Array>;

  public constructor(classes: ReadonlyMap<string, Uint8Array>) {
    this.classes = classes;
  }

  public canLoad(internalName: string): boolean {
    this.events.push(`canLoad:${internalName}`);
    return this.classes.has(internalName);
  }

  public load(internalName: string): Uint8Array | null {
    this.events.push(`load:${internalName}`);
    return this.classes.get(internalName) ?? null;
  }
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

function classBytes(
  superName: string,
  interfaceNames: readonly string[] = [],
): Uint8Array {
  const names = [superName, ...interfaceNames];
  const constants: number[] = [];
  const classIndexes: number[] = [];

  for (const name of names) {
    const utf8Index = constants.length === 0 ? 1 : classIndexes.length * 2 + 1;
    constants.push(...utf8(name), 7, ...u2(utf8Index));
    classIndexes.push(utf8Index + 1);
  }

  return Uint8Array.from([
    ...u4(0xcafebabe),
    ...u2(0),
    ...u2(52),
    ...u2(names.length * 2 + 1),
    ...constants,
    ...u2(0),
    ...u2(0),
    ...u2(classIndexes[0] as number),
    ...u2(interfaceNames.length),
    ...classIndexes.slice(1).flatMap(u2),
    ...u2(0),
    ...u2(0),
    ...u2(0),
  ]);
}

function rawMaker(loader: Loader): RawAssignableTypeMaker {
  return new TypeMaker(loader) as unknown as RawAssignableTypeMaker;
}

function objectType(internalName: string, dimension = 0): ObjectType {
  return new ObjectType(
    internalName,
    internalName.replaceAll("/", "."),
    internalName.substring(internalName.lastIndexOf("/") + 1),
    dimension,
  );
}

function hasJavaName(error: unknown, name: string): boolean {
  return error instanceof Error && error.name === name;
}

test("TypeMaker raw assignability preserves fast-path and dimension order", () => {
  const loader = new RecordingLoader(new Map());
  const maker = rawMaker(loader);
  const left = objectType("sample/Left");
  const right = objectType("sample/Right");

  assert.equal(
    maker.isRawTypeAssignable(ObjectType.TYPE_UNDEFINED_OBJECT, right),
    true,
  );
  assert.equal(
    maker.isRawTypeAssignable(left, ObjectType.TYPE_UNDEFINED_OBJECT),
    false,
  );
  assert.equal(maker.isRawTypeAssignable(ObjectType.TYPE_OBJECT, right), true);
  assert.equal(maker.isRawTypeAssignable(left, left), true);

  const leftArray = left.createType(1) as ObjectType;
  assert.equal(
    maker.isRawTypeAssignable(leftArray, left.createType(1) as ObjectType),
    true,
  );
  assert.equal(
    maker.isRawTypeAssignable(leftArray, right.createType(1) as ObjectType),
    false,
  );

  const raw = objectType("sample/Same");
  const parameterized = raw.createType(
    WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
  ) as ObjectType;
  assert.equal(maker.isRawTypeAssignable(raw, parameterized), true);
  assert.deepEqual(loader.events, []);
});

test("TypeMaker raw assignability checks direct parents before recursive hierarchy order", () => {
  const directLoader = new RecordingLoader(
    new Map([
      [
        "sample/Child",
        classBytes("sample/Base", ["sample/Target"]),
      ],
      ["sample/Base", classBytes("java/lang/Object")],
    ]),
  );
  const directMaker = rawMaker(directLoader);

  assert.equal(
    directMaker.isRawTypeAssignable(
      objectType("sample/Target"),
      objectType("sample/Child"),
    ),
    true,
  );
  assert.deepEqual(directLoader.events, [
    "canLoad:sample/Child",
    "load:sample/Child",
  ]);

  const recursiveLoader = new RecordingLoader(
    new Map([
      [
        "sample/Child",
        classBytes("sample/First", ["sample/Second"]),
      ],
      ["sample/First", classBytes("java/lang/Object")],
      ["sample/Second", classBytes("sample/Target")],
    ]),
  );
  const recursiveMaker = rawMaker(recursiveLoader);

  assert.equal(
    recursiveMaker.isRawTypeAssignable(
      objectType("sample/Target"),
      objectType("sample/Child"),
    ),
    true,
  );
  assert.deepEqual(recursiveLoader.events, [
    "canLoad:sample/Child",
    "load:sample/Child",
    "canLoad:sample/First",
    "load:sample/First",
    "canLoad:sample/Second",
    "load:sample/Second",
  ]);

  const objectLoader = new RecordingLoader(new Map());
  assert.equal(
    rawMaker(objectLoader).isRawTypeAssignable(
      objectType("sample/Target"),
      ObjectType.TYPE_OBJECT,
    ),
    false,
  );
  assert.deepEqual(objectLoader.events, []);
});

test("TypeMaker raw assignability preserves Java hash-key collisions and cached false values", () => {
  const trueFirstLoader = new RecordingLoader(
    new Map([["x", classBytes("A")]]),
  );
  const trueFirstMaker = rawMaker(trueFirstLoader);

  assert.equal(
    trueFirstMaker.isRawTypeAssignable(objectType("A"), objectType("x")),
    true,
  );
  const trueEvents = [...trueFirstLoader.events];
  assert.equal(
    trueFirstMaker.isRawTypeAssignable(objectType("B"), objectType("Y")),
    true,
  );
  assert.deepEqual(trueFirstLoader.events, trueEvents);

  const falseFirstLoader = new RecordingLoader(
    new Map([["x", classBytes("A")]]),
  );
  const falseFirstMaker = rawMaker(falseFirstLoader);

  assert.equal(
    falseFirstMaker.isRawTypeAssignable(objectType("B"), objectType("Y")),
    false,
  );
  const falseEvents = [...falseFirstLoader.events];
  assert.equal(
    falseFirstMaker.isRawTypeAssignable(objectType("A"), objectType("x")),
    false,
  );
  assert.deepEqual(falseFirstLoader.events, falseEvents);

  const overflowMaker = rawMaker(new RecordingLoader(new Map()));
  assert.equal(
    overflowMaker.isRawTypeAssignable(
      objectType("sample/Target"),
      objectType("sample/Missing"),
    ),
    false,
  );
  assert.deepEqual([...overflowMaker.assignableRawTypes.keys()], [
    -2464791829n,
  ]);
});

test("TypeMaker raw assignability preserves null argument and internal-name failure points", () => {
  const maker = rawMaker(new RecordingLoader(new Map()));
  const nullName = new ObjectType(
    null as unknown as string,
    null,
    "NullName",
  );

  assert.throws(
    () => maker.isRawTypeAssignable(nullName, nullName),
    (error: unknown) => hasJavaName(error, "NullPointerException"),
  );
  const nullNameArray = nullName.createType(1) as ObjectType;
  assert.equal(
    maker.isRawTypeAssignable(nullNameArray, nullNameArray),
    true,
  );
  assert.equal(
    maker.isRawTypeAssignable(
      objectType("sample/Array", 1),
      null as unknown as ObjectType,
    ),
    false,
  );
  assert.equal(
    maker.isRawTypeAssignable(
      ObjectType.TYPE_OBJECT,
      null as unknown as ObjectType,
    ),
    true,
  );
  assert.throws(
    () =>
      maker.isRawTypeAssignable(
        null as unknown as ObjectType,
        objectType("sample/Right"),
      ),
    (error: unknown) => hasJavaName(error, "NullPointerException"),
  );
  assert.throws(
    () =>
      maker.isRawTypeAssignable(
        objectType("sample/Left"),
        null as unknown as ObjectType,
      ),
    (error: unknown) => hasJavaName(error, "NullPointerException"),
  );
  assert.throws(
    () => maker.isRawTypeAssignable(nullName, objectType("sample/Right")),
    (error: unknown) => hasJavaName(error, "NullPointerException"),
  );
  assert.throws(
    () => maker.isRawTypeAssignable(objectType("sample/Left"), nullName),
    (error: unknown) => hasJavaName(error, "NullPointerException"),
  );
});
