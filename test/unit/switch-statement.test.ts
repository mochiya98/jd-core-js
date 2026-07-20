import assert from "node:assert/strict";
import test from "node:test";

import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { AbstractNopStatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/AbstractNopStatementVisitor.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/NoStatement.ts";
import { ReturnStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import {
  SwitchStatement,
  SwitchStatementBlock,
  SwitchStatementDefaultLabel,
  SwitchStatementExpressionLabel,
  SwitchStatementLabelBlock,
  SwitchStatementMultiLabelsBlock,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/SwitchStatement.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

function verifyConstructorAccess(): void {
  // @ts-expect-error Java exposes DefaultLabel construction only to its package/subclasses.
  new SwitchStatementDefaultLabel();

  // @ts-expect-error The static nested-class alias retains the protected constructor.
  new SwitchStatement.DefaultLabel();

  // @ts-expect-error Java's nested Block is abstract.
  new SwitchStatement.Block(ReturnStatement.RETURN);
}

void verifyConstructorAccess;

class TrackingVisitor extends AbstractNopStatementVisitor {
  public readonly calls: string[] = [];

  public override visitSwitchStatement(_statement: SwitchStatement): void {
    this.calls.push("switch");
  }

  public override visitSwitchStatementDefaultLabel(
    _statement: SwitchStatementDefaultLabel,
  ): void {
    this.calls.push("default");
  }

  public override visitSwitchStatementExpressionLabel(
    _statement: SwitchStatementExpressionLabel,
  ): void {
    this.calls.push("expression");
  }

  public override visitSwitchStatementLabelBlock(
    _statement: SwitchStatementLabelBlock,
  ): void {
    this.calls.push("labelBlock");
  }

  public override visitSwitchStatementMultiLabelsBlock(
    _statement: SwitchStatementMultiLabelsBlock,
  ): void {
    this.calls.push("multiLabelsBlock");
  }
}

function assertSingleStatement(statement: Statement): void {
  assert.equal(statement.isList(), false);
  assert.equal(statement.size(), 1);
  assert.equal(statement.getFirst(), statement);
  assert.equal(statement.getLast(), statement);
  assert.equal(statement.iterator().next(), statement);
}

function assertOnlyPredicate(
  statement: Statement,
  expected:
    | "switch"
    | "labelBlock"
    | "multiLabelsBlock"
    | "none",
): void {
  const values = {
    break: statement.isBreakStatement(),
    continue: statement.isContinueStatement(),
    expression: statement.isExpressionStatement(),
    for: statement.isForStatement(),
    if: statement.isIfStatement(),
    ifElse: statement.isIfElseStatement(),
    label: statement.isLabelStatement(),
    lambda: statement.isLambdaExpressionStatement(),
    local: statement.isLocalVariableDeclarationStatement(),
    monitorEnter: statement.isMonitorEnterStatement(),
    monitorExit: statement.isMonitorExitStatement(),
    return: statement.isReturnStatement(),
    returnExpression: statement.isReturnExpressionStatement(),
    statements: statement.isStatements(),
    switch: statement.isSwitchStatement(),
    labelBlock: statement.isSwitchStatementLabelBlock(),
    multiLabelsBlock: statement.isSwitchStatementMultiLabelsBlock(),
    throw: statement.isThrowStatement(),
    try: statement.isTryStatement(),
    while: statement.isWhileStatement(),
  };

  for (const [name, value] of Object.entries(values)) {
    assert.equal(value, name === expected, `unexpected ${name} predicate`);
  }
}

function assertNullPointerException(action: () => unknown): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, "NullPointerException");
    return true;
  });
}

test("SwitchStatement retains nested aliases, singleton identity, lists, mutation, and defaults", () => {
  assert.equal(SwitchStatement.DefaultLabel, SwitchStatementDefaultLabel);
  assert.equal(SwitchStatement.ExpressionLabel, SwitchStatementExpressionLabel);
  assert.equal(SwitchStatement.Block, SwitchStatementBlock);
  assert.equal(SwitchStatement.LabelBlock, SwitchStatementLabelBlock);
  assert.equal(
    SwitchStatement.MultiLabelsBlock,
    SwitchStatementMultiLabelsBlock,
  );

  const condition = new BooleanExpression(7, true);
  const replacementCondition = new BooleanExpression(8, false);
  const body = new Statements(ReturnStatement.RETURN);
  const labelBlock = new SwitchStatement.LabelBlock(
    SwitchStatement.DEFAULT_LABEL,
    body,
  );
  const blocks = new DefaultList<SwitchStatementBlock | null>(labelBlock);
  const statement = new SwitchStatement(condition, blocks);

  assert.equal(statement.getCondition(), condition);
  assert.equal(statement.getBlocks(), blocks);
  assert.equal(statement.getBlocks().getFirst(), labelBlock);
  statement.setCondition(replacementCondition);
  blocks.add(null);
  assert.equal(statement.getCondition(), replacementCondition);
  assert.equal(statement.getBlocks().size(), 2);
  assertOnlyPredicate(statement, "switch");
  assertSingleStatement(statement);
  assert.equal(statement.getExpression(), NoExpression.NO_EXPRESSION);
  assert.equal(statement.getStatements(), NoStatement.NO_STATEMENT);

  const nullStatement = new SwitchStatement(null, null);
  nullStatement.setCondition(null);
  assert.equal(nullStatement.getCondition(), null);
  assert.equal(nullStatement.getBlocks(), null);
});

