import test from "node:test";

import type { Base } from "../../src/org/jd/core/v1/util/Base.ts";
import type { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import type { StatementVisitor } from "../../src/org/jd/core/v1/model/javasyntax/statement/StatementVisitor.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;

type Expect<Value extends true> = Value;
type Extends<Left, Right> = Left extends Right ? true : false;
type Parameter<Method> = Method extends (value: infer Value) => void
  ? Value
  : never;

type Marker<Name extends string> = Statement & { readonly kind: Name };
type StatementsValue = BaseStatement & { readonly kind: "statements" };

type AssertStatementValue = Marker<"assert">;
type BreakStatementValue = Marker<"break">;
type ByteCodeStatementValue = Marker<"byte-code">;
type CommentStatementValue = Marker<"comment">;
type ContinueStatementValue = Marker<"continue">;
type DoWhileStatementValue = Marker<"do-while">;
type ExpressionStatementValue = Marker<"expression">;
type ForEachStatementValue = Marker<"for-each">;
type ForStatementValue = Marker<"for">;
type IfStatementValue = Marker<"if">;
type IfElseStatementValue = Marker<"if-else">;
type LabelStatementValue = Marker<"label">;
type LambdaExpressionStatementValue = Marker<"lambda-expression">;
type LocalVariableDeclarationStatementValue = Marker<"local-variable">;
type NoStatementValue = Marker<"none">;
type ReturnExpressionStatementValue = Marker<"return-expression">;
type ReturnStatementValue = Marker<"return">;
type SwitchStatementValue = Marker<"switch">;
type SwitchStatementDefaultLabelValue = Marker<"switch-default-label">;
type SwitchStatementExpressionLabelValue = Marker<"switch-expression-label">;
type SwitchStatementLabelBlockValue = Marker<"switch-label-block">;
type SwitchStatementMultiLabelsBlockValue = Marker<"switch-multi-labels-block">;
type SynchronizedStatementValue = Marker<"synchronized">;
type ThrowStatementValue = Marker<"throw">;
type TryStatementValue = Marker<"try">;
type TryStatementResourceValue = Marker<"try-resource">;
type TryStatementCatchClauseValue = Marker<"try-catch-clause">;
type TypeDeclarationStatementValue = Marker<"type-declaration">;
type WhileStatementValue = Marker<"while">;

type ConcreteStatementVisitor = StatementVisitor<
  AssertStatementValue,
  BreakStatementValue,
  ByteCodeStatementValue,
  CommentStatementValue,
  ContinueStatementValue,
  DoWhileStatementValue,
  ExpressionStatementValue,
  ForEachStatementValue,
  ForStatementValue,
  IfStatementValue,
  IfElseStatementValue,
  LabelStatementValue,
  LambdaExpressionStatementValue,
  LocalVariableDeclarationStatementValue,
  NoStatementValue,
  ReturnExpressionStatementValue,
  ReturnStatementValue,
  StatementsValue,
  SwitchStatementValue,
  SwitchStatementDefaultLabelValue,
  SwitchStatementExpressionLabelValue,
  SwitchStatementLabelBlockValue,
  SwitchStatementMultiLabelsBlockValue,
  SynchronizedStatementValue,
  ThrowStatementValue,
  TryStatementValue,
  TryStatementResourceValue,
  TryStatementCatchClauseValue,
  TypeDeclarationStatementValue,
  WhileStatementValue
>;

type StatementVisitorHasExactMethods = Expect<
  Equal<
    keyof ConcreteStatementVisitor,
    | "visitAssertStatement"
    | "visitBreakStatement"
    | "visitByteCodeStatement"
    | "visitCommentStatement"
    | "visitContinueStatement"
    | "visitDoWhileStatement"
    | "visitExpressionStatement"
    | "visitForEachStatement"
    | "visitForStatement"
    | "visitIfStatement"
    | "visitIfElseStatement"
    | "visitLabelStatement"
    | "visitLambdaExpressionStatement"
    | "visitLocalVariableDeclarationStatement"
    | "visitNoStatement"
    | "visitReturnExpressionStatement"
    | "visitReturnStatement"
    | "visitStatements"
    | "visitSwitchStatement"
    | "visitSwitchStatementDefaultLabel"
    | "visitSwitchStatementExpressionLabel"
    | "visitSwitchStatementLabelBlock"
    | "visitSwitchStatementMultiLabelsBlock"
    | "visitSynchronizedStatement"
    | "visitThrowStatement"
    | "visitTryStatement"
    | "visitTryStatementResource"
    | "visitTryStatementCatchClause"
    | "visitTypeDeclarationStatement"
    | "visitWhileStatement"
  >
>;

type VisitorParameters = [
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitAssertStatement"]>, AssertStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitBreakStatement"]>, BreakStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitByteCodeStatement"]>, ByteCodeStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitCommentStatement"]>, CommentStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitContinueStatement"]>, ContinueStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitDoWhileStatement"]>, DoWhileStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitExpressionStatement"]>, ExpressionStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitForEachStatement"]>, ForEachStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitForStatement"]>, ForStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitIfStatement"]>, IfStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitIfElseStatement"]>, IfElseStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitLabelStatement"]>, LabelStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitLambdaExpressionStatement"]>, LambdaExpressionStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitLocalVariableDeclarationStatement"]>, LocalVariableDeclarationStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitNoStatement"]>, NoStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitReturnExpressionStatement"]>, ReturnExpressionStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitReturnStatement"]>, ReturnStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitStatements"]>, StatementsValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitSwitchStatement"]>, SwitchStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitSwitchStatementDefaultLabel"]>, SwitchStatementDefaultLabelValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitSwitchStatementExpressionLabel"]>, SwitchStatementExpressionLabelValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitSwitchStatementLabelBlock"]>, SwitchStatementLabelBlockValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitSwitchStatementMultiLabelsBlock"]>, SwitchStatementMultiLabelsBlockValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitSynchronizedStatement"]>, SynchronizedStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitThrowStatement"]>, ThrowStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitTryStatement"]>, TryStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitTryStatementResource"]>, TryStatementResourceValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitTryStatementCatchClause"]>, TryStatementCatchClauseValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitTypeDeclarationStatement"]>, TypeDeclarationStatementValue>>,
  Expect<Equal<Parameter<ConcreteStatementVisitor["visitWhileStatement"]>, WhileStatementValue>>,
];

