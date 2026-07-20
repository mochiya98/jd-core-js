/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { LocalVariableDeclaration } from "../declaration/LocalVariableDeclaration.ts";
import type { BaseExpression } from "../expression/BaseExpression.ts";
import type { Expression } from "../expression/Expression.ts";
import { BaseStatement } from "./BaseStatement.ts";
import type { Statement } from "./Statement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

export class ForStatement extends BaseStatement implements Statement {
  protected declaration: LocalVariableDeclaration | null = null;
  protected init: BaseExpression | null = null;
  protected condition: Expression | null;
  protected update: BaseExpression | null;
  protected statements: BaseStatement | null;

  public constructor(
    declaration: LocalVariableDeclaration | null,
    condition: Expression | null,
    update: BaseExpression | null,
    statements: BaseStatement | null,
  );
  public constructor(
    init: BaseExpression | null,
    condition: Expression | null,
    update: BaseExpression | null,
    statements: BaseStatement | null,
  );
  public constructor(
    declarationOrInit: LocalVariableDeclaration | BaseExpression | null,
    condition: Expression | null,
    update: BaseExpression | null,
    statements: BaseStatement | null,
  ) {
    super();

    if (declarationOrInit instanceof LocalVariableDeclaration) {
      this.declaration = declarationOrInit;
    } else {
      this.init = declarationOrInit;
    }

    this.condition = condition;
    this.update = update;
    this.statements = statements;
  }

  public getDeclaration(): LocalVariableDeclaration | null {
    return this.declaration;
  }

  public setDeclaration(declaration: LocalVariableDeclaration | null): void {
    this.declaration = declaration;
  }

  public override getInit(): BaseExpression {
    return this.init as BaseExpression;
  }

  public setInit(init: BaseExpression | null): void {
    this.init = init;
  }

  public override getCondition(): Expression {
    return this.condition as Expression;
  }

  public setCondition(condition: Expression | null): void {
    this.condition = condition;
  }

  public override getUpdate(): BaseExpression {
    return this.update as BaseExpression;
  }

  public setUpdate(update: BaseExpression | null): void {
    this.update = update;
  }

  public override getStatements(): BaseStatement {
    return this.statements as BaseStatement;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitForStatement(this);
  }

  public override toString(): string {
    return `ForStatement{${String(this.declaration)} or ${String(this.init)}; ${String(this.condition)}; ${String(this.update)}}`;
  }
}
