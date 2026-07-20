/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../../../../util/DefaultList.ts";
import type { BaseStatement } from "../../../../../../model/javasyntax/statement/BaseStatement.ts";
import {
  TryStatement,
  TryStatementCatchClause,
  TryStatementResource,
} from "../../../../../../model/javasyntax/statement/TryStatement.ts";
import type { ObjectType } from "../../../../../../model/javasyntax/type/ObjectType.ts";
import type { AbstractLocalVariable } from "../../localvariable/AbstractLocalVariable.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class ClassFileTryStatementCatchClause extends TryStatementCatchClause {
  protected localVariable: AbstractLocalVariable | null;

  public constructor(
    lineNumber: number,
    type: ObjectType | null,
    localVariable: AbstractLocalVariable | null,
    statements: BaseStatement | null,
  ) {
    super(lineNumber, type, null, statements);
    this.localVariable = localVariable;
  }

  public getLocalVariable(): AbstractLocalVariable {
    return this.localVariable as AbstractLocalVariable;
  }

  public override getName(): string {
    if (this.localVariable === null) {
      throw javaError("NullPointerException");
    }

    return this.localVariable.getName() as string;
  }
}

const ClassFileTryStatementRuntime = class ClassFileTryStatement extends TryStatement {
  protected jsr: boolean;
  protected eclipse: boolean;

  public constructor(
    tryStatements: BaseStatement | null,
    catchClauses: DefaultList<TryStatementCatchClause | null> | null,
    finallyStatements: BaseStatement | null,
    jsr: boolean,
    eclipse: boolean,
  );
  public constructor(
    resources: DefaultList<TryStatementResource | null> | null,
    tryStatements: BaseStatement | null,
    catchClauses: DefaultList<TryStatementCatchClause | null> | null,
    finallyStatements: BaseStatement | null,
    jsr: boolean,
    eclipse: boolean,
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
    finallyStatementsOrJsr: BaseStatement | boolean | null,
    jsrOrEclipse: boolean,
    eclipse?: boolean,
  ) {
    if (arguments.length === 5) {
      super(
        resourcesOrTryStatements as BaseStatement | null,
        tryStatementsOrCatchClauses as DefaultList<TryStatementCatchClause | null> | null,
        catchClausesOrFinallyStatements as BaseStatement | null,
      );
      this.jsr = finallyStatementsOrJsr as boolean;
      this.eclipse = jsrOrEclipse;
    } else {
      super(
        resourcesOrTryStatements as DefaultList<TryStatementResource | null> | null,
        tryStatementsOrCatchClauses as BaseStatement | null,
        catchClausesOrFinallyStatements as DefaultList<TryStatementCatchClause | null> | null,
        finallyStatementsOrJsr as BaseStatement | null,
      );
      this.jsr = jsrOrEclipse;
      this.eclipse = eclipse as boolean;
    }
  }

  public addResources(
    resources: DefaultList<TryStatementResource | null> | null,
  ): void {
    if (resources !== null) {
      if (this.resources === null) {
        this.resources = resources;
      } else {
        this.resources.addAll(resources);
      }
    }
  }

  public isJsr(): boolean {
    return this.jsr;
  }

  public isEclipse(): boolean {
    return this.eclipse;
  }
};

export interface ClassFileTryStatement extends TryStatement {
  addResources(
    resources: DefaultList<TryStatementResource | null> | null,
  ): void;

  isJsr(): boolean;

  isEclipse(): boolean;
}

interface ClassFileTryStatementConstructor {
  new (
    tryStatements: BaseStatement | null,
    catchClauses: DefaultList<TryStatementCatchClause | null> | null,
    finallyStatements: BaseStatement | null,
    jsr: boolean,
    eclipse: boolean,
  ): ClassFileTryStatement;
  new (
    resources: DefaultList<TryStatementResource | null> | null,
    tryStatements: BaseStatement | null,
    catchClauses: DefaultList<TryStatementCatchClause | null> | null,
    finallyStatements: BaseStatement | null,
    jsr: boolean,
    eclipse: boolean,
  ): ClassFileTryStatement;
  readonly prototype: ClassFileTryStatement;
  readonly Resource: typeof TryStatementResource;
  readonly CatchClause: typeof ClassFileTryStatementCatchClause;
}

export const ClassFileTryStatement = Object.assign(
  ClassFileTryStatementRuntime,
  { CatchClause: ClassFileTryStatementCatchClause },
) as unknown as ClassFileTryStatementConstructor;
