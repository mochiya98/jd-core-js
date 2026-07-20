import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeArgument.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { TypeParameters } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameters.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardSuperTypeArgument.ts";
import {
  TypeMaker,
  TypeTypes,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

interface MutableTypeMaker {
  internalTypeNameToTypeTypes: Map<string, TypeTypes | null>;
}

const EMPTY_LOADER: Loader = {
  canLoad: () => false,
  load: () => null,
};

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
): void {
  const value = new TypeTypes();
  value.thisType = objectType(internalName);
  value.typeParameters = typeParameters;
  value.superType = superType;
  value.interfaces = interfaces;
  (maker as unknown as MutableTypeMaker).internalTypeNameToTypeTypes.set(
    internalName,
    value,
  );
}

function installTypeMakerTestHierarchy(maker: TypeMaker): {
  readonly abstractUntypedIteratorDecorator: ObjectType;
  readonly arrayList: ObjectType;
  readonly comparator: ObjectType;
  readonly integer: ObjectType;
  readonly iterator: ObjectType;
  readonly list: ObjectType;
  readonly number: ObjectType;
  readonly numberComparator: ObjectType;
  readonly outerClass: ObjectType;
  readonly primitiveIterator: ObjectType;
  readonly safeNumberComparator: ObjectType;
  readonly simpleClass: ObjectType;
} {
  const object = ObjectType.TYPE_OBJECT;
  const abstractUntypedIteratorDecorator = objectType(
    "org/apache/commons/collections4/iterators/AbstractUntypedIteratorDecorator",
  );
  const arrayList = objectType("java/util/ArrayList");
  const comparator = objectType("java/util/Comparator");
  const integer = objectType("java/lang/Integer");
  const iterator = objectType("java/util/Iterator");
  const list = objectType("java/util/List");
  const number = objectType("java/lang/Number");
  const numberComparator = objectType(
    "org/jd/core/test/OuterClass$NumberComparator",
  );
  const outerClass = objectType("org/jd/core/test/OuterClass");
  const primitiveIterator = objectType("java/util/PrimitiveIterator");
  const safeNumberComparator = objectType(
    "org/jd/core/test/OuterClass$SafeNumberComparator",
  );
  const simpleClass = objectType("org/jd/core/test/SimpleClass");

  installMetadata(maker, "java/util/List", parametersOf("E"), object);
  installMetadata(
    maker,
    "java/util/ArrayList",
    parametersOf("E"),
    object,
    interfacesOf(
      objectType("java/util/List", argumentsOf(new GenericType("E"))),
    ),
  );
  installMetadata(maker, "java/util/Iterator", parametersOf("E"), object);
  installMetadata(
    maker,
    "java/util/PrimitiveIterator",
    parametersOf("T", "T_CONS"),
    object,
    interfacesOf(
      objectType("java/util/Iterator", argumentsOf(new GenericType("T"))),
    ),
  );
  installMetadata(
    maker,
    "org/apache/commons/collections4/iterators/AbstractUntypedIteratorDecorator",
    parametersOf("O", "E"),
    object,
    interfacesOf(
      objectType("java/util/Iterator", argumentsOf(new GenericType("E"))),
    ),
  );
  installMetadata(maker, "java/util/Comparator", parametersOf("T"), object);
  installMetadata(
    maker,
    "org/jd/core/test/OuterClass$NumberComparator",
    null,
    object,
    interfacesOf(objectType("java/util/Comparator", argumentsOf(number))),
  );
  installMetadata(
    maker,
    "org/jd/core/test/OuterClass$SafeNumberComparator",
    null,
    numberComparator,
  );
  installMetadata(maker, "org/jd/core/test/OuterClass", null, object);
  installMetadata(maker, "org/jd/core/test/SimpleClass", null, object);

  return {
    abstractUntypedIteratorDecorator,
    arrayList,
    comparator,
    integer,
    iterator,
    list,
    number,
    numberComparator,
    outerClass,
    primitiveIterator,
    safeNumberComparator,
    simpleClass,
  };
}

test("TypeMaker preserves isAssignable fast-path order and null timing", () => {
  const maker = new TypeMaker(EMPTY_LOADER);
  const leaf = objectType("sample/Leaf");
  const leafArray = objectType("sample/Leaf", null, 1);
  const otherArray = objectType("sample/Other", null, 1);

  assert.equal(
    maker.isAssignable(
      null as unknown as Map<string, BaseType>,
      null as unknown as ObjectType,
      ObjectType.TYPE_UNDEFINED_OBJECT,
    ),
    true,
  );
  assert.equal(
    maker.isAssignable(
      null as unknown as Map<string, BaseType>,
      ObjectType.TYPE_UNDEFINED_OBJECT,
      null as unknown as ObjectType,
    ),
    true,
  );
  assert.equal(
    maker.isAssignable(
      null as unknown as Map<string, BaseType>,
      ObjectType.TYPE_OBJECT,
      null as unknown as ObjectType,
    ),
    true,
  );
  assert.equal(
    maker.isAssignable(new Map(), leafArray, leafArray),
    true,
  );
  assert.equal(
    maker.isAssignable(
      new Map(),
      otherArray,
      null as unknown as ObjectType,
    ),
    false,
  );
  assert.throws(
    () =>
      maker.isAssignable(
        new Map(),
        null as unknown as ObjectType,
        leaf,
      ),
    { name: "NullPointerException" },
  );
  assert.throws(
    () =>
      maker.isAssignable(
        new Map(),
        leaf,
        null as unknown as ObjectType,
      ),
    { name: "NullPointerException" },
  );
  assert.throws(
    () =>
      maker.isAssignable(
        new Map(),
        new ObjectType(
          null as unknown as string,
          null,
          "Broken",
        ),
        leaf,
      ),
    { name: "NullPointerException" },
  );
});

