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
import type { TypeVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeVisitor.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { TypeParameters } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameters.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import {
  TypeMaker,
  TypeTypes,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

interface MutableTypeMaker {
  internalTypeNameToTypeTypes: Map<string, TypeTypes | null>;
  superParameterizedObjectTypes: Map<bigint, ObjectType | null>;
}

const EMPTY_LOADER: Loader = {
  canLoad: () => false,
  load: () => null,
};

class MisdispatchObjectType extends ObjectType {
  public constructor() {
    super("sample/Misdispatch", "sample.Misdispatch", "Misdispatch");
  }

  public override acceptTypeVisitor(visitor: TypeVisitor): void {
    visitor.visitPrimitiveType(PrimitiveType.TYPE_INT);
  }
}

function objectType(
  internalName: string,
  typeArguments: BaseTypeArgument | null = null,
  dimension = 0,
): ObjectType {
  const name = internalName.slice(internalName.lastIndexOf("/") + 1);
  return new ObjectType(
    internalName,
    internalName.replaceAll("/", "."),
    name,
    typeArguments,
    dimension,
  );
}

function argumentsOf(...values: TypeArgument[]): BaseTypeArgument {
  return values.length === 1 ? (values[0] as TypeArgument) : new TypeArguments(values);
}

function parametersOf(
  ...identifiers: string[]
): BaseTypeParameter<TypeParameter> {
  const parameters = identifiers.map((identifier) => new TypeParameter(identifier));
  return parameters.length === 1
    ? (parameters[0] as TypeParameter)
    : new TypeParameters(parameters);
}

function interfacesOf(...values: Type[]): BaseType | null {
  if (values.length === 0) {
    return null;
  }
  return values.length === 1 ? (values[0] as Type) : new Types(values);
}

function installMetadata(
  maker: TypeMaker,
  internalName: string,
  typeParameters: BaseTypeParameter<TypeParameter> | null,
  superType: ObjectType | null,
  interfaces: BaseType | null = null,
): TypeTypes {
  const typeTypes = new TypeTypes();
  typeTypes.thisType = objectType(internalName);
  typeTypes.typeParameters = typeParameters;
  typeTypes.superType = superType;
  typeTypes.interfaces = interfaces;
  (maker as unknown as MutableTypeMaker).internalTypeNameToTypeTypes.set(
    internalName,
    typeTypes,
  );
  return typeTypes;
}

function argumentNames(type: ObjectType): string[] {
  const typeArguments = type.getTypeArguments();
  assert.ok(typeArguments !== null);
  return Array.from(
    typeArguments.isTypeArgumentList()
      ? typeArguments.getTypeArgumentList()
      : [typeArguments.getTypeArgumentFirst()],
    (argument) =>
      argument instanceof ObjectType
        ? argument.getInternalName()
        : argument.getType().getInternalName(),
  );
}

test("TypeMaker preserves public fast paths, dimension order, and null timing", () => {
  const maker = new TypeMaker(EMPTY_LOADER);
  const leaf = objectType("sample/Leaf");
  const leafArray = objectType("sample/Leaf", null, 1);
  const otherArray = objectType("sample/Other", null, 1);

  assert.equal(
    maker.searchSuperParameterizedType(ObjectType.TYPE_UNDEFINED_OBJECT, leaf),
    leaf,
  );
  assert.equal(
    maker.searchSuperParameterizedType(ObjectType.TYPE_OBJECT, leaf),
    leaf,
  );
  assert.equal(maker.searchSuperParameterizedType(leaf, leaf), leaf);
  assert.equal(maker.searchSuperParameterizedType(leafArray, leafArray), leafArray);
  assert.equal(maker.searchSuperParameterizedType(otherArray, leaf), null);
  assert.equal(
    maker.searchSuperParameterizedType(
      otherArray,
      null as unknown as ObjectType,
    ),
    null,
  );
  assert.equal(
    maker.searchSuperParameterizedType(
      ObjectType.TYPE_OBJECT,
      null as unknown as ObjectType,
    ),
    null,
  );
  assert.throws(
    () =>
      maker.searchSuperParameterizedType(
        null as unknown as ObjectType,
        leaf,
      ),
    { name: "NullPointerException" },
  );
  assert.throws(
    () =>
      maker.searchSuperParameterizedType(
        objectType("sample/Target"),
        null as unknown as ObjectType,
      ),
    { name: "NullPointerException" },
  );
});

test("TypeMaker binds multi-level and multi-argument superclass parameters", () => {
  const maker = new TypeMaker(EMPTY_LOADER);
  const stringType = objectType("java/lang/String");
  const integerType = objectType("java/lang/Integer");
  const target = objectType("sample/Target");

  installMetadata(
    maker,
    "sample/Mid",
    parametersOf("M", "N"),
    objectType(
      "sample/Target",
      argumentsOf(new GenericType("N"), new GenericType("M")),
    ),
  );
  installMetadata(
    maker,
    "sample/Leaf",
    parametersOf("L"),
    objectType(
      "sample/Mid",
      argumentsOf(stringType, new GenericType("L")),
    ),
  );

  const leaf = objectType("sample/Leaf", argumentsOf(integerType));
  const result = maker.searchSuperParameterizedType(target, leaf);

  assert.ok(result !== null);
  assert.equal(result.getInternalName(), "sample/Target");
  assert.deepEqual(argumentNames(result), ["java/lang/Integer", "java/lang/String"]);
  assert.equal(
    result.getTypeArguments()?.getTypeArgumentList().get(0),
    integerType,
  );
  assert.equal(
    result.getTypeArguments()?.getTypeArgumentList().get(1),
    stringType,
  );
  assert.equal(maker.searchSuperParameterizedType(target, leaf), result);
});

test("TypeMaker searches superclass before interfaces and interfaces in order", () => {
  const maker = new TypeMaker(EMPTY_LOADER);
  const target = objectType("sample/Target");
  const superValue = objectType("sample/SuperValue");
  const firstValue = objectType("sample/FirstValue");
  const secondValue = objectType("sample/SecondValue");

  installMetadata(maker, "sample/SuperPath", null, objectType("sample/Target", superValue));
  installMetadata(maker, "sample/FirstPath", null, objectType("sample/Target", firstValue));
  installMetadata(maker, "sample/SecondPath", null, objectType("sample/Target", secondValue));
  installMetadata(
    maker,
    "sample/SuperFirst",
    null,
    objectType("sample/SuperPath"),
    interfacesOf(objectType("sample/FirstPath"), objectType("sample/SecondPath")),
  );
  installMetadata(
    maker,
    "sample/InterfacesOnly",
    null,
    ObjectType.TYPE_OBJECT,
    interfacesOf(objectType("sample/FirstPath"), objectType("sample/SecondPath")),
  );

  const viaSuper = maker.searchSuperParameterizedType(
    target,
    objectType("sample/SuperFirst"),
  );
  const viaFirstInterface = maker.searchSuperParameterizedType(
    target,
    objectType("sample/InterfacesOnly"),
  );

  assert.ok(viaSuper !== null);
  assert.deepEqual(argumentNames(viaSuper), ["sample/SuperValue"]);
  assert.ok(viaFirstInterface !== null);
  assert.deepEqual(argumentNames(viaFirstInterface), ["sample/FirstValue"]);
});

test("TypeMaker caches both hits and misses by the Java long hash key", () => {
  const target = objectType("sample/Target");

  const hitFirstMaker = new TypeMaker(EMPTY_LOADER);
  installMetadata(hitFirstMaker, "Aa", null, objectType("sample/Target"));
  installMetadata(hitFirstMaker, "BB", null, ObjectType.TYPE_OBJECT);
  const hit = hitFirstMaker.searchSuperParameterizedType(target, objectType("Aa"));
  assert.ok(hit !== null);
  assert.equal(
    hitFirstMaker.searchSuperParameterizedType(target, objectType("BB")),
    hit,
  );

  const missFirstMaker = new TypeMaker(EMPTY_LOADER);
  installMetadata(missFirstMaker, "Aa", null, objectType("sample/Target"));
  const missMetadata = installMetadata(
    missFirstMaker,
    "BB",
    null,
    ObjectType.TYPE_OBJECT,
  );
  assert.equal(
    missFirstMaker.searchSuperParameterizedType(target, objectType("BB")),
    null,
  );
  missMetadata.superType = objectType("sample/Target");
  assert.equal(
    missFirstMaker.searchSuperParameterizedType(target, objectType("Aa")),
    null,
  );
  assert.ok(
    Array.from(
      (missFirstMaker as unknown as MutableTypeMaker)
        .superParameterizedObjectTypes.values(),
    ).includes(null),
  );
});

test("TypeMaker preserves singleton/list binding asymmetry and iterator failures", () => {
  const target = objectType("sample/Target");
  const first = objectType("sample/First");
  const second = objectType("sample/Second");

  const scalarParameterMaker = new TypeMaker(EMPTY_LOADER);
  installMetadata(
    scalarParameterMaker,
    "sample/ScalarParameter",
    parametersOf("T"),
    objectType("sample/Target", argumentsOf(new GenericType("T"))),
  );
  const scalarParameterResult = scalarParameterMaker.searchSuperParameterizedType(
    target,
    objectType("sample/ScalarParameter", argumentsOf(first, second)),
  );
  assert.ok(scalarParameterResult !== null);
  assert.deepEqual(argumentNames(scalarParameterResult), ["sample/First"]);

  const listParameterMaker = new TypeMaker(EMPTY_LOADER);
  installMetadata(
    listParameterMaker,
    "sample/ListParameters",
    parametersOf("A", "B"),
    objectType(
      "sample/Target",
      argumentsOf(new GenericType("A"), new GenericType("B")),
    ),
  );
  const oneElementList = new TypeArguments([first]);
  assert.throws(
    () =>
      listParameterMaker.searchSuperParameterizedType(
        target,
        objectType("sample/ListParameters", oneElementList),
      ),
    { name: "NoSuchElementException" },
  );
});

test("TypeMaker preserves the explicit ObjectType cast after binding", () => {
  const maker = new TypeMaker(EMPTY_LOADER);
  const malformed = installMetadata(
    maker,
    "sample/Malformed",
    null,
    objectType("sample/Unused"),
  );
  malformed.superType = new MisdispatchObjectType();

  assert.throws(
    () =>
      maker.searchSuperParameterizedType(
        objectType("sample/Target"),
        objectType("sample/Malformed"),
      ),
    { name: "ClassCastException" },
  );
});
