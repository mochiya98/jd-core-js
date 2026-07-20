import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class RecordingLoader implements Loader {
  public readonly events: string[] = [];
  private readonly classes: ReadonlyMap<string, Uint8Array | null>;

  public constructor(classes: ReadonlyMap<string, Uint8Array | null>) {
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

function rawClassBytes(): Uint8Array {
  return Uint8Array.from([
    ...u4(0xcafebabe),
    ...u2(0),
    ...u2(52),
    ...u2(7),
    ...utf8("sample/Raw"), // 1
    ...classConstant(1), // 2
    ...utf8("sample/Base"), // 3
    ...classConstant(3), // 4
    ...utf8("sample/Only"), // 5
    ...classConstant(5), // 6
    ...u2(0), // access flags
    ...u2(2), // this class
    ...u2(4), // super class
    ...u2(1), // interfaces
    ...u2(6), // interface
    ...u2(0), // fields
    ...u2(0), // methods
    ...u2(0), // attributes
  ]);
}

test("TypeMaker loads and caches raw class metadata", () => {
  const loader = new RecordingLoader(new Map([["sample/Raw", rawClassBytes()]]));
  const maker = new TypeMaker(loader);

  const first = maker.makeTypeTypes("sample/Raw");
  const repeated = maker.makeTypeTypes("sample/Raw");

  assert.ok(first !== null);
  assert.equal(repeated, first);
  assert.equal(first.thisType?.getInternalName(), "sample/Raw");
  assert.equal(first.typeParameters, null);
  assert.equal(first.superType?.getInternalName(), "sample/Base");
  assert.equal(first.interfaces?.isList(), false);
  assert.equal(first.interfaces?.getFirst().getInternalName(), "sample/Only");
});

test("TypeMaker preserves supplied-loader precedence before the secondary loader", () => {
  const primary = new RecordingLoader(
    new Map([["sample/Raw", rawClassBytes()]]),
  );
  const secondary = new RecordingLoader(
    new Map([["sample/Raw", rawClassBytes()]]),
  );
  const maker = new TypeMaker(primary);
  (maker as unknown as { classPathLoader: Loader }).classPathLoader = secondary;

  assert.ok(maker.makeTypeTypes("sample/Raw") !== null);
  assert.deepEqual(primary.events, [
    "canLoad:sample/Raw",
    "load:sample/Raw",
    "canLoad:sample/Raw",
    "load:sample/Raw",
    "canLoad:sample/Base",
    "canLoad:sample/Only",
  ]);
  assert.deepEqual(secondary.events, [
    "canLoad:sample/Base",
    "canLoad:sample/Only",
  ]);

  const decliningPrimary = new RecordingLoader(new Map());
  const fallbackSecondary = new RecordingLoader(
    new Map([["sample/Raw", rawClassBytes()]]),
  );
  const fallbackMaker = new TypeMaker(decliningPrimary);
  (fallbackMaker as unknown as { classPathLoader: Loader }).classPathLoader =
    fallbackSecondary;

  assert.ok(fallbackMaker.makeTypeTypes("sample/Raw") !== null);
  assert.deepEqual(decliningPrimary.events, [
    "canLoad:sample/Raw",
    "canLoad:sample/Raw",
    "canLoad:sample/Base",
    "canLoad:sample/Only",
  ]);
  assert.deepEqual(fallbackSecondary.events, [
    "canLoad:sample/Raw",
    "load:sample/Raw",
    "canLoad:sample/Raw",
    "load:sample/Raw",
    "canLoad:sample/Base",
    "canLoad:sample/Only",
  ]);
});

function genericClassBytes(signature: string, ignoredSignature: string): Uint8Array {
  return Uint8Array.from([
    ...u4(0xcafebabe),
    ...u2(0),
    ...u2(52),
    ...u2(18),
    ...utf8("sample/Generic"), // 1
    ...classConstant(1), // 2
    ...utf8("sample/Base"), // 3
    ...classConstant(3), // 4
    ...utf8("sample/One"), // 5
    ...classConstant(5), // 6
    ...utf8("sample/Two"), // 7
    ...classConstant(7), // 8
    ...utf8("Signature"), // 9
    ...utf8(signature), // 10
    ...utf8(ignoredSignature), // 11
    ...utf8("field"), // 12
    ...utf8("I"), // 13
    ...utf8("method"), // 14
    ...utf8("()V"), // 15
    ...utf8("Dummy"), // 16
    ...utf8("unused"), // 17
    ...u2(0), // access flags
    ...u2(2), // this class
    ...u2(4), // super class
    ...u2(2), // interfaces
    ...u2(6),
    ...u2(8),
    ...u2(1), // fields
    ...u2(0), // field access flags
    ...u2(12), // field name
    ...u2(13), // field descriptor
    ...u2(1), // field attributes
    ...u2(16), // Dummy
    ...u4(3),
    1,
    2,
    3,
    ...u2(1), // methods
    ...u2(0), // method access flags
    ...u2(14), // method name
    ...u2(15), // method descriptor
    ...u2(1), // method attributes
    ...u2(16), // Dummy
    ...u4(1),
    4,
    ...u2(3), // class attributes
    ...u2(16), // Dummy before Signature
    ...u4(2),
    5,
    6,
    ...u2(9), // first Signature
    ...u4(2),
    ...u2(10),
    ...u2(9), // ignored second Signature
    ...u4(2),
    ...u2(11),
  ]);
}

test("TypeMaker parses the first class Signature after skipping fields and methods", () => {
  const signature =
    "<T:Ljava/lang/Object;>Lsample/Base<TT;>;Lsample/One;Lsample/Two<TT;>;";
  const loader = new RecordingLoader(
    new Map([
      ["sample/Generic", genericClassBytes(signature, "Ljava/lang/Object;")],
    ]),
  );
  const maker = new TypeMaker(loader);

  const types = maker.makeTypeTypes("sample/Generic");

  assert.ok(types !== null);
  assert.equal(types.typeParameters?.isList(), false);
  assert.equal(types.typeParameters?.getFirst().getIdentifier(), "T");
  assert.equal(types.superType?.getInternalName(), "sample/Base");
  const superArgument = types.superType?.getTypeArguments()?.getTypeArgumentFirst();
  assert.ok(superArgument instanceof GenericType);
  assert.equal(superArgument.getName(), "T");
  assert.equal(types.interfaces?.isList(), true);
  assert.deepEqual(
    Array.from(types.interfaces ?? [], (type) => type.getInternalName()),
    ["sample/One", "sample/Two"],
  );
  const secondInterface = types.interfaces?.getList().get(1);
  assert.ok(secondInterface instanceof ObjectType);
  const interfaceArgument = secondInterface
    .getTypeArguments()
    ?.getTypeArgumentFirst();
  assert.ok(interfaceArgument instanceof GenericType);
  assert.equal(interfaceArgument.getName(), "T");
});

test("TypeMaker caches an explicit null class-data result by key", () => {
  const loader = new RecordingLoader(new Map([["sample/Null", null]]));
  const maker = new TypeMaker(loader);

  assert.equal(maker.makeTypeTypes("sample/Null"), null);
  assert.equal(maker.makeTypeTypes("sample/Null"), null);
  assert.deepEqual(loader.events, [
    "canLoad:sample/Null",
    "load:sample/Null",
  ]);
});

test("TypeMaker does not cache a class name declined by both loaders", () => {
  const loader = new RecordingLoader(new Map());
  const maker = new TypeMaker(loader);

  assert.equal(maker.makeTypeTypes("sample/Missing"), null);
  assert.equal(maker.makeTypeTypes("sample/Missing"), null);
  assert.deepEqual(loader.events, [
    "canLoad:sample/Missing",
    "canLoad:sample/Missing",
  ]);
});

test("TypeMaker retains hierarchy mutation but not TypeTypes cache after parsing fails", () => {
  const malformed = genericClassBytes("<T", "Ljava/lang/Object;");
  const loader = new RecordingLoader(
    new Map([["sample/Generic", malformed]]),
  );
  const maker = new TypeMaker(loader);
  const state = maker as unknown as {
    hierarchy: Map<string, (string | null)[]>;
    internalTypeNameToTypeTypes: Map<string, unknown>;
  };

  assert.equal(maker.makeTypeTypes("sample/Generic"), null);
  assert.deepEqual(state.hierarchy.get("sample/Generic"), [
    "sample/Base",
    "sample/One",
    "sample/Two",
  ]);
  assert.equal(state.internalTypeNameToTypeTypes.has("sample/Generic"), false);

  assert.equal(maker.makeTypeTypes("sample/Generic"), null);
  assert.equal(state.internalTypeNameToTypeTypes.has("sample/Generic"), false);
  assert.deepEqual(loader.events, [
    "canLoad:sample/Generic",
    "load:sample/Generic",
    "canLoad:sample/Generic",
    "load:sample/Generic",
    "canLoad:sample/Generic",
    "load:sample/Generic",
  ]);
});
