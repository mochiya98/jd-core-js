import assert from "node:assert/strict";
import test from "node:test";

import { LocalVariableDeclarators } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarators.ts";
import { CommentExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CommentExpression.ts";
import { ConstructorInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ConstructorInvocationExpression.ts";
import { SuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { LocalVariableDeclarationStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LocalVariableDeclarationStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { ClassFileLocalVariableDeclarator } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileLocalVariableDeclarator.ts";
import { Frame } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/Frame.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";

class InspectableFrame extends Frame {
  public runMergeDeclarations(): void {
    this.mergeDeclarations();
  }
}

class LoggingPrimitiveLocalVariable extends PrimitiveLocalVariable {
  private readonly log: string[];

  public constructor(index: number, name: string, log: string[]) {
    super(index, 1, PrimitiveType.TYPE_INT, name);
    this.log = log;
  }

  public override setDeclared(declared: boolean): void {
    super.setDeclared(declared);

    if (declared) {
      this.log.push(this.getName() ?? "null");
    }
  }
}

function constructorCall(): ExpressionStatement {
  return new ExpressionStatement(
    new ConstructorInvocationExpression(
      ObjectType.TYPE_OBJECT,
      "()V",
      null,
    ),
  );
}

function superConstructorCall(): ExpressionStatement {
  return new ExpressionStatement(
    new SuperConstructorInvocationExpression(
      ObjectType.TYPE_OBJECT,
      "()V",
      null,
    ),
  );
}

function declaration(
  type: Type,
  variable: PrimitiveLocalVariable,
  lineNumber: number,
): LocalVariableDeclarationStatement {
  return new LocalVariableDeclarationStatement(
    type,
    new ClassFileLocalVariableDeclarator(lineNumber, variable, null),
  );
}

function declaratorVariable(
  statement: LocalVariableDeclarationStatement,
): PrimitiveLocalVariable {
  const declarator = statement.getLocalVariableDeclarators();
  assert.ok(declarator instanceof ClassFileLocalVariableDeclarator);
  const variable = declarator.getLocalVariable();
  assert.ok(variable instanceof PrimitiveLocalVariable);
  return variable;
}

test("Frame inserts start-block declarations after a non-final constructor invocation in reverse-slot traversal order", () => {
  const root = new Frame(null, null);
  const statements = new Statements();
  const frame = new Frame(root, statements);
  root.addChild(frame);
  const low = new PrimitiveLocalVariable(2, 1, PrimitiveType.TYPE_INT, "low");
  const older = new PrimitiveLocalVariable(5, 1, PrimitiveType.TYPE_INT, "older");
  const newer = new PrimitiveLocalVariable(5, 1, PrimitiveType.TYPE_INT, "newer");
  const high = new PrimitiveLocalVariable(9, 1, PrimitiveType.TYPE_INT, "high");
  frame.addLocalVariable(low);
  frame.addLocalVariable(older);
  frame.addLocalVariable(newer);
  frame.addLocalVariable(high);

  const prefix = new ExpressionStatement(new CommentExpression("prefix"));
  const invocation = superConstructorCall();
  const tail = new ExpressionStatement(new CommentExpression("tail"));
  statements.add(prefix);
  statements.add(invocation);
  statements.add(tail);

  frame.createDeclarations(false);

  assert.equal(statements.size(), 7);
  assert.equal(statements.get(0), prefix);
  assert.equal(statements.get(1), invocation);
  assert.deepEqual(
    [2, 3, 4, 5].map((index) => {
      const statement = statements.get(index);
      assert.ok(statement instanceof LocalVariableDeclarationStatement);
      return declaratorVariable(statement);
    }),
    [low, older, newer, high],
  );
  assert.equal(statements.get(6), tail);
  assert.equal(low.isDeclared(), true);
  assert.equal(older.isDeclared(), true);
  assert.equal(newer.isDeclared(), true);
  assert.equal(high.isDeclared(), true);
});

test("Frame resets constructor insertion to block start when the invocation is the final statement", () => {
  const root = new Frame(null, null);
  const statements = new Statements();
  const frame = new Frame(root, statements);
  const variable = new PrimitiveLocalVariable(
    3,
    1,
    PrimitiveType.TYPE_INT,
    "value",
  );
  frame.addLocalVariable(variable);
  const invocation = constructorCall();
  statements.add(invocation);

  frame.createDeclarations(false);

  assert.equal(statements.size(), 2);
  const first = statements.get(0);
  assert.ok(first instanceof LocalVariableDeclarationStatement);
  assert.equal(declaratorVariable(first), variable);
  assert.equal(statements.get(1), invocation);
});

test("Frame merges adjacent same-line primitive declarations and preserves declarator identity", () => {
  const statements = new Statements();
  const frame = new InspectableFrame(new Frame(null, null), statements);
  const firstVariable = new PrimitiveLocalVariable(
    1,
    0,
    PrimitiveType.MAYBE_BYTE_TYPE,
    "first",
  );
  const secondVariable = new PrimitiveLocalVariable(
    2,
    0,
    PrimitiveType.TYPE_BYTE,
    "second",
  );
  const thirdVariable = new PrimitiveLocalVariable(
    3,
    0,
    PrimitiveType.TYPE_BYTE,
    "third",
  );
  const first = declaration(PrimitiveType.MAYBE_BYTE_TYPE, firstVariable, 40);
  const second = declaration(PrimitiveType.TYPE_BYTE, secondVariable, 40);
  const third = declaration(PrimitiveType.TYPE_BYTE, thirdVariable, 40);
  const firstDeclarator = first.getLocalVariableDeclarators();
  const secondDeclarator = second.getLocalVariableDeclarators();
  const thirdDeclarator = third.getLocalVariableDeclarators();
  const tail = new ExpressionStatement(new CommentExpression("tail"));
  statements.add(first);
  statements.add(second);
  statements.add(third);
  statements.add(tail);

  frame.runMergeDeclarations();

  assert.equal(statements.size(), 2);
  const merged = statements.get(0);
  assert.ok(merged instanceof LocalVariableDeclarationStatement);
  assert.equal(merged.getType(), PrimitiveType.TYPE_BYTE);
  const declarators = merged.getLocalVariableDeclarators();
  assert.ok(declarators instanceof LocalVariableDeclarators);
  assert.equal(declarators.size(), 3);
  assert.equal(declarators.get(0), firstDeclarator);
  assert.equal(declarators.get(1), secondDeclarator);
  assert.equal(declarators.get(2), thirdDeclarator);
  assert.equal(statements.get(1), tail);
});

test("Frame keeps line-number boundaries and the createDeclarations merge gate", () => {
  const withoutLineNumbers = new Statements();
  const withoutMerge = new Frame(new Frame(null, null), withoutLineNumbers);
  withoutLineNumbers.add(
    declaration(
      PrimitiveType.TYPE_INT,
      new PrimitiveLocalVariable(1, 0, PrimitiveType.TYPE_INT, "a"),
      10,
    ),
  );
  withoutLineNumbers.add(
    declaration(
      PrimitiveType.TYPE_INT,
      new PrimitiveLocalVariable(2, 0, PrimitiveType.TYPE_INT, "b"),
      10,
    ),
  );

  withoutMerge.createDeclarations(false);
  assert.equal(withoutLineNumbers.size(), 2);

  const differentLines = new Statements();
  const lineFrame = new InspectableFrame(new Frame(null, null), differentLines);
  differentLines.add(
    declaration(
      PrimitiveType.TYPE_INT,
      new PrimitiveLocalVariable(1, 0, PrimitiveType.TYPE_INT, "a"),
      10,
    ),
  );
  differentLines.add(
    declaration(
      PrimitiveType.TYPE_INT,
      new PrimitiveLocalVariable(2, 0, PrimitiveType.TYPE_INT, "b"),
      11,
    ),
  );

  lineFrame.runMergeDeclarations();
  assert.equal(differentLines.size(), 2);
});

test("Frame merges equal object bases across dimensions and writes dimensions onto original declarators", () => {
  const statements = new Statements();
  const frame = new InspectableFrame(new Frame(null, null), statements);
  const firstType = new ObjectType("p/Value", "p.Value", "Value", 1);
  const secondType = new ObjectType("p/Value", "p.Value", "Value", 2);
  const first = declaration(
    firstType,
    new PrimitiveLocalVariable(1, 0, PrimitiveType.TYPE_INT, "first"),
    50,
  );
  const second = declaration(
    secondType,
    new PrimitiveLocalVariable(2, 0, PrimitiveType.TYPE_INT, "second"),
    50,
  );
  const firstDeclarator = first.getLocalVariableDeclarators();
  const secondDeclarator = second.getLocalVariableDeclarators();
  statements.add(first);
  statements.add(second);

  frame.runMergeDeclarations();

  assert.equal(statements.size(), 1);
  const merged = statements.getFirst();
  assert.ok(merged instanceof LocalVariableDeclarationStatement);
  const mergedType = merged.getType();
  assert.ok(mergedType !== null);
  assert.equal(mergedType.getName(), "Value");
  assert.equal(mergedType.getDimension(), 0);
  const declarators = merged.getLocalVariableDeclarators();
  assert.ok(declarators instanceof LocalVariableDeclarators);
  assert.equal(declarators.get(0), firstDeclarator);
  assert.equal(declarators.get(1), secondDeclarator);
  assert.equal(declarators.get(0).getDimension(), 1);
  assert.equal(declarators.get(1).getDimension(), 2);
});

test("Frame creates declarations recursively in parent, child, and sibling order", () => {
  const log: string[] = [];
  const root = new Frame(null, null);
  const parent = new Frame(root, new Statements());
  const firstChild = new Frame(parent, new Statements());
  const grandchild = new Frame(firstChild, new Statements());
  const secondChild = new Frame(parent, new Statements());
  root.addChild(parent);
  parent.addChild(firstChild);
  firstChild.addChild(grandchild);
  parent.addChild(secondChild);

  parent.addLocalVariable(new LoggingPrimitiveLocalVariable(1, "parent", log));
  firstChild.addLocalVariable(
    new LoggingPrimitiveLocalVariable(1, "firstChild", log),
  );
  grandchild.addLocalVariable(
    new LoggingPrimitiveLocalVariable(1, "grandchild", log),
  );
  secondChild.addLocalVariable(
    new LoggingPrimitiveLocalVariable(1, "secondChild", log),
  );

  parent.createDeclarations(false);

  assert.deepEqual(log, ["parent", "firstChild", "grandchild", "secondChild"]);
});
