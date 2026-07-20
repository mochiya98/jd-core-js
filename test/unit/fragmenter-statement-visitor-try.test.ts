import assert from "node:assert/strict";
import test from "node:test";

import { ClassDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ClassDeclaration.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { BreakStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BreakStatement.ts";
import { ContinueStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ContinueStatement.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/NoStatement.ts";
import {
  TryStatement,
  TryStatementCatchClause,
  TryStatementResource,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";
import { TypeDeclarationStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/TypeDeclarationStatement.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import {
  ExposedStatementVisitor,
  fragmentRecords,
  statementBlockGroupRecords,
} from "../support/fragmenterStatementVisitorObservations.ts";

function local(name: string, lineNumber: number): LocalVariableReferenceExpression {
  return new LocalVariableReferenceExpression(lineNumber, PrimitiveType.TYPE_INT, name);
}

test("emits try resources, catches, finally blocks, and shared grouping", () => {
  const catchClause = new TryStatementCatchClause(
    31,
    ObjectType.TYPE_RUNTIME_EXCEPTION,
    "failure",
    ContinueStatement.CONTINUE,
  );
  catchClause.addType(ObjectType.TYPE_EXCEPTION);

  const statement = new TryStatement(
    new DefaultList([
      new TryStatementResource(ObjectType.TYPE_STRING, "resource", local("source", 10)),
    ]),
    BreakStatement.BREAK,
    new DefaultList([catchClause]),
    BreakStatement.BREAK,
  );

  const fragments = new ExposedStatementVisitor().emit(statement);
  const record = fragmentRecords(fragments);
  assert.match(record, /keyword:try/);
  assert.match(record, /keyword:catch/);
  assert.match(record, /keyword:finally/);
  assert.match(record, /line:10;reference:String;text: ;text:resource;text: = ;line:10;text:source/);
  assert.match(record, /reference:RuntimeException;text:\|;reference:Exception/);
  assert.match(record, /text:failure;text:\);line:31/);
  assert.equal(
    statementBlockGroupRecords(fragments),
    "StartStatementsBlockFragment#1,EndStatementsBlockFragment#1,"
      + "StartStatementsBlockFragment#1,EndStatementsBlockFragment#1,"
      + "StartStatementsBlockFragment#1,EndStatementsBlockFragment#1",
  );
});

test("collapses the final empty catch and finally bodies into their headers", () => {
  const emptyCatch = new TryStatement(
    BreakStatement.BREAK,
    new DefaultList([new TryStatementCatchClause(
      0,
      ObjectType.TYPE_RUNTIME_EXCEPTION,
      "empty",
      NoStatement.NO_STATEMENT,
    )]),
    null,
  );
  const emptyFinally = new TryStatement(
    BreakStatement.BREAK,
    null,
    NoStatement.NO_STATEMENT,
  );

  assert.equal(
    fragmentRecords(new ExposedStatementVisitor().emit(emptyCatch)),
    "StartStatementsTryBlockFragment,SpacerFragment,"
      + "TokensFragment[keyword:break;text:;],SpacerFragment,"
      + "EndStatementsBlockFragment,"
      + "TokensFragment[keyword:catch;text: (;reference:RuntimeException;"
      + "text: ;text:empty;text:);text: ;text:{}]",
  );
  assert.equal(
    fragmentRecords(new ExposedStatementVisitor().emit(emptyFinally)),
    "StartStatementsTryBlockFragment,SpacerFragment,"
      + "TokensFragment[keyword:break;text:;],SpacerFragment,"
      + "EndStatementsBlockFragment,"
      + "TokensFragment[keyword:finally;text: ;text:{}]",
  );
});

test("appends a semicolon after a type declaration statement", () => {
  const declaration = new ClassDeclaration(0, "sample/Local", "Local", null);
  const record = fragmentRecords(
    new ExposedStatementVisitor().emit(new TypeDeclarationStatement(declaration)),
  );
  assert.equal(record, "TokensFragment[text:;]");
});

test("closes the try body before a null catch clause fails", () => {
  const catchClauses = new DefaultList<TryStatementCatchClause | null>();
  catchClauses.add(null);

  const failure = new ExposedStatementVisitor().failureRecord(
    new TryStatement(BreakStatement.BREAK, catchClauses, null),
  );

  assert.equal(
    failure,
    "NullPointerException|fragments="
      + "StartStatementsTryBlockFragment,SpacerFragment,"
      + "TokensFragment[keyword:break;text:;],SpacerFragment,"
      + "EndStatementsBlockFragment|tokens=keyword:break;text:;",
  );
});
