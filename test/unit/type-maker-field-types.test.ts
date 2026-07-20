import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeArgument.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { TypeParameters } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameters.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import {
  TypeMaker,
  TypeTypes,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

interface FieldSpec {
  readonly name: string;
  readonly descriptor: string;
  readonly signature?: string;
}

interface TypeMakerState {
  internalTypeNameFieldNameToType: Map<string, Type | null>;
  internalTypeNameToTypeTypes: Map<string, TypeTypes | null>;
}

class RecordingLoader implements Loader {
  public readonly events: string[] = [];
  private readonly classes: ReadonlyMap<string, Uint8Array | null>;

  public constructor(classes: ReadonlyMap<string, Uint8Array | null> = new Map()) {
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

function classBytes(
  internalName: string,
  superName: string,
  fields: readonly FieldSpec[] = [],
  interfaces: readonly string[] = [],
): Uint8Array {
  const entries: number[][] = [];
  const utf8Indexes = new Map<string, number>();
  const classIndexes = new Map<string, number>();

  const utf8Index = (value: string): number => {
    const existing = utf8Indexes.get(value);
    if (existing !== undefined) return existing;

    const bytes = Buffer.from(value, "utf8");
    entries.push([1, ...u2(bytes.length), ...bytes]);
    const index = entries.length;
    utf8Indexes.set(value, index);
    return index;
  };

  const classIndex = (value: string): number => {
    const existing = classIndexes.get(value);
    if (existing !== undefined) return existing;

    const nameIndex = utf8Index(value);
    entries.push([7, ...u2(nameIndex)]);
    const index = entries.length;
    classIndexes.set(value, index);
    return index;
  };

  const thisClassIndex = classIndex(internalName);
  const superClassIndex = classIndex(superName);
  const interfaceIndexes = interfaces.map(classIndex);
  const signatureNameIndex = fields.some((field) => field.signature !== undefined)
    ? utf8Index("Signature")
    : null;
  const fieldIndexes = fields.map((field) => ({
    nameIndex: utf8Index(field.name),
    descriptorIndex: utf8Index(field.descriptor),
    signatureIndex:
      field.signature === undefined ? null : utf8Index(field.signature),
  }));

  return Uint8Array.from([
    ...u4(0xcafebabe),
    ...u2(0),
    ...u2(52),
    ...u2(entries.length + 1),
    ...entries.flat(),
    ...u2(0x0021),
    ...u2(thisClassIndex),
    ...u2(superClassIndex),
    ...u2(interfaceIndexes.length),
    ...interfaceIndexes.flatMap(u2),
    ...u2(fieldIndexes.length),
    ...fieldIndexes.flatMap(({ nameIndex, descriptorIndex, signatureIndex }) => [
      ...u2(0x0001),
      ...u2(nameIndex),
      ...u2(descriptorIndex),
      ...u2(signatureIndex === null ? 0 : 1),
      ...(signatureIndex === null
        ? []
        : [...u2(signatureNameIndex as number), ...u4(2), ...u2(signatureIndex)]),
    ]),
    ...u2(0),
    ...u2(0),
  ]);
}

function stateOf(maker: TypeMaker): TypeMakerState {
  return maker as unknown as TypeMakerState;
}

function objectType(
  internalName: string,
  typeArguments: BaseTypeArgument | null = null,
): ObjectType {
  return new ObjectType(
    internalName,
    internalName.replaceAll("/", "."),
    internalName.slice(internalName.lastIndexOf("/") + 1),
    typeArguments,
  );
}

function argumentsOf(...values: TypeArgument[]): BaseTypeArgument {
  return values.length === 1
    ? (values[0] as TypeArgument)
    : new TypeArguments(values);
}

function parametersOf(
  ...identifiers: string[]
): BaseTypeParameter<TypeParameter> {
  const values = identifiers.map((identifier) => new TypeParameter(identifier));
  return values.length === 1
    ? (values[0] as TypeParameter)
    : new TypeParameters(values);
}

function installMetadata(
  maker: TypeMaker,
  internalName: string,
  typeParameters: BaseTypeParameter<TypeParameter> | null,
  superType: ObjectType | null,
  interfaces: BaseType | null = null,
): TypeTypes {
  const value = new TypeTypes();
  value.thisType = objectType(internalName);
  value.typeParameters = typeParameters;
  value.superType = superType;
  value.interfaces = interfaces;
  stateOf(maker).internalTypeNameToTypeTypes.set(internalName, value);
  return value;
}

function caught(operation: () => unknown): string {
  try {
    operation();
    return "none";
  } catch (error: unknown) {
    assert.ok(error instanceof Error);
    return error.name;
  }
}

test("TypeMaker field overrides are returned by identity before any class loading", () => {
  const loader = new RecordingLoader();
  const maker = new TypeMaker(loader);
  const first = objectType("sample/First");
  const second = objectType("sample/Second");

  maker.setFieldType("sample/Owner", "value", first);
  maker.setFieldType("sample/Owner", "value", second);

  assert.strictEqual(
    maker.makeFieldType("sample/Owner", "value", "I"),
    second,
  );
  assert.deepEqual(loader.events, []);
});

test("TypeMaker loads declared fields once and caches descriptor fallback results", () => {
  const declaredName = "sample/Declared";
  const loader = new RecordingLoader(
    new Map([
      [
        declaredName,
        classBytes(declaredName, "java/lang/Object", [
          { name: "value", descriptor: "Ljava/lang/String;" },
        ]),
      ],
    ]),
  );
  const maker = new TypeMaker(loader);

  const declared = maker.makeFieldType(
    declaredName,
    "value",
    "Ljava/lang/Object;",
  );
  const firstEvents = [...loader.events];
  assert.strictEqual(declared, ObjectType.TYPE_STRING);
  assert.strictEqual(
    maker.makeFieldType(declaredName, "value", "I"),
    declared,
  );
  assert.deepEqual(loader.events, firstEvents);

  const fallback = maker.makeFieldType("sample/Missing", "missing", "I");
  const fallbackEvents = [...loader.events];
  assert.strictEqual(fallback, PrimitiveType.TYPE_INT);
  assert.strictEqual(
    maker.makeFieldType("sample/Missing", "missing", "J"),
    fallback,
  );
  assert.deepEqual(loader.events, fallbackEvents);

  const nullOwnerLoader = new RecordingLoader();
  const nullOwnerMaker = new TypeMaker(nullOwnerLoader);
  const nullOwner = nullOwnerMaker.makeFieldType(
    null as unknown as string,
    "value",
    "I",
  );
  const nullOwnerEvents = [...nullOwnerLoader.events];
  assert.strictEqual(nullOwner, PrimitiveType.TYPE_INT);
  assert.strictEqual(
    nullOwnerMaker.makeFieldType(
      null as unknown as string,
      "value",
      "J",
    ),
    nullOwner,
  );
  assert.deepEqual(nullOwnerLoader.events, nullOwnerEvents);
  assert.deepEqual(nullOwnerEvents, ["canLoad:null"]);
});

test("TypeMaker searches the superclass before interfaces and caches inherited results", () => {
  const childName = "sample/Child";
  const loader = new RecordingLoader(
    new Map([[childName, classBytes(childName, "java/lang/Object")]]),
  );
  const maker = new TypeMaker(loader);
  const state = stateOf(maker);
  const superType = objectType("sample/Super");
  const firstInterface = objectType("sample/FirstInterface");
  const secondInterface = objectType("sample/SecondInterface");
  const superField = objectType("sample/SuperField");
  const firstField = objectType("sample/FirstField");
  const secondField = objectType("sample/SecondField");
  const interfaceTypes = new Types([firstInterface, secondInterface]);

  installMetadata(maker, childName, null, superType, interfaceTypes);
  state.internalTypeNameFieldNameToType.set("sample/Super:value", superField);
  state.internalTypeNameFieldNameToType.set(
    "sample/FirstInterface:value",
    firstField,
  );
  state.internalTypeNameFieldNameToType.set(
    "sample/SecondInterface:value",
    secondField,
  );

  assert.strictEqual(
    maker.makeFieldType(childName, "value", "Ljava/lang/Object;"),
    superField,
  );
  const firstEvents = [...loader.events];
  assert.strictEqual(
    state.internalTypeNameFieldNameToType.get(`${childName}:value`),
    superField,
  );
  assert.strictEqual(
    maker.makeFieldType(childName, "value", "Ljava/lang/String;"),
    superField,
  );
  assert.deepEqual(loader.events, firstEvents);
});

test("TypeMaker preserves singleton and ordered-list interface lookup", () => {
  const listChild = "sample/ListInterfaceChild";
  const scalarChild = "sample/ScalarInterfaceChild";
  const loader = new RecordingLoader(
    new Map([
      [listChild, classBytes(listChild, "java/lang/Object")],
      [scalarChild, classBytes(scalarChild, "java/lang/Object")],
    ]),
  );
  const maker = new TypeMaker(loader);
  const state = stateOf(maker);
  const firstInterface = objectType("sample/FirstInterface");
  const secondInterface = objectType("sample/SecondInterface");
  const firstField = objectType("sample/FirstField");
  const secondField = objectType("sample/SecondField");

  installMetadata(
    maker,
    listChild,
    null,
    null,
    new Types([firstInterface, secondInterface]),
  );
  installMetadata(maker, scalarChild, null, null, secondInterface);
  state.internalTypeNameFieldNameToType.set(
    "sample/FirstInterface:value",
    firstField,
  );
  state.internalTypeNameFieldNameToType.set(
    "sample/SecondInterface:value",
    secondField,
  );

  assert.strictEqual(
    maker.makeFieldType(listChild, "value", "Ljava/lang/Object;"),
    firstField,
  );
  assert.strictEqual(
    maker.makeFieldType(scalarChild, "value", "Ljava/lang/Object;"),
    secondField,
  );
});

test("TypeMaker binds inherited generic field types with Java singleton/list iterator behavior", () => {
  const children = [
    "sample/ScalarChild",
    "sample/ListChild",
    "sample/ShortChild",
  ];
  const loader = new RecordingLoader(
    new Map(
      children.map((name) => [name, classBytes(name, "java/lang/Object")]),
    ),
  );
  const maker = new TypeMaker(loader);
  const state = stateOf(maker);
  const first = objectType("sample/First");
  const second = objectType("sample/Second");
  const third = objectType("sample/Third");

  installMetadata(
    maker,
    "sample/ScalarParent",
    parametersOf("T"),
    null,
  );
  state.internalTypeNameFieldNameToType.set(
    "sample/ScalarParent:value",
    new GenericType("T"),
  );
  installMetadata(
    maker,
    "sample/ScalarChild",
    null,
    objectType("sample/ScalarParent", argumentsOf(first, second)),
  );

  installMetadata(
    maker,
    "sample/ListParent",
    parametersOf("A", "B"),
    null,
  );
  state.internalTypeNameFieldNameToType.set(
    "sample/ListParent:value",
    new GenericType("B"),
  );
  installMetadata(
    maker,
    "sample/ListChild",
    null,
    objectType("sample/ListParent", argumentsOf(first, second, third)),
  );

  installMetadata(
    maker,
    "sample/ShortParent",
    parametersOf("A", "B", "C"),
    null,
  );
  state.internalTypeNameFieldNameToType.set(
    "sample/ShortParent:value",
    new GenericType("C"),
  );
  installMetadata(
    maker,
    "sample/ShortChild",
    null,
    objectType("sample/ShortParent", argumentsOf(first, second)),
  );

  assert.strictEqual(
    maker.makeFieldType(
      "sample/ScalarChild",
      "value",
      "Ljava/lang/Object;",
    ),
    first,
  );
  assert.strictEqual(
    maker.makeFieldType("sample/ListChild", "value", "Ljava/lang/Object;"),
    second,
  );
  assert.equal(
    caught(() =>
      maker.makeFieldType(
        "sample/ShortChild",
        "value",
        "Ljava/lang/Object;",
      ),
    ),
    "NoSuchElementException",
  );
  assert.equal(
    state.internalTypeNameFieldNameToType.has("sample/ShortChild:value"),
    false,
  );
});
