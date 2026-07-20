import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import { ArrayVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ArrayVariableInitializer.ts";
import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { VariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/VariableInitializer.ts";
import { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class DefaultInitializer extends VariableInitializer {
  public getLineNumber(): number {
    return 7;
  }

  public accept(): void {}
}

class TestExpression extends BaseExpression {
  private readonly lineNumber: number;
  private readonly type: Type;
  private readonly key: string;
  private readonly hash: number;

  public constructor(
    lineNumber: number,
    type: Type,
    key: string,
    hash: number,
  ) {
    super();
    this.lineNumber = lineNumber;
    this.type = type;
    this.key = key;
    this.hash = hash;
  }

  public getLineNumber(): number {
    return this.lineNumber;
  }

  public getType(): Type {
    return this.type;
  }

  public getPriority(): number {
    return 0;
  }

  public equals(other: unknown): boolean {
    return other instanceof TestExpression && this.key === other.key;
  }

  public hashCode(): number {
    return this.hash;
  }

  public accept(_visitor: ExpressionVisitor): void {}
}

class IdentityExpression extends BaseExpression {
  private readonly lineNumber: number;

  public constructor(lineNumber: number) {
    super();
    this.lineNumber = lineNumber;
  }

  public getLineNumber(): number {
    return this.lineNumber;
  }

  public getType(): Type {
    return PrimitiveType.TYPE_INT;
  }

  public getPriority(): number {
    return 0;
  }

  public accept(_visitor: ExpressionVisitor): void {}
}

class DerivedExpressionVariableInitializer extends ExpressionVariableInitializer {}

class RecordingVisitor extends AbstractNopDeclarationVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitArrayVariableInitializer(declaration: unknown): void {
    this.calls.push(["array", declaration]);
  }

  public override visitExpressionVariableInitializer(declaration: unknown): void {
    this.calls.push(["expression", declaration]);
  }
}

test("VariableInitializer supplies the Java default predicate and sentinel getter", () => {
  const initializer = new DefaultInitializer();

  assert.equal(initializer.getLineNumber(), 7);
  assert.equal(initializer.isExpressionVariableInitializer(), false);
  assert.equal(initializer.getExpression(), NoExpression.NO_EXPRESSION);
});

test("ExpressionVariableInitializer preserves expression behavior, equality, hash arithmetic, and dispatch", () => {
  const firstExpression = new TestExpression(
    17,
    PrimitiveType.TYPE_INT,
    "same",
    0x7fff_ffff,
  );
  const equalExpression = new TestExpression(
    23,
    PrimitiveType.TYPE_LONG,
    "same",
    0x7fff_ffff,
  );
  const differentExpression = new TestExpression(
    29,
    PrimitiveType.TYPE_INT,
    "different",
    1,
  );
  const first = new ExpressionVariableInitializer(firstExpression);
  const equal = new ExpressionVariableInitializer(equalExpression);
  const derived = new DerivedExpressionVariableInitializer(equalExpression);
  const different = new ExpressionVariableInitializer(differentExpression);
  const visitor = new RecordingVisitor();

  assert.equal(first.getExpression(), firstExpression);
  assert.equal(first.getLineNumber(), 17);
  assert.equal(first.isExpressionVariableInitializer(), true);
  assert.equal(first.equals(first), true);
  assert.equal(first.equals(equal), true);
  assert.equal(first.equals(derived), true);
  assert.equal(first.equals(different), false);
  assert.equal(first.equals({}), false);
  assert.equal(first.hashCode(), (25_107_399 + 0x7fff_ffff) | 0);

  first.setExpression(differentExpression);
  assert.equal(first.getExpression(), differentExpression);
  assert.equal(first.getLineNumber(), 29);

  first.accept(visitor);
  assert.deepEqual(visitor.calls, [["expression", first]]);

  const nullInitializer = new ExpressionVariableInitializer(
    null as unknown as IdentityExpression,
  );
  const otherNullInitializer = new ExpressionVariableInitializer(
    null as unknown as IdentityExpression,
  );
  assert.equal(nullInitializer.equals(otherNullInitializer), true);
  assert.equal(nullInitializer.hashCode(), 25_107_399);
  assertJavaError(() => nullInitializer.getLineNumber(), "NullPointerException");

  const sharedIdentityExpression = new IdentityExpression(31);
  const shared = new ExpressionVariableInitializer(sharedIdentityExpression);
  const sameShared = new ExpressionVariableInitializer(sharedIdentityExpression);
  const otherIdentity = new ExpressionVariableInitializer(new IdentityExpression(31));
  assert.equal(shared.equals(sameShared), true);
  assert.equal(shared.equals(otherIdentity), false);
  assert.equal(shared.hashCode(), sameShared.hashCode());
  assert.equal(shared.hashCode(), shared.hashCode());
});

test("ArrayVariableInitializer preserves type identity, list behavior, line delegation, defaults, and dispatch", () => {
  const first = new ExpressionVariableInitializer(
    new TestExpression(41, PrimitiveType.TYPE_INT, "first", 11),
  );
  const second = new ExpressionVariableInitializer(
    new TestExpression(43, PrimitiveType.TYPE_INT, "second", 13),
  );
  const initializer = new ArrayVariableInitializer(PrimitiveType.TYPE_INT);
  const visitor = new RecordingVisitor();

  assert.equal(initializer.getType(), PrimitiveType.TYPE_INT);
  assert.equal(initializer.getLineNumber(), 0);
  assert.equal(initializer.isExpressionVariableInitializer(), false);
  assert.equal(initializer.getExpression(), NoExpression.NO_EXPRESSION);
  assert.equal(initializer.isList(), true);
  assert.equal(initializer.getList(), initializer);

  initializer.add(first);
  initializer.add(second);
  assert.equal(initializer.getLineNumber(), 41);
  assert.equal(initializer.getFirst(), first);
  assert.equal(initializer.getLast(), second);
  assert.deepEqual(initializer.toArray(), [first, second]);

  const iterator = initializer.iterator();
  assert.equal(iterator.next(), first);
  initializer.add(new ExpressionVariableInitializer(new IdentityExpression(47)));
  assertJavaError(() => iterator.next(), "ConcurrentModificationException");

  initializer.accept(visitor);
  assert.deepEqual(visitor.calls, [["array", initializer]]);

  const nullable = new ArrayVariableInitializer(PrimitiveType.TYPE_INT);
  nullable.add(null as unknown as VariableInitializer);
  assertJavaError(() => nullable.getLineNumber(), "NullPointerException");
});
