import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import { ImportsFragment } from "../../src/org/jd/core/v1/model/javafragment/ImportsFragment.ts";
import { ArrayVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ArrayVariableInitializer.ts";
import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { LocalVariableDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarator.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { NewInitializedArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewInitializedArray.ts";
import { LocalVariableDeclarationStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LocalVariableDeclarationStatement.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import type { Statement } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statement.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";
import { BooleanConstantToken } from "../../src/org/jd/core/v1/model/token/BooleanConstantToken.ts";
import { EndBlockToken } from "../../src/org/jd/core/v1/model/token/EndBlockToken.ts";
import { KeywordToken } from "../../src/org/jd/core/v1/model/token/KeywordToken.ts";
import { NumericConstantToken } from "../../src/org/jd/core/v1/model/token/NumericConstantToken.ts";
import { StartBlockToken } from "../../src/org/jd/core/v1/model/token/StartBlockToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { CompilationUnitVisitor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/CompilationUnitVisitor.ts";
import { TypeVisitorTokens } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/TypeVisitor.ts";
import { JavaFragmentToTokenProcessor } from "../../src/org/jd/core/v1/service/tokenizer/javafragmenttotoken/JavaFragmentToTokenProcessor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class EmptyLoader implements Loader {
  public canLoad(_internalName: string): boolean {
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    return null;
  }
}

class ProbeCompilationUnitVisitor extends CompilationUnitVisitor {
  public constructor() {
    super(new EmptyLoader(), "sample/Main", 52, new ImportsFragment(1));
    this.currentInternalTypeName = "sample/Main";
  }

  public emit(statement: Statement): DefaultList<Fragment> {
    this.fragments = this.createFragments();
    this.tokens = new TypeVisitorTokens(this);
    this.maxLineNumber = 0;
    statement.accept(this);
    return this.fragments;
  }
}

function record(token: Token): string {
  if (token instanceof StartBlockToken) {
    return `start:${String(token.getText())}`;
  }
  if (token instanceof EndBlockToken) {
    return `end:${String(token.getText())}`;
  }
  if (token instanceof KeywordToken) {
    return `keyword:${String(token.getKeyword())}`;
  }
  if (token instanceof NumericConstantToken) {
    return `numeric:${String(token.getText())}`;
  }
  if (token instanceof BooleanConstantToken) {
    return `boolean:${String(token.getValue())}`;
  }
  if (token instanceof TextToken) {
    return `text:${String(token.getText())}`;
  }
  return token.constructor.name;
}

test("array initializer keeps the declaration terminator on the replacement token list", () => {
  const initializer = new ArrayVariableInitializer(PrimitiveType.TYPE_INT);
  initializer.add(
    new ExpressionVariableInitializer(
      new IntegerConstantExpression(PrimitiveType.TYPE_INT, 1),
    ),
  );
  initializer.add(
    new ExpressionVariableInitializer(
      new IntegerConstantExpression(PrimitiveType.TYPE_INT, 2),
    ),
  );

  const declarator = new LocalVariableDeclarator("values", initializer);
  declarator.setDimension(1);
  const statement = new LocalVariableDeclarationStatement(
    PrimitiveType.TYPE_INT,
    declarator,
  );

  const message = new Message(new ProbeCompilationUnitVisitor().emit(statement));
  new JavaFragmentToTokenProcessor().process(message);
  const tokenList = message.getBody<DefaultList<Token>>();
  assert.notEqual(tokenList, null);
  const tokens = (tokenList as DefaultList<Token>).toArray().map(record);

  assert.deepEqual(tokens, [
    "start:",
    "keyword:int",
    "text: ",
    "text:values",
    "text:[]",
    "text: = ",
    "start:{",
    "text: ",
    "numeric:1",
    "text:, ",
    "numeric:2",
    "text: ",
    "end:}",
    "text:;",
    "end:",
  ]);
});

test("initialized-array return keeps one expression and the statement terminator", () => {
  const initializer = new ArrayVariableInitializer(PrimitiveType.TYPE_INT);
  initializer.add(
    new ExpressionVariableInitializer(
      new IntegerConstantExpression(41, PrimitiveType.TYPE_INT, 1),
    ),
  );
  initializer.add(
    new ExpressionVariableInitializer(
      new IntegerConstantExpression(42, PrimitiveType.TYPE_INT, 2),
    ),
  );

  const expression = new NewInitializedArray(
    40,
    PrimitiveType.TYPE_INT.createType(1),
    initializer,
  );
  const statement = new ReturnExpressionStatement(40, expression);
  const message = new Message(new ProbeCompilationUnitVisitor().emit(statement));
  new JavaFragmentToTokenProcessor().process(message);
  const tokenList = message.getBody<DefaultList<Token>>();
  assert.notEqual(tokenList, null);
  const tokens = (tokenList as DefaultList<Token>).toArray().map(record);

  assert.deepEqual(tokens, [
    "start:",
    "LineNumberToken",
    "keyword:return",
    "text: ",
    "LineNumberToken",
    "keyword:new",
    "text: ",
    "TypeReferenceToken",
    "text:[]",
    "text: ",
    "start:{",
    "text: ",
    "LineNumberToken",
    "numeric:1",
    "text:, ",
    "NewLineToken",
    "LineNumberToken",
    "numeric:2",
    "text: ",
    "end:}",
    "text:;",
    "end:",
  ]);
});