const completeVisitor: ConcreteStatementVisitor = {
  visitAssertStatement() {},
  visitBreakStatement() {},
  visitByteCodeStatement() {},
  visitCommentStatement() {},
  visitContinueStatement() {},
  visitDoWhileStatement() {},
  visitExpressionStatement() {},
  visitForEachStatement() {},
  visitForStatement() {},
  visitIfStatement() {},
  visitIfElseStatement() {},
  visitLabelStatement() {},
  visitLambdaExpressionStatement() {},
  visitLocalVariableDeclarationStatement() {},
  visitNoStatement() {},
  visitReturnExpressionStatement() {},
  visitReturnStatement() {},
  visitStatements() {},
  visitSwitchStatement() {},
  visitSwitchStatementDefaultLabel() {},
  visitSwitchStatementExpressionLabel() {},
  visitSwitchStatementLabelBlock() {},
  visitSwitchStatementMultiLabelsBlock() {},
  visitSynchronizedStatement() {},
  visitThrowStatement() {},
  visitTryStatement() {},
  visitTryStatementResource() {},
  visitTryStatementCatchClause() {},
  visitTypeDeclarationStatement() {},
  visitWhileStatement() {},
};

const { visitWhileStatement: omittedVisitWhileStatement, ...visitorWithoutWhileStatement } =
  completeVisitor;
// @ts-expect-error Every Java StatementVisitor overload must remain mandatory.
const incompleteVisitor: ConcreteStatementVisitor = visitorWithoutWhileStatement;

