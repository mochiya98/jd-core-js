import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { LineNumberTokensFragment } from "../../src/org/jd/core/v1/model/javafragment/LineNumberTokensFragment.ts";
import { ImportsFragment } from "../../src/org/jd/core/v1/model/javafragment/ImportsFragment.ts";
import { TokensFragment } from "../../src/org/jd/core/v1/model/javafragment/TokensFragment.ts";
import { ArrayVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ArrayVariableInitializer.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { FormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameter.ts";
import { FormalParameters } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameters.ts";
import { MemberDeclarations } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclarations.ts";
import { ArrayExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ArrayExpression.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { BooleanExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BooleanExpression.ts";
import { CastExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CastExpression.ts";
import { CommentExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CommentExpression.ts";
import { ConstructorInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ConstructorInvocationExpression.ts";
import { ConstructorReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ConstructorReferenceExpression.ts";
import { DoubleConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/DoubleConstantExpression.ts";
import { EnumConstantReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/EnumConstantReferenceExpression.ts";
import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import type { ExpressionVisitor as ModelExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { FloatConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FloatConstantExpression.ts";
import { InstanceOfExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/InstanceOfExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LambdaFormalParametersExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LambdaFormalParametersExpression.ts";
import { LambdaIdentifiersExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LambdaIdentifiersExpression.ts";
import { LengthExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LengthExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { LongConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LongConstantExpression.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { MethodReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodReferenceExpression.ts";
import { NewArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewArray.ts";
import { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import { NewInitializedArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewInitializedArray.ts";
import { NullExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NullExpression.ts";
import { ObjectTypeReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import { ParenthesesExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ParenthesesExpression.ts";
import { PostOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PostOperatorExpression.ts";
import { PreOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/PreOperatorExpression.ts";
import { StringConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/StringConstantExpression.ts";
import { SuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import { SuperExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/SuperExpression.ts";
import { TernaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/TernaryOperatorExpression.ts";
import { ThisExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ThisExpression.ts";
import { TypeReferenceDotClassExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import { LambdaExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LambdaExpressionStatement.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { BooleanConstantToken } from "../../src/org/jd/core/v1/model/token/BooleanConstantToken.ts";
import { CharacterConstantToken } from "../../src/org/jd/core/v1/model/token/CharacterConstantToken.ts";
import { EndBlockToken } from "../../src/org/jd/core/v1/model/token/EndBlockToken.ts";
import { EndMarkerToken } from "../../src/org/jd/core/v1/model/token/EndMarkerToken.ts";
import { KeywordToken } from "../../src/org/jd/core/v1/model/token/KeywordToken.ts";
import { LineNumberToken } from "../../src/org/jd/core/v1/model/token/LineNumberToken.ts";
import { NumericConstantToken } from "../../src/org/jd/core/v1/model/token/NumericConstantToken.ts";
import { ReferenceToken } from "../../src/org/jd/core/v1/model/token/ReferenceToken.ts";
import { StartBlockToken } from "../../src/org/jd/core/v1/model/token/StartBlockToken.ts";
import { StartMarkerToken } from "../../src/org/jd/core/v1/model/token/StartMarkerToken.ts";
import { StringConstantToken } from "../../src/org/jd/core/v1/model/token/StringConstantToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { ExpressionVisitor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/ExpressionVisitor.ts";
import { TypeVisitorTokens } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/TypeVisitor.ts";

class EmptyLoader implements Loader {
  public canLoad(_internalName: string): boolean {
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    return null;
  }
}

class ExposedVisitor extends ExpressionVisitor {
  public readonly observedParameterFlags: boolean[] = [];
  public readonly observedBodyContexts: string[] = [];

  public beginTokens(): TypeVisitorTokens {
    const value = new TypeVisitorTokens(this);
    this.tokens = value;
    return value;
  }

  public emit(expression: BaseExpression): TypeVisitorTokens {
    const value = this.beginTokens();
    expression.accept(this);
    return value;
  }

  public setCurrentInternalTypeName(value: string | null): void {
    this.currentInternalTypeName = value;
  }

  public setContext(
    internalName: string | null,
    typeName: string | null,
    names: Set<string>,
  ): void {
    this.currentInternalTypeName = internalName;
    this.currentTypeName = typeName;
    this.currentMethodParamNames = names;
  }

  public pushContext(): void {
    this.storeContext();
  }

  public popContext(): void {
    this.restoreContext();
  }

  public contextState(): [string | null, string | null, Set<string>] {
    return [
      this.currentInternalTypeName,
      this.currentTypeName,
      this.currentMethodParamNames,
    ];
  }

  public addCurrentTokensFragment(): void {
    this.fragments.addTokensFragment(this.tokens as TypeVisitorTokens);
  }

  public fragmentsValue() {
    return this.fragments;
  }

  public diamondSupported(): boolean {
    return this.diamondOperatorSupported;
  }

  public setInExpressionFlag(value: boolean): void {
    this.inExpressionFlag = value;
  }

  public getInExpressionFlag(): boolean {
    return this.inExpressionFlag;
  }

  public currentTokenRecords(): string[] {
    return records(this.tokens as TypeVisitorTokens);
  }

  public replaceCurrentTokens(text: string): void {
    this.tokens = new TypeVisitorTokens(this);
    this.currentTokens().add(new TextToken(text));
  }

  public fragmentClasses(): string[] {
    return Array.from(this.fragments, (fragment) => fragment.constructor.name);
  }

  public visitFlagProbe(expression: FlagProbeExpression): void {
    this.observedParameterFlags.push(this.inExpressionFlag);
    this.visitLocalVariableReferenceExpression(expression);
  }

  public override visitArrayVariableInitializer(_initializer: ArrayVariableInitializer): void {
    (this.tokens as TypeVisitorTokens).add(new TextToken("{init}"));
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.observedBodyContexts.push(
      `${this.currentInternalTypeName}|${this.currentTypeName}|${declaration.getInternalTypeName()}`,
    );
    (this.tokens as TypeVisitorTokens).add(new TextToken("body-residue"));
  }

  public override visitFormalParameter(parameter: FormalParameter): void {
    (this.tokens as TypeVisitorTokens).add(new TextToken(parameter.getName()));
  }

  public override visitLambdaExpressionStatement(statement: LambdaExpressionStatement): void {
    statement.getExpression().accept(this);
  }

  public override visitReturnExpressionStatement(_statement: ReturnExpressionStatement): void {
    const bodyTokens = new TypeVisitorTokens(this);
    bodyTokens.add(new TextToken("body"));
    this.tokens = bodyTokens;
    this.fragments.addTokensFragment(bodyTokens);
  }
}

class FlagProbeExpression extends LocalVariableReferenceExpression {
  public override accept(visitorValue: ModelExpressionVisitor): void {
    (visitorValue as ExposedVisitor).visitFlagProbe(this);
  }
}

class TokenReplacingExpression extends LocalVariableReferenceExpression {
  public override accept(visitorValue: ModelExpressionVisitor): void {
    (visitorValue as ExposedVisitor).replaceCurrentTokens("replacement");
  }
}

function tokenRecord(token: Token): string {
  if (token instanceof LineNumberToken) return `line:${token.getLineNumber()}`;
  if (token instanceof ReferenceToken) {
    return [
      "reference",
      token.getType(),
      token.getInternalTypeName(),
      token.getName(),
      token.getDescriptor(),
      token.getOwnerInternalName(),
    ].map(String).join(":");
  }
  if (token instanceof BooleanConstantToken) return `boolean:${token.getValue()}`;
  if (token instanceof CharacterConstantToken) {
    return `character:${String(token.getCharacter())}:${String(token.getOwnerInternalName())}`;
  }
  if (token instanceof StringConstantToken) {
    return `string:${String(token.getText())}:${String(token.getOwnerInternalName())}`;
  }
  if (token instanceof NumericConstantToken) return `numeric:${String(token.getText())}`;
  if (token instanceof KeywordToken) return `keyword:${String(token.getKeyword())}`;
  if (token instanceof StartBlockToken) return `start-block:${String(token.getText())}`;
  if (token instanceof EndBlockToken) return `end-block:${String(token.getText())}`;
  if (token instanceof StartMarkerToken) return `start-marker:${token.getType()}`;
  if (token instanceof EndMarkerToken) return `end-marker:${token.getType()}`;
  if (token instanceof TextToken) return `text:${String(token.getText())}`;
  return token.constructor.name;
}

function records(tokens: Iterable<Token>): string[] {
  return Array.from(tokens, tokenRecord);
}

function visitor(majorVersion = 51): ExposedVisitor {
  const value = new ExposedVisitor(
    new EmptyLoader(),
    "sample/Main",
    majorVersion,
    new ImportsFragment(1),
  );
  value.setCurrentInternalTypeName("sample/Main");
  return value;
}

test("initializes expression state, copies contexts, and restores Java stack failure", () => {
  const java6 = visitor(50);
  const java7 = visitor(51);
  assert.equal(java6.diamondSupported(), false);
  assert.equal(java7.diamondSupported(), true);
  assert.deepEqual(
    [
      ExpressionVisitor.CLASS.getKeyword(),
      ExpressionVisitor.FALSE.getKeyword(),
      ExpressionVisitor.INSTANCEOF.getKeyword(),
      ExpressionVisitor.LENGTH.getKeyword(),
      ExpressionVisitor.NEW.getKeyword(),
      ExpressionVisitor.NULL.getKeyword(),
      ExpressionVisitor.THIS.getKeyword(),
      ExpressionVisitor.TRUE.getKeyword(),
    ],
    ["class", "false", "instanceof", "length", "new", "null", "this", "true"],
  );

  const original = new Set(["first"]);
  java7.setContext("sample/Outer", "Outer", original);
  java7.pushContext();
  original.add("mutated");
  java7.setContext("sample/Inner", "Inner", new Set(["inner"]));
  java7.popContext();
  const [internalName, typeName, names] = java7.contextState();
  assert.equal(internalName, "sample/Outer");
  assert.equal(typeName, "Outer");
  assert.deepEqual([...names], ["first"]);
  assert.notEqual(names, original);
  assert.throws(() => java7.popContext(), { name: "NoSuchElementException" });
});

test("emits scalar, comment, and reference tokens with exact line timing", () => {
  const value = visitor();
  assert.deepEqual(records(value.emit(new IntegerConstantExpression(1, PrimitiveType.TYPE_CHAR, 10))), [
    "line:1",
    "character:\\n:sample/Main",
  ]);
  assert.deepEqual(records(value.emit(new IntegerConstantExpression(2, PrimitiveType.TYPE_BOOLEAN, 2))), [
    "line:2",
    "boolean:true",
  ]);
  assert.deepEqual(records(value.emit(new IntegerConstantExpression(3, PrimitiveType.TYPE_INT, -7))), [
    "line:3",
    "numeric:-7",
  ]);
  assert.deepEqual(records(value.emit(new LongConstantExpression(4, -9n))), ["line:4", "numeric:-9L"]);
  assert.deepEqual(records(value.emit(new FloatConstantExpression(5, -0))), ["line:5", "numeric:-0.0F"]);
  assert.deepEqual(records(value.emit(new DoubleConstantExpression(6, 1e7))), ["line:6", "numeric:1.0E7D"]);
  assert.deepEqual(records(value.emit(new StringConstantExpression(7, "a\n\""))), [
    "line:7",
    "string:a\\n\\\":sample/Main",
  ]);
  assert.deepEqual(records(value.emit(new NullExpression(8, ObjectType.TYPE_OBJECT))), ["line:8", "keyword:null"]);
  assert.deepEqual(records(value.emit(new CommentExpression("note"))), [
    "start-marker:1",
    "text:note",
    "end-marker:1",
  ]);

  const enumType = new ObjectType("sample/Mode", "sample.Mode", "Mode");
  assert.deepEqual(records(value.emit(new EnumConstantReferenceExpression(9, enumType, "ON"))), [
    "line:9",
    "reference:2:sample/Mode:ON:Lsample/Mode;:sample/Main",
  ]);
  const firstLocal = value.emit(new LocalVariableReferenceExpression(10, PrimitiveType.TYPE_INT, "i"));
  const firstText = firstLocal.get(1);
  const secondLocal = value.emit(new LocalVariableReferenceExpression(11, PrimitiveType.TYPE_INT, "i"));
  assert.equal(firstText, secondLocal.get(1));
});

test("preserves precedence, hexadecimal delegates, and ternary boolean folding", () => {
  const value = visitor();
  const nested = new BinaryOperatorExpression(
    1,
    PrimitiveType.TYPE_INT,
    new LocalVariableReferenceExpression(1, PrimitiveType.TYPE_INT, "a"),
    "+",
    new BinaryOperatorExpression(
      1,
      PrimitiveType.TYPE_INT,
      new LocalVariableReferenceExpression(1, PrimitiveType.TYPE_INT, "b"),
      "*",
      new LocalVariableReferenceExpression(1, PrimitiveType.TYPE_INT, "c"),
      8,
    ),
    6,
  );
  assert.deepEqual(records(value.emit(nested)), [
    "line:1",
    "text:a",
    "text: ",
    "text:+",
    "text: ",
    "text:(",
    "line:1",
    "text:b",
    "text: ",
    "text:*",
    "text: ",
    "line:1",
    "text:c",
    "text:)",
  ]);

  const hexa = new BinaryOperatorExpression(
    2,
    PrimitiveType.TYPE_LONG,
    new IntegerConstantExpression(2, PrimitiveType.TYPE_INT, -1),
    "&",
    new LongConstantExpression(2, -1n),
    7,
  );
  assert.deepEqual(records(value.emit(hexa)), [
    "line:2",
    "numeric:0xFFFFFFFF",
    "text: ",
    "text:&",
    "text: ",
    "line:2",
    "numeric:0xFFFFFFFFFFFFFFFFL",
  ]);

  const hexaBoolean = new BinaryOperatorExpression(
    3,
    PrimitiveType.TYPE_BOOLEAN,
    new IntegerConstantExpression(3, PrimitiveType.TYPE_BOOLEAN, 2),
    "|",
    new IntegerConstantExpression(3, PrimitiveType.TYPE_BOOLEAN, 1),
    10,
  );
  assert.deepEqual(records(value.emit(hexaBoolean)), [
    "line:3",
    "boolean:false",
    "text: ",
    "text:|",
    "text: ",
    "line:3",
    "boolean:true",
  ]);

  const condition = new LocalVariableReferenceExpression(4, PrimitiveType.TYPE_BOOLEAN, "ok");
  const folded = new TernaryOperatorExpression(
    4,
    PrimitiveType.TYPE_BOOLEAN,
    condition,
    BooleanExpression.TRUE,
    BooleanExpression.FALSE,
  );
  assert.deepEqual(records(value.emit(folded)), ["line:4", "line:4", "text:ok"]);
  const negated = new TernaryOperatorExpression(
    5,
    PrimitiveType.TYPE_BOOLEAN,
    new LocalVariableReferenceExpression(5, PrimitiveType.TYPE_BOOLEAN, "ok"),
    BooleanExpression.FALSE,
    BooleanExpression.TRUE,
  );
  assert.deepEqual(records(value.emit(negated)), ["line:5", "text:!", "line:5", "text:ok"]);
});

test("emits casts, unary operators, type references, fields, and class literals", () => {
  const value = visitor();
  const cast = new CastExpression(
    1,
    PrimitiveType.TYPE_INT,
    new BinaryOperatorExpression(
      1,
      PrimitiveType.TYPE_INT,
      new LocalVariableReferenceExpression(1, PrimitiveType.TYPE_INT, "a"),
      "+",
      new LocalVariableReferenceExpression(1, PrimitiveType.TYPE_INT, "b"),
      6,
    ),
    true,
  );
  assert.deepEqual(records(value.emit(cast)), [
    "line:1",
    "text:(",
    "keyword:int",
    "text:)",
    "text:(",
    "line:1",
    "text:a",
    "text: ",
    "text:+",
    "text: ",
    "line:1",
    "text:b",
    "text:)",
  ]);
  assert.deepEqual(records(value.emit(new ParenthesesExpression(new LocalVariableReferenceExpression(2, PrimitiveType.TYPE_INT, "i")))), [
    "start-block:(",
    "line:2",
    "text:i",
    "end-block:)",
  ]);
  assert.deepEqual(records(value.emit(new PreOperatorExpression(3, "-", new LocalVariableReferenceExpression(3, PrimitiveType.TYPE_INT, "i")))), [
    "line:3",
    "text:-",
    "line:3",
    "text:i",
  ]);
  assert.deepEqual(records(value.emit(new PostOperatorExpression(4, new LocalVariableReferenceExpression(4, PrimitiveType.TYPE_INT, "i"), "++"))), [
    "line:4",
    "text:i",
    "text:++",
  ]);
  assert.deepEqual(records(value.emit(new InstanceOfExpression(5, new LocalVariableReferenceExpression(5, ObjectType.TYPE_OBJECT, "o"), ObjectType.TYPE_STRING))), [
    "line:5",
    "text:o",
    "text: ",
    "keyword:instanceof",
    "text: ",
    "reference:1:java/lang/String:String:null:sample/Main",
  ]);
  assert.deepEqual(records(value.emit(new LengthExpression(6, new LocalVariableReferenceExpression(6, ObjectType.TYPE_OBJECT, "array")))), [
    "line:6",
    "text:array",
    "text:.",
    "keyword:length",
  ]);

  const implicitThis = new ThisExpression(PrimitiveType.TYPE_INT);
  implicitThis.setExplicit(false);
  assert.deepEqual(records(value.emit(new FieldReferenceExpression(7, PrimitiveType.TYPE_INT, implicitThis, "sample/Main", "x", "I"))), [
    "line:7",
    "reference:2:sample/Main:x:I:sample/Main",
  ]);
  assert.deepEqual(records(value.emit(new FieldReferenceExpression(8, PrimitiveType.TYPE_INT, null as unknown as Expression, "sample/Main", "x", "I"))), [
    "line:8",
    "text:x",
  ]);
  assert.deepEqual(records(value.emit(new ObjectTypeReferenceExpression(9, ObjectType.TYPE_STRING, true))), [
    "line:9",
    "reference:1:java/lang/String:String:null:sample/Main",
  ]);
  assert.deepEqual(records(value.emit(new SuperExpression(10, ObjectType.TYPE_OBJECT))), ["line:10", "keyword:super"]);
  assert.deepEqual(records(value.emit(new TypeReferenceDotClassExpression(11, PrimitiveType.TYPE_INT))), [
    "line:11",
    "keyword:int",
    "text:.",
    "keyword:class",
  ]);
});

test("selects token fragment classes from current line state and skips empty lists", () => {
  const value = visitor();
  value.beginTokens();
  value.addCurrentTokensFragment();
  assert.equal(value.fragmentsValue().size(), 0);

  const unknown = value.beginTokens();
  unknown.add(TextToken.SEMICOLON);
  value.addCurrentTokensFragment();
  assert.ok(value.fragmentsValue().get(0) instanceof TokensFragment);

  value.emit(new LocalVariableReferenceExpression(12, PrimitiveType.TYPE_INT, "i"));
  value.addCurrentTokensFragment();
  assert.ok(value.fragmentsValue().get(1) instanceof LineNumberTokensFragment);
});

test("emits array access plus constructor and method reference forms", () => {
  const value = visitor();
  const arrayType = PrimitiveType.TYPE_INT.createType(1) as Type;
  assert.deepEqual(records(value.emit(new ArrayExpression(
    1,
    new LocalVariableReferenceExpression(1, arrayType, "values"),
    new IntegerConstantExpression(2, PrimitiveType.TYPE_INT, 3),
  ))), [
    "line:1", "text:values", "start-block:[", "line:2", "numeric:3", "end-block:]",
  ]);

  const owner = new ObjectType("sample/Owner", "sample.Owner", "Owner");
  assert.deepEqual(records(visitor().emit(new ConstructorInvocationExpression(
    3,
    owner,
    "(I)V",
    new IntegerConstantExpression(4, PrimitiveType.TYPE_INT, 7),
  ))), [
    "line:3", "keyword:this", "start-block:(", "line:4", "numeric:7", "end-block:)",
  ]);
  assert.deepEqual(records(visitor().emit(new SuperConstructorInvocationExpression(
    5,
    owner,
    "()V",
    null,
  ))), ["line:5", "keyword:super", "start-block:(", "end-block:)"]);
  assert.deepEqual(records(visitor().emit(new ConstructorReferenceExpression(
    6,
    ObjectType.TYPE_CLASS,
    owner,
    "()V",
  ))), [
    "line:6", "reference:1:sample/Owner:Owner:null:sample/Main", "text:::", "keyword:new",
  ]);
  assert.deepEqual(records(visitor().emit(new MethodReferenceExpression(
    7,
    ObjectType.TYPE_OBJECT,
    new LocalVariableReferenceExpression(7, owner, "owner"),
    "sample/Owner",
    "create",
    "()Ljava/lang/Object;",
  ))), [
    "line:7", "text:owner", "line:7", "text:::",
    "reference:3:sample/Owner:create:()Ljava/lang/Object;:sample/Main",
  ]);
});

test("preserves method receiver suppression, explicit type arguments, and parameter flag scope", () => {
  const owner = new ObjectType("sample/Owner", "sample.Owner", "Owner");
  const implicitThisCall = new MethodInvocationExpression(
    1,
    PrimitiveType.TYPE_INT,
    new ThisExpression(1, owner),
    "sample/Main",
    "size",
    "()I",
  );
  assert.deepEqual(records(visitor().emit(implicitThisCall)), [
    "line:1", "reference:3:sample/Main:size:()I:sample/Main", "start-block:(", "end-block:)",
  ]);

  const sameTypeCall = new MethodInvocationExpression(
    2,
    PrimitiveType.TYPE_VOID,
    new ObjectTypeReferenceExpression(2, new ObjectType("sample/Main", "sample.Main", "Main")),
    "sample/Main",
    "reset",
    "()V",
  );
  assert.deepEqual(records(visitor().emit(sameTypeCall)), [
    "line:2", "reference:3:sample/Main:reset:()V:sample/Main", "start-block:(", "end-block:)",
  ]);

  const qualifiedCall = new MethodInvocationExpression(
    3,
    ObjectType.TYPE_OBJECT,
    new ObjectTypeReferenceExpression(3, owner),
    "sample/Owner",
    "make",
    "()Ljava/lang/Object;",
    new FlagProbeExpression(4, PrimitiveType.TYPE_INT, "arg"),
  );
  qualifiedCall.setNonWildcardTypeArguments(ObjectType.TYPE_STRING);
  const value = visitor();
  value.setInExpressionFlag(true);
  assert.deepEqual(records(value.emit(qualifiedCall)), [
    "line:3", "reference:1:sample/Owner:Owner:null:sample/Main", "line:3", "text:.",
    "line:3", "text:<", "reference:1:java/lang/String:String:null:sample/Main", "text:>",
    "reference:3:sample/Owner:make:()Ljava/lang/Object;:sample/Main", "start-block:(",
    "line:4", "text:arg", "end-block:)",
  ]);
  assert.deepEqual(value.observedParameterFlags, [false]);
  assert.equal(value.getInExpressionFlag(), true);

  const replacingParameterCall = new MethodInvocationExpression(
    5,
    PrimitiveType.TYPE_VOID,
    new ThisExpression(5, owner),
    "sample/Main",
    "replace",
    "(I)V",
    new TokenReplacingExpression(6, PrimitiveType.TYPE_INT, "ignored"),
  );
  const replacingVisitor = visitor();
  assert.deepEqual(records(replacingVisitor.emit(replacingParameterCall)), [
    "line:5",
    "reference:3:sample/Main:replace:(I)V:sample/Main",
    "start-block:(",
  ]);
  assert.deepEqual(replacingVisitor.currentTokenRecords(), [
    "text:replacement",
    "end-block:)",
  ]);
});

test("emits array allocation, initialized arrays, diamond gating, and anonymous-body boundaries", () => {
  const dimensions = new Expressions(
    new IntegerConstantExpression(2, PrimitiveType.TYPE_INT, 2),
    new IntegerConstantExpression(3, PrimitiveType.TYPE_INT, 3),
  );
  assert.deepEqual(records(visitor().emit(new NewArray(
    1,
    PrimitiveType.TYPE_INT.createType(3) as Type,
    dimensions,
  ))), [
    "line:1", "keyword:new", "text: ", "reference:1:I:int:null:sample/Main",
    "start-block:[", "line:2", "numeric:2", "end-block:]",
    "start-block:[", "line:3", "numeric:3", "end-block:]", "text:[]",
  ]);

  const initializer = new ArrayVariableInitializer(PrimitiveType.TYPE_INT);
  assert.deepEqual(records(visitor().emit(new NewInitializedArray(
    4,
    PrimitiveType.TYPE_INT.createType(1) as Type,
    initializer,
  ))), ["line:4", "keyword:new", "text: ", "reference:1:I:int:null:sample/Main", "text:[]", "text: ", "text:{init}"]);

  const genericBox = new ObjectType(
    "sample/Box",
    "sample.Box",
    "Box",
    ObjectType.TYPE_STRING,
  );
  assert.deepEqual(records(visitor(50).emit(new NewExpression(5, genericBox, "()V"))), [
    "line:5", "keyword:new", "text: ", "reference:1:sample/Box:Box:null:sample/Main",
    "text:<", "reference:1:java/lang/String:String:null:sample/Main", "text:>",
    "start-block:(", "end-block:)",
  ]);
  assert.deepEqual(records(visitor(51).emit(new NewExpression(6, genericBox, "()V"))), [
    "line:6", "keyword:new", "text: ", "reference:1:sample/Box:Box:null:sample/Main",
    "text:<", "text:>", "start-block:(", "end-block:)",
  ]);

  const body = new BodyDeclaration("sample/Main$1", new MemberDeclarations());
  const anonymous = new NewExpression(7, genericBox, "()V", body);
  const value = visitor(51);
  value.setContext("sample/Main", "Main", new Set(["p"]));
  value.setInExpressionFlag(true);
  value.emit(anonymous);
  assert.deepEqual(value.observedBodyContexts, ["sample/Main$1|Box|sample/Main$1"]);
  assert.deepEqual(value.fragmentClasses(), [
    "LineNumberTokensFragment",
    "StartBodyFragment",
    "SpacerFragment",
    "EndBodyInParameterFragment",
    "SpaceSpacerFragment",
  ]);
  assert.deepEqual(value.currentTokenRecords(), []);
  assert.deepEqual(value.contextState(), ["sample/Main", "Main", new Set(["p"])]);
});

test("keeps constructor closing parameters after a block lambda", () => {
  const block = new ReturnExpressionStatement(41,
    new LocalVariableReferenceExpression(41, PrimitiveType.TYPE_INT, "value"),
  );
  const lambda = new LambdaIdentifiersExpression(
    ObjectType.TYPE_OBJECT,
    null,
    [],
    block,
  );
  const threadType = new ObjectType(
    "java/lang/Thread",
    "java.lang.Thread",
    "Thread",
  );
  const allocation = new NewExpression(40, threadType, "(Ljava/lang/Runnable;)V");
  allocation.setParameters(lambda);

  const value = visitor();
  value.emit(allocation);

  assert.deepEqual(value.fragmentClasses(), [
    "LineNumberTokensFragment",
    "StartBlockFragment",
    "SpacerFragment",
    "TokensFragment",
    "SpacerFragment",
    "EndBlockFragment",
  ]);
  assert.deepEqual(
    records((value.fragmentsValue().get(0) as TokensFragment).getTokens()),
    [
      "line:40",
      "keyword:new",
      "text: ",
      "reference:1:java/lang/Thread:Thread:null:sample/Main",
      "start-block:(",
      "text:()",
      "text: -> ",
    ],
  );
  assert.deepEqual(value.currentTokenRecords(), ["end-block:)"]);
});


test("emits expression collections in caller order with Java flag transitions", () => {
  const value = visitor();
  value.setInExpressionFlag(true);
  const list = new Expressions(
    new FlagProbeExpression(20, PrimitiveType.TYPE_INT, "a"),
    new FlagProbeExpression(21, PrimitiveType.TYPE_INT, "b"),
    new FlagProbeExpression(22, PrimitiveType.TYPE_INT, "c"),
  );

  assert.deepEqual(records(value.emit(list)), [
    "line:20", "text:a", "text:, ",
    "line:21", "text:b", "text:, ",
    "line:22", "text:c",
  ]);
  assert.deepEqual(value.observedParameterFlags, [true, true, false]);
  assert.equal(value.getInExpressionFlag(), true);

  const implicitThis = new ThisExpression(PrimitiveType.TYPE_INT);
  implicitThis.setExplicit(false);
  assert.deepEqual(records(visitor().emit(new Expressions(
    implicitThis,
    new LocalVariableReferenceExpression(23, PrimitiveType.TYPE_INT, "value"),
  ))), ["line:23", "text:value"]);
});

test("emits lambda formal and identifier parameter punctuation exactly", () => {
  const lambdaType = ObjectType.TYPE_OBJECT;
  const body = new LambdaExpressionStatement(
    new LocalVariableReferenceExpression(30, PrimitiveType.TYPE_INT, "result"),
  );

  assert.deepEqual(records(visitor().emit(new LambdaFormalParametersExpression(
    lambdaType, null, null,
  ))), ["text:()"]);
  assert.deepEqual(records(visitor().emit(new LambdaFormalParametersExpression(
    lambdaType, new FormalParameters(), null,
  ))), ["text:()"]);
  assert.deepEqual(records(visitor().emit(new LambdaFormalParametersExpression(
    lambdaType, new FormalParameter(PrimitiveType.TYPE_INT, "x"), body,
  ))), ["text:x", "text: -> ", "line:30", "text:result"]);
  assert.deepEqual(records(visitor().emit(new LambdaFormalParametersExpression(
    lambdaType,
    new FormalParameters(
      new FormalParameter(PrimitiveType.TYPE_INT, "x"),
      new FormalParameter(PrimitiveType.TYPE_INT, "y"),
    ),
    body,
  ))), [
    "text:(", "text:x", "text:, ", "text:y", "text:)",
    "text: -> ", "line:30", "text:result",
  ]);

  assert.deepEqual(records(visitor().emit(new LambdaIdentifiersExpression(
    lambdaType, null, null, null,
  ))), ["text:()"]);
  assert.deepEqual(records(visitor().emit(new LambdaIdentifiersExpression(
    lambdaType, null, [], null,
  ))), ["text:()"]);
  assert.deepEqual(records(visitor().emit(new LambdaIdentifiersExpression(
    lambdaType, null, ["x"], body,
  ))), ["text:x", "text: -> ", "line:30", "text:result"]);
  assert.deepEqual(records(visitor().emit(new LambdaIdentifiersExpression(
    lambdaType, null, ["x", "y"], body,
  ))), [
    "text:(", "text:x", "text:, ", "text:y", "text:)",
    "text: -> ", "line:30", "text:result",
  ]);
});

test("emits lambda statement blocks with parameter-sensitive end fragments", () => {
  const block = new ReturnExpressionStatement(40,
    new LocalVariableReferenceExpression(40, PrimitiveType.TYPE_INT, "value"),
  );

  const regular = visitor();
  regular.emit(new LambdaIdentifiersExpression(
    ObjectType.TYPE_OBJECT, null, ["x"], block,
  ));
  assert.deepEqual(regular.fragmentClasses(), [
    "TokensFragment",
    "StartBlockFragment",
    "SpacerFragment",
    "TokensFragment",
    "SpacerFragment",
    "EndBlockFragment",
  ]);
  assert.deepEqual(records((regular.fragmentsValue().get(0) as TokensFragment).getTokens()), [
    "text:x", "text: -> ",
  ]);
  assert.deepEqual(records((regular.fragmentsValue().get(3) as TokensFragment).getTokens()), ["text:body"]);
  assert.deepEqual(regular.currentTokenRecords(), []);

  const inParameter = visitor();
  inParameter.setInExpressionFlag(true);
  inParameter.emit(new LambdaIdentifiersExpression(
    ObjectType.TYPE_OBJECT, null, ["x", "y"], block,
  ));
  assert.deepEqual(inParameter.fragmentClasses(), [
    "TokensFragment",
    "StartBlockFragment",
    "SpacerFragment",
    "TokensFragment",
    "EndBlockInParameterFragment",
    "SpaceSpacerFragment",
  ]);
  assert.deepEqual(inParameter.currentTokenRecords(), []);
});
