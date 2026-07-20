/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Loader } from "../../../../api/loader/Loader.ts";
import { UNKNOWN_LINE_NUMBER } from "../../../../api/printer/Printer.ts";
import type { Fragment } from "../../../../model/fragment/Fragment.ts";
import type { BaseFormalParameter } from "../../../../model/javasyntax/declaration/BaseFormalParameter.ts";
import type { FormalParameter } from "../../../../model/javasyntax/declaration/FormalParameter.ts";
import { ImportsFragment } from "../../../../model/javafragment/ImportsFragment.ts";
import { LineNumberTokensFragment } from "../../../../model/javafragment/LineNumberTokensFragment.ts";
import { TokensFragment } from "../../../../model/javafragment/TokensFragment.ts";
import type { ArrayExpression } from "../../../../model/javasyntax/expression/ArrayExpression.ts";
import type { BinaryOperatorExpression } from "../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { BooleanExpression } from "../../../../model/javasyntax/expression/BooleanExpression.ts";
import type { CastExpression } from "../../../../model/javasyntax/expression/CastExpression.ts";
import type { CommentExpression } from "../../../../model/javasyntax/expression/CommentExpression.ts";
import type { ConstructorInvocationExpression } from "../../../../model/javasyntax/expression/ConstructorInvocationExpression.ts";
import type { ConstructorReferenceExpression } from "../../../../model/javasyntax/expression/ConstructorReferenceExpression.ts";
import type { DoubleConstantExpression } from "../../../../model/javasyntax/expression/DoubleConstantExpression.ts";
import type { EnumConstantReferenceExpression } from "../../../../model/javasyntax/expression/EnumConstantReferenceExpression.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import type { ExpressionVisitor as ModelExpressionVisitor } from "../../../../model/javasyntax/expression/ExpressionVisitor.ts";
import type { Expressions } from "../../../../model/javasyntax/expression/Expressions.ts";
import type { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import type { FloatConstantExpression } from "../../../../model/javasyntax/expression/FloatConstantExpression.ts";
import { formatJavaDouble, formatJavaFloat } from "../../../../model/javasyntax/expression/FloatingPointText.ts";
import type { InstanceOfExpression } from "../../../../model/javasyntax/expression/InstanceOfExpression.ts";
import type { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import type { LambdaFormalParametersExpression } from "../../../../model/javasyntax/expression/LambdaFormalParametersExpression.ts";
import type { LambdaIdentifiersExpression } from "../../../../model/javasyntax/expression/LambdaIdentifiersExpression.ts";
import type { LengthExpression } from "../../../../model/javasyntax/expression/LengthExpression.ts";
import type { LocalVariableReferenceExpression } from "../../../../model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import type { LongConstantExpression } from "../../../../model/javasyntax/expression/LongConstantExpression.ts";
import type { MethodInvocationExpression } from "../../../../model/javasyntax/expression/MethodInvocationExpression.ts";
import type { MethodReferenceExpression } from "../../../../model/javasyntax/expression/MethodReferenceExpression.ts";
import type { NewArray } from "../../../../model/javasyntax/expression/NewArray.ts";
import type { NewExpression } from "../../../../model/javasyntax/expression/NewExpression.ts";
import type { NewInitializedArray } from "../../../../model/javasyntax/expression/NewInitializedArray.ts";
import type { NoExpression } from "../../../../model/javasyntax/expression/NoExpression.ts";
import type { NullExpression } from "../../../../model/javasyntax/expression/NullExpression.ts";
import type { ObjectTypeReferenceExpression } from "../../../../model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import type { ParenthesesExpression } from "../../../../model/javasyntax/expression/ParenthesesExpression.ts";
import type { PostOperatorExpression } from "../../../../model/javasyntax/expression/PostOperatorExpression.ts";
import type { PreOperatorExpression } from "../../../../model/javasyntax/expression/PreOperatorExpression.ts";
import type { StringConstantExpression } from "../../../../model/javasyntax/expression/StringConstantExpression.ts";
import type { SuperConstructorInvocationExpression } from "../../../../model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import type { SuperExpression } from "../../../../model/javasyntax/expression/SuperExpression.ts";
import type { TernaryOperatorExpression } from "../../../../model/javasyntax/expression/TernaryOperatorExpression.ts";
import type { ThisExpression } from "../../../../model/javasyntax/expression/ThisExpression.ts";
import type { TypeReferenceDotClassExpression } from "../../../../model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import type { BaseStatement } from "../../../../model/javasyntax/statement/BaseStatement.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import { DiamondTypeArgument } from "../../../../model/javasyntax/type/DiamondTypeArgument.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import { BooleanConstantToken } from "../../../../model/token/BooleanConstantToken.ts";
import { CharacterConstantToken } from "../../../../model/token/CharacterConstantToken.ts";
import { EndBlockToken } from "../../../../model/token/EndBlockToken.ts";
import { EndMarkerToken } from "../../../../model/token/EndMarkerToken.ts";
import { KeywordToken } from "../../../../model/token/KeywordToken.ts";
import { NumericConstantToken } from "../../../../model/token/NumericConstantToken.ts";
import { ReferenceToken } from "../../../../model/token/ReferenceToken.ts";
import { StartBlockToken } from "../../../../model/token/StartBlockToken.ts";
import { StartMarkerToken } from "../../../../model/token/StartMarkerToken.ts";
import { StringConstantToken } from "../../../../model/token/StringConstantToken.ts";
import { TextToken } from "../../../../model/token/TextToken.ts";
import { DefaultList } from "../../../../util/DefaultList.ts";
import { CharacterUtil } from "../util/CharacterUtil.ts";
import { JavaFragmentFactory } from "../util/JavaFragmentFactory.ts";
import { StringUtil } from "../util/StringUtil.ts";
import { TypeVisitor, TypeVisitorTokens } from "./TypeVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

class ExpressionVisitorContext {
  public readonly currentInternalTypeName: string | null;
  public readonly currentTypeName: string | null;
  public readonly currentMethodParamNames: Set<string>;

  public constructor(
    currentInternalTypeName: string | null,
    currentTypeName: string | null,
    currentMethodParamNames: Set<string>,
  ) {
    this.currentInternalTypeName = currentInternalTypeName;
    this.currentTypeName = currentTypeName;
    this.currentMethodParamNames = new Set(currentMethodParamNames);
  }
}

class ExpressionVisitorFragments extends DefaultList<Fragment> {
  public addTokensFragment(tokens: TypeVisitorTokens): void {
    if (!tokens.isEmpty()) {
      if (tokens.getCurrentLineNumber() === UNKNOWN_LINE_NUMBER) {
        super.add(new TokensFragment(tokens));
      } else {
        super.add(new LineNumberTokensFragment(tokens));
      }
    }
  }
}

class HexaExpressionVisitor implements ModelExpressionVisitor<
  ArrayExpression,
  BinaryOperatorExpression,
  BooleanExpression,
  CastExpression,
  CommentExpression,
  ConstructorInvocationExpression,
  ConstructorReferenceExpression,
  DoubleConstantExpression,
  EnumConstantReferenceExpression,
  Expressions,
  FieldReferenceExpression,
  FloatConstantExpression,
  IntegerConstantExpression,
  InstanceOfExpression,
  LambdaFormalParametersExpression,
  LambdaIdentifiersExpression,
  LengthExpression,
  LocalVariableReferenceExpression,
  LongConstantExpression,
  MethodInvocationExpression,
  MethodReferenceExpression,
  NewArray,
  NewExpression,
  NewInitializedArray,
  NoExpression,
  NullExpression,
  ObjectTypeReferenceExpression,
  ParenthesesExpression,
  PostOperatorExpression,
  PreOperatorExpression,
  StringConstantExpression,
  SuperConstructorInvocationExpression,
  SuperExpression,
  TernaryOperatorExpression,
  ThisExpression,
  TypeReferenceDotClassExpression
> {
  private readonly owner: ExpressionVisitor;
  private readonly getTokens: () => TypeVisitorTokens;

  public constructor(owner: ExpressionVisitor, getTokens: () => TypeVisitorTokens) {
    this.owner = owner;
    this.getTokens = getTokens;
  }

  public visitIntegerConstantExpression(expression: IntegerConstantExpression): void {
    const tokens = this.getTokens();
    tokens.addLineNumberToken(expression);

    const primitiveType = expression.getType() as PrimitiveType;

    if (primitiveType.getJavaPrimitiveFlags() === PrimitiveType.FLAG_BOOLEAN) {
      tokens.add(new BooleanConstantToken(expression.getIntegerValue() === 1));
    } else {
      const text = (expression.getIntegerValue() >>> 0)
        .toString(16)
        .toUpperCase();
      tokens.add(new NumericConstantToken(`0x${text}`));
    }
  }

  public visitLongConstantExpression(expression: LongConstantExpression): void {
    const tokens = this.getTokens();
    tokens.addLineNumberToken(expression);
    const text = BigInt.asUintN(64, expression.getLongValue())
      .toString(16)
      .toUpperCase();
    tokens.add(new NumericConstantToken(`0x${text}L`));
  }

  public visitArrayExpression(expression: ArrayExpression): void { this.owner.visitArrayExpression(expression); }
  public visitBinaryOperatorExpression(expression: BinaryOperatorExpression): void { this.owner.visitBinaryOperatorExpression(expression); }
  public visitBooleanExpression(expression: BooleanExpression): void { this.owner.visitBooleanExpression(expression); }
  public visitCastExpression(expression: CastExpression): void { this.owner.visitCastExpression(expression); }
  public visitCommentExpression(expression: CommentExpression): void { this.owner.visitCommentExpression(expression); }
  public visitConstructorInvocationExpression(expression: ConstructorInvocationExpression): void { this.owner.visitConstructorInvocationExpression(expression); }
  public visitConstructorReferenceExpression(expression: ConstructorReferenceExpression): void { this.owner.visitConstructorReferenceExpression(expression); }
  public visitDoubleConstantExpression(expression: DoubleConstantExpression): void { this.owner.visitDoubleConstantExpression(expression); }
  public visitEnumConstantReferenceExpression(expression: EnumConstantReferenceExpression): void { this.owner.visitEnumConstantReferenceExpression(expression); }
  public visitExpressions(expression: Expressions): void { this.owner.visitExpressions(expression); }
  public visitFieldReferenceExpression(expression: FieldReferenceExpression): void { this.owner.visitFieldReferenceExpression(expression); }
  public visitFloatConstantExpression(expression: FloatConstantExpression): void { this.owner.visitFloatConstantExpression(expression); }
  public visitInstanceOfExpression(expression: InstanceOfExpression): void { this.owner.visitInstanceOfExpression(expression); }
  public visitLambdaFormalParametersExpression(expression: LambdaFormalParametersExpression): void { this.owner.visitLambdaFormalParametersExpression(expression); }
  public visitLambdaIdentifiersExpression(expression: LambdaIdentifiersExpression): void { this.owner.visitLambdaIdentifiersExpression(expression); }
  public visitLengthExpression(expression: LengthExpression): void { this.owner.visitLengthExpression(expression); }
  public visitLocalVariableReferenceExpression(expression: LocalVariableReferenceExpression): void { this.owner.visitLocalVariableReferenceExpression(expression); }
  public visitMethodInvocationExpression(expression: MethodInvocationExpression): void { this.owner.visitMethodInvocationExpression(expression); }
  public visitMethodReferenceExpression(expression: MethodReferenceExpression): void { this.owner.visitMethodReferenceExpression(expression); }
  public visitNewArray(expression: NewArray): void { this.owner.visitNewArray(expression); }
  public visitNewExpression(expression: NewExpression): void { this.owner.visitNewExpression(expression); }
  public visitNewInitializedArray(expression: NewInitializedArray): void { this.owner.visitNewInitializedArray(expression); }
  public visitNoExpression(_expression: NoExpression): void {}
  public visitNullExpression(expression: NullExpression): void { this.owner.visitNullExpression(expression); }
  public visitObjectTypeReferenceExpression(expression: ObjectTypeReferenceExpression): void { this.owner.visitObjectTypeReferenceExpression(expression); }
  public visitParenthesesExpression(expression: ParenthesesExpression): void { this.owner.visitParenthesesExpression(expression); }
  public visitPostOperatorExpression(expression: PostOperatorExpression): void { this.owner.visitPostOperatorExpression(expression); }
  public visitPreOperatorExpression(expression: PreOperatorExpression): void { this.owner.visitPreOperatorExpression(expression); }
  public visitStringConstantExpression(expression: StringConstantExpression): void { this.owner.visitStringConstantExpression(expression); }
  public visitSuperConstructorInvocationExpression(expression: SuperConstructorInvocationExpression): void { this.owner.visitSuperConstructorInvocationExpression(expression); }
  public visitSuperExpression(expression: SuperExpression): void { this.owner.visitSuperExpression(expression); }
  public visitTernaryOperatorExpression(expression: TernaryOperatorExpression): void { this.owner.visitTernaryOperatorExpression(expression); }
  public visitThisExpression(expression: ThisExpression): void { this.owner.visitThisExpression(expression); }
  public visitTypeReferenceDotClassExpression(expression: TypeReferenceDotClassExpression): void { this.owner.visitTypeReferenceDotClassExpression(expression); }
}

export class ExpressionVisitor extends TypeVisitor {
  public static readonly CLASS = new KeywordToken("class");
  public static readonly FALSE = new KeywordToken("false");
  public static readonly INSTANCEOF = new KeywordToken("instanceof");
  public static readonly LENGTH = new KeywordToken("length");
  public static readonly NEW = new KeywordToken("new");
  public static readonly NULL = new KeywordToken("null");
  public static readonly THIS = new KeywordToken("this");
  public static readonly TRUE = new KeywordToken("true");

  protected contextStack: ExpressionVisitorContext[] = [];
  protected fragments = new ExpressionVisitorFragments();
  protected diamondOperatorSupported: boolean;
  protected inExpressionFlag = false;
  protected currentMethodParamNames = new Set<string>();
  protected currentTypeName: string | null = null;
  protected hexaExpressionVisitor: ModelExpressionVisitor;

  public constructor(
    loader: Loader,
    mainInternalTypeName: string,
    majorVersion: number,
    importsFragment: ImportsFragment,
  ) {
    super(loader, mainInternalTypeName, majorVersion, importsFragment);
    this.diamondOperatorSupported = (majorVersion | 0) >= 51;
    this.hexaExpressionVisitor = new HexaExpressionVisitor(
      this,
      () => this.currentTokens(),
    );
  }

  public getFragments(): DefaultList<Fragment> {
    return this.fragments;
  }

  protected createFragments(): ExpressionVisitorFragments {
    return new ExpressionVisitorFragments();
  }

  public override visitArrayExpression(expression: ArrayExpression): void {
    this.visitChild(expression, expression.getExpression());
    const tokens = this.currentTokens();
    tokens.add(StartBlockToken.START_ARRAY_BLOCK);
    expression.getIndex().accept(this);
    tokens.add(EndBlockToken.END_ARRAY_BLOCK);
  }

  public override visitBinaryOperatorExpression(expression: BinaryOperatorExpression): void {
    const operator = expression.getOperator();
    const hexadecimal =
      operator === "&" ||
      operator === "|" ||
      operator === "^" ||
      operator === "&=" ||
      operator === "|=" ||
      operator === "^=";

    if (hexadecimal) {
      this.visitHexa(expression, expression.getLeftExpression());
    } else {
      this.visitChild(expression, expression.getLeftExpression());
    }

    const tokens = this.currentTokens();
    tokens.add(TextToken.SPACE);
    tokens.add(this.newTextToken(operator));
    tokens.add(TextToken.SPACE);

    if (hexadecimal) {
      this.visitHexa(expression, expression.getRightExpression());
    } else {
      this.visitChild(expression, expression.getRightExpression());
    }
  }

  public override visitBooleanExpression(expression: BooleanExpression): void {
    this.currentTokens().add(expression.isTrue() ? ExpressionVisitor.TRUE : ExpressionVisitor.FALSE);
  }

  public override visitCastExpression(expression: CastExpression): void {
    const tokens = this.currentTokens();

    if (expression.isExplicit()) {
      tokens.addLineNumberToken(expression.getLineNumber());
      tokens.add(TextToken.LEFTROUNDBRACKET);
      const type: BaseType = expression.getType();
      type.acceptTypeVisitor(this);
      tokens.add(TextToken.RIGHTROUNDBRACKET);
    }

    this.visitChild(expression, expression.getExpression());
  }

  public override visitCommentExpression(expression: CommentExpression): void {
    const tokens = this.currentTokens();
    tokens.add(StartMarkerToken.COMMENT);
    tokens.add(this.newTextToken(expression.getText()));
    tokens.add(EndMarkerToken.COMMENT);
  }

  public override visitConstructorInvocationExpression(
    expression: ConstructorInvocationExpression,
  ): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(ExpressionVisitor.THIS);
    tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);

    const parameters = expression.getParameters() as BaseExpression | null;
    if (parameters !== null) {
      parameters.accept(this);
    }

    tokens.add(EndBlockToken.END_PARAMETERS_BLOCK);
  }

  public override visitConstructorReferenceExpression(
    expression: ConstructorReferenceExpression,
  ): void {
    const objectType = expression.getObjectType();
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(this.newTypeReferenceToken(objectType, this.currentInternalTypeName));
    tokens.add(TextToken.COLON_COLON);
    tokens.add(ExpressionVisitor.NEW);
  }

  public override visitDoubleConstantExpression(expression: DoubleConstantExpression): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(new NumericConstantToken(`${formatJavaDouble(expression.getDoubleValue())}D`));
  }

  public override visitEnumConstantReferenceExpression(expression: EnumConstantReferenceExpression): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    const type = expression.getObjectType();
    tokens.add(
      new ReferenceToken(
        ReferenceToken.FIELD,
        type.getInternalName(),
        expression.getName(),
        type.getDescriptor(),
        this.currentInternalTypeName,
      ),
    );
  }

  public override visitExpressions(list: Expressions): void {
    if (list !== null) {
      let size = list.size();

      if (size > 0) {
        const previousInExpressionFlag = this.inExpressionFlag;
        const iterator = list[Symbol.iterator]();

        while (size-- > 1) {
          this.inExpressionFlag = true;
          (iterator.next().value as Expression).accept(this);

          if (!this.currentTokens().isEmpty()) {
            this.currentTokens().add(TextToken.COMMA_SPACE);
          }
        }

        this.inExpressionFlag = false;
        (iterator.next().value as Expression).accept(this);
        this.inExpressionFlag = previousInExpressionFlag;
      }
    }
  }

  public override visitLambdaFormalParametersExpression(
    expression: LambdaFormalParametersExpression,
  ): void {
    const parameters: BaseFormalParameter | null = expression.getFormalParameters();
    const tokens = this.currentTokens();

    if (parameters === null) {
      tokens.add(TextToken.LEFTRIGHTROUNDBRACKETS);
    } else {
      const size = parameters.size();

      switch (size) {
        case 0:
          tokens.add(TextToken.LEFTRIGHTROUNDBRACKETS);
          break;
        case 1:
          parameters.getFirst().accept(this);
          break;
        default: {
          tokens.add(TextToken.LEFTROUNDBRACKET);
          const iterator = parameters[Symbol.iterator]();
          (iterator.next().value as FormalParameter).accept(this);

          for (let next = iterator.next(); !next.done; next = iterator.next()) {
            tokens.add(TextToken.COMMA_SPACE);
            next.value.accept(this);
          }

          tokens.add(TextToken.RIGHTROUNDBRACKET);
          break;
        }
      }
    }

    this.visitLambdaBody(expression.getStatements());
  }

  public override visitLambdaIdentifiersExpression(
    expression: LambdaIdentifiersExpression,
  ): void {
    const parameters = expression.getParameterNames();
    const tokens = this.currentTokens();

    if (parameters === null) {
      tokens.add(TextToken.LEFTRIGHTROUNDBRACKETS);
    } else {
      const size = parameters.length;

      switch (size) {
        case 0:
          tokens.add(TextToken.LEFTRIGHTROUNDBRACKETS);
          break;
        case 1:
          tokens.add(this.newTextToken(parameters[0] ?? null));
          break;
        default:
          tokens.add(TextToken.LEFTROUNDBRACKET);
          tokens.add(this.newTextToken(parameters[0] ?? null));

          for (let index = 1; index < size; index += 1) {
            tokens.add(TextToken.COMMA_SPACE);
            tokens.add(this.newTextToken(parameters[index] ?? null));
          }

          tokens.add(TextToken.RIGHTROUNDBRACKET);
          break;
      }
    }

    this.visitLambdaBody(expression.getStatements());
  }

  protected visitLambdaBody(statementList: BaseStatement | null): void {
    if (statementList !== null) {
      const tokens = this.currentTokens();
      tokens.add(TextToken.SPACE_ARROW_SPACE);

      if (statementList.isLambdaExpressionStatement()) {
        statementList.accept(this);
      } else {
        this.fragments.addTokensFragment(tokens);
        const start = JavaFragmentFactory.addStartStatementsInLambdaBlock(this.fragments);

        this.tokens = new TypeVisitorTokens(this);
        statementList.accept(this);

        if (this.inExpressionFlag) {
          JavaFragmentFactory.addEndStatementsInLambdaBlockInParameter(this.fragments, start);
        } else {
          JavaFragmentFactory.addEndStatementsInLambdaBlock(this.fragments, start);
        }

        this.tokens = new TypeVisitorTokens(this);
      }
    }
  }

  public override visitFieldReferenceExpression(expression: FieldReferenceExpression): void {
    const tokens = this.currentTokens();
    const receiver = expression.getExpression();

    if (receiver === null) {
      tokens.addLineNumberToken(expression);
      tokens.add(new TextToken(expression.getName()));
      return;
    }

    tokens.addLineNumberToken(receiver);
    let delta = tokens.size();
    this.visitChild(expression, receiver);
    delta -= tokens.size();
    tokens.addLineNumberToken(expression);

    if (delta !== 0) {
      tokens.add(TextToken.DOT);
    }

    tokens.add(
      new ReferenceToken(
        ReferenceToken.FIELD,
        expression.getInternalTypeName(),
        expression.getName(),
        expression.getDescriptor(),
        this.currentInternalTypeName,
      ),
    );
  }

  public override visitFloatConstantExpression(expression: FloatConstantExpression): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(new NumericConstantToken(`${formatJavaFloat(expression.getFloatValue())}F`));
  }

  public override visitIntegerConstantExpression(expression: IntegerConstantExpression): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    const primitiveType = expression.getType() as PrimitiveType;

    switch (primitiveType.getJavaPrimitiveFlags()) {
      case PrimitiveType.FLAG_CHAR:
        tokens.add(
          new CharacterConstantToken(
            CharacterUtil.escapeChar(expression.getIntegerValue() & 0xffff),
            this.currentInternalTypeName,
          ),
        );
        break;
      case PrimitiveType.FLAG_BOOLEAN:
        tokens.add(new BooleanConstantToken(expression.getIntegerValue() !== 0));
        break;
      default:
        tokens.add(new NumericConstantToken(String(expression.getIntegerValue())));
        break;
    }
  }

  public override visitInstanceOfExpression(expression: InstanceOfExpression): void {
    const tokens = this.currentTokens();
    expression.getExpression().accept(this);
    tokens.add(TextToken.SPACE);
    tokens.add(ExpressionVisitor.INSTANCEOF);
    tokens.add(TextToken.SPACE);
    expression.getInstanceOfType().acceptTypeVisitor(this);
  }

  public override visitLengthExpression(expression: LengthExpression): void {
    this.visitChild(expression, expression.getExpression());
    const tokens = this.currentTokens();
    tokens.add(TextToken.DOT);
    tokens.add(ExpressionVisitor.LENGTH);
  }

  public override visitLocalVariableReferenceExpression(expression: LocalVariableReferenceExpression): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(this.newTextToken(expression.getName()));
  }

  public override visitLongConstantExpression(expression: LongConstantExpression): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(new NumericConstantToken(`${expression.getLongValue()}L`));
  }

  public override visitMethodInvocationExpression(
    expression: MethodInvocationExpression,
  ): void {
    const receiver = expression.getExpression();
    const nonWildcardTypeArguments = expression.getNonWildcardTypeArguments();
    const parameters = expression.getParameters() as BaseExpression | null;
    const tokens = this.currentTokens();
    let dot = false;

    if (receiver.isThisExpression()) {
      // Do not print "this.method(...)".
    } else if (receiver.isObjectTypeReferenceExpression()) {
      const objectType = receiver.getObjectType();

      if (objectType.getInternalName() !== this.currentInternalTypeName) {
        this.visitChild(expression, receiver);
        tokens.addLineNumberToken(expression);
        tokens.add(TextToken.DOT);
        dot = true;
      }
    } else {
      if (
        receiver.isFieldReferenceExpression() ||
        receiver.isLocalVariableReferenceExpression()
      ) {
        tokens.addLineNumberToken(expression);
        this.visitChild(expression, receiver);
      } else {
        this.visitChild(expression, receiver);
        tokens.addLineNumberToken(expression);
      }

      tokens.add(TextToken.DOT);
      dot = true;
    }

    tokens.addLineNumberToken(expression);

    if (nonWildcardTypeArguments !== null && dot) {
      tokens.add(TextToken.LEFTANGLEBRACKET);
      nonWildcardTypeArguments.acceptTypeArgumentVisitor(this);
      tokens.add(TextToken.RIGHTANGLEBRACKET);
    }

    tokens.add(
      new ReferenceToken(
        ReferenceToken.METHOD,
        expression.getInternalTypeName(),
        expression.getName(),
        expression.getDescriptor(),
        this.currentInternalTypeName,
      ),
    );
    tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);

    if (parameters !== null) {
      const previousInExpressionFlag = this.inExpressionFlag;
      this.inExpressionFlag = false;
      parameters.accept(this);
      this.inExpressionFlag = previousInExpressionFlag;
    }

    this.currentTokens().add(EndBlockToken.END_PARAMETERS_BLOCK);
  }

  public override visitMethodReferenceExpression(
    expression: MethodReferenceExpression,
  ): void {
    expression.getExpression().accept(this);
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(TextToken.COLON_COLON);
    tokens.add(
      new ReferenceToken(
        ReferenceToken.METHOD,
        expression.getInternalTypeName(),
        expression.getName(),
        expression.getDescriptor(),
        this.currentInternalTypeName,
      ),
    );
  }

  public override visitNewArray(expression: NewArray): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(ExpressionVisitor.NEW);
    tokens.add(TextToken.SPACE);

    const type = expression.getType();
    type.acceptTypeVisitor(this);

    const dimensionExpressionList = expression.getDimensionExpressionList() as BaseExpression | null;
    let dimension = expression.getType().getDimension() | 0;

    if (dimension > 0) {
      tokens.remove(tokens.size() - 1);
    }

    if (dimensionExpressionList !== null) {
      if (dimensionExpressionList.isList()) {
        const iterator = dimensionExpressionList.iterator();

        while (iterator.hasNext()) {
          tokens.add(StartBlockToken.START_ARRAY_BLOCK);
          iterator.next().accept(this);
          tokens.add(EndBlockToken.END_ARRAY_BLOCK);
          dimension = (dimension - 1) | 0;
        }
      } else {
        tokens.add(StartBlockToken.START_ARRAY_BLOCK);
        dimensionExpressionList.accept(this);
        tokens.add(EndBlockToken.END_ARRAY_BLOCK);
        dimension = (dimension - 1) | 0;
      }
    }

    this.visitDimension(dimension);
  }

  public override visitNewInitializedArray(expression: NewInitializedArray): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(ExpressionVisitor.NEW);
    tokens.add(TextToken.SPACE);
    expression.getType().acceptTypeVisitor(this);
    tokens.add(TextToken.SPACE);
    expression.getArrayInitializer().accept(this);
  }

  public override visitNewExpression(expression: NewExpression): void {
    const bodyDeclaration = expression.getBodyDeclaration();
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(ExpressionVisitor.NEW);
    tokens.add(TextToken.SPACE);

    let objectType: ObjectType = expression.getObjectType();
    if (
      objectType.getTypeArguments() !== null &&
      bodyDeclaration === null &&
      this.diamondOperatorSupported
    ) {
      objectType = objectType.createType(DiamondTypeArgument.DIAMOND);
    }

    const type: BaseType = objectType;
    type.acceptTypeVisitor(this);
    tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);

    const parameters = expression.getParameters() as BaseExpression | null;
    if (parameters !== null) {
      parameters.accept(this);
    }

    this.currentTokens().add(EndBlockToken.END_PARAMETERS_BLOCK);

    if (bodyDeclaration !== null) {
      this.fragments.addTokensFragment(this.currentTokens());
      const start = JavaFragmentFactory.addStartTypeBody(this.fragments);
      const originalObjectType = expression.getObjectType();

      this.storeContext();
      this.currentInternalTypeName = bodyDeclaration.getInternalTypeName();
      this.currentTypeName = originalObjectType.getName();
      bodyDeclaration.accept(this);

      if (!this.currentTokens().isEmpty()) {
        this.tokens = new TypeVisitorTokens(this);
      }

      this.restoreContext();

      if (this.inExpressionFlag) {
        JavaFragmentFactory.addEndSubTypeBodyInParameter(this.fragments, start);
      } else {
        JavaFragmentFactory.addEndSubTypeBody(this.fragments, start);
      }

      this.tokens = new TypeVisitorTokens(this);
    }
  }

  public override visitNullExpression(expression: NullExpression): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(ExpressionVisitor.NULL);
  }

  public override visitObjectTypeReferenceExpression(expression: ObjectTypeReferenceExpression): void {
    if (expression.isExplicit()) {
      const tokens = this.currentTokens();
      tokens.addLineNumberToken(expression);
      expression.getType().acceptTypeVisitor(this);
    }
  }

  public override visitParenthesesExpression(expression: ParenthesesExpression): void {
    const tokens = this.currentTokens();
    tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);
    expression.getExpression().accept(this);
    tokens.add(EndBlockToken.END_PARAMETERS_BLOCK);
  }

  public override visitPostOperatorExpression(expression: PostOperatorExpression): void {
    this.visitChild(expression, expression.getExpression());
    this.currentTokens().add(this.newTextToken(expression.getOperator()));
  }

  public override visitPreOperatorExpression(expression: PreOperatorExpression): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression.getExpression());
    tokens.add(this.newTextToken(expression.getOperator()));
    this.visitChild(expression, expression.getExpression());
  }

  public override visitStringConstantExpression(expression: StringConstantExpression): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(
      new StringConstantToken(
        StringUtil.escapeString(expression.getStringValue()),
        this.currentInternalTypeName,
      ),
    );
  }

  public override visitSuperExpression(expression: SuperExpression): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(TypeVisitor.SUPER);
  }

  public override visitSuperConstructorInvocationExpression(
    expression: SuperConstructorInvocationExpression,
  ): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    tokens.add(TypeVisitor.SUPER);
    tokens.add(StartBlockToken.START_PARAMETERS_BLOCK);

    const parameters = expression.getParameters() as BaseExpression | null;
    if (parameters !== null) {
      parameters.accept(this);
    }

    tokens.add(EndBlockToken.END_PARAMETERS_BLOCK);
  }

  public override visitTernaryOperatorExpression(expression: TernaryOperatorExpression): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression.getCondition());

    const trueExpression = expression.getTrueExpression();
    const falseExpression = expression.getFalseExpression();

    if (trueExpression.isBooleanExpression() && falseExpression.isBooleanExpression()) {
      const trueBoolean = trueExpression as BooleanExpression;
      const falseBoolean = falseExpression as BooleanExpression;

      if (trueBoolean.isTrue() && falseBoolean.isFalse()) {
        this.printTernaryOperatorExpression(expression.getCondition());
        return;
      }

      if (trueBoolean.isFalse() && falseBoolean.isTrue()) {
        tokens.add(TextToken.EXCLAMATION);
        this.printTernaryOperatorExpression(expression.getCondition());
        return;
      }
    }

    this.printTernaryOperatorExpression(expression.getCondition());
    this.currentTokens().add(TextToken.SPACE_QUESTION_SPACE);
    this.printTernaryOperatorExpression(trueExpression);
    this.currentTokens().add(TextToken.SPACE_COLON_SPACE);
    this.printTernaryOperatorExpression(falseExpression);
  }

  protected printTernaryOperatorExpression(expression: Expression): void {
    const tokens = this.currentTokens();

    if (expression.getPriority() > 3) {
      tokens.add(TextToken.LEFTROUNDBRACKET);
      expression.accept(this);
      tokens.add(TextToken.RIGHTROUNDBRACKET);
    } else {
      expression.accept(this);
    }
  }

  public override visitThisExpression(expression: ThisExpression): void {
    if (expression.isExplicit()) {
      const tokens = this.currentTokens();
      tokens.addLineNumberToken(expression);
      tokens.add(ExpressionVisitor.THIS);
    }
  }

  public override visitTypeReferenceDotClassExpression(expression: TypeReferenceDotClassExpression): void {
    const tokens = this.currentTokens();
    tokens.addLineNumberToken(expression);
    expression.getTypeDotClass().acceptTypeVisitor(this);
    tokens.add(TextToken.DOT);
    tokens.add(ExpressionVisitor.CLASS);
  }

  protected storeContext(): void {
    this.contextStack.push(
      new ExpressionVisitorContext(
        this.currentInternalTypeName,
        this.currentTypeName,
        this.currentMethodParamNames,
      ),
    );
  }

  protected restoreContext(): void {
    const context = this.contextStack.pop();

    if (context === undefined) {
      throw javaError("NoSuchElementException");
    }

    this.currentInternalTypeName = context.currentInternalTypeName;
    this.currentTypeName = context.currentTypeName;
    this.currentMethodParamNames = context.currentMethodParamNames;
  }

  protected visitChild(parent: Expression, child: Expression): void {
    const tokens = this.currentTokens();

    if (
      parent.getPriority() < child.getPriority() ||
      (parent.getPriority() === 14 && child.getPriority() === 13)
    ) {
      tokens.add(TextToken.LEFTROUNDBRACKET);
      child.accept(this);
      tokens.add(TextToken.RIGHTROUNDBRACKET);
    } else {
      child.accept(this);
    }
  }

  protected visitHexa(parent: Expression, child: Expression): void {
    const tokens = this.currentTokens();

    if (
      parent.getPriority() < child.getPriority() ||
      (parent.getPriority() === 14 && child.getPriority() === 13)
    ) {
      tokens.add(TextToken.LEFTROUNDBRACKET);
      child.accept(this.hexaExpressionVisitor);
      tokens.add(TextToken.RIGHTROUNDBRACKET);
    } else {
      child.accept(this.hexaExpressionVisitor);
    }
  }

  protected currentTokens(): TypeVisitorTokens {
    return this.tokens as TypeVisitorTokens;
  }
}
