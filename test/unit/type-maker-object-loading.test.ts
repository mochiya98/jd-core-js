import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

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

function classConstant(nameIndex: number): number[] {
  return [7, ...u2(nameIndex)];
}

function outerClassBytes(): Uint8Array {
  return Uint8Array.from([
    ...u4(0xcafebabe),
    ...u2(0),
    ...u2(52),
    ...u2(5),
    ...utf8("sample/Outer"), // 1
    ...classConstant(1), // 2
    ...utf8("java/lang/Object"), // 3
    ...classConstant(3), // 4
    ...u2(0), // access flags
    ...u2(2), // this class
    ...u2(4), // super class
    ...u2(0), // interfaces
    ...u2(0), // fields
    ...u2(0), // methods
    ...u2(0), // attributes
  ]);
}

function innerClassBytes(): Uint8Array {
  return Uint8Array.from([
    ...u4(0xcafebabe),
    ...u2(0),
    ...u2(52),
    ...u2(9),
    ...utf8("sample/Outer$Inner"), // 1
    ...classConstant(1), // 2
    ...utf8("sample/Outer"), // 3
    ...classConstant(3), // 4
    ...utf8("java/lang/Object"), // 5
    ...classConstant(5), // 6
    ...utf8("InnerClasses"), // 7
    ...utf8("Inner"), // 8
    ...u2(0), // access flags
    ...u2(2), // this class
    ...u2(6), // super class
    ...u2(0), // interfaces
    ...u2(0), // fields
    ...u2(0), // methods
    ...u2(1), // attributes
    ...u2(7), // InnerClasses name
    ...u4(10), // attribute length
    ...u2(1), // class count
    ...u2(2), // inner class
    ...u2(4), // outer class
    ...u2(8), // inner name
    ...u2(0), // inner access flags
  ]);
}

function innerClassBytesWithEarlierEmptyInnerClasses(): Uint8Array {
  return Uint8Array.from([
    ...u4(0xcafebabe),
    ...u2(0),
    ...u2(52),
    ...u2(9),
    ...utf8("sample/Outer$Inner"), // 1
    ...classConstant(1), // 2
    ...utf8("sample/Outer"), // 3
    ...classConstant(3), // 4
    ...utf8("java/lang/Object"), // 5
    ...classConstant(5), // 6
    ...utf8("InnerClasses"), // 7
    ...utf8("Inner"), // 8
    ...u2(0), // access flags
    ...u2(2), // this class
    ...u2(6), // super class
    ...u2(0), // interfaces
    ...u2(0), // fields
    ...u2(0), // methods
    ...u2(2), // attributes
    ...u2(7), // first InnerClasses name
    ...u4(2), // first attribute length
    ...u2(0), // first class count
    ...u2(7), // second InnerClasses name
    ...u4(10), // second attribute length
    ...u2(1), // second class count
    ...u2(2), // inner class
    ...u2(4), // outer class
    ...u2(8), // inner name
    ...u2(0), // inner access flags
  ]);
}

test("TypeMaker recursively loads the metadata-declared outer class before caching an inner type", () => {
  const loader = new RecordingLoader(
    new Map([
      ["sample/Outer", outerClassBytes()],
      ["sample/Outer$Inner", innerClassBytes()],
    ]),
  );
  const maker = new TypeMaker(loader);

  const inner = maker.makeFromInternalTypeName("sample/Outer$Inner");
  const outer = maker.makeFromInternalTypeName("sample/Outer");

  assert.deepEqual(loader.events, [
    "canLoad:sample/Outer$Inner",
    "load:sample/Outer$Inner",
    "canLoad:sample/Outer",
    "load:sample/Outer",
  ]);
  assert.equal(inner.getQualifiedName(), "sample.Outer.Inner");
  assert.equal(inner.getName(), "Inner");
  assert.equal(inner.getOuterType(), outer);
  assert.equal(maker.makeFromInternalTypeName("sample/Outer$Inner"), inner);
  assert.equal(loader.events.length, 4);
});

test("TypeMaker stops after the first InnerClasses attribute", () => {
  const loader = new RecordingLoader(
    new Map([
      ["sample/Outer", outerClassBytes()],
      [
        "sample/Outer$Inner",
        innerClassBytesWithEarlierEmptyInnerClasses(),
      ],
    ]),
  );
  const maker = new TypeMaker(loader);
  const type = maker.makeFromInternalTypeName("sample/Outer$Inner");

  assert.equal(type.isInnerObjectType(), false);
  assert.equal(type.getQualifiedName(), "sample.Outer$Inner");
  assert.equal(type.getName(), "Outer$Inner");
  assert.deepEqual(loader.events, [
    "canLoad:sample/Outer$Inner",
    "load:sample/Outer$Inner",
  ]);
});

test("TypeMaker preserves seeded singleton identity without loading", () => {
  const loader = new RecordingLoader(new Map());
  const maker = new TypeMaker(loader);

  assert.equal(
    maker.makeFromInternalTypeName("java/lang/Class"),
    ObjectType.TYPE_CLASS,
  );
  assert.deepEqual(loader.events, []);
});

test("TypeMaker caches fallback types after null or malformed class data", () => {
  for (const [label, data] of [
    ["null", null],
    ["malformed", Uint8Array.of(0)],
  ] as const) {
    const events: string[] = [];
    const loader: Loader = {
      canLoad(internalName: string): boolean {
        events.push(`canLoad:${internalName}`);
        return true;
      },
      load(internalName: string): Uint8Array | null {
        events.push(`load:${internalName}`);
        return data;
      },
    };
    const maker = new TypeMaker(loader);
    const first = maker.makeFromInternalTypeName(`sample/${label}`);
    const repeated = maker.makeFromInternalTypeName(`sample/${label}`);

    assert.equal(first.getInternalName(), `sample/${label}`);
    assert.equal(repeated, first);
    assert.deepEqual(events, [
      `canLoad:sample/${label}`,
      `load:sample/${label}`,
    ]);
  }
});
