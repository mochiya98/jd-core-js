import assert from "node:assert/strict";
import test from "node:test";

import { FloatConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FloatConstantExpression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { TypeParameterWithTypeBounds } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameterWithTypeBounds.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import { RenameLocalVariablesVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/RenameLocalVariablesVisitor.ts";
import { SearchLocalVariableReferenceVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/SearchLocalVariableReferenceVisitor.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class RecordingRenameLocalVariablesVisitor extends RenameLocalVariablesVisitor {
  public primitiveVisits = 0;
  public objectVisits = 0;

  public override visitPrimitiveType(_type: PrimitiveType): void {
    this.primitiveVisits++;
  }

  public override visitObjectType(_type: ObjectType): void {
    this.objectVisits++;
  }
}

test("SearchLocalVariableReferenceVisitor preserves wildcard, index, reset, and traversal behavior", () => {
  const type = new GenericType("T");
  const matchingVariable = new GenericLocalVariable(5, 0, type, "matching");
  const otherVariable = new GenericLocalVariable(6, 0, type, "other");
  const matching = new ClassFileLocalVariableReferenceExpression(
    1,
    10,
    matchingVariable,
  );
  const other = new ClassFileLocalVariableReferenceExpression(
    2,
    20,
    otherVariable,
  );
  const plain = new LocalVariableReferenceExpression(type, "plain");
  const visitor = new SearchLocalVariableReferenceVisitor();

  visitor.init(-1);
  plain.accept(visitor);
  assert.equal(visitor.containsReference(), true);

  visitor.init(5);
  assert.equal(visitor.containsReference(), false);
  other.accept(visitor);
  assert.equal(visitor.containsReference(), false);
  matching.accept(visitor);
  assert.equal(visitor.containsReference(), true);
  other.accept(visitor);
  assert.equal(visitor.containsReference(), true);
  assertJavaError(() => plain.accept(visitor), "ClassCastException");

  visitor.init(5);
  new Expressions([other, matching]).accept(visitor);
  assert.equal(visitor.containsReference(), true);

  visitor.init(5);
  assertJavaError(() => plain.accept(visitor), "ClassCastException");

  matching.setLocalVariable(null as unknown as GenericLocalVariable);
  visitor.init(5);
  assertJavaError(() => matching.accept(visitor), "NullPointerException");
});

test("RenameLocalVariablesVisitor retains its mapping and mutates shared local-variable identity", () => {
  const variable = new GenericLocalVariable(
    3,
    0,
    new GenericType("T"),
    "before",
  );
  const first = new ClassFileLocalVariableReferenceExpression(1, 10, variable);
  const second = new ClassFileLocalVariableReferenceExpression(2, 20, variable);
  const mapping = new Map<string | null, string | null>([["before", "after"]]);
  const visitor = new RenameLocalVariablesVisitor();

  visitor.init(mapping);
  first.accept(visitor);
  assert.equal(variable.getName(), "after");
  assert.equal(second.getName(), "after");

  mapping.set("after", "final");
  second.accept(visitor);
  assert.equal(variable.getName(), "final");

  mapping.clear();
  first.accept(visitor);
  assert.equal(variable.getName(), "final");

  mapping.set("final", null);
  first.accept(visitor);
  assert.equal(variable.getName(), "final");
});

test("RenameLocalVariablesVisitor preserves nullable lookup and Java failure timing", () => {
  const nullableVariable = new GenericLocalVariable(
    4,
    0,
    new GenericType("T"),
    null,
  );
  const nullableReference = new ClassFileLocalVariableReferenceExpression(
    1,
    2,
    nullableVariable,
  );
  const visitor = new RenameLocalVariablesVisitor();

  visitor.init(new Map([[null, "named"]]));
  nullableReference.accept(visitor);
  assert.equal(nullableVariable.getName(), "named");

  const uninitialized = new RenameLocalVariablesVisitor();
  assertJavaError(
    () => nullableReference.accept(uninitialized),
    "NullPointerException",
  );

  const plain = new LocalVariableReferenceExpression(new GenericType("T"), "x");
  assertJavaError(() => plain.accept(uninitialized), "ClassCastException");
});

test("RenameLocalVariablesVisitor suppresses the source-declared scalar and aggregate traversals", () => {
  const visitor = new RecordingRenameLocalVariablesVisitor();
  const objectType = new ObjectType(
    "example/Value",
    "example.Value",
    "Value",
  );

  new FloatConstantExpression(1).accept(visitor);
  new Types(objectType).acceptTypeVisitor(visitor);
  new TypeArguments([objectType]).acceptTypeArgumentVisitor(visitor);
  new WildcardExtendsTypeArgument(objectType).acceptTypeArgumentVisitor(visitor);
  new TypeParameterWithTypeBounds("T", objectType).accept(visitor);

  assert.equal(visitor.primitiveVisits, 0);
  assert.equal(visitor.objectVisits, 0);
});

test("the local-variable consumer visitors expose only their source-defined runtime methods", () => {
  assert.deepEqual(
    Object.getOwnPropertyNames(SearchLocalVariableReferenceVisitor.prototype)
      .filter((name) => name !== "constructor")
      .sort(),
    ["containsReference", "init", "visitLocalVariableReferenceExpression"],
  );

  assert.deepEqual(
    Object.getOwnPropertyNames(RenameLocalVariablesVisitor.prototype)
      .filter((name) => name !== "constructor")
      .sort(),
    [
      "init",
      "visitBreakStatement",
      "visitByteCodeStatement",
      "visitConstructorReferenceExpression",
      "visitContinueStatement",
      "visitDoubleConstantExpression",
      "visitEnumConstantReferenceExpression",
      "visitFloatConstantExpression",
      "visitInnerObjectReference",
      "visitInnerObjectType",
      "visitIntegerConstantExpression",
      "visitLocalVariableReferenceExpression",
      "visitLongConstantExpression",
      "visitNullExpression",
      "visitObjectReference",
      "visitObjectType",
      "visitObjectTypeReferenceExpression",
      "visitSuperExpression",
      "visitThisExpression",
      "visitTypeArguments",
      "visitTypeParameterWithTypeBounds",
      "visitTypeReferenceDotClassExpression",
      "visitTypes",
      "visitWildcardExtendsTypeArgument",
      "visitWildcardSuperTypeArgument",
    ].sort(),
  );
});
