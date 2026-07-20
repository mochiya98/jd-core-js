import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import { FlexibleFragment } from "../../src/org/jd/core/v1/model/fragment/FlexibleFragment.ts";
import { ImportsFragment } from "../../src/org/jd/core/v1/model/javafragment/ImportsFragment.ts";
import { LineNumberTokensFragment } from "../../src/org/jd/core/v1/model/javafragment/LineNumberTokensFragment.ts";
import { TokensFragment } from "../../src/org/jd/core/v1/model/javafragment/TokensFragment.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { ConstructorDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ConstructorDeclaration.ts";
import type { Declaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { FieldDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclaration.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { FieldDeclarators } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarators.ts";
import { FormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameter.ts";
import { FormalParameters } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameters.ts";
import { InstanceInitializerDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/InstanceInitializerDeclaration.ts";
import { MemberDeclarations } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclarations.ts";
import { MethodDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MethodDeclaration.ts";
import { StaticInitializerDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { AnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReference.ts";
import { AnnotationReferences } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReferences.ts";
import { ExpressionElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ExpressionElementValue.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { DeclarationToken } from "../../src/org/jd/core/v1/model/token/DeclarationToken.ts";
import { EndBlockToken } from "../../src/org/jd/core/v1/model/token/EndBlockToken.ts";
import { EndMarkerToken } from "../../src/org/jd/core/v1/model/token/EndMarkerToken.ts";
import { KeywordToken } from "../../src/org/jd/core/v1/model/token/KeywordToken.ts";
import { LineNumberToken } from "../../src/org/jd/core/v1/model/token/LineNumberToken.ts";
import { NumericConstantToken } from "../../src/org/jd/core/v1/model/token/NumericConstantToken.ts";
import { ReferenceToken } from "../../src/org/jd/core/v1/model/token/ReferenceToken.ts";
import { StartBlockToken } from "../../src/org/jd/core/v1/model/token/StartBlockToken.ts";
import { StartMarkerToken } from "../../src/org/jd/core/v1/model/token/StartMarkerToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { CompilationUnitVisitor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/CompilationUnitVisitor.ts";
import { TypeVisitorTokens } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/TypeVisitor.ts";

class EmptyLoader implements Loader {
  public canLoad(_internalName: string): boolean { return false; }
  public load(_internalName: string): Uint8Array | null { return null; }
}

function tokenRecord(token: Token): string {
  if (token instanceof LineNumberToken) return `line:${token.getLineNumber()}`;
  if (token instanceof KeywordToken) return `keyword:${String(token.getKeyword())}`;
  if (token instanceof StartBlockToken) return `start:${String(token.getText())}`;
  if (token instanceof EndBlockToken) return `end:${String(token.getText())}`;
  if (token instanceof StartMarkerToken) return `start-marker:${token.getType()}`;
  if (token instanceof EndMarkerToken) return `end-marker:${token.getType()}`;
  if (token instanceof NumericConstantToken) return `number:${String(token.getText())}`;
  if (token instanceof ReferenceToken) {
    return `reference:${token.getType()}:${String(token.getInternalTypeName())}:${String(token.getName())}:${String(token.getDescriptor())}:${String(token.getOwnerInternalName())}`;
  }
  if (token instanceof DeclarationToken) {
    return `declaration:${token.getType()}:${String(token.getInternalTypeName())}:${String(token.getName())}:${String(token.getDescriptor())}`;
  }
  if (token instanceof TextToken) return `text:${String(token.getText())}`;
  return token.constructor.name;
}

function tokenRecords(tokens: Iterable<Token>): string {
  return Array.from(tokens, tokenRecord).join(";");
}

function fragmentRecords(fragments: Iterable<Fragment>): string {
  return Array.from(fragments, (fragment) => {
    if (fragment instanceof TokensFragment || fragment instanceof LineNumberTokensFragment) {
      return `${fragment.constructor.name}[${tokenRecords(fragment.getTokens())}]`;
    }
    if (fragment instanceof FlexibleFragment) {
      return `${fragment.constructor.name}<${String(fragment.getLabel())}>`;
    }
    return fragment.constructor.name;
  }).join(",");
}

function annotation(name: string): AnnotationReference {
  return new AnnotationReference(new ObjectType(`sample/${name}`, `sample.${name}`, name));
}

function integer(value: number, lineNumber = 0): IntegerConstantExpression {
  return new IntegerConstantExpression(lineNumber, PrimitiveType.TYPE_INT, value);
}

function flags(...values: number[]): number {
  return values.reduce((result, value) => (result | value) | 0, 0);
}

class ExposedVisitor extends CompilationUnitVisitor {
  public constructor() {
    super(new EmptyLoader(), "sample/Main", 52, new ImportsFragment(1));
  }

  private reset(seedParameters = true): void {
    this.fragments = this.createFragments();
    this.tokens = new TypeVisitorTokens(this);
    this.maxLineNumber = 0;
    this.inExpressionFlag = false;
    this.currentInternalTypeName = "sample/Main";
    this.currentTypeName = "Main";
    this.currentMethodParamNames = seedParameters ? new Set(["outer"]) : new Set();
  }

  private record(): string {
    const parameters = Array.from(this.currentMethodParamNames).sort().join(",");
    return `fragments=${fragmentRecords(this.fragments)}|tokens=${tokenRecords(this.currentTokens())}|params=${parameters}|context=${String(this.currentInternalTypeName)},${String(this.currentTypeName)}`;
  }

  public emit(declaration: Declaration): string {
    this.reset();
    declaration.accept(this);
    return this.record();
  }

  public emitParameters(parameters: FormalParameters): string {
    this.reset(false);
    parameters.accept(this);
    return this.record();
  }

  public emitSequence(declarations: readonly Declaration[]): string {
    this.reset();
    for (const declaration of declarations) declaration.accept(this);
    return this.record();
  }
}

function fieldDeclaration(): FieldDeclaration {
  const plain = new FieldDeclarator("plain");
  const one = new FieldDeclarator("one", 1, null);
  const two = new FieldDeclarator(
    "two",
    2,
    new ExpressionVariableInitializer(integer(3, 8)),
  );
  const many = new FieldDeclarator("many", 3, null);

  return new FieldDeclaration(
    new AnnotationReferences([annotation("FieldA"), annotation("FieldB")]),
    flags(
      DeclarationFlag.PUBLIC,
      DeclarationFlag.PROTECTED,
      DeclarationFlag.PRIVATE,
      DeclarationFlag.STATIC,
      DeclarationFlag.FINAL,
      DeclarationFlag.VOLATILE,
      DeclarationFlag.TRANSIENT,
    ),
    PrimitiveType.TYPE_INT,
    new FieldDeclarators([plain, one, two, many]),
  );
}

function formalParameters(): FormalParameters {
  const first = new FormalParameter(annotation("Param"), PrimitiveType.TYPE_INT, "value");
  first.setFinal(true);
  const second = new FormalParameter(
    annotation("Vararg"),
    ObjectType.TYPE_STRING.createType(2),
    true,
    "values",
  );
  second.setFinal(true);
  return new FormalParameters([first, second]);
}

function constructorDeclaration(statements: Statements | null): ConstructorDeclaration {
  return new ConstructorDeclaration(
    new AnnotationReferences([annotation("CtorA"), annotation("CtorB")]),
    DeclarationFlag.PUBLIC,
    new TypeParameter("T"),
    formalParameters(),
    new ObjectType("sample/Failure", "sample.Failure", "Failure"),
    "(I[[Ljava/lang/String;)V",
    statements,
  );
}

function methodDeclaration(statements: Statements | null): MethodDeclaration {
  return new MethodDeclaration(
    new AnnotationReferences([annotation("MethodA"), annotation("MethodB")]),
    flags(DeclarationFlag.PUBLIC, DeclarationFlag.STATIC),
    "compute",
    new TypeParameter("T"),
    PrimitiveType.TYPE_INT,
    formalParameters(),
    new ObjectType("sample/Failure", "sample.Failure", "Failure"),
    "(I[[Ljava/lang/String;)I",
    statements,
    null,
  );
}

function suppressedExecutables(): readonly Declaration[] {
  return [
    new ConstructorDeclaration(DeclarationFlag.SYNTHETIC, null, "()V", null),
    new ConstructorDeclaration(DeclarationFlag.BRIDGE, null, "()V", null),
    new MethodDeclaration(DeclarationFlag.SYNTHETIC, "synthetic", PrimitiveType.TYPE_VOID, "()V"),
    new MethodDeclaration(DeclarationFlag.BRIDGE, "bridge", PrimitiveType.TYPE_VOID, "()V"),
  ];
}

export function observeCompilationUnitMemberVisitor(): Record<string, string> {
  const visitor = new ExposedVisitor();
  const field = fieldDeclaration();
  const syntheticField = new FieldDeclaration(
    DeclarationFlag.SYNTHETIC,
    PrimitiveType.TYPE_INT,
    new FieldDeclarator("hidden"),
  );
  const parameters = formalParameters();
  const singleConstructor = constructorDeclaration(
    new Statements(
      new ExpressionStatement(
        new LocalVariableReferenceExpression(10, PrimitiveType.TYPE_INT, "value"),
      ),
    ),
  );
  const emptyConstructor = constructorDeclaration(new Statements());
  const constructorWithoutStatements = constructorDeclaration(null);
  const anonymousConstructor = new ConstructorDeclaration(
    DeclarationFlag.ANONYMOUS,
    null,
    "()V",
    new Statements(new ExpressionStatement(integer(1, 12))),
  );
  const emptyAnonymousConstructor = new ConstructorDeclaration(
    DeclarationFlag.ANONYMOUS,
    null,
    "()V",
    new Statements(),
  );
  const noOutputAnonymousConstructor = new ConstructorDeclaration(
    DeclarationFlag.ANONYMOUS,
    null,
    "()V",
    new Statements(NoStatement.NO_STATEMENT),
  );
  const singleMethod = methodDeclaration(
    new Statements(
      new ReturnExpressionStatement(
        new LocalVariableReferenceExpression(11, PrimitiveType.TYPE_INT, "value"),
      ),
    ),
  );
  const emptyMethod = methodDeclaration(new Statements());
  const accessMethod = new MethodDeclaration(
    null,
    flags(
      DeclarationFlag.PUBLIC,
      DeclarationFlag.PROTECTED,
      DeclarationFlag.PRIVATE,
      DeclarationFlag.STATIC,
      DeclarationFlag.FINAL,
      DeclarationFlag.SYNCHRONIZED,
      DeclarationFlag.NATIVE,
      DeclarationFlag.ABSTRACT,
      DeclarationFlag.STRICT,
      DeclarationFlag.DEFAULT,
    ),
    "access",
    null,
    PrimitiveType.TYPE_VOID,
    null,
    null,
    "()V",
    null,
    null,
  );
  const defaultMethod = new MethodDeclaration(
    0,
    "answer",
    PrimitiveType.TYPE_INT,
    "()I",
    new ExpressionElementValue(integer(42)),
  );
  const instanceInitializer = new InstanceInitializerDeclaration(
    "()V",
    new Statements(new ExpressionStatement(integer(5, 13))),
  );
  const staticInitializer = new StaticInitializerDeclaration(
    "()V",
    new Statements(new ExpressionStatement(integer(6, 14))),
  );
  const memberField = new FieldDeclaration(
    DeclarationFlag.PUBLIC,
    PrimitiveType.TYPE_INT,
    new FieldDeclarator("member"),
  );
  const memberMethod = new MethodDeclaration(
    DeclarationFlag.PUBLIC,
    "memberMethod",
    PrimitiveType.TYPE_VOID,
    "()V",
  );
  const members = new MemberDeclarations([
    new MethodDeclaration(DeclarationFlag.SYNTHETIC, "firstHidden", PrimitiveType.TYPE_VOID, "()V"),
    memberField,
    memberMethod,
    new MethodDeclaration(DeclarationFlag.BRIDGE, "lastHidden", PrimitiveType.TYPE_VOID, "()V"),
  ]);

  return {
    fieldDeclaration: visitor.emit(field),
    syntheticField: visitor.emit(syntheticField),
    formalParameters: visitor.emitParameters(parameters),
    constructorSingleLine: visitor.emit(singleConstructor),
    constructorEmptyBody: visitor.emit(emptyConstructor),
    constructorWithoutStatements: visitor.emit(constructorWithoutStatements),
    anonymousConstructor: visitor.emit(anonymousConstructor),
    emptyAnonymousConstructor: visitor.emit(emptyAnonymousConstructor),
    noOutputAnonymousConstructor: visitor.emit(noOutputAnonymousConstructor),
    methodSingleLine: visitor.emit(singleMethod),
    methodEmptyBody: visitor.emit(emptyMethod),
    methodAccessOrder: visitor.emit(accessMethod),
    methodDefaultValue: visitor.emit(defaultMethod),
    suppressedExecutables: visitor.emitSequence(suppressedExecutables()),
    initializers: visitor.emitSequence([
      new InstanceInitializerDeclaration("()V", null),
      instanceInitializer,
      new StaticInitializerDeclaration("()V", null),
      staticInitializer,
    ]),
    memberOrdering: visitor.emit(members),
    bodyForwarding: visitor.emit(new BodyDeclaration("sample/Main", members)),
  };
}

export function memberObservationText(): string {
  return Object.entries(observeCompilationUnitMemberVisitor())
    .map(([key, value]) => `${key}=${value}`)
    .join("\n") + "\n";
}