test("switch labels and blocks preserve identity, exact text, predicates, and Java null failures", () => {
  const defaultLabel = SwitchStatement.DEFAULT_LABEL;
  assert.ok(defaultLabel instanceof SwitchStatement.DefaultLabel);
  assert.equal(defaultLabel.constructor, SwitchStatementDefaultLabel);
  assert.equal(String(defaultLabel), "DefaultLabel");
  assertOnlyPredicate(defaultLabel, "none");
  assertSingleStatement(defaultLabel);

  const expression = new BooleanExpression(11, true);
  const replacementExpression = new BooleanExpression(12, false);
  const expressionLabel = new SwitchStatement.ExpressionLabel(expression);
  assert.equal(expressionLabel.getExpression(), expression);
  assert.equal(
    String(expressionLabel),
    "ExpressionLabel{BooleanExpression{true}}",
  );
  expressionLabel.setExpression(replacementExpression);
  assert.equal(expressionLabel.getExpression(), replacementExpression);
  assert.equal(
    String(expressionLabel),
    "ExpressionLabel{BooleanExpression{false}}",
  );
  assertOnlyPredicate(expressionLabel, "none");
  assertSingleStatement(expressionLabel);

  const nullExpressionLabel = new SwitchStatement.ExpressionLabel(null);
  nullExpressionLabel.setExpression(null);
  assert.equal(nullExpressionLabel.getExpression(), null);
  assertNullPointerException(() => String(nullExpressionLabel));

  const body = new Statements(ReturnStatement.RETURN);
  const labelBlock = new SwitchStatement.LabelBlock(defaultLabel, body);
  assert.ok(labelBlock instanceof SwitchStatement.Block);
  assert.equal(labelBlock.getLabel(), defaultLabel);
  assert.equal(labelBlock.getStatements(), body);
  body.add(ReturnStatement.RETURN);
  assert.equal(labelBlock.getStatements().size(), 2);
  assert.equal(String(labelBlock), "LabelBlock{label=DefaultLabel}");
  assertOnlyPredicate(labelBlock, "labelBlock");
  assertSingleStatement(labelBlock);

  const nullLabelBlock = new SwitchStatement.LabelBlock(null, null);
  assert.equal(nullLabelBlock.getLabel(), null);
  assert.equal(nullLabelBlock.getStatements(), null);
  assertNullPointerException(() => String(nullLabelBlock));

  const labels = new DefaultList<
    SwitchStatementDefaultLabel | SwitchStatementExpressionLabel | null
  >(defaultLabel, expressionLabel);
  const multiLabelsBlock = new SwitchStatement.MultiLabelsBlock(labels, body);
  assert.ok(multiLabelsBlock instanceof SwitchStatement.Block);
  assert.equal(multiLabelsBlock.getLabels(), labels);
  assert.equal(multiLabelsBlock.getStatements(), body);
  labels.add(null);
  assert.equal(
    String(multiLabelsBlock),
    "MultiLabelsBlock{labels=[DefaultLabel, ExpressionLabel{BooleanExpression{false}}, null]}",
  );
  assertOnlyPredicate(multiLabelsBlock, "multiLabelsBlock");
  assertSingleStatement(multiLabelsBlock);

  const nullMultiLabelsBlock = new SwitchStatement.MultiLabelsBlock(null, null);
  assert.equal(nullMultiLabelsBlock.getLabels(), null);
  assert.equal(nullMultiLabelsBlock.getStatements(), null);
  assertNullPointerException(() => String(nullMultiLabelsBlock));
});

test("switch statement family selects all five named visitor paths", () => {
  const expressionLabel = new SwitchStatement.ExpressionLabel(
    BooleanExpression.TRUE,
  );
  const labelBlock = new SwitchStatement.LabelBlock(
    SwitchStatement.DEFAULT_LABEL,
    ReturnStatement.RETURN,
  );
  const labels = new DefaultList<SwitchStatementDefaultLabel | null>(
    SwitchStatement.DEFAULT_LABEL,
  );
  const multiLabelsBlock = new SwitchStatement.MultiLabelsBlock(
    labels,
    ReturnStatement.RETURN,
  );
  const blocks = new DefaultList<SwitchStatementBlock | null>(
    labelBlock,
    multiLabelsBlock,
  );
  const statement = new SwitchStatement(BooleanExpression.TRUE, blocks);
  const visitor = new TrackingVisitor();

  statement.accept(visitor);
  SwitchStatement.DEFAULT_LABEL.accept(visitor);
  expressionLabel.accept(visitor);
  labelBlock.accept(visitor);
  multiLabelsBlock.accept(visitor);

  assert.deepEqual(visitor.calls, [
    "switch",
    "default",
    "expression",
    "labelBlock",
    "multiLabelsBlock",
  ]);
});
