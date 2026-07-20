import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import {
  type MethodTypes,
  TypeMaker,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class RecordingLoader implements Loader {
  public readonly events: string[] = [];
  private readonly classes: ReadonlyMap<string, Uint8Array | null>;
  private readonly throwingNames: ReadonlySet<string>;

  public constructor(
    classes: ReadonlyMap<string, Uint8Array | null>,
    throwingNames: ReadonlySet<string> = new Set(),
  ) {
    this.classes = classes;
    this.throwingNames = throwingNames;
  }

  public canLoad(internalName: string): boolean {
    this.events.push(`canLoad:${internalName}`);
    return this.classes.has(internalName) || this.throwingNames.has(internalName);
  }

  public load(internalName: string): Uint8Array | null {
    this.events.push(`load:${internalName}`);

    if (this.throwingNames.has(internalName)) {
      throw new Error(`load:${internalName}`);
    }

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

function memberClassBytes(): Uint8Array {
  return Uint8Array.from([
    ...u4(0xcafebabe),
    ...u2(0),
    ...u2(52),
    ...u2(9),
    ...utf8("sample/Members"), // 1
    ...classConstant(1), // 2
    ...utf8("java/lang/Object"), // 3
    ...classConstant(3), // 4
    ...utf8("field"), // 5
    ...utf8("I"), // 6
    ...utf8("method"), // 7
    ...utf8("()V"), // 8
    ...u2(0), // access flags
    ...u2(2), // this class
    ...u2(4), // super class
    ...u2(0), // interfaces
    ...u2(1), // fields
    ...u2(0), // field access flags
    ...u2(5), // field name
    ...u2(6), // field descriptor
    ...u2(0), // field attributes
    ...u2(1), // methods
    ...u2(0), // method access flags
    ...u2(7), // method name
    ...u2(8), // method descriptor
    ...u2(0), // method attributes
    ...u2(0), // class attributes
  ]);
}

function advancedMemberClassBytes(): Uint8Array {
  return Uint8Array.from([
    ...u4(0xcafebabe),
    ...u2(0),
    ...u2(52),
    ...u2(22),
    ...utf8("sample/Advanced"), // 1
    ...classConstant(1), // 2
    ...utf8("java/lang/Object"), // 3
    ...classConstant(3), // 4
    ...utf8("Signature"), // 5
    ...utf8("Dummy"), // 6
    ...utf8("Exceptions"), // 7
    ...utf8("value"), // 8
    ...utf8("I"), // 9
    ...utf8("Ljava/util/List;"), // 10
    ...utf8("Ljava/util/List<Ljava/lang/String;>;"), // 11
    ...utf8("genericMethod"), // 12
    ...utf8("(Ljava/lang/String;Ljava/lang/Object;)Ljava/lang/Object;"), // 13
    ...utf8("<T:Ljava/lang/Object;>(TT;)TT;"), // 14
    ...utf8("java/io/IOException"), // 15
    ...classConstant(15), // 16
    ...utf8("java/lang/IllegalStateException"), // 17
    ...classConstant(17), // 18
    ...utf8("signatureThrows"), // 19
    ...utf8("()V"), // 20
    ...utf8("<T:Ljava/lang/Exception;>()V^TT;"), // 21
    ...u2(0),
    ...u2(2),
    ...u2(4),
    ...u2(0),
    ...u2(2), // fields
    ...u2(0),
    ...u2(8),
    ...u2(9),
    ...u2(1),
    ...u2(6),
    ...u4(3),
    1,
    2,
    3,
    ...u2(0),
    ...u2(8),
    ...u2(10),
    ...u2(3),
    ...u2(6),
    ...u4(1),
    4,
    ...u2(5),
    ...u4(2),
    ...u2(11),
    ...u2(6),
    ...u4(2),
    5,
    6,
    ...u2(2), // methods
    ...u2(0),
    ...u2(12),
    ...u2(13),
    ...u2(3),
    ...u2(6),
    ...u4(2),
    7,
    8,
    ...u2(7),
    ...u4(6),
    ...u2(2),
    ...u2(16),
    ...u2(18),
    ...u2(5),
    ...u4(2),
    ...u2(14),
    ...u2(0),
    ...u2(19),
    ...u2(20),
    ...u2(2),
    ...u2(7),
    ...u4(4),
    ...u2(1),
    ...u2(16),
    ...u2(5),
    ...u4(2),
    ...u2(21),
    ...u2(0),
  ]);
}

function malformedAfterFieldBytes(): Uint8Array {
  return Uint8Array.from([
    ...u4(0xcafebabe),
    ...u2(0),
    ...u2(52),
    ...u2(9),
    ...utf8("sample/Members"),
    ...classConstant(1),
    ...utf8("java/lang/Object"),
    ...classConstant(3),
    ...utf8("field"),
    ...utf8("I"),
    ...utf8("method"),
    ...utf8("()V"),
    ...u2(0),
    ...u2(2),
    ...u2(4),
    ...u2(0),
    ...u2(1),
    ...u2(0),
    ...u2(5),
    ...u2(6),
    ...u2(0),
    ...u2(1),
    ...u2(0),
  ]);
}

type MemberMetadataState = {
  loadFieldsAndMethods(internalTypeName: string): boolean;
  internalTypeNameFieldNameToType: Map<string, Type | null>;
  internalTypeNameMethodNameDescriptorToMethodTypes: Map<string, MethodTypes>;
  hierarchy: Map<string, (string | null)[]>;
  classPathLoader: Loader;
};

function stateOf(maker: TypeMaker): MemberMetadataState {
  return maker as unknown as MemberMetadataState;
}

test("TypeMaker loads field and method descriptors into the member caches", () => {
  const maker = new TypeMaker(
    new RecordingLoader(new Map([["sample/Members", memberClassBytes()]])),
  );
  const state = stateOf(maker);

  assert.equal(state.loadFieldsAndMethods("sample/Members"), true);
  assert.equal(
    state.internalTypeNameFieldNameToType.get("sample/Members:field"),
    PrimitiveType.TYPE_INT,
  );
  assert.equal(
    state.internalTypeNameMethodNameDescriptorToMethodTypes.get(
      "sample/Members:method()V",
    )?.returnedType,
    PrimitiveType.TYPE_VOID,
  );
});

test("TypeMaker preserves member attribute scanning, signatures, exception order, and field-key overwrite", () => {
  const maker = new TypeMaker(
    new RecordingLoader(
      new Map([["sample/Advanced", advancedMemberClassBytes()]]),
    ),
  );
  const state = stateOf(maker);

  assert.equal(state.loadFieldsAndMethods("sample/Advanced"), true);

  const field = state.internalTypeNameFieldNameToType.get(
    "sample/Advanced:value",
  );
  assert.ok(field instanceof ObjectType);
  assert.equal(field.getInternalName(), "java/util/List");
  const fieldArgument = field.getTypeArguments()?.getTypeArgumentFirst();
  assert.ok(fieldArgument instanceof ObjectType);
  assert.equal(fieldArgument.getDescriptor(), "Ljava/lang/String;");

  const generic = state.internalTypeNameMethodNameDescriptorToMethodTypes.get(
    "sample/Advanced:genericMethod(Ljava/lang/String;Ljava/lang/Object;)Ljava/lang/Object;",
  );
  assert.ok(generic !== undefined);
  assert.equal(generic.typeParameters?.getFirst().getIdentifier(), "T");
  assert.equal(generic.parameterTypes?.size(), 2);
  assert.equal(
    generic.parameterTypes?.getList().get(0).getInternalName(),
    "java/lang/String",
  );
  const genericParameter = generic.parameterTypes?.getList().get(1);
  assert.ok(genericParameter instanceof GenericType);
  assert.equal(genericParameter.getName(), "T");
  assert.ok(generic.returnedType instanceof GenericType);
  assert.equal(generic.returnedType.getName(), "T");
  assert.deepEqual(
    Array.from(
      generic.exceptionTypes ?? [],
      (type) => type.getInternalName(),
    ),
    ["java/io/IOException", "java/lang/IllegalStateException"],
  );

  const signatureThrows =
    state.internalTypeNameMethodNameDescriptorToMethodTypes.get(
      "sample/Advanced:signatureThrows()V",
    );
  assert.ok(signatureThrows?.exceptionTypes instanceof GenericType);
  assert.equal(signatureThrows.exceptionTypes.getName(), "T");
});

test("TypeMaker repeats member loads, respects loader precedence, and treats selected null data as success", () => {
  const bytes = memberClassBytes();
  const primary = new RecordingLoader(new Map([["sample/Members", bytes]]));
  const secondary = new RecordingLoader(new Map([["sample/Members", bytes]]));
  const maker = new TypeMaker(primary);
  const state = stateOf(maker);
  state.classPathLoader = secondary;

  assert.equal(state.loadFieldsAndMethods("sample/Members"), true);
  const firstField = state.internalTypeNameFieldNameToType.get(
    "sample/Members:field",
  );
  const firstMethod =
    state.internalTypeNameMethodNameDescriptorToMethodTypes.get(
      "sample/Members:method()V",
    );
  assert.equal(state.loadFieldsAndMethods("sample/Members"), true);
  assert.equal(
    state.internalTypeNameFieldNameToType.get("sample/Members:field"),
    firstField,
  );
  assert.equal(
    state.internalTypeNameMethodNameDescriptorToMethodTypes.get(
      "sample/Members:method()V",
    ),
    firstMethod,
  );
  assert.deepEqual(primary.events, [
    "canLoad:sample/Members",
    "load:sample/Members",
    "canLoad:sample/Members",
    "load:sample/Members",
  ]);
  assert.deepEqual(secondary.events, []);

  const declining = new RecordingLoader(new Map());
  const fallback = new RecordingLoader(new Map([["sample/Members", bytes]]));
  const fallbackMaker = new TypeMaker(declining);
  const fallbackState = stateOf(fallbackMaker);
  fallbackState.classPathLoader = fallback;

  assert.equal(fallbackState.loadFieldsAndMethods("sample/Members"), true);
  assert.deepEqual(declining.events, ["canLoad:sample/Members"]);
  assert.deepEqual(fallback.events, [
    "canLoad:sample/Members",
    "load:sample/Members",
  ]);

  const nullLoader = new RecordingLoader(new Map([["sample/Null", null]]));
  const nullState = stateOf(new TypeMaker(nullLoader));
  assert.equal(nullState.loadFieldsAndMethods("sample/Null"), true);
  assert.equal(nullState.loadFieldsAndMethods("sample/Null"), true);
  assert.deepEqual(nullLoader.events, [
    "canLoad:sample/Null",
    "load:sample/Null",
    "canLoad:sample/Null",
    "load:sample/Null",
  ]);
  assert.equal(nullState.internalTypeNameFieldNameToType.size, 0);
  assert.equal(
    nullState.internalTypeNameMethodNameDescriptorToMethodTypes.size,
    0,
  );

  const throwing = new RecordingLoader(new Map(), new Set(["sample/Throw"]));
  const unusedFallback = new RecordingLoader(
    new Map([["sample/Throw", bytes]]),
  );
  const throwingState = stateOf(new TypeMaker(throwing));
  throwingState.classPathLoader = unusedFallback;
  assert.equal(throwingState.loadFieldsAndMethods("sample/Throw"), false);
  assert.deepEqual(throwing.events, [
    "canLoad:sample/Throw",
    "load:sample/Throw",
  ]);
  assert.deepEqual(unusedFallback.events, []);
});

test("TypeMaker keeps field and hierarchy mutations when method parsing fails later", () => {
  const loader = new RecordingLoader(
    new Map([["sample/Members", malformedAfterFieldBytes()]]),
  );
  const state = stateOf(new TypeMaker(loader));

  assert.equal(state.loadFieldsAndMethods("sample/Members"), false);
  assert.equal(
    state.internalTypeNameFieldNameToType.get("sample/Members:field"),
    PrimitiveType.TYPE_INT,
  );
  assert.deepEqual(state.hierarchy.get("sample/Members"), [
    "java/lang/Object",
  ]);
  assert.equal(
    state.internalTypeNameMethodNameDescriptorToMethodTypes.size,
    0,
  );
});
