/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../util/DefaultList.ts";
import type { Expression } from "../expression/Expression.ts";
import type { ObjectType } from "../type/ObjectType.ts";
import { BaseStatement } from "./BaseStatement.ts";
import type { Statement } from "./Statement.ts";
import type { StatementVisitor } from "./StatementVisitor.ts";

export class TryStatementResource extends BaseStatement implements Statement {
  protected type: ObjectType | null;
  protected name: string | null;
  protected expression: Expression | null;

  public constructor(
    type: ObjectType | null,
    name: string | null,
    expression: Expression | null,
  ) {
    super();
    this.type = type;
    this.name = name;
    this.expression = expression;
  }

  public getType(): ObjectType {
    return this.type as ObjectType;
  }

  public getName(): string {
    return this.name as string;
  }

  public override getExpression(): Expression {
    return this.expression as Expression;
  }

  public setExpression(expression: Expression | null): void {
    this.expression = expression;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitTryStatementResource(this);
  }
}

export class TryStatementCatchClause
  extends BaseStatement
  implements Statement
{
  protected lineNumber: number;
  protected type: ObjectType | null;
  protected otherTypes: DefaultList<ObjectType | null> | null = null;
  protected name: string | null;
  protected statements: BaseStatement | null;

  public constructor(
    lineNumber: number,
    type: ObjectType | null,
    name: string | null,
    statements: BaseStatement | null,
  ) {
    super();
    this.lineNumber = lineNumber | 0;
    this.type = type;
    this.name = name;
    this.statements = statements;
  }

  public override getLineNumber(): number {
    return this.lineNumber;
  }

  public getType(): ObjectType {
    return this.type as ObjectType;
  }

  public getOtherTypes(): DefaultList<ObjectType> {
    return this.otherTypes as DefaultList<ObjectType>;
  }

  public getName(): string {
    return this.name as string;
  }

  public override getStatements(): BaseStatement {
    return this.statements as BaseStatement;
  }

  public addType(type: ObjectType | null): void {
    if (this.otherTypes === null) {
      this.otherTypes = new DefaultList<ObjectType | null>();
    }

    this.otherTypes.add(type);
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitTryStatementCatchClause(this);
  }
}

export class TryStatement
  extends BaseStatement<TryStatementCatchClause>
  implements Statement
{
  public static readonly Resource = TryStatementResource;
  public static readonly CatchClause = TryStatementCatchClause;

  protected resources: DefaultList<TryStatementResource | null> | null;
  protected tryStatements: BaseStatement | null;
  protected catchClauses: DefaultList<TryStatementCatchClause | null> | null;
  protected finallyStatements: BaseStatement | null;

  public constructor(
    tryStatements: BaseStatement | null,
    catchClauses: DefaultList<TryStatementCatchClause | null> | null,
    finallyStatements: BaseStatement | null,
  );
  public constructor(
    resources: DefaultList<TryStatementResource | null> | null,
    tryStatements: BaseStatement | null,
    catchClauses: DefaultList<TryStatementCatchClause | null> | null,
    finallyStatements: BaseStatement | null,
  );
  public constructor(
    resourcesOrTryStatements:
      | DefaultList<TryStatementResource | null>
      | BaseStatement
      | null,
    tryStatementsOrCatchClauses:
      | BaseStatement
      | DefaultList<TryStatementCatchClause | null>
      | null,
    catchClausesOrFinallyStatements:
      | DefaultList<TryStatementCatchClause | null>
      | BaseStatement
      | null,
    finallyStatements?: BaseStatement | null,
  ) {
    super();

    if (arguments.length === 3) {
      this.resources = null;
      this.tryStatements = resourcesOrTryStatements as BaseStatement | null;
      this.catchClauses =
        tryStatementsOrCatchClauses as DefaultList<TryStatementCatchClause | null> | null;
      this.finallyStatements =
        catchClausesOrFinallyStatements as BaseStatement | null;
    } else {
      this.resources =
        resourcesOrTryStatements as DefaultList<TryStatementResource | null> | null;
      this.tryStatements = tryStatementsOrCatchClauses as BaseStatement | null;
      this.catchClauses =
        catchClausesOrFinallyStatements as DefaultList<TryStatementCatchClause | null> | null;
      this.finallyStatements = finallyStatements as BaseStatement | null;
    }
  }

  public getResources(): DefaultList<TryStatementResource> {
    return this.resources as DefaultList<TryStatementResource>;
  }

  public override getTryStatements(): BaseStatement {
    return this.tryStatements as BaseStatement;
  }

  public setTryStatements(tryStatements: BaseStatement | null): void {
    this.tryStatements = tryStatements;
  }

  public override getCatchClauses(): DefaultList<TryStatementCatchClause> {
    return this.catchClauses as DefaultList<TryStatementCatchClause>;
  }

  public override getFinallyStatements(): BaseStatement {
    return this.finallyStatements as BaseStatement;
  }

  public setFinallyStatements(finallyStatements: BaseStatement | null): void {
    this.finallyStatements = finallyStatements;
  }

  public override isTryStatement(): boolean {
    return true;
  }

  public override accept(visitor: StatementVisitor): void {
    visitor.visitTryStatement(this);
  }
}
