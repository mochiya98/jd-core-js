import assert from "node:assert/strict";
import test from "node:test";

import { ArrayVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ArrayVariableInitializer.ts";
import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import type { VariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/VariableInitializer.ts";
import { ArrayExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ArrayExpression.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { NewArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewArray.ts";
import { NewInitializedArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewInitializedArray.ts";
import { NullExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NullExpression.ts";
import { StringConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/StringConstantExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { NewArrayMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/NewArrayMaker.ts";

class NewArrayMakerProbe extends NewArrayMaker {
  public static emptyArray(): ArrayVariableInitializer {
    return this.EMPTY_ARRAY;
  }

  public static create(
    statements: Statements,
    newArray: Expression,
  ): ArrayVariableInitializer {
    return this.createVariableInitializer(
      statements.listIterator(statements.size()),
      newArray,
    );
  }
}

function integer(value: number, lineNumber = 1): IntegerConstantExpression {
  return new IntegerConstantExpression(
    lineNumber,
    PrimitiveType.TYPE_INT,
    value,
  );
}

function allocation(
  lineNumber: number,
  type: Type,
  length: number,
): NewArray {
  return new NewArray(lineNumber, type, integer(length, lineNumber));
}

function store(
  array: Expression,
  index: Expression,
  value: Expression,
  lineNumber = value.getLineNumber(),
): ExpressionStatement {
  const left = new ArrayExpression(lineNumber, array, index);
  return new ExpressionStatement(
    new BinaryOperatorExpression(
      lineNumber,
      left.getType(),
      left,
      "=",
      value,
      16,
    ),
  );
}

function requireInitializedArray(expression: Expression): NewInitializedArray {
  assert.ok(expression instanceof NewInitializedArray);
  return expression;
}

function requireExpressionInitializer(
  initializer: VariableInitializer,
): ExpressionVariableInitializer {
  assert.ok(initializer instanceof ExpressionVariableInitializer);
  return initializer;
}

test("NewArrayMaker leaves unmatched inputs and empty null arrays untouched", () => {
  const arrayType = PrimitiveType.TYPE_INT.createType(1);
  const target = allocation(7, arrayType, 1);
  const emptyStatements = new Statements();

  assert.strictEqual(NewArrayMaker.make(emptyStatements, target), target);
  assert.equal(emptyStatements.size(), 0);
  assert.strictEqual(
    NewArrayMaker.make(
      emptyStatements,
      null as unknown as Expression,
    ),
    null,
  );

  const prefix = new ExpressionStatement(integer(99));
  const unmatched = new Statements();
  unmatched.add(prefix);

  assert.strictEqual(NewArrayMaker.make(unmatched, target), target);
  assert.equal(unmatched.size(), 1);
  assert.strictEqual(unmatched.getFirst(), prefix);

  assert.throws(
    () =>
      NewArrayMaker.make(
        null as unknown as Statements,
        target,
      ),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
});

test("NewArrayMaker removes trailing stores in reverse and preserves primitive padding identity", () => {
  const arrayType = PrimitiveType.TYPE_INT.createType(1);
  const target = allocation(7, arrayType, 4);
  const prefix = new ExpressionStatement(integer(99, 3));
  const value20 = integer(20, 8);
  const value30 = integer(30, 9);
  const statements = new Statements();
  statements.add(prefix);
  statements.add(store(target, integer(2, 8), value20));
  statements.add(store(target, integer(3, 9), value30));

  const result = requireInitializedArray(NewArrayMaker.make(statements, target));
  const initializer = result.getArrayInitializer();

  assert.equal(result.getLineNumber(), 7);
  assert.strictEqual(result.getType(), arrayType);
  assert.strictEqual(initializer.getType(), PrimitiveType.TYPE_INT);
  assert.equal(statements.size(), 1);
  assert.strictEqual(statements.getFirst(), prefix);
  assert.equal(initializer.size(), 4);

  const padding0 = requireExpressionInitializer(initializer.get(0));
  const padding1 = requireExpressionInitializer(initializer.get(1));
  const actual20 = requireExpressionInitializer(initializer.get(2));
  const actual30 = requireExpressionInitializer(initializer.get(3));

  assert.strictEqual(padding0, padding1);
  assert.strictEqual(padding0.getExpression(), padding1.getExpression());
  assert.ok(padding0.getExpression() instanceof IntegerConstantExpression);
  assert.equal(padding0.getExpression().getIntegerValue(), 0);
  assert.strictEqual(padding0.getExpression().getType(), PrimitiveType.TYPE_INT);
  assert.strictEqual(actual20.getExpression(), value20);
  assert.strictEqual(actual30.getExpression(), value30);
});

test("NewArrayMaker uses one null padding initializer for object array prefixes", () => {
  const arrayType = ObjectType.TYPE_STRING.createType(1);
  const target = allocation(11, arrayType, 2);
  const value = new StringConstantExpression(12, "value");
  const statements = new Statements();
  statements.add(store(target, integer(1, 12), value));

  const result = requireInitializedArray(NewArrayMaker.make(statements, target));
  const initializer = result.getArrayInitializer();
  const padding = requireExpressionInitializer(initializer.get(0));
  const actual = requireExpressionInitializer(initializer.get(1));

  assert.equal(statements.isEmpty(), true);
  assert.ok(padding.getExpression() instanceof NullExpression);
  assert.equal(
    padding.getExpression().getType().getDescriptor(),
    ObjectType.TYPE_STRING.getDescriptor(),
  );
  assert.notStrictEqual(padding.getExpression().getType(), initializer.getType());
  assert.strictEqual(actual.getExpression(), value);
});

test("NewArrayMaker recursively folds nested array stores", () => {
  const inner = allocation(21, PrimitiveType.TYPE_INT.createType(1), 2);
  const outer = allocation(20, PrimitiveType.TYPE_INT.createType(2), 1);
  const value7 = integer(7, 22);
  const value8 = integer(8, 23);
  const statements = new Statements();
  statements.add(store(inner, integer(0, 22), value7));
  statements.add(store(inner, integer(1, 23), value8));
  statements.add(store(outer, integer(0, 24), inner));

  const result = requireInitializedArray(NewArrayMaker.make(statements, outer));
  const outerInitializer = result.getArrayInitializer();
  const nested = outerInitializer.get(0);

  assert.equal(statements.isEmpty(), true);
  assert.ok(nested instanceof ArrayVariableInitializer);
  assert.equal(outerInitializer.getType().getDescriptor(), "[I");
  assert.notStrictEqual(outerInitializer.getType(), inner.getType());
  assert.strictEqual(nested.getType(), PrimitiveType.TYPE_INT);
  assert.equal(nested.size(), 2);
  assert.strictEqual(
    requireExpressionInitializer(nested.get(0)).getExpression(),
    value7,
  );
  assert.strictEqual(
    requireExpressionInitializer(nested.get(1)).getExpression(),
    value8,
  );
});

test("NewArrayMaker replaces compatible zero-length nested arrays with one shared empty initializer", () => {
  const outer = allocation(30, PrimitiveType.TYPE_INT.createType(2), 2);
  const zero0 = allocation(31, PrimitiveType.TYPE_INT.createType(1), 0);
  const zero1 = allocation(32, PrimitiveType.TYPE_INT.createType(1), 0);
  const statements = new Statements();
  statements.add(store(outer, integer(0, 31), zero0));
  statements.add(store(outer, integer(1, 32), zero1));

  const result = requireInitializedArray(NewArrayMaker.make(statements, outer));
  const initializer = result.getArrayInitializer();
  const first = initializer.get(0);
  const second = initializer.get(1);

  assert.strictEqual(first, second);
  assert.strictEqual(first, NewArrayMakerProbe.emptyArray());
  assert.ok(first instanceof ArrayVariableInitializer);
  assert.strictEqual(first.getType(), PrimitiveType.TYPE_VOID);
  assert.equal(first.isEmpty(), true);

  const incompatibleOuter = allocation(
    33,
    ObjectType.TYPE_STRING.createType(2),
    1,
  );
  const incompatibleNested = allocation(
    34,
    PrimitiveType.TYPE_INT.createType(1),
    0,
  );
  const incompatibleStatements = new Statements();
  incompatibleStatements.add(
    store(incompatibleOuter, integer(0, 34), incompatibleNested),
  );

  const incompatibleResult = requireInitializedArray(
    NewArrayMaker.make(incompatibleStatements, incompatibleOuter),
  );
  const incompatibleInitializer = requireExpressionInitializer(
    incompatibleResult.getArrayInitializer().get(0),
  );
  assert.strictEqual(incompatibleInitializer.getExpression(), incompatibleNested);
});

test("NewArrayMaker requires exact array identity and an integer final index", () => {
  const type = PrimitiveType.TYPE_INT.createType(1);
  const target = allocation(40, type, 1);
  const other = allocation(40, type, 1);
  const identityStatements = new Statements();
  identityStatements.add(store(other, integer(0, 41), integer(1, 41)));

  assert.strictEqual(NewArrayMaker.make(identityStatements, target), target);
  assert.equal(identityStatements.size(), 1);

  const nonIntegerStatements = new Statements();
  nonIntegerStatements.add(
    store(
      target,
      new StringConstantExpression(42, "index"),
      integer(2, 42),
    ),
  );

  assert.strictEqual(NewArrayMaker.make(nonIntegerStatements, target), target);
  assert.equal(nonIntegerStatements.size(), 1);
});

test("NewArrayMaker does not normalize gaps between consumed indices", () => {
  const target = allocation(50, PrimitiveType.TYPE_INT.createType(1), 3);
  const value0 = integer(10, 51);
  const value2 = integer(30, 52);
  const statements = new Statements();
  statements.add(store(target, integer(0, 51), value0));
  statements.add(store(target, integer(2, 52), value2));

  const initializer = requireInitializedArray(
    NewArrayMaker.make(statements, target),
  ).getArrayInitializer();

  assert.equal(initializer.size(), 2);
  assert.strictEqual(
    requireExpressionInitializer(initializer.get(0)).getExpression(),
    value0,
  );
  assert.strictEqual(
    requireExpressionInitializer(initializer.get(1)).getExpression(),
    value2,
  );
});

test("NewArrayMaker removes the current statement before protected-path null failures", () => {
  const target = allocation(60, PrimitiveType.TYPE_INT.createType(1), 1);
  const nullStatementList = new Statements();
  nullStatementList.add(null as unknown as Statement);

  assert.throws(
    () => NewArrayMakerProbe.create(nullStatementList, target),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
  assert.equal(nullStatementList.isEmpty(), true);

  const nullArrayList = new Statements();
  nullArrayList.add(store(target, integer(0, 61), integer(1, 61)));

  assert.throws(
    () =>
      NewArrayMakerProbe.create(
        nullArrayList,
        null as unknown as Expression,
      ),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
  assert.equal(nullArrayList.isEmpty(), true);
});

test("NewArrayMaker keeps Java lexical dispatch for its protected static helper", () => {
  class HidingNewArrayMaker extends NewArrayMaker {
    public static helperCalled = false;

    protected static override createVariableInitializer(
      _iterator: ReturnType<Statements["listIterator"]>,
      _newArray: Expression,
    ): ArrayVariableInitializer {
      this.helperCalled = true;
      return new ArrayVariableInitializer(PrimitiveType.TYPE_VOID);
    }
  }

  const target = allocation(70, PrimitiveType.TYPE_INT.createType(1), 1);
  const value = integer(4, 71);
  const statements = new Statements();
  statements.add(store(target, integer(0, 71), value));

  const result = requireInitializedArray(
    HidingNewArrayMaker.make(statements, target),
  );

  assert.equal(HidingNewArrayMaker.helperCalled, false);
  assert.equal(statements.isEmpty(), true);
  assert.strictEqual(
    requireExpressionInitializer(result.getArrayInitializer().get(0)).getExpression(),
    value,
  );
});
