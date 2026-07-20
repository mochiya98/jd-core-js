import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import { LocalVariableDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarator.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import { VariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/VariableInitializer.ts";
import { AbstractNopExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractNopExpressionVisitor.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import type { Reference } from "../../src/org/jd/core/v1/model/javasyntax/reference/Reference.ts";
import type { ReferenceVisitor } from "../../src/org/jd/core/v1/model/javasyntax/reference/ReferenceVisitor.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { ClassFileFormalParameter } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFormalParameter.ts";
import { ClassFileLocalVariableDeclarator } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileLocalVariableDeclarator.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class TestAnnotationReference implements Reference {
  public accept(_visitor: ReferenceVisitor): void {}

  public toString(): string {
    return "@A";
  }
}

class TestVariableInitializer extends VariableInitializer {
  public override getLineNumber(): number {
    return 17;
  }

  public override accept(_visitor: DeclarationVisitor): void {}

  public override toString(): string {
    return "initializer";
  }
}

class RecordingDeclarationVisitor extends AbstractNopDeclarationVisitor {
  public parameter: unknown = null;
  public declarator: unknown = null;

  public override visitFormalParameter(declaration: unknown): void {
    this.parameter = declaration;
  }

  public override visitLocalVariableDeclarator(declarator: unknown): void {
    this.declarator = declarator;
  }
}

class RecordingExpressionVisitor extends AbstractNopExpressionVisitor {
  public expression: LocalVariableReferenceExpression | null = null;

  public override visitLocalVariableReferenceExpression(
    expression: LocalVariableReferenceExpression,
  ): void {
    this.expression = expression;
  }
}

test("ClassFileFormalParameter delegates live local-variable state and preserves inherited placeholders", () => {
  const annotations = new TestAnnotationReference();
  const original = new GenericLocalVariable(
    1,
    2,
    new GenericType("T", 2),
    "values",
  );
  const replacement = new GenericLocalVariable(
    3,
    4,
    new GenericType("U"),
    "replacement",
  );
  const plain = new ClassFileFormalParameter(original);
  const varargs = new ClassFileFormalParameter(original, true);
  const annotated = new ClassFileFormalParameter(annotations, original, true);
  const visitor = new RecordingDeclarationVisitor();

  assert.equal(Reflect.get(plain, "type"), null);
  assert.equal(Reflect.get(plain, "name"), null);
  assert.equal(plain.getAnnotationReferences(), null);
  assert.equal(plain.isVarargs(), false);
  assert.equal(plain.getType(), original.getType());
  assert.equal(plain.getName(), "values");
  assert.equal(
    plain.toString(),
    "ClassFileFormalParameter{GenericType{T, dimension=2} values}",
  );
  assert.equal(
    varargs.toString(),
    "ClassFileFormalParameter{GenericType{T, dimension=1}... values}",
  );
  assert.equal(annotated.getAnnotationReferences(), annotations);
  assert.equal(
    annotated.toString(),
    "ClassFileFormalParameter{@A GenericType{T, dimension=1}... values}",
  );

  plain.setName("renamed");
  assert.equal(original.getName(), "renamed");
  assert.equal(varargs.getName(), "renamed");

  plain.setLocalVariable(replacement);
  assert.equal(plain.getLocalVariable(), replacement);
  assert.equal(plain.getType(), replacement.getType());
  assert.equal(plain.getName(), "replacement");
  plain.setName(null);
  assert.equal(replacement.getName(), null);

  plain.accept(visitor);
  assert.equal(visitor.parameter, plain);

  const nullable = new ClassFileFormalParameter(
    null as unknown as GenericLocalVariable,
  );
  assert.equal(nullable.getLocalVariable(), null);
  assertJavaError(() => nullable.getType(), "NullPointerException");
  assertJavaError(() => nullable.getName(), "NullPointerException");
  assertJavaError(() => nullable.setName("name"), "NullPointerException");
  assertJavaError(() => nullable.toString(), "NullPointerException");
});

test("ClassFileLocalVariableDeclarator delegates name state while retaining declaration fields", () => {
  const initializer = new TestVariableInitializer();
  const original = new GenericLocalVariable(
    1,
    2,
    new GenericType("T"),
    "value",
  );
  const replacement = new GenericLocalVariable(
    3,
    4,
    new GenericType("U"),
    "replacement",
  );
  const simple = new ClassFileLocalVariableDeclarator(original);
  const full = new ClassFileLocalVariableDeclarator(
    0xffff_ffff,
    original,
    initializer,
  );
  const visitor = new RecordingDeclarationVisitor();

  assert.equal(Reflect.get(simple, "name"), null);
  assert.equal(simple.getLineNumber(), 0);
  assert.equal(simple.getVariableInitializer(), null);
  assert.equal(simple.getName(), "value");
  assert.equal(full.getLineNumber(), -1);
  assert.equal(full.getVariableInitializer(), initializer);

  full.setDimension(0xffff_ffff);
  assert.equal(full.getDimension(), -1);
  assert.equal(
    full.toString(),
    "ClassFileLocalVariableDeclarator{name=value, dimension-1, variableInitializer=initializer}",
  );

  simple.setName("renamed");
  assert.equal(original.getName(), "renamed");
  assert.equal(full.getName(), "renamed");

  full.setLocalVariable(replacement);
  assert.equal(full.getLocalVariable(), replacement);
  assert.equal(full.getName(), "replacement");
  full.setName(null);
  assert.equal(replacement.getName(), null);

  full.accept(visitor);
  assert.equal(visitor.declarator, full);
  assert.ok(full instanceof LocalVariableDeclarator);

  const nullable = new ClassFileLocalVariableDeclarator(
    null as unknown as GenericLocalVariable,
  );
  assert.equal(nullable.getLocalVariable(), null);
  assertJavaError(() => nullable.getName(), "NullPointerException");
  assertJavaError(() => nullable.setName("name"), "NullPointerException");
  assertJavaError(() => nullable.toString(), "NullPointerException");
});

test("ClassFileLocalVariableReferenceExpression registers once and delegates live type and name", () => {
  const original = new GenericLocalVariable(
    1,
    2,
    new GenericType("T", 1),
    "value",
  );
  const replacement = new GenericLocalVariable(
    3,
    4,
    new GenericType("U"),
    "replacement",
  );
  const expression = new ClassFileLocalVariableReferenceExpression(
    0xffff_ffff,
    0x8000_0000,
    original,
  );
  const visitor = new RecordingExpressionVisitor();

  assert.equal(expression.getLineNumber(), -1);
  assert.equal(expression.getOffset(), -2_147_483_648);
  assert.equal(Reflect.get(expression, "type"), null);
  assert.equal(Reflect.get(expression, "name"), null);
  assert.equal(original.getReferences().size(), 1);
  assert.equal(original.getReferences().get(0), expression);
  assert.equal(expression.getType(), original.getType());
  assert.equal(expression.getName(), "value");
  assert.equal(expression.isLocalVariableReferenceExpression(), true);
  assert.equal(
    expression.toString(),
    "ClassFileLocalVariableReferenceExpression{type=GenericType{T, dimension=1}, name=value}",
  );

  const ignoredInheritedType: Type = new GenericType("Ignored");
  expression.setType(ignoredInheritedType);
  assert.equal(Reflect.get(expression, "type"), ignoredInheritedType);
  assert.equal(expression.getType(), original.getType());

  expression.setLocalVariable(replacement);
  assert.equal(expression.getLocalVariable(), replacement);
  assert.equal(expression.getType(), replacement.getType());
  assert.equal(expression.getName(), "replacement");
  assert.equal(original.getReferences().size(), 1);
  assert.equal(original.getReferences().get(0), expression);
  assert.equal(replacement.getReferences().size(), 0);

  expression.accept(visitor);
  assert.equal(visitor.expression, expression);

  assertJavaError(
    () =>
      new ClassFileLocalVariableReferenceExpression(
        1,
        2,
        null as unknown as GenericLocalVariable,
      ),
    "NullPointerException",
  );
});
