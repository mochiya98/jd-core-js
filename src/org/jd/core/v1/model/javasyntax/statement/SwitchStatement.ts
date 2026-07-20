/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { DefaultList } from "../../../util/DefaultList.ts";
import type { Expression } from "../expression/Expression.ts";
import { BaseStatement } from "./BaseStatement.ts";
import type { Statement } from "./Statement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    const error = new Error();
    error.name = "NullPointerException";
    throw error;
  }

  return value;
}

export interface SwitchStatementLabel extends Statement {}

export class SwitchStatementDefaultLabel
  extends BaseStatement
  implements SwitchStatementLabel
{
  protected constructor() {
    super();
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitSwitchStatementDefaultLabel(this);
  }

  public override toString(): string {
    return "DefaultLabel";
  }
}

function createDefaultLabelSingleton(): SwitchStatementDefaultLabel {
  const constructor = SwitchStatementDefaultLabel as unknown as {
    new (): SwitchStatementDefaultLabel;
  };
  return new constructor();
}

export class SwitchStatementExpressionLabel
  extends BaseStatement
  implements SwitchStatementLabel
{
  protected expression: Expression | null;

  public constructor(expression: Expression | null) {
    super();
    this.expression = expression;
  }

  public override getExpression(): Expression {
    return this.expression as Expression;
  }

  public setExpression(expression: Expression | null): void {
    this.expression = expression;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitSwitchStatementExpressionLabel(this);
  }

  public override toString(): string {
    const expressionText = String(
      requireJavaReference(this.expression).toString(),
    );
    return `ExpressionLabel{${expressionText}}`;
  }
}

export abstract class SwitchStatementBlock
  extends BaseStatement
  implements Statement
{
  protected statements: BaseStatement | null;

  protected constructor(statements: BaseStatement | null) {
    super();
    this.statements = statements;
  }

  public override getStatements(): BaseStatement {
    return this.statements as BaseStatement;
  }
}

export class SwitchStatementLabelBlock extends SwitchStatementBlock {
  protected label: SwitchStatementLabel | null;

  public constructor(
    label: SwitchStatementLabel | null,
    statements: BaseStatement | null,
  ) {
    super(statements);
    this.label = label;
  }

  public getLabel(): SwitchStatementLabel {
    return this.label as SwitchStatementLabel;
  }

  public override isSwitchStatementLabelBlock(): boolean {
    return true;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitSwitchStatementLabelBlock(this);
  }

  public override toString(): string {
    const labelText = String(requireJavaReference(this.label).toString());
    return `LabelBlock{label=${labelText}}`;
  }
}

export class SwitchStatementMultiLabelsBlock extends SwitchStatementBlock {
  protected labels: DefaultList<SwitchStatementLabel | null> | null;

  public constructor(
    labels: DefaultList<SwitchStatementLabel | null> | null,
    statements: BaseStatement | null,
  ) {
    super(statements);
    this.labels = labels;
  }

  public getLabels(): DefaultList<SwitchStatementLabel | null> {
    return this.labels as DefaultList<SwitchStatementLabel | null>;
  }

  public override isSwitchStatementMultiLabelsBlock(): boolean {
    return true;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitSwitchStatementMultiLabelsBlock(this);
  }

  public override toString(): string {
    const labelsText = String(requireJavaReference(this.labels).toString());
    return `MultiLabelsBlock{labels=${labelsText}}`;
  }
}

export class SwitchStatement extends BaseStatement implements Statement {
  public static readonly DefaultLabel = SwitchStatementDefaultLabel;
  public static readonly ExpressionLabel = SwitchStatementExpressionLabel;
  public static readonly Block = SwitchStatementBlock;
  public static readonly LabelBlock = SwitchStatementLabelBlock;
  public static readonly MultiLabelsBlock = SwitchStatementMultiLabelsBlock;
  public static readonly DEFAULT_LABEL: SwitchStatementDefaultLabel =
    createDefaultLabelSingleton();

  protected condition: Expression | null;
  protected blocks: DefaultList<SwitchStatementBlock | null> | null;

  public constructor(
    condition: Expression | null,
    blocks: DefaultList<SwitchStatementBlock | null> | null,
  ) {
    super();
    this.condition = condition;
    this.blocks = blocks;
  }

  public override getCondition(): Expression {
    return this.condition as Expression;
  }

  public setCondition(condition: Expression | null): void {
    this.condition = condition;
  }

  public getBlocks(): DefaultList<SwitchStatementBlock | null> {
    return this.blocks as DefaultList<SwitchStatementBlock | null>;
  }

  public override isSwitchStatement(): boolean {
    return true;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitSwitchStatement(this);
  }
}