test("TypeMaker translates every raw assignability assertion in TypeMakerTest", () => {
  const maker = new TypeMaker(EMPTY_LOADER);
  const types = installTypeMakerTestHierarchy(maker);
  const bounds = new Map<string, BaseType>();

  assert.equal(maker.isAssignable(bounds, types.list, types.arrayList), true);
  assert.equal(
    maker.isAssignable(bounds, ObjectType.TYPE_CLASS, ObjectType.TYPE_OBJECT),
    false,
  );
  assert.equal(
    maker.isAssignable(
      bounds,
      ObjectType.TYPE_OBJECT,
      types.safeNumberComparator,
    ),
    true,
  );
  assert.equal(
    maker.isAssignable(
      bounds,
      types.comparator,
      types.safeNumberComparator,
    ),
    true,
  );
  assert.equal(
    maker.isAssignable(
      bounds,
      types.numberComparator,
      types.safeNumberComparator,
    ),
    true,
  );
  assert.equal(
    maker.isAssignable(bounds, types.outerClass, types.simpleClass),
    false,
  );

  assert.equal(maker.isAssignable(bounds, types.list, types.list), true);
  assert.equal(maker.isAssignable(bounds, types.list, types.list), true);
  assert.equal(maker.isAssignable(bounds, types.list, types.arrayList), true);
  assert.equal(maker.isAssignable(bounds, types.arrayList, types.list), false);
});

test("TypeMaker translates parameterized and wildcard assertions in TypeMakerTest", () => {
  const maker = new TypeMaker(EMPTY_LOADER);
  const types = installTypeMakerTestHierarchy(maker);
  const bounds = new Map<string, BaseType>();
  const listNumber = types.list.createType(types.number);
  const arrayListNumber = types.arrayList.createType(types.number);
  const listInteger = types.list.createType(types.integer);
  const arrayListInteger = types.arrayList.createType(types.integer);
  const listExtendsNumber = types.list.createType(
    new WildcardExtendsTypeArgument(types.number),
  );
  const listSuperNumber = types.list.createType(
    new WildcardSuperTypeArgument(types.number),
  );

  assert.equal(maker.isAssignable(bounds, listNumber, arrayListNumber), true);
  assert.equal(maker.isAssignable(bounds, arrayListNumber, listNumber), false);
  assert.equal(maker.isAssignable(bounds, listNumber, listInteger), false);
  assert.equal(maker.isAssignable(bounds, listInteger, listNumber), false);
  assert.equal(maker.isAssignable(bounds, listNumber, listExtendsNumber), false);
  assert.equal(maker.isAssignable(bounds, listExtendsNumber, listNumber), true);
  assert.equal(maker.isAssignable(bounds, listNumber, listSuperNumber), false);
  assert.equal(maker.isAssignable(bounds, listSuperNumber, listNumber), true);
  assert.equal(maker.isAssignable(bounds, listNumber, arrayListInteger), false);
  assert.equal(maker.isAssignable(bounds, arrayListInteger, listNumber), false);

  const primitiveArguments = new TypeArguments();
  primitiveArguments.add(types.number);
  primitiveArguments.add(types.list);
  assert.equal(
    maker.isAssignable(
      bounds,
      types.iterator.createType(types.number),
      types.primitiveIterator.createType(primitiveArguments),
    ),
    true,
  );

  const decoratorArguments = new TypeArguments();
  decoratorArguments.add(types.list);
  decoratorArguments.add(types.number);
  assert.equal(
    maker.isAssignable(
      bounds,
      types.iterator.createType(types.number),
      types.abstractUntypedIteratorDecorator.createType(decoratorArguments),
    ),
    true,
  );
});

test("TypeMaker accepts raw generic sides and delegates generic bounds in the Java direction", () => {
  const maker = new TypeMaker(EMPTY_LOADER);
  const types = installTypeMakerTestHierarchy(maker);
  const listNumber = types.list.createType(types.number);
  const listGeneric = types.list.createType(new GenericType("T"));

  assert.equal(maker.isAssignable(new Map(), types.list, listNumber), true);
  assert.equal(maker.isAssignable(new Map(), listNumber, types.list), true);
  assert.equal(
    maker.isAssignable(
      new Map<string, BaseType>([["T", types.number]]),
      listNumber,
      listGeneric,
    ),
    true,
  );
  assert.equal(
    maker.isAssignable(new Map(), listNumber, listGeneric),
    false,
  );
});
