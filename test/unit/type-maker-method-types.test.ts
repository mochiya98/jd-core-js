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
import { UnmodifiableTypes } from "../../src/org/jd/core/v1/model/javasyntax/type/UnmodifiableTypes.ts";
import {
  MethodTypes,
  TypeMaker,
  TypeTypes,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

interface MethodSpec {
  readonly name: string;
  readonly descriptor: string;
}

interface TypeMakerState {
  internalTypeNameMethodNameDescriptorToMethodTypes: Map<string, MethodTypes>;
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
  methods: readonly MethodSpec[] = [],
  superName = "java/lang/Object",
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
  const methodIndexes = methods.map((method) => ({
    nameIndex: utf8Index(method.name),
    descriptorIndex: utf8Index(method.descriptor),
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
    ...u2(0),
    ...u2(methodIndexes.length),
    ...methodIndexes.flatMap(({ nameIndex, descriptorIndex }) => [
      ...u2(0x0001),
      ...u2(nameIndex),
      ...u2(descriptorIndex),
      ...u2(0),
    ]),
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
): void {
  const value = new TypeTypes();
  value.thisType = objectType(internalName);
  value.typeParameters = typeParameters;
  value.superType = superType;
  value.interfaces = interfaces;
  stateOf(maker).internalTypeNameToTypeTypes.set(internalName, value);
}

function record(
  parameterTypes: BaseType | null,
  returnedType: Type,
  exceptionTypes: BaseType | null = null,
  typeParameters: BaseTypeParameter<TypeParameter> | null = null,
): MethodTypes {
  const value = new MethodTypes();
  value.typeParameters = typeParameters;
  value.parameterTypes = parameterTypes;
  value.returnedType = returnedType;
  value.exceptionTypes = exceptionTypes;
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

test("TypeMaker preserves descriptor-only parsing and owner/name/descriptor fallback caching", () => {
  const loader = new RecordingLoader();
  const maker = new TypeMaker(loader);

  assert.strictEqual(
    maker.makeMethodTypes("()V").returnedType,
    PrimitiveType.TYPE_VOID,
  );

  const first = maker.makeMethodTypes(
    "sample/Owner",
    "value",
    "()Ljava/lang/String;",
  );
  const firstEvents = [...loader.events];

  assert.strictEqual(first.returnedType, ObjectType.TYPE_STRING);
  assert.strictEqual(
    maker.makeMethodTypes(
      "sample/Owner",
      "value",
      "()Ljava/lang/String;",
    ),
    first,
  );
  assert.deepEqual(loader.events, firstEvents);

  const differentDescriptor = maker.makeMethodTypes(
    "sample/Owner",
    "value",
    "()J",
  );
  assert.notStrictEqual(differentDescriptor, first);
  assert.strictEqual(differentDescriptor.returnedType, PrimitiveType.TYPE_LONG);

  const differentName = maker.makeMethodTypes(
    "sample/Owner",
    "other",
    "()Ljava/lang/String;",
  );
  assert.strictEqual(differentName, first);

  const differentOwner = maker.makeMethodTypes(
    "sample/OtherOwner",
    "value",
    "()Ljava/lang/String;",
  );
  assert.strictEqual(differentOwner, first);

  const nullOwnerLoader = new RecordingLoader();
  const nullOwnerMaker = new TypeMaker(nullOwnerLoader);
  const nullOwner = nullOwnerMaker.makeMethodTypes(
    null as unknown as string,
    "value",
    "()D",
  );
  const nullOwnerEvents = [...nullOwnerLoader.events];
  assert.strictEqual(nullOwner.returnedType, PrimitiveType.TYPE_DOUBLE);
  assert.strictEqual(
    nullOwnerMaker.makeMethodTypes(
      null as unknown as string,
      "value",
      "()D",
    ),
    nullOwner,
  );
  assert.deepEqual(nullOwnerLoader.events, nullOwnerEvents);
});

test("TypeMaker loads declared method types once and mutates the cached returned type", () => {
  const owner = "sample/Declared";
  const descriptor = "(I)Ljava/lang/String;";
  const loader = new RecordingLoader(
    new Map([
      [owner, classBytes(owner, [{ name: "value", descriptor }])],
    ]),
  );
  const maker = new TypeMaker(loader);

  const declared = maker.makeMethodTypes(owner, "value", descriptor);
  const firstEvents = [...loader.events];

  assert.strictEqual(declared.parameterTypes?.getFirst(), PrimitiveType.TYPE_INT);
  assert.strictEqual(declared.returnedType, ObjectType.TYPE_STRING);
  assert.strictEqual(
    maker.makeMethodTypes(owner, "value", descriptor),
    declared,
  );
  assert.deepEqual(loader.events, firstEvents);

  maker.setMethodReturnedType(
    owner,
    "value",
    descriptor,
    ObjectType.TYPE_OBJECT,
  );
  assert.strictEqual(declared.returnedType, ObjectType.TYPE_OBJECT);
  assert.strictEqual(
    maker.makeMethodTypes(owner, "value", descriptor),
    declared,
  );
});

test("TypeMaker searches superclass before ordered interfaces and caches inherited records", () => {
  const descriptor = "()Ljava/lang/Object;";
  const child = "sample/Child";
  const listChild = "sample/ListInterfaceChild";
  const scalarChild = "sample/ScalarInterfaceChild";
  const loader = new RecordingLoader(
    new Map([
      [child, classBytes(child)],
      [listChild, classBytes(listChild)],
      [scalarChild, classBytes(scalarChild)],
    ]),
  );
  const maker = new TypeMaker(loader);
  const state = stateOf(maker);
  const superType = objectType("sample/Super");
  const firstInterface = objectType("sample/FirstInterface");
  const secondInterface = objectType("sample/SecondInterface");
  const superRecord = record(null, objectType("sample/SuperResult"));
  const firstRecord = record(null, objectType("sample/FirstResult"));
  const secondRecord = record(null, objectType("sample/SecondResult"));

  installMetadata(
    maker,
    child,
    null,
    superType,
    new Types([firstInterface, secondInterface]),
  );
  installMetadata(
    maker,
    listChild,
    null,
    null,
    new Types([firstInterface, secondInterface]),
  );
  installMetadata(maker, scalarChild, null, null, secondInterface);
  state.internalTypeNameMethodNameDescriptorToMethodTypes.set(
    `sample/Super:value${descriptor}`,
    superRecord,
  );
  state.internalTypeNameMethodNameDescriptorToMethodTypes.set(
    `sample/FirstInterface:value${descriptor}`,
    firstRecord,
  );
  state.internalTypeNameMethodNameDescriptorToMethodTypes.set(
    `sample/SecondInterface:value${descriptor}`,
    secondRecord,
  );

  const inherited = maker.makeMethodTypes(child, "value", descriptor);
  const inheritedEvents = [...loader.events];
  assert.strictEqual(inherited, superRecord);
  assert.strictEqual(
    state.internalTypeNameMethodNameDescriptorToMethodTypes.get(
      `${child}:value${descriptor}`,
    ),
    superRecord,
  );
  assert.strictEqual(
    maker.makeMethodTypes(child, "value", descriptor),
    inherited,
  );
  assert.deepEqual(loader.events, inheritedEvents);
  assert.strictEqual(
    maker.makeMethodTypes(listChild, "value", descriptor),
    firstRecord,
  );
  assert.strictEqual(
    maker.makeMethodTypes(scalarChild, "value", descriptor),
    secondRecord,
  );
});

test("TypeMaker binds parameterized owner methods into a fresh record with Java representations", () => {
  const child = "sample/Child";
  const parent = "sample/Parent";
  const descriptor = "(Ljava/lang/Object;Ljava/lang/Object;)Ljava/lang/Object;";
  const loader = new RecordingLoader(
    new Map([
      [child, classBytes(child)],
      ["sample/ScalarChild", classBytes("sample/ScalarChild")],
    ]),
  );
  const maker = new TypeMaker(loader);
  const state = stateOf(maker);
  const first = objectType("sample/First");
  const second = objectType("sample/Second");
  const exceptionTypes = new Types([
    objectType("sample/FirstException"),
    objectType("sample/SecondException"),
  ]);
  const parentParameters = new UnmodifiableTypes([
    new GenericType("A"),
    new GenericType("B"),
  ]);
  const parentRecord = record(
    parentParameters,
    new GenericType("B"),
    exceptionTypes,
    new TypeParameter("M"),
  );
  const scalarParentRecord = record(null, new GenericType("T"));

  installMetadata(maker, "sample/ScalarParent", parametersOf("T"), null);
  installMetadata(
    maker,
    "sample/ScalarChild",
    null,
    objectType("sample/ScalarParent", argumentsOf(first)),
  );
  state.internalTypeNameMethodNameDescriptorToMethodTypes.set(
    "sample/ScalarParent:value()Ljava/lang/Object;",
    scalarParentRecord,
  );
  const scalarBound = maker.makeMethodTypes(
    "sample/ScalarChild",
    "value",
    "()Ljava/lang/Object;",
  );
  assert.notStrictEqual(scalarBound, scalarParentRecord);
  assert.strictEqual(scalarBound.returnedType, first);

  installMetadata(maker, parent, parametersOf("A", "B"), null);
  installMetadata(
    maker,
    child,
    null,
    objectType(parent, argumentsOf(first, second)),
  );
  state.internalTypeNameMethodNameDescriptorToMethodTypes.set(
    `${parent}:value${descriptor}`,
    parentRecord,
  );

  const bound = maker.makeMethodTypes(child, "value", descriptor);

  assert.notStrictEqual(bound, parentRecord);
  assert.equal(bound.typeParameters, null);
  assert.ok(bound.parameterTypes instanceof UnmodifiableTypes);
  assert.notStrictEqual(bound.parameterTypes, parentParameters);
  assert.strictEqual(bound.parameterTypes.getList().get(0), first);
  assert.strictEqual(bound.parameterTypes.getList().get(1), second);
  assert.strictEqual(bound.returnedType, second);
  assert.strictEqual(bound.exceptionTypes, exceptionTypes);
  assert.strictEqual(parentRecord.returnedType instanceof GenericType, true);
  assert.strictEqual(
    state.internalTypeNameMethodNameDescriptorToMethodTypes.get(
      `${child}:value${descriptor}`,
    ),
    bound,
  );
  assert.strictEqual(maker.makeMethodTypes(child, "value", descriptor), bound);

  maker.setMethodReturnedType(child, "value", descriptor, first);
  assert.strictEqual(bound.returnedType, first);
  assert.ok(parentRecord.returnedType instanceof GenericType);
});

test("TypeMaker preserves iterator failure timing without caching a partially bound method record", () => {
  const child = "sample/ShortChild";
  const parent = "sample/ShortParent";
  const descriptor = "()Ljava/lang/Object;";
  const maker = new TypeMaker(
    new RecordingLoader(new Map([[child, classBytes(child)]])),
  );
  const state = stateOf(maker);
  const first = objectType("sample/First");
  const second = objectType("sample/Second");

  installMetadata(maker, parent, parametersOf("A", "B", "C"), null);
  installMetadata(
    maker,
    child,
    null,
    objectType(parent, argumentsOf(first, second)),
  );
  state.internalTypeNameMethodNameDescriptorToMethodTypes.set(
    `${parent}:value${descriptor}`,
    record(null, new GenericType("A")),
  );

  assert.equal(
    caught(() => maker.makeMethodTypes(child, "value", descriptor)),
    "NoSuchElementException",
  );
  assert.equal(
    state.internalTypeNameMethodNameDescriptorToMethodTypes.has(
      `${child}:value${descriptor}`,
    ),
    false,
  );
});
