import assert from "node:assert/strict";
import test from "node:test";

import { DiamondTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/DiamondTypeArgument.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import type { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { CreateLocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/CreateLocalVariableVisitor.ts";
import { CreateParameterVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/CreateParameterVisitor.ts";

const typeMaker = null as unknown as TypeMaker;

function assertLocation(
  variable: GenericLocalVariable | ObjectLocalVariable | PrimitiveLocalVariable,
  index: number,
  offset: number,
  name: string | null,
): void {
  assert.equal(variable.getIndex(), index);
  assert.equal(variable.getFromOffset(), offset);
  assert.equal(variable.getToOffset(), offset);
  assert.equal(variable.getName(), name);
  assert.equal(variable.isDeclared(), offset === 0);
}

test("CreateLocalVariableVisitor creates exact variable families and retains reusable state", () => {
  const visitor = new CreateLocalVariableVisitor(typeMaker);
  assert.equal(visitor.getLocalVariable(), null);

  visitor.init(3, 11);
  assert.equal(visitor.getLocalVariable(), null);
  PrimitiveType.TYPE_INT.acceptTypeArgumentVisitor(visitor);
  const primitive = visitor.getLocalVariable();
  assert.ok(primitive instanceof PrimitiveLocalVariable);
  assertLocation(primitive, 3, 11, null);
  assert.strictEqual(primitive.getType(), PrimitiveType.TYPE_INT);

  visitor.init(4, 12);
  assert.strictEqual(visitor.getLocalVariable(), primitive);
  DiamondTypeArgument.DIAMOND.acceptTypeArgumentVisitor(visitor);
  assert.strictEqual(visitor.getLocalVariable(), primitive);

  const primitiveArray = PrimitiveType.TYPE_BYTE.createType(2);
  primitiveArray.acceptTypeArgumentVisitor(visitor);
  const arrayVariable = visitor.getLocalVariable();
  assert.ok(arrayVariable instanceof ObjectLocalVariable);
  assertLocation(arrayVariable, 4, 12, null);
  assert.strictEqual(arrayVariable.getType(), primitiveArray);

  const objectType = new ObjectType("example/Value", "example.Value", "Value");
  visitor.init(5, 13);
  objectType.acceptTypeArgumentVisitor(visitor);
  const objectVariable = visitor.getLocalVariable();
  assert.ok(objectVariable instanceof ObjectLocalVariable);
  assertLocation(objectVariable, 5, 13, null);
  assert.strictEqual(objectVariable.getType(), objectType);

  const innerType = new InnerObjectType(
    "example/Value$Part",
    "example.Value.Part",
    "Part",
    objectType,
  );
  visitor.init(6, 14);
  innerType.acceptTypeArgumentVisitor(visitor);
  const innerVariable = visitor.getLocalVariable();
  assert.ok(innerVariable instanceof ObjectLocalVariable);
  assertLocation(innerVariable, 6, 14, null);
  assert.strictEqual(innerVariable.getType(), innerType);

  const genericType = new GenericType("T", 1);
  visitor.init(7, 15);
  genericType.acceptTypeArgumentVisitor(visitor);
  const genericVariable = visitor.getLocalVariable();
  assert.ok(genericVariable instanceof GenericLocalVariable);
  assertLocation(genericVariable, 7, 15, null);
  assert.strictEqual(genericVariable.getType(), genericType);
});

test("CreateLocalVariableVisitor copies local variables with Java constructor semantics", () => {
  const visitor = new CreateLocalVariableVisitor(typeMaker);

  const sourcePrimitive = new PrimitiveLocalVariable(
    1,
    0,
    PrimitiveType.TYPE_SHORT,
    "sourcePrimitive",
  );
  visitor.init(8, 16);
  sourcePrimitive.accept(visitor);
  const copiedPrimitive = visitor.getLocalVariable();
  assert.ok(copiedPrimitive instanceof PrimitiveLocalVariable);
  assert.notStrictEqual(copiedPrimitive, sourcePrimitive);
  assertLocation(copiedPrimitive, 8, 16, null);
  assert.strictEqual(copiedPrimitive.getType(), PrimitiveType.MAYBE_NEGATIVE_SHORT_TYPE);

  const sourceObjectType = new ObjectType(
    "example/Copied",
    "example.Copied",
    "Copied",
  );
  const sourceObject = new ObjectLocalVariable(
    typeMaker,
    2,
    0,
    sourceObjectType,
    "sourceObject",
  );
  visitor.init(9, 17);
  sourceObject.accept(visitor);
  const copiedObject = visitor.getLocalVariable();
  assert.ok(copiedObject instanceof ObjectLocalVariable);
  assert.notStrictEqual(copiedObject, sourceObject);
  assertLocation(copiedObject, 9, 17, null);
  assert.strictEqual(copiedObject.getType(), sourceObjectType);

  const sourceGenericType = new GenericType("G", 2);
  const sourceGeneric = new GenericLocalVariable(
    3,
    0,
    sourceGenericType,
    "sourceGeneric",
  );
  visitor.init(10, 18);
  sourceGeneric.accept(visitor);
  const copiedGeneric = visitor.getLocalVariable();
  assert.ok(copiedGeneric instanceof GenericLocalVariable);
  assert.notStrictEqual(copiedGeneric, sourceGeneric);
  assertLocation(copiedGeneric, 10, 18, null);
  assert.strictEqual(copiedGeneric.getType(), sourceGenericType);
});

test("CreateParameterVisitor creates declared offset-zero variables with nullable names", () => {
  const visitor = new CreateParameterVisitor(typeMaker);
  assert.equal(visitor.getLocalVariable(), null);

  visitor.init(1, null);
  PrimitiveType.TYPE_LONG.acceptTypeArgumentVisitor(visitor);
  const primitive = visitor.getLocalVariable();
  assert.ok(primitive instanceof PrimitiveLocalVariable);
  assertLocation(primitive, 1, 0, null);
  assert.strictEqual(primitive.getType(), PrimitiveType.TYPE_LONG);

  visitor.init(2, "array");
  assert.strictEqual(visitor.getLocalVariable(), primitive);
  const arrayType = PrimitiveType.TYPE_INT.createType(1);
  arrayType.acceptTypeArgumentVisitor(visitor);
  const array = visitor.getLocalVariable();
  assert.ok(array instanceof ObjectLocalVariable);
  assertLocation(array, 2, 0, "array");
  assert.strictEqual(array.getType(), arrayType);

  const objectType = new ObjectType("example/P", "example.P", "P");
  visitor.init(3, "object");
  objectType.acceptTypeArgumentVisitor(visitor);
  const object = visitor.getLocalVariable();
  assert.ok(object instanceof ObjectLocalVariable);
  assertLocation(object, 3, 0, "object");
  assert.strictEqual(object.getType(), objectType);

  const innerType = new InnerObjectType(
    "example/P$Inner",
    "example.P.Inner",
    "Inner",
    objectType,
  );
  visitor.init(4, "inner");
  innerType.acceptTypeArgumentVisitor(visitor);
  const inner = visitor.getLocalVariable();
  assert.ok(inner instanceof ObjectLocalVariable);
  assertLocation(inner, 4, 0, "inner");
  assert.strictEqual(inner.getType(), innerType);

  const genericType = new GenericType("T");
  visitor.init(5, "generic");
  genericType.acceptTypeArgumentVisitor(visitor);
  const generic = visitor.getLocalVariable();
  assert.ok(generic instanceof GenericLocalVariable);
  assertLocation(generic, 5, 0, "generic");
  assert.strictEqual(generic.getType(), genericType);

  visitor.init(6, "retained");
  DiamondTypeArgument.DIAMOND.acceptTypeArgumentVisitor(visitor);
  assert.strictEqual(visitor.getLocalVariable(), generic);
});
