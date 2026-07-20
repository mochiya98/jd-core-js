import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeArgument.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { TypeArgumentVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgumentVisitor.ts";
import type { TypeVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeVisitor.ts";
import { WildcardTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardTypeArgument.ts";

function javaStringHashCode(value: string): number {
  let result = 0;

  for (let index = 0; index < value.length; index++) {
    result = (Math.imul(31, result) + value.charCodeAt(index)) | 0;
  }

  return result;
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class DerivedPrimitiveType extends PrimitiveType {
  public constructor(source: PrimitiveType) {
    super(source);
  }
}

class DerivedObjectType extends ObjectType {}
class DerivedGenericType extends GenericType {}

test("PrimitiveType preserves constants, flags, descriptors, defaults, and array creation", () => {
  const descriptors = new Map<string, PrimitiveType>([
    ["B", PrimitiveType.TYPE_BYTE],
    ["C", PrimitiveType.TYPE_CHAR],
    ["D", PrimitiveType.TYPE_DOUBLE],
    ["F", PrimitiveType.TYPE_FLOAT],
    ["I", PrimitiveType.TYPE_INT],
    ["J", PrimitiveType.TYPE_LONG],
    ["S", PrimitiveType.TYPE_SHORT],
    ["V", PrimitiveType.TYPE_VOID],
    ["Z", PrimitiveType.TYPE_BOOLEAN],
  ]);

  for (const [descriptor, primitiveType] of descriptors) {
    assert.equal(PrimitiveType.getPrimitiveType(descriptor), primitiveType);
    assert.equal(
      primitiveType.getDescriptor(),
      descriptor === "V" ? "I" : descriptor,
    );
    assert.equal(primitiveType.getDimension(), 0);
    assert.equal(primitiveType.createType(0), primitiveType);
    assert.equal(primitiveType.getFirst(), primitiveType);
    assert.equal(primitiveType.getLast(), primitiveType);
    assert.equal(primitiveType.size(), 1);
    assert.equal(primitiveType.isList(), false);
    assert.equal(primitiveType.isPrimitiveType(), true);
    assert.equal(primitiveType.isPrimitiveTypeArgument(), true);
    assert.equal(primitiveType.getInternalName(), "");
    assert.equal(primitiveType.getOuterType(), ObjectType.TYPE_UNDEFINED_OBJECT);
    assert.equal(primitiveType.getType(), ObjectType.TYPE_UNDEFINED_OBJECT);
    assert.equal(primitiveType.getTypeArgumentFirst(), primitiveType);
    assertJavaError(
      () => primitiveType.getTypeArgumentList(),
      "ClassCastException",
    );
    assert.equal(primitiveType.typeArgumentSize(), 1);
  }

  assert.equal(PrimitiveType.getPrimitiveType("E"), null);
  assertJavaError(
    () => PrimitiveType.getPrimitiveType("A"),
    "ArrayIndexOutOfBoundsException",
  );
  const primitiveCases: ReadonlyArray<
    readonly [PrimitiveType, string, number, number, number, number]
  > = [
    [PrimitiveType.TYPE_BOOLEAN, "boolean", 1, 1, 1, 1],
    [PrimitiveType.TYPE_BYTE, "byte", 16, 16, 112, 16],
    [PrimitiveType.TYPE_CHAR, "char", 2, 2, 66, 2],
    [PrimitiveType.TYPE_DOUBLE, "double", 8, 8, 8, 8],
    [PrimitiveType.TYPE_FLOAT, "float", 4, 4, 4, 4],
    [PrimitiveType.TYPE_INT, "int", 64, 114, 64, 64],
    [PrimitiveType.TYPE_LONG, "long", 128, 128, 128, 128],
    [PrimitiveType.TYPE_SHORT, "short", 32, 48, 96, 32],
    [PrimitiveType.TYPE_VOID, "void", 256, 256, 256, 256],
    [PrimitiveType.MAYBE_CHAR_TYPE, "maybe_char", 66, 66, 66, 64],
    [PrimitiveType.MAYBE_SHORT_TYPE, "maybe_short", 98, 98, 98, 64],
    [PrimitiveType.MAYBE_BYTE_TYPE, "maybe_byte", 114, 114, 114, 64],
    [PrimitiveType.MAYBE_BOOLEAN_TYPE, "maybe_boolean", 115, 115, 115, 1],
    [PrimitiveType.MAYBE_NEGATIVE_BYTE_TYPE, "maybe_negative_byte", 112, 112, 112, 64],
    [PrimitiveType.MAYBE_NEGATIVE_SHORT_TYPE, "maybe_negative_short", 96, 96, 96, 64],
    [PrimitiveType.MAYBE_INT_TYPE, "maybe_int", 64, 64, 64, 64],
    [PrimitiveType.MAYBE_NEGATIVE_BOOLEAN_TYPE, "maybe_negative_boolean", 113, 113, 113, 1],
  ];

  for (const [
    primitiveType,
    name,
    flags,
    leftFlags,
    rightFlags,
    javaFlags,
  ] of primitiveCases) {
    assert.equal(primitiveType.getName(), name);
    assert.equal(primitiveType.getFlags(), flags);
    assert.equal(primitiveType.getLeftFlags(), leftFlags);
    assert.equal(primitiveType.getRightFlags(), rightFlags);
    assert.equal(primitiveType.getJavaPrimitiveFlags(), javaFlags);
  }

  assert.equal(PrimitiveType.TYPE_INT.getFlags(), PrimitiveType.FLAG_INT);
  assert.equal(
    PrimitiveType.TYPE_INT.getLeftFlags(),
    PrimitiveType.FLAG_INT |
      PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT,
  );
  assert.equal(PrimitiveType.TYPE_INT.getRightFlags(), PrimitiveType.FLAG_INT);
  assert.equal(
    PrimitiveType.MAYBE_BOOLEAN_TYPE.getJavaPrimitiveFlags(),
    PrimitiveType.FLAG_BOOLEAN,
  );
  assert.equal(
    PrimitiveType.MAYBE_BYTE_TYPE.getJavaPrimitiveFlags(),
    PrimitiveType.FLAG_INT,
  );
  assert.equal(PrimitiveType.MAYBE_BYTE_TYPE.getDescriptor(), "B");
  assert.equal(PrimitiveType.MAYBE_NEGATIVE_BOOLEAN_TYPE.getDescriptor(), "Z");
  assert.equal(
    PrimitiveType.TYPE_INT.toString(),
    "PrimitiveType{primitive=int}",
  );

  const arrayType = PrimitiveType.TYPE_INT.createType(2);
  assert.ok(arrayType instanceof ObjectType);
  assert.equal(arrayType.getInternalName(), "I");
  assert.equal(arrayType.getQualifiedName(), "int");
  assert.equal(arrayType.getName(), "int");
  assert.equal(arrayType.getDescriptor(), "[[I");
  assert.equal(arrayType.getDimension(), 2);
  assert.equal(arrayType.createType(0), PrimitiveType.TYPE_INT);
  assertJavaError(
    () => PrimitiveType.TYPE_INT.createType(-1),
    "NegativeArraySizeException",
  );

  const iterator = PrimitiveType.TYPE_INT.iterator();
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), PrimitiveType.TYPE_INT);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");
  assertJavaError(() => iterator.remove(), "UnsupportedOperationException");
  assertJavaError(
    () => PrimitiveType.TYPE_INT.getList(),
    "UnsupportedOperationException",
  );
  assert.deepEqual([...PrimitiveType.TYPE_INT], [PrimitiveType.TYPE_INT]);
});

test("PrimitiveType equality and hashCode use Java exact-class and signed-int rules", () => {
  const derived1 = new DerivedPrimitiveType(PrimitiveType.TYPE_INT);
  const derived2 = new DerivedPrimitiveType(PrimitiveType.TYPE_INT);

  assert.equal(PrimitiveType.TYPE_INT.equals(PrimitiveType.TYPE_INT), true);
  assert.equal(PrimitiveType.TYPE_INT.equals(PrimitiveType.TYPE_LONG), false);
  assert.equal(PrimitiveType.TYPE_INT.equals(derived1), false);
  assert.equal(derived1.equals(PrimitiveType.TYPE_INT), false);
  assert.equal(derived1.equals(derived2), true);
  assert.equal(
    PrimitiveType.TYPE_INT.hashCode(),
    (750039781 + PrimitiveType.FLAG_INT) | 0,
  );
  assert.equal(
    PrimitiveType.TYPE_INT.isTypeArgumentAssignableFrom(
      new Map(),
      PrimitiveType.TYPE_INT,
    ),
    true,
  );
  assert.equal(
    PrimitiveType.TYPE_INT.isTypeArgumentAssignableFrom(
      new Map(),
      PrimitiveType.TYPE_LONG,
    ),
    false,
  );
});

test("ObjectType preserves constructor families, constants, copies, dimensions, and exact text", () => {
  const wildcard = WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT;
  const objectType = new ObjectType(
    "example/Thing",
    "example.Thing",
    "Thing",
    wildcard,
    2,
  );
  const copy = new ObjectType(objectType);

  assert.equal(objectType.getInternalName(), "example/Thing");
  assert.equal(objectType.getQualifiedName(), "example.Thing");
  assert.equal(objectType.getName(), "Thing");
  assert.equal(objectType.getTypeArguments(), wildcard);
  assert.equal(objectType.getDimension(), 2);
  assert.equal(objectType.getDescriptor(), "[[Lexample/Thing;");
  assert.equal(copy === objectType, false);
  assert.equal(copy.equals(objectType), true);
  assert.equal(copy.getTypeArguments(), wildcard);
  assert.equal(objectType.createType(2), objectType);
  assert.equal(objectType.createType(wildcard), objectType);

  const changedDimension = objectType.createType(1);
  assert.ok(changedDimension instanceof ObjectType);
  assert.equal(changedDimension === objectType, false);
  assert.equal(changedDimension.getDescriptor(), "[Lexample/Thing;");
  assert.equal(changedDimension.getTypeArguments(), wildcard);

  const removedArguments = objectType.createType(null);
  assert.equal(removedArguments.getTypeArguments(), null);
  assert.equal(removedArguments.getDimension(), 2);
  assert.equal(
    objectType.toString(),
    "ObjectType{example/Thing<Wildcard{?}>, dimension=2}",
  );

  const objectConstants: ReadonlyArray<
    readonly [ObjectType, string, string, string]
  > = [
    [ObjectType.TYPE_BOOLEAN, "java/lang/Boolean", "java.lang.Boolean", "Boolean"],
    [ObjectType.TYPE_BYTE, "java/lang/Byte", "java.lang.Byte", "Byte"],
    [ObjectType.TYPE_CHARACTER, "java/lang/Character", "java.lang.Character", "Character"],
    [ObjectType.TYPE_CLASS, "java/lang/Class", "java.lang.Class", "Class"],
    [ObjectType.TYPE_DOUBLE, "java/lang/Double", "java.lang.Double", "Double"],
    [ObjectType.TYPE_EXCEPTION, "java/lang/Exception", "java.lang.Exception", "Exception"],
    [ObjectType.TYPE_FLOAT, "java/lang/Float", "java.lang.Float", "Float"],
    [ObjectType.TYPE_INTEGER, "java/lang/Integer", "java.lang.Integer", "Integer"],
    [ObjectType.TYPE_ITERABLE, "java/lang/Iterable", "java.lang.Iterable", "Iterable"],
    [ObjectType.TYPE_LONG, "java/lang/Long", "java.lang.Long", "Long"],
    [ObjectType.TYPE_MATH, "java/lang/Math", "java.lang.Math", "Math"],
    [ObjectType.TYPE_OBJECT, "java/lang/Object", "java.lang.Object", "Object"],
    [ObjectType.TYPE_RUNTIME_EXCEPTION, "java/lang/RuntimeException", "java.lang.RuntimeException", "RuntimeException"],
    [ObjectType.TYPE_SHORT, "java/lang/Short", "java.lang.Short", "Short"],
    [ObjectType.TYPE_STRING, "java/lang/String", "java.lang.String", "String"],
    [ObjectType.TYPE_STRING_BUFFER, "java/lang/StringBuffer", "java.lang.StringBuffer", "StringBuffer"],
    [ObjectType.TYPE_STRING_BUILDER, "java/lang/StringBuilder", "java.lang.StringBuilder", "StringBuilder"],
    [ObjectType.TYPE_SYSTEM, "java/lang/System", "java.lang.System", "System"],
    [ObjectType.TYPE_THREAD, "java/lang/Thread", "java.lang.Thread", "Thread"],
    [ObjectType.TYPE_THROWABLE, "java/lang/Throwable", "java.lang.Throwable", "Throwable"],
  ];

  for (const [constant, internalName, qualifiedName, name] of objectConstants) {
    assert.equal(constant.getInternalName(), internalName);
    assert.equal(constant.getQualifiedName(), qualifiedName);
    assert.equal(constant.getName(), name);
    assert.equal(constant.getDescriptor(), `L${internalName};`);
    assert.equal(constant.getTypeArguments(), null);
    assert.equal(constant.getDimension(), 0);
  }

  const primitiveConstants: ReadonlyArray<
    readonly [ObjectType, string, string]
  > = [
    [ObjectType.TYPE_PRIMITIVE_BOOLEAN, "Z", "boolean"],
    [ObjectType.TYPE_PRIMITIVE_BYTE, "B", "byte"],
    [ObjectType.TYPE_PRIMITIVE_CHAR, "C", "char"],
    [ObjectType.TYPE_PRIMITIVE_DOUBLE, "D", "double"],
    [ObjectType.TYPE_PRIMITIVE_FLOAT, "F", "float"],
    [ObjectType.TYPE_PRIMITIVE_INT, "I", "int"],
    [ObjectType.TYPE_PRIMITIVE_LONG, "J", "long"],
    [ObjectType.TYPE_PRIMITIVE_SHORT, "S", "short"],
    [ObjectType.TYPE_PRIMITIVE_VOID, "V", "void"],
  ];

  for (const [constant, descriptor, name] of primitiveConstants) {
    assert.equal(constant.getInternalName(), descriptor);
    assert.equal(constant.getQualifiedName(), name);
    assert.equal(constant.getName(), name);
    assert.equal(constant.getDescriptor(), descriptor);
    assert.equal(constant.getDimension(), 0);
  }

  const dimensionOnly = new ObjectType(
    "example/Dimension",
    "example.Dimension",
    "Dimension",
    1,
  );
  const argumentsOnly = new ObjectType(
    "example/Arguments",
    "example.Arguments",
    "Arguments",
    wildcard,
  );
  assert.equal(dimensionOnly.getDimension(), 1);
  assert.equal(dimensionOnly.getTypeArguments(), null);
  assert.equal(argumentsOnly.getDimension(), 0);
  assert.equal(argumentsOnly.getTypeArguments(), wildcard);

  assert.equal(ObjectType.TYPE_STRING.getDescriptor(), "Ljava/lang/String;");
  assert.equal(ObjectType.TYPE_PRIMITIVE_INT.getDescriptor(), "I");
  assert.equal(ObjectType.TYPE_PRIMITIVE_INT.getName(), "int");
  assert.equal(
    ObjectType.TYPE_PRIMITIVE_INT.createType(1).getDescriptor(),
    "[I",
  );
  assert.equal(
    ObjectType.TYPE_PRIMITIVE_INT.createType(0),
    ObjectType.TYPE_PRIMITIVE_INT,
  );
  assert.equal(
    ObjectType.TYPE_PRIMITIVE_INT.createType(1).createType(0),
    PrimitiveType.TYPE_INT,
  );
  assertJavaError(
    () => ObjectType.TYPE_STRING.createType(-1),
    "NegativeArraySizeException",
  );
  assert.equal(ObjectType.TYPE_UNDEFINED_OBJECT.toString(), "UndefinedObjectType");
  assert.equal(
    ObjectType.TYPE_UNDEFINED_OBJECT.constructor === ObjectType,
    false,
  );
  assert.equal(
    ObjectType.TYPE_UNDEFINED_OBJECT.equals(ObjectType.TYPE_OBJECT),
    false,
  );
  assert.equal(
    ObjectType.TYPE_UNDEFINED_OBJECT.rawEquals(ObjectType.TYPE_OBJECT),
    false,
  );
});

test("ObjectType equality, raw equality, and hashCode preserve exact runtime classes", () => {
  const wildcard = WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT;
  const plain1 = new ObjectType("example/T", "example.T", "T");
  const plain2 = new ObjectType("example/T", "other.Qualified", "OtherName");
  const parameterized = plain1.createType(wildcard);
  const derived1 = new DerivedObjectType("example/T", "example.T", "T");
  const derived2 = new DerivedObjectType("example/T", "example.T", "T");

  assert.equal(plain1.equals(plain2), true);
  assert.equal(plain1.rawEquals(parameterized), true);
  assert.equal(plain1.equals(parameterized), false);
  assert.equal(plain1.equals(derived1), false);
  assert.equal(derived1.equals(plain1), false);
  assert.equal(derived1.equals(derived2), true);
  assert.equal(
    ObjectType.TYPE_CLASS.equals(ObjectType.TYPE_CLASS_WILDCARD),
    true,
  );
  assert.equal(
    ObjectType.TYPE_CLASS_WILDCARD.equals(ObjectType.TYPE_CLASS),
    true,
  );
  assert.equal(
    ObjectType.TYPE_CLASS_WILDCARD.getTypeArguments(),
    WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
  );

  let expectedHash = (735485092 + javaStringHashCode("example/T")) | 0;
  expectedHash = Math.imul(31, expectedHash) | 0;
  expectedHash = Math.imul(31, expectedHash) | 0;
  assert.equal(plain1.hashCode(), expectedHash);
  assert.equal(parameterized.hashCode(), parameterized.hashCode());
});

test("InnerObjectType preserves outer identity, overloads, equality, hash, and dispatch state", () => {
  const outer = new ObjectType("example/Outer", "example.Outer", "Outer");
  const typeArgument = new ObjectType("example/Arg", "example.Arg", "Arg");
  const inner = new InnerObjectType(
    "example/Outer$Inner",
    "example.Outer.Inner",
    "Inner",
    typeArgument,
    1,
    outer,
  );
  const copy = new InnerObjectType(inner);
  const dimensionOnly = new InnerObjectType(
    "example/Outer$Dimension",
    "example.Outer.Dimension",
    "Dimension",
    2,
    outer,
  );
  const argumentsOnly = new InnerObjectType(
    "example/Outer$Arguments",
    "example.Outer.Arguments",
    "Arguments",
    typeArgument,
    outer,
  );

  assert.equal(dimensionOnly.getDimension(), 2);
  assert.equal(dimensionOnly.getTypeArguments(), null);
  assert.equal(argumentsOnly.getDimension(), 0);
  assert.equal(argumentsOnly.getTypeArguments(), typeArgument);
  assert.equal(inner.getOuterType(), outer);
  assert.equal(inner.getTypeArguments(), typeArgument);
  assert.equal(inner.getDescriptor(), "[Lexample/Outer$Inner;");
  assert.equal(inner.isObjectType(), true);
  assert.equal(inner.isInnerObjectType(), true);
  assert.equal(inner.isObjectTypeArgument(), true);
  assert.equal(inner.isInnerObjectTypeArgument(), true);
  assert.equal(copy.getOuterType(), outer);
  assert.equal(copy.equals(inner), true);
  assert.equal(copy.hashCode(), inner.hashCode());

  assert.notEqual(inner.createType(1), inner);
  assert.notEqual(inner.createType(typeArgument), inner);

  const changedDimension = inner.createType(2);
  assert.ok(changedDimension instanceof InnerObjectType);
  assert.equal(changedDimension.getOuterType(), outer);
  assert.equal(changedDimension.getTypeArguments(), typeArgument);
  assert.equal(changedDimension.getDescriptor(), "[[Lexample/Outer$Inner;");

  const changedArguments = inner.createType(ObjectType.TYPE_STRING);
  assert.ok(changedArguments instanceof InnerObjectType);
  assert.equal(changedArguments.getOuterType(), outer);
  assert.equal(changedArguments.getTypeArguments(), ObjectType.TYPE_STRING);
  assert.equal(changedArguments.getDimension(), 1);
  assert.equal(
    new InnerObjectType(
      "example/Outer$Inner",
      "example.Outer.Inner",
      "Inner",
      outer,
    ).toString(),
    "InnerObjectType{ObjectType{example/Outer}.Lexample/Outer$Inner;}",
  );
  assert.equal(
    inner.toString(),
    "InnerObjectType{ObjectType{example/Outer}.[Lexample/Outer$Inner;<ObjectType{example/Arg}>}",
  );

  const equalOuter = new ObjectType("example/Outer", "x", "X");
  const equalByValue = new InnerObjectType(
    "example/Outer$Inner",
    "different",
    "Different",
    typeArgument,
    1,
    equalOuter,
  );
  assert.equal(inner.equals(equalByValue), true);
});

test("GenericType and WildcardTypeArgument preserve identity, dimensions, defaults, and exact-class checks", () => {
  const generic = new GenericType("T");
  const arrayGeneric = generic.createType(2);
  const derived1 = new DerivedGenericType("T", 2);
  const derived2 = new DerivedGenericType("T", 2);
  const wildcard = WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT;

  assert.equal(generic.getName(), "T");
  assert.equal(generic.getDescriptor(), "T");
  assert.equal(generic.getDimension(), 0);
  assert.equal(generic.createType(0), generic);
  assert.ok(arrayGeneric instanceof GenericType);
  assert.equal(arrayGeneric.getDimension(), 2);
  assert.equal(arrayGeneric.toString(), "GenericType{T, dimension=2}");
  assert.equal(generic.isGenericType(), true);
  assert.equal(generic.isGenericTypeArgument(), true);
  assert.equal(generic.equals(new GenericType("T")), true);
  assert.equal(arrayGeneric.equals(derived1), false);
  assert.equal(derived1.equals(derived2), true);

  let expectedHash = (991890290 + javaStringHashCode("T")) | 0;
  expectedHash = (Math.imul(31, expectedHash) + 2) | 0;
  assert.equal(arrayGeneric.hashCode(), expectedHash);
  assert.equal(
    generic.isTypeArgumentAssignableFrom(new Map(), new GenericType("T")),
    true,
  );
  assert.equal(
    generic.isTypeArgumentAssignableFrom(new Map(), new GenericType("U")),
    false,
  );

  assert.equal(wildcard.toString(), "Wildcard{?}");
  assert.equal(wildcard.isWildcardTypeArgument(), true);
  assert.equal(wildcard.getType(), ObjectType.TYPE_UNDEFINED_OBJECT);
  assert.equal(wildcard.getTypeArgumentFirst(), wildcard);
  assertJavaError(() => wildcard.getTypeArgumentList(), "ClassCastException");
  assert.equal(
    wildcard.isTypeArgumentAssignableFrom(
      new Map(),
      null as unknown as BaseTypeArgument,
    ),
    true,
  );
});

test("ObjectType assignability preserves exact classes, dimensions, arguments, and generic bounds", () => {
  const wildcard = WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT;
  const target = new ObjectType("example/T", "example.T", "T");
  const targetArray = target.createType(1) as ObjectType;
  const targetWithArguments = target.createType(wildcard);
  const matchingInner = new InnerObjectType(
    "example/T",
    "example.T",
    "T",
    ObjectType.TYPE_OBJECT,
  );
  const derived = new DerivedObjectType("example/T", "example.T", "T");

  assert.equal(
    target.isTypeArgumentAssignableFrom(
      new Map(),
      new ObjectType("example/T", "x", "X"),
    ),
    true,
  );
  assert.equal(
    target.isTypeArgumentAssignableFrom(new Map(), matchingInner),
    true,
  );
  assert.equal(target.isTypeArgumentAssignableFrom(new Map(), derived), false);
  assert.equal(
    targetArray.isTypeArgumentAssignableFrom(new Map(), target),
    false,
  );
  assert.equal(
    targetWithArguments.isTypeArgumentAssignableFrom(
      new Map(),
      target.createType(wildcard),
    ),
    true,
  );
  assert.equal(
    targetWithArguments.isTypeArgumentAssignableFrom(new Map(), target),
    false,
  );
  assert.equal(
    target.isTypeArgumentAssignableFrom(
      null as unknown as Map<string, BaseType>,
      new ObjectType("example/T", "x", "X"),
    ),
    true,
  );
  assert.equal(
    target.isTypeArgumentAssignableFrom(
      new Map<string, BaseType>([["G", target]]),
      new GenericType("G"),
    ),
    true,
  );
  assert.equal(
    targetArray.isTypeArgumentAssignableFrom(
      new Map<string, BaseType>([["G", target]]),
      new GenericType("G"),
    ),
    false,
  );
  assert.equal(
    target.isTypeArgumentAssignableFrom(
      new Map<string, BaseType>([
        ["G", new DerivedObjectType("example/T", "x", "X")],
      ]),
      new GenericType("G"),
    ),
    false,
  );
  assertJavaError(
    () =>
      target.isTypeArgumentAssignableFrom(
        null as unknown as Map<string, BaseType>,
        new GenericType("G"),
      ),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      target.isTypeArgumentAssignableFrom(
        new Map(),
        null as unknown as BaseTypeArgument,
      ),
    "NullPointerException",
  );
});

test("core type accept methods call only the Java-type-qualified visitor method", () => {
  const calls: string[] = [];
  const typeVisitor: TypeVisitor = {
    visitPrimitiveType: () => calls.push("type:primitive"),
    visitObjectType: () => calls.push("type:object"),
    visitInnerObjectType: () => calls.push("type:inner"),
    visitTypes: () => calls.push("type:types"),
    visitGenericType: () => calls.push("type:generic"),
  };
  const argumentVisitor: TypeArgumentVisitor = {
    visitTypeArguments: () => calls.push("argument:arguments"),
    visitDiamondTypeArgument: () => calls.push("argument:diamond"),
    visitWildcardExtendsTypeArgument: () => calls.push("argument:extends"),
    visitWildcardSuperTypeArgument: () => calls.push("argument:super"),
    visitWildcardTypeArgument: () => calls.push("argument:wildcard"),
    visitPrimitiveType: () => calls.push("argument:primitive"),
    visitObjectType: () => calls.push("argument:object"),
    visitInnerObjectType: () => calls.push("argument:inner"),
    visitGenericType: () => calls.push("argument:generic"),
  };
  const outer = ObjectType.TYPE_OBJECT;
  const inner = new InnerObjectType("example/I", "example.I", "I", outer);

  PrimitiveType.TYPE_INT.acceptTypeVisitor(typeVisitor);
  ObjectType.TYPE_STRING.acceptTypeVisitor(typeVisitor);
  inner.acceptTypeVisitor(typeVisitor);
  new GenericType("T").acceptTypeVisitor(typeVisitor);
  PrimitiveType.TYPE_INT.acceptTypeArgumentVisitor(argumentVisitor);
  ObjectType.TYPE_STRING.acceptTypeArgumentVisitor(argumentVisitor);
  inner.acceptTypeArgumentVisitor(argumentVisitor);
  new GenericType("T").acceptTypeArgumentVisitor(argumentVisitor);
  WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT.acceptTypeArgumentVisitor(
    argumentVisitor,
  );

  assert.deepEqual(calls, [
    "type:primitive",
    "type:object",
    "type:inner",
    "type:generic",
    "argument:primitive",
    "argument:object",
    "argument:inner",
    "argument:generic",
    "argument:wildcard",
  ]);
});
