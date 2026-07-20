import assert from "node:assert/strict";
import test from "node:test";

import { TokensFragment } from "../../src/org/jd/core/v1/model/javafragment/TokensFragment.ts";
import { BreakStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BreakStatement.ts";
import { CommentStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/CommentStatement.ts";
import { ContinueStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ContinueStatement.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { IfStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/IfStatement.ts";
import { WhileStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/WhileStatement.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { StatementVisitor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/StatementVisitor.ts";
import {
  ExposedStatementVisitor,
  fragmentRecords,
  observeStatementVisitor,
} from "../support/fragmenterStatementVisitorObservations.ts";

test("reuses the return keyword stored by TokensFragment", () => {
  assert.strictEqual(
    StatementVisitor.RETURN,
    TokensFragment.RETURN_SEMICOLON.getTokens().get(0),
  );
});

test("emits the selected statement surface", () => {
  const observations = observeStatementVisitor();
  assert.deepEqual(Array.from(observations.keys()), [
    "keywords",
    "simple",
    "comments",
    "statements",
    "failures",
    "conditionals",
    "labels",
    "switches",
    "synchronized",
    "tries",
    "tryFailures",
    "typeDeclarations",
    "loops",
  ]);
  assert.match(observations.get("simple") ?? "", /returnIdentity|TokensFragment/);
  assert.match(observations.get("statements") ?? "", /SpaceSpacerFragment/);
  assert.match(observations.get("conditionals") ?? "", /StartSingleStatementBlockFragment/);
  assert.match(observations.get("conditionals") ?? "", /StartStatementsBlockFragment#1/);
  assert.match(observations.get("labels") ?? "", /text:outer;text::;text: /);
  assert.match(observations.get("switches") ?? "", /SpacerBetweenSwitchLabelBlock|SpacerFragment/);
  assert.match(observations.get("switches") ?? "", /keyword:default/);
  assert.match(observations.get("synchronized") ?? "", /text:\{\}/);
  assert.match(observations.get("tries") ?? "", /keyword:try/);
  assert.match(observations.get("tries") ?? "", /keyword:catch/);
  assert.match(observations.get("tries") ?? "", /keyword:finally/);
  assert.match(observations.get("tries") ?? "", /text:\{\}/);
  assert.match(observations.get("tryFailures") ?? "", /IndexOutOfBoundsException/);
  assert.match(observations.get("typeDeclarations") ?? "", /TokensFragment\[text:;\]/);
  assert.match(observations.get("loops") ?? "", /StartSingleStatementBlockFragment/);
  assert.match(observations.get("loops") ?? "", /StartStatementsBlockFragment/);
});

test("matches StringTokenizer newline omission and null timing", () => {
  const visitor = new ExposedStatementVisitor();
  assert.equal(
    fragmentRecords(visitor.emit(new CommentStatement("\nalpha\n\nbeta\n"))),
    "TokensFragment[start-marker:1;text:alpha;newline:1;text:beta;end-marker:1]",
  );
  assert.equal(
    fragmentRecords(visitor.emit(new CommentStatement("\n\n"))),
    "TokensFragment[end-marker:1]",
  );
  const repeated = visitor.emit(new CommentStatement("same\nsame")).get(0) as TokensFragment;
  assert.notStrictEqual(repeated.getTokens().get(1), repeated.getTokens().get(3));
  assert.throws(
    () => visitor.emit(new CommentStatement(null)),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
});

test("classifies loop bodies by emitted fragment count", () => {
  const condition = new LocalVariableReferenceExpression(
    1,
    PrimitiveType.TYPE_BOOLEAN,
    "condition",
  );
  const visitor = new ExposedStatementVisitor();

  const empty = fragmentRecords(visitor.emit(new WhileStatement(condition, NoStatement.NO_STATEMENT)));
  assert.equal(empty.includes("StartSingleStatementBlockFragment"), false);
  assert.match(empty, /text:;/);

  const one = fragmentRecords(visitor.emit(new WhileStatement(condition, BreakStatement.BREAK)));
  assert.match(one, /StartSingleStatementBlockFragment/);
  assert.equal(one.includes("StartStatementsBlockFragment"), false);

  const many = fragmentRecords(visitor.emit(new WhileStatement(
    condition,
    new Statements(BreakStatement.BREAK, new ContinueStatement(null)),
  )));
  assert.match(many, /StartStatementsBlockFragment/);
});

test("emits an if header and null-body semicolon", () => {
  const condition = new LocalVariableReferenceExpression(
    1,
    PrimitiveType.TYPE_BOOLEAN,
    "condition",
  );
  const visitor = new ExposedStatementVisitor();

  assert.equal(
    fragmentRecords(visitor.emit(new IfStatement(condition, null))),
    "LineNumberTokensFragment[keyword:if;text: ;start-block:(;line:1;text:condition;end-block:)],TokensFragment[text:;]",
  );
});
