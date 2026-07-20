/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Loader } from "../../../../api/loader/Loader.ts";
import { UNKNOWN_LINE_NUMBER } from "../../../../api/printer/Printer.ts";
import { ImportsFragment } from "../../../../model/javafragment/ImportsFragment.ts";
import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../../../model/javasyntax/type/BaseTypeArgument.ts";
import { DiamondTypeArgument } from "../../../../model/javasyntax/type/DiamondTypeArgument.ts";
import {
  GenericType,
  InnerObjectType,
  ObjectType,
  PrimitiveType,
  WildcardTypeArgument,
} from "../../../../model/javasyntax/type/ObjectType.ts";
import { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import type { TypeArgumentVisitable } from "../../../../model/javasyntax/type/TypeArgumentVisitable.ts";
import { TypeParameter } from "../../../../model/javasyntax/type/TypeParameter.ts";
import { TypeParameters } from "../../../../model/javasyntax/type/TypeParameters.ts";
import { TypeParameterWithTypeBounds } from "../../../../model/javasyntax/type/TypeParameterWithTypeBounds.ts";
import { Types } from "../../../../model/javasyntax/type/Types.ts";
import { WildcardExtendsTypeArgument } from "../../../../model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../../../model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { KeywordToken } from "../../../../model/token/KeywordToken.ts";
import { LineNumberToken } from "../../../../model/token/LineNumberToken.ts";
import { ReferenceToken } from "../../../../model/token/ReferenceToken.ts";
import { TextToken } from "../../../../model/token/TextToken.ts";
import type { Token } from "../../../../model/token/Token.ts";
import { DefaultList } from "../../../../util/DefaultList.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function javaRequire<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

interface IndexedTypeArgumentList<T extends TypeArgumentVisitable> {
  size(): number;
  get(index: number): T;
}

interface TypeVisitorLineState {
  maxLineNumber: number;
}

class TypeReferenceToken extends ReferenceToken {
  protected importsFragment: ImportsFragment;
  protected qualifiedName: string | null;

  public constructor(
    importsFragment: ImportsFragment,
    internalTypeName: string,
    qualifiedName: string | null,
    name: string,
    ownerInternalName: string | null,
  ) {
    super(
      ReferenceToken.TYPE,
      internalTypeName,
      name,
      null,
      ownerInternalName,
    );
    this.importsFragment = importsFragment;
    this.qualifiedName = qualifiedName;
  }

  public override getName(): string | null {
    return this.importsFragment.contains(this.internalTypeName as string)
      ? this.name
      : this.qualifiedName;
  }
}

export class TypeVisitorTokens extends DefaultList<Token> {
  protected currentLineNumber = UNKNOWN_LINE_NUMBER;
  protected readonly owner: TypeVisitor;

  public constructor(owner: TypeVisitor) {
    super();
    this.owner = owner;
  }

  public getCurrentLineNumber(): number {
    return this.currentLineNumber;
  }

  public addLineNumberToken(expression: Expression): void;
  public addLineNumberToken(lineNumber: number): void;
  public addLineNumberToken(expressionOrLineNumber: Expression | number): void {
    const lineNumber = (
      typeof expressionOrLineNumber === "number"
        ? expressionOrLineNumber
        : javaRequire(expressionOrLineNumber).getLineNumber()
    ) | 0;

    if (lineNumber === UNKNOWN_LINE_NUMBER) {
      return;
    }

    const ownerState = this.owner as unknown as TypeVisitorLineState;

    if (lineNumber >= ownerState.maxLineNumber) {
      super.add(new LineNumberToken(lineNumber));
      ownerState.maxLineNumber = lineNumber;
      this.currentLineNumber = lineNumber;
    }
  }
}

export class TypeVisitor extends AbstractJavaSyntaxVisitor {
  public static readonly Tokens = TypeVisitorTokens;

  public static readonly BOOLEAN = new KeywordToken("boolean");
  public static readonly BYTE = new KeywordToken("byte");
  public static readonly CHAR = new KeywordToken("char");
  public static readonly DOUBLE = new KeywordToken("double");
  public static readonly EXPORTS = new KeywordToken("exports");
  public static readonly EXTENDS = new KeywordToken("extends");
  public static readonly FLOAT = new KeywordToken("float");
  public static readonly INT = new KeywordToken("int");
  public static readonly LONG = new KeywordToken("long");
  public static readonly MODULE = new KeywordToken("module");
  public static readonly OPEN = new KeywordToken("open");
  public static readonly OPENS = new KeywordToken("opens");
  public static readonly PROVIDES = new KeywordToken("provides");
  public static readonly REQUIRES = new KeywordToken("requires");
  public static readonly SHORT = new KeywordToken("short");
  public static readonly SUPER = new KeywordToken("super");
  public static readonly TO = new KeywordToken("to");
  public static readonly TRANSITIVE = new KeywordToken("transitive");
  public static readonly USES = new KeywordToken("uses");
  public static readonly VOID = new KeywordToken("void");
  public static readonly WITH = new KeywordToken("with");

  public static readonly UNKNOWN_LINE_NUMBER = UNKNOWN_LINE_NUMBER;

  protected loader: Loader;
  protected internalPackageName: string;
  protected genericTypesSupported: boolean;
  protected importsFragment: ImportsFragment;
  protected tokens: TypeVisitorTokens | null = null;
  protected maxLineNumber = 0;
  protected currentInternalTypeName: string | null = null;
  protected textTokenCache = new Map<string | null, TextToken>();

  public constructor(
    loader: Loader,
    mainInternalTypeName: string,
    majorVersion: number,
    importsFragment: ImportsFragment,
  ) {
    super();
    this.loader = loader;
    this.genericTypesSupported = ((majorVersion | 0) >= 49);
    this.importsFragment = importsFragment;

    const index = mainInternalTypeName.lastIndexOf("/");
    this.internalPackageName =
      index === -1 ? "" : mainInternalTypeName.substring(0, index + 1);
  }

  public getMaxLineNumber(): number {
    return this.maxLineNumber;
  }

  public override visitTypeArguments(argumentsValue: TypeArguments): void {
    this.buildTokensForList(argumentsValue, TextToken.COMMA_SPACE);
  }

  public override visitDiamondTypeArgument(_argument: DiamondTypeArgument): void {}

  public override visitWildcardExtendsTypeArgument(
    argument: WildcardExtendsTypeArgument,
  ): void {
    const tokens = this.tokens as TypeVisitorTokens;
    tokens.add(TextToken.QUESTIONMARK_SPACE);
    tokens.add(TypeVisitor.EXTENDS);
    tokens.add(TextToken.SPACE);

    const type: BaseType = javaRequire(argument.getType());
    type.acceptTypeVisitor(this);
  }

  public override visitPrimitiveType(type: PrimitiveType): void {
    const tokens = this.tokens as TypeVisitorTokens;

    switch (type.getJavaPrimitiveFlags()) {
      case PrimitiveType.FLAG_BOOLEAN:
        tokens.add(TypeVisitor.BOOLEAN);
        break;
      case PrimitiveType.FLAG_CHAR:
        tokens.add(TypeVisitor.CHAR);
        break;
      case PrimitiveType.FLAG_FLOAT:
        tokens.add(TypeVisitor.FLOAT);
        break;
      case PrimitiveType.FLAG_DOUBLE:
        tokens.add(TypeVisitor.DOUBLE);
        break;
      case PrimitiveType.FLAG_BYTE:
        tokens.add(TypeVisitor.BYTE);
        break;
      case PrimitiveType.FLAG_SHORT:
        tokens.add(TypeVisitor.SHORT);
        break;
      case PrimitiveType.FLAG_INT:
        tokens.add(TypeVisitor.INT);
        break;
      case PrimitiveType.FLAG_LONG:
        tokens.add(TypeVisitor.LONG);
        break;
      case PrimitiveType.FLAG_VOID:
        tokens.add(TypeVisitor.VOID);
        break;
    }

    this.visitDimension(type.getDimension());
  }

  public override visitObjectType(type: ObjectType): void {
    const tokens = this.tokens as TypeVisitorTokens;
    tokens.add(this.newTypeReferenceToken(type, this.currentInternalTypeName));

    if (this.genericTypesSupported) {
      const typeArguments: BaseTypeArgument | null = type.getTypeArguments();

      if (typeArguments !== null) {
        this.visitTypeArgumentList(typeArguments);
      }
    }

    this.visitDimension(type.getDimension());
  }

  public override visitInnerObjectType(type: InnerObjectType): void {
    const tokens = this.tokens as TypeVisitorTokens;
    const currentInternalTypeName = this.currentInternalTypeName;

    if (
      currentInternalTypeName === null ||
      (currentInternalTypeName !== type.getInternalName() &&
        currentInternalTypeName !== type.getOuterType().getInternalName())
    ) {
      const outerType: BaseType = type.getOuterType();
      outerType.acceptTypeVisitor(this);
      tokens.add(TextToken.DOT);
    }

    tokens.add(
      new ReferenceToken(
        ReferenceToken.TYPE,
        type.getInternalName(),
        type.getName(),
        null,
        currentInternalTypeName,
      ),
    );

    if (this.genericTypesSupported) {
      const typeArguments: BaseTypeArgument | null = type.getTypeArguments();

      if (typeArguments !== null) {
        this.visitTypeArgumentList(typeArguments);
      }
    }

    this.visitDimension(type.getDimension());
  }

  protected visitTypeArgumentList(argumentsValue: BaseTypeArgument | null): void {
    if (argumentsValue !== null) {
      const tokens = this.tokens as TypeVisitorTokens;
      tokens.add(TextToken.LEFTANGLEBRACKET);
      argumentsValue.acceptTypeArgumentVisitor(this);
      tokens.add(TextToken.RIGHTANGLEBRACKET);
    }
  }

  protected visitDimension(dimension: number): void {
    const javaDimension = dimension | 0;
    const tokens = this.tokens as TypeVisitorTokens;

    switch (javaDimension) {
      case 0:
        break;
      case 1:
        tokens.add(TextToken.DIMENSION_1);
        break;
      case 2:
        tokens.add(TextToken.DIMENSION_2);
        break;
      default:
        if (javaDimension < 0) {
          throw javaError("NegativeArraySizeException", String(javaDimension));
        }
        tokens.add(this.newTextToken("[]".repeat(javaDimension)));
        break;
    }
  }

  public override visitWildcardSuperTypeArgument(
    argument: WildcardSuperTypeArgument,
  ): void {
    const tokens = this.tokens as TypeVisitorTokens;
    tokens.add(TextToken.QUESTIONMARK_SPACE);
    tokens.add(TypeVisitor.SUPER);
    tokens.add(TextToken.SPACE);

    const type: BaseType = javaRequire(argument.getType());
    type.acceptTypeVisitor(this);
  }

  public override visitTypes(types: Types): void {
    this.buildTokensForList(types, TextToken.COMMA_SPACE);
  }

  public override visitTypeParameter(parameter: TypeParameter): void {
    (this.tokens as TypeVisitorTokens).add(
      this.newTextToken(parameter.getIdentifier()),
    );
  }

  public override visitTypeParameterWithTypeBounds(
    parameter: TypeParameterWithTypeBounds,
  ): void {
    const tokens = this.tokens as TypeVisitorTokens;
    tokens.add(this.newTextToken(parameter.getIdentifier()));
    tokens.add(TextToken.SPACE);
    tokens.add(TypeVisitor.EXTENDS);
    tokens.add(TextToken.SPACE);

    const types: BaseType = parameter.getTypeBounds();

    if (types.isList()) {
      this.buildTokensForList(types.getList(), TextToken.SPACE_AND_SPACE);
    } else {
      const type = types.getFirst();
      type.acceptTypeVisitor(this);
    }
  }

  public override visitTypeParameters(parameters: TypeParameters): void {
    const size = parameters.size();

    if (size > 0) {
      parameters.get(0).accept(this);

      for (let index = 1; index < size; index++) {
        (this.tokens as TypeVisitorTokens).add(TextToken.COMMA_SPACE);
        parameters.get(index).accept(this);
      }
    }
  }

  public override visitGenericType(type: GenericType): void {
    (this.tokens as TypeVisitorTokens).add(this.newTextToken(type.getName()));
    this.visitDimension(type.getDimension());
  }

  public override visitWildcardTypeArgument(
    _type: WildcardTypeArgument,
  ): void {
    (this.tokens as TypeVisitorTokens).add(TextToken.QUESTIONMARK);
  }

  protected buildTokensForList<T extends TypeArgumentVisitable>(
    list: IndexedTypeArgumentList<T>,
    separator: TextToken,
  ): void {
    const size = list.size();

    if (size > 0) {
      list.get(0).acceptTypeArgumentVisitor(this);

      for (let index = 1; index < size; index++) {
        (this.tokens as TypeVisitorTokens).add(separator);
        list.get(index).acceptTypeArgumentVisitor(this);
      }
    }
  }

  protected newTypeReferenceToken(
    objectType: ObjectType,
    ownerInternalName: string | null,
  ): ReferenceToken {
    const internalName = objectType.getInternalName();
    const qualifiedName = objectType.getQualifiedName();
    const name = objectType.getName();

    if (TypeVisitor.packageContainsType(this.internalPackageName, internalName)) {
      return new ReferenceToken(
        ReferenceToken.TYPE,
        internalName,
        name,
        null,
        ownerInternalName,
      );
    }

    if (TypeVisitor.packageContainsType("java/lang/", internalName)) {
      const internalLocalTypeName = this.internalPackageName + name;

      if (this.loader.canLoad(internalLocalTypeName)) {
        return new ReferenceToken(
          ReferenceToken.TYPE,
          internalName,
          qualifiedName,
          null,
          ownerInternalName,
        );
      }

      return new ReferenceToken(
        ReferenceToken.TYPE,
        internalName,
        name,
        null,
        ownerInternalName,
      );
    }

    return new TypeReferenceToken(
      this.importsFragment,
      internalName,
      qualifiedName,
      name,
      ownerInternalName,
    );
  }

  protected static packageContainsType(
    internalPackageName: string,
    internalClassName: string,
  ): boolean {
    return (
      internalClassName.startsWith(internalPackageName) &&
      internalClassName.indexOf("/", internalPackageName.length) === -1
    );
  }

  protected newTextToken(text: string | null): TextToken {
    const existing = this.textTokenCache.get(text);

    if (existing !== undefined) {
      return existing;
    }

    const textToken = new TextToken(text);
    this.textTokenCache.set(text, textToken);
    return textToken;
  }
}