type StatementProtocol = Expect<Extends<Statement, BaseStatement>>;
type BaseProtocol = Expect<Extends<BaseStatement, Base<Statement>>>;
type StatementAccept = Expect<
  Equal<Statement["accept"], (visitor: StatementVisitor) => void>
>;
type CatchClauseResult = Expect<
  Equal<
    BaseStatement<TryStatementCatchClauseValue>["getCatchClauses"],
    () => DefaultList<TryStatementCatchClauseValue>
  >
>;

type BaseStatementMembers = Expect<
  Equal<
    Exclude<keyof BaseStatement, keyof Base<Statement>>,
    | "accept"
    | "isBreakStatement"
    | "isContinueStatement"
    | "isExpressionStatement"
    | "isForStatement"
    | "isIfStatement"
    | "isIfElseStatement"
    | "isLabelStatement"
    | "isLambdaExpressionStatement"
    | "isLocalVariableDeclarationStatement"
    | "isMonitorEnterStatement"
    | "isMonitorExitStatement"
    | "isReturnStatement"
    | "isReturnExpressionStatement"
    | "isStatements"
    | "isSwitchStatement"
    | "isSwitchStatementLabelBlock"
    | "isSwitchStatementMultiLabelsBlock"
    | "isThrowStatement"
    | "isTryStatement"
    | "isWhileStatement"
    | "getCondition"
    | "getExpression"
    | "getMonitor"
    | "getElseStatements"
    | "getFinallyStatements"
    | "getStatements"
    | "getTryStatements"
    | "getInit"
    | "getUpdate"
    | "getCatchClauses"
    | "getLineNumber"
  >
>;

type PredicateMethods = [
  Expect<Equal<BaseStatement["isBreakStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isContinueStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isExpressionStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isForStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isIfStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isIfElseStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isLabelStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isLambdaExpressionStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isLocalVariableDeclarationStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isMonitorEnterStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isMonitorExitStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isReturnStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isReturnExpressionStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isStatements"], () => boolean>>,
  Expect<Equal<BaseStatement["isSwitchStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isSwitchStatementLabelBlock"], () => boolean>>,
  Expect<Equal<BaseStatement["isSwitchStatementMultiLabelsBlock"], () => boolean>>,
  Expect<Equal<BaseStatement["isThrowStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isTryStatement"], () => boolean>>,
  Expect<Equal<BaseStatement["isWhileStatement"], () => boolean>>,
];

type ExpressionGetters = [
  Expect<Equal<BaseStatement["getCondition"], () => Expression>>,
  Expect<Equal<BaseStatement["getExpression"], () => Expression>>,
  Expect<Equal<BaseStatement["getMonitor"], () => Expression>>,
  Expect<Equal<BaseStatement["getInit"], () => BaseExpression>>,
  Expect<Equal<BaseStatement["getUpdate"], () => BaseExpression>>,
];

type StatementGetters = [
  Expect<Equal<BaseStatement["getElseStatements"], () => BaseStatement>>,
  Expect<Equal<BaseStatement["getFinallyStatements"], () => BaseStatement>>,
  Expect<Equal<BaseStatement["getStatements"], () => BaseStatement>>,
  Expect<Equal<BaseStatement["getTryStatements"], () => BaseStatement>>,
];

type LineNumber = Expect<Equal<BaseStatement["getLineNumber"], () => number>>;

test("statement protocol compile-time contracts are loaded", () => {});

void completeVisitor;
void omittedVisitWhileStatement;
void incompleteVisitor;
void (0 as unknown as StatementVisitorHasExactMethods);
void (0 as unknown as VisitorParameters);
void (0 as unknown as StatementProtocol);
void (0 as unknown as BaseProtocol);
void (0 as unknown as StatementAccept);
void (0 as unknown as CatchClauseResult);
void (0 as unknown as BaseStatementMembers);
void (0 as unknown as PredicateMethods);
void (0 as unknown as ExpressionGetters);
void (0 as unknown as StatementGetters);
void (0 as unknown as LineNumber);
