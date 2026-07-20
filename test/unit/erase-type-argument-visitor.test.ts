import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import { EraseTypeArgumentVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/EraseTypeArgumentVisitor.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

function erase(
  visitor: EraseTypeArgumentVisitor,
  type: BaseType,
): BaseType | null {
  visitor.init();
  type.acceptTypeVisitor(visitor);
  return visitor.getBaseType();
}

interface MethodTypes {
  parameterTypes: BaseType | null;
  returnedType: Type;
  exceptionTypes: BaseType | null;
}

function eraseFieldType(
  visitor: EraseTypeArgumentVisitor,
  type: Type,
): Type {
  visitor.init();
  type.acceptTypeVisitor(visitor);
  return visitor.getBaseType() as Type;
}

function eraseMethodTypes(
  visitor: EraseTypeArgumentVisitor,
  methodTypes: MethodTypes,
): MethodTypes {
  const result: MethodTypes = {
    parameterTypes: null,
    returnedType: ObjectType.TYPE_UNDEFINED_OBJECT,
    exceptionTypes: null,
  };

  if (methodTypes.parameterTypes !== null) {
    visitor.init();
    methodTypes.parameterTypes.acceptTypeVisitor(visitor);
    result.parameterTypes = visitor.getBaseType();
  }

  visitor.init();
  methodTypes.returnedType.acceptTypeVisitor(visitor);
  result.returnedType = visitor.getBaseType() as Type;

  if (methodTypes.exceptionTypes !== null) {
    visitor.init();
    methodTypes.exceptionTypes.acceptTypeVisitor(visitor);
    result.exceptionTypes = visitor.getBaseType();
  }

  return result;
}

const rawObject = new ObjectType("example/Value", "example.Value", "Value");
const generic = new GenericType("T", 2);
const argumentsList = new TypeArguments([generic]);
const parameterizedObject = new ObjectType(
  "example/Value",
  "example.Value",
  "Value",
  argumentsList,
  2,
);

class NonObjectResultVisitor extends EraseTypeArgumentVisitor {
  public override visitObjectType(_type: ObjectType): void {
    this.result = PrimitiveType.TYPE_INT;
  }
}

class NonTypeResultVisitor extends EraseTypeArgumentVisitor {
  public override visitObjectType(_type: ObjectType): void {
    this.result = new Types();
  }
}

class NullResultVisitor extends EraseTypeArgumentVisitor {
  public override visitObjectType(_type: ObjectType): void {
    this.result = null;
  }
}

test("EraseTypeArgumentVisitor erases scalar types with Java identity semantics", () => {
  const visitor = new EraseTypeArgumentVisitor();

  assert.equal(visitor.getBaseType(), null);
  assert.equal(erase(visitor, PrimitiveType.TYPE_LONG), PrimitiveType.TYPE_LONG);
  assert.equal(erase(visitor, rawObject), rawObject);

  const erasedObject = erase(visitor, parameterizedObject);
  assert.ok(erasedObject instanceof ObjectType);
  assert.notEqual(erasedObject, parameterizedObject);
  assert.equal(
    erasedObject.getInternalName(),
    parameterizedObject.getInternalName(),
  );
  assert.equal(erasedObject.getDimension(), 2);
  assert.equal(erasedObject.getTypeArguments(), null);

  assert.equal(erase(visitor, generic), ObjectType.TYPE_OBJECT);
  visitor.visitPrimitiveType(null as unknown as PrimitiveType);
  assert.equal(visitor.getBaseType(), null);
  visitor.visitGenericType(null as unknown as GenericType);
  assert.equal(visitor.getBaseType(), ObjectType.TYPE_OBJECT);
  visitor.init();
  assert.equal(visitor.getBaseType(), null);
});

test("EraseTypeArgumentVisitor rebuilds inner types outer-first", () => {
  const visitor = new EraseTypeArgumentVisitor();
  const outer = new ObjectType(
    "example/Outer",
    "example.Outer",
    "Outer",
    argumentsList,
  );
  const inner = new InnerObjectType(
    "example/Outer$Inner",
    "example.Outer.Inner",
    "Inner",
    argumentsList,
    3,
    outer,
  );

  const erased = erase(visitor, inner);
  assert.ok(erased instanceof InnerObjectType);
  assert.notEqual(erased, inner);
  assert.equal(erased.getTypeArguments(), null);
  assert.equal(erased.getDimension(), 3);
  assert.ok(erased.getOuterType() instanceof ObjectType);
  assert.notEqual(erased.getOuterType(), outer);
  assert.equal(erased.getOuterType().getTypeArguments(), null);

  const rawInner = new InnerObjectType(
    "example/Value$Nested",
    "example.Value.Nested",
    "Nested",
    rawObject,
  );
  const erasedRawInner = erase(visitor, rawInner);
  assert.ok(erasedRawInner instanceof InnerObjectType);
  assert.notEqual(erasedRawInner, rawInner);
  assert.equal(erasedRawInner.getOuterType(), rawObject);
  assert.equal(erasedRawInner.getTypeArguments(), null);
});

test("EraseTypeArgumentVisitor copies Types only after the first changed element", () => {
  const visitor = new EraseTypeArgumentVisitor();
  const unchanged = new Types(PrimitiveType.TYPE_INT, rawObject);

  const empty = new Types();
  assert.equal(erase(visitor, empty), empty);
  assert.equal(erase(visitor, unchanged), unchanged);

  const source = new Types(
    PrimitiveType.TYPE_INT,
    parameterizedObject,
    rawObject,
    generic,
  );
  const erased = erase(visitor, source);

  assert.ok(erased instanceof Types);
  assert.notEqual(erased, source);
  assert.equal(erased.size(), 4);
  assert.equal(erased.get(0), PrimitiveType.TYPE_INT);
  assert.ok(erased.get(1) instanceof ObjectType);
  assert.notEqual(erased.get(1), parameterizedObject);
  assert.equal((erased.get(1) as ObjectType).getTypeArguments(), null);
  assert.equal(erased.get(2), rawObject);
  assert.equal(erased.get(3), ObjectType.TYPE_OBJECT);
});

test("EraseTypeArgumentVisitor preserves Java dereference and cast failures", () => {
  const visitor = new EraseTypeArgumentVisitor();

  assertJavaError(
    () => visitor.visitObjectType(null as unknown as ObjectType),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitInnerObjectType(null as unknown as InnerObjectType),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitTypes(null as unknown as Types),
    "NullPointerException",
  );

  const nullTypes = new Types([null as unknown as Type]);
  assertJavaError(
    () => nullTypes.acceptTypeVisitor(visitor),
    "NullPointerException",
  );

  const inner = new InnerObjectType(
    "example/Value$Nested",
    "example.Value.Nested",
    "Nested",
    rawObject,
  );
  assertJavaError(
    () => inner.acceptTypeVisitor(new NonObjectResultVisitor()),
    "ClassCastException",
  );
  assertJavaError(
    () => new Types(rawObject).acceptTypeVisitor(new NonTypeResultVisitor()),
    "ClassCastException",
  );

  const nullInnerVisitor = new NullResultVisitor();
  inner.acceptTypeVisitor(nullInnerVisitor);
  const nullOuterInner = nullInnerVisitor.getBaseType();
  assert.ok(nullOuterInner instanceof InnerObjectType);
  assert.equal(nullOuterInner.getOuterType(), null);

  const nullListVisitor = new NullResultVisitor();
  new Types(rawObject).acceptTypeVisitor(nullListVisitor);
  const nullList = nullListVisitor.getBaseType();
  assert.ok(nullList instanceof Types);
  assert.equal(nullList.size(), 1);
  assert.equal(nullList.get(0), null);
});

test("EraseTypeArgumentVisitor preserves the pre-Java-5 ByteCodeParser call-site shape", () => {
  const visitor = new EraseTypeArgumentVisitor();
  const erasedField = eraseFieldType(visitor, parameterizedObject);

  assert.ok(erasedField instanceof ObjectType);
  assert.notEqual(erasedField, parameterizedObject);
  assert.equal(erasedField.getTypeArguments(), null);
  assert.equal(erasedField.getDimension(), 2);

  const parameters = new Types(rawObject, parameterizedObject);
  const exceptions = new Types(rawObject);
  const source: MethodTypes = {
    parameterTypes: parameters,
    returnedType: generic,
    exceptionTypes: exceptions,
  };
  const erased = eraseMethodTypes(visitor, source);

  assert.ok(erased.parameterTypes instanceof Types);
  assert.notEqual(erased.parameterTypes, parameters);
  assert.equal(erased.parameterTypes.get(0), rawObject);
  assert.notEqual(erased.parameterTypes.get(1), parameterizedObject);
  assert.equal(
    (erased.parameterTypes.get(1) as ObjectType).getTypeArguments(),
    null,
  );
  assert.equal(erased.returnedType, ObjectType.TYPE_OBJECT);
  assert.equal(erased.exceptionTypes, exceptions);
  assert.equal(source.returnedType, generic);

  const nullCollections = eraseMethodTypes(visitor, {
    parameterTypes: null,
    returnedType: rawObject,
    exceptionTypes: null,
  });
  assert.equal(nullCollections.parameterTypes, null);
  assert.equal(nullCollections.returnedType, rawObject);
  assert.equal(nullCollections.exceptionTypes, null);
});
