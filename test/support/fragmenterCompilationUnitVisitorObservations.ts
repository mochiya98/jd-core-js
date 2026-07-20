import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import { ImportsFragment } from "../../src/org/jd/core/v1/model/javafragment/ImportsFragment.ts";
import { LineNumberTokensFragment } from "../../src/org/jd/core/v1/model/javafragment/LineNumberTokensFragment.ts";
import { TokensFragment } from "../../src/org/jd/core/v1/model/javafragment/TokensFragment.ts";
import { ArrayVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ArrayVariableInitializer.ts";
import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { LocalVariableDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclaration.ts";
import { LocalVariableDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarator.ts";
import { LocalVariableDeclarators } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarators.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { AnnotationElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationElementValue.ts";
import { AnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReference.ts";
import { AnnotationReferences } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReferences.ts";
import { ElementValueArrayInitializerElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValueArrayInitializerElementValue.ts";
import { ElementValuePair } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValuePair.ts";
import { ElementValuePairs } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValuePairs.ts";
import { ElementValues } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValues.ts";
import { ExpressionElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ExpressionElementValue.ts";
import { InnerObjectReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/InnerObjectReference.ts";
import { ObjectReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/ObjectReference.ts";
import { EndBlockToken } from "../../src/org/jd/core/v1/model/token/EndBlockToken.ts";
import { KeywordToken } from "../../src/org/jd/core/v1/model/token/KeywordToken.ts";
import { LineNumberToken } from "../../src/org/jd/core/v1/model/token/LineNumberToken.ts";
import { NumericConstantToken } from "../../src/org/jd/core/v1/model/token/NumericConstantToken.ts";
import { ReferenceToken } from "../../src/org/jd/core/v1/model/token/ReferenceToken.ts";
import { StartBlockToken } from "../../src/org/jd/core/v1/model/token/StartBlockToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { InnerObjectType, ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { CompilationUnitVisitor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/CompilationUnitVisitor.ts";
import { TypeVisitorTokens } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/TypeVisitor.ts";
import type { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class EmptyLoader implements Loader {
  public canLoad(_internalName: string): boolean { return false; }
  public load(_internalName: string): Uint8Array | null { return null; }
}

function tokenRecord(token: Token): string {
  if (token instanceof LineNumberToken) return `line:${token.getLineNumber()}`;
  if (token instanceof KeywordToken) return `keyword:${String(token.getKeyword())}`;
  if (token instanceof StartBlockToken) return `start:${String(token.getText())}`;
  if (token instanceof EndBlockToken) return `end:${String(token.getText())}`;
  if (token instanceof NumericConstantToken) return `number:${String(token.getText())}`;
  if (token instanceof ReferenceToken) return `reference:${String(token.getName())}`;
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
    return fragment.constructor.name;
  }).join(",");
}

function failure(action: () => void): string {
  try {
    action();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : String(error);
  }
}

function annotation(name: string): AnnotationReference {
  return new AnnotationReference(new ObjectType(`sample/${name}`, `sample.${name}`, name));
}

function integer(value: number, lineNumber?: number): ExpressionElementValue {
  return new ExpressionElementValue(
    lineNumber === undefined
      ? new IntegerConstantExpression(PrimitiveType.TYPE_INT, value)
      : new IntegerConstantExpression(lineNumber, PrimitiveType.TYPE_INT, value),
  );
}

export class ExposedCompilationUnitVisitor extends CompilationUnitVisitor {
  public constructor() {
    super(new EmptyLoader(), "sample/Main", 52, new ImportsFragment(1));
    this.currentInternalTypeName = "sample/Main";
  }

  protected reset(inExpression = false): void {
    this.fragments = this.createFragments();
    this.tokens = new TypeVisitorTokens(this);
    this.maxLineNumber = 0;
    this.inExpressionFlag = inExpression;
  }

  public emitReference(reference: { accept(visitor: CompilationUnitVisitor): void }): string {
    this.reset();
    reference.accept(this);
    return `fragments=${fragmentRecords(this.fragments)}|tokens=${tokenRecords(this.currentTokens())}`;
  }

  public emitMemberAnnotations(references: AnnotationReferences<AnnotationReference>): string {
    this.reset();
    references.accept(this.annotationVisitor);
    return `fragments=${fragmentRecords(this.fragments)}|tokens=${tokenRecords(this.currentTokens())}`;
  }

  public emitDeclaration(declaration: { accept(visitor: CompilationUnitVisitor): void }): string {
    this.reset();
    declaration.accept(this);
    return `fragments=${fragmentRecords(this.fragments)}|tokens=${tokenRecords(this.currentTokens())}`;
  }

  public emitArray(declaration: ArrayVariableInitializer, inExpression: boolean): string {
    this.reset(inExpression);
    this.currentTokens().add(new TextToken("prefix"));
    declaration.accept(this);
    return `fragments=${fragmentRecords(this.fragments)}|tokens=${tokenRecords(this.currentTokens())}`;
  }

  public failures(): string {
    this.reset();
    const emptyValues = new ElementValues();
    const valuesFailure = failure(() => emptyValues.accept(this));
    this.reset();
    const emptyPairs = new ElementValuePairs();
    const pairsFailure = failure(() => emptyPairs.accept(this));
    this.reset();
    const nullExpression = new ExpressionElementValue(null);
    const expressionFailure = failure(() => nullExpression.accept(this));
    return `${valuesFailure},${pairsFailure},${expressionFailure}`;
  }
}

class ReplacementTimingVisitor extends ExposedCompilationUnitVisitor {
  public override visitIntegerConstantExpression(
    _expression: IntegerConstantExpression,
  ): void {
    this.tokens = new TypeVisitorTokens(this);
    this.currentTokens().add(new TextToken("value"));
  }

  public override visitPrimitiveType(_type: PrimitiveType): void {
    this.tokens = new TypeVisitorTokens(this);
    this.currentTokens().add(new TextToken("type"));
  }

  public observe(): string {
    this.reset();
    new AnnotationReference(
      new ObjectType("sample/A", "sample.A", "A"),
      integer(1),
    ).accept(this);
    const annotationRecord = tokenRecords(this.currentTokens());

    this.reset();
    new LocalVariableDeclaration(
      PrimitiveType.TYPE_INT,
      new LocalVariableDeclarator(7, "x", null),
    ).accept(this);
    const localRecord = tokenRecords(this.currentTokens());

    return `${annotationRecord}|${localRecord}`;
  }
}

class ForwardingVisitor extends ExposedCompilationUnitVisitor {
  private records: string[] = [];

  public override visitObjectType(_type: ObjectType): void {
    this.records.push("object");
  }

  public override visitInnerObjectType(_type: InnerObjectType): void {
    this.records.push("inner");
  }

  public observe(): string {
    new ObjectReference("sample/A", "sample.A", "A").accept(this);
    const outer = new ObjectType("sample/Outer", "sample.Outer", "Outer");
    new InnerObjectReference("sample/Outer$B", "sample.Outer.B", "B", outer).accept(this);
    return this.records.join(",");
  }
}

function arrayInitializer(size: number): ArrayVariableInitializer {
  const result = new ArrayVariableInitializer(PrimitiveType.TYPE_INT);
  for (let index = 0; index < size; index += 1) {
    result.add(new ExpressionVariableInitializer(
      new IntegerConstantExpression(PrimitiveType.TYPE_INT, index),
    ));
  }
  return result;
}

export function observeCompilationUnitVisitor(): Record<string, string> {
  const visitor = new ExposedCompilationUnitVisitor();

  const annotations = new AnnotationReferences<AnnotationReference>([
    annotation("A"),
    annotation("B"),
  ]);

  const values = new ElementValues([
    integer(1),
    new AnnotationElementValue(annotation("Nested")),
  ]);
  const pairs = new ElementValuePairs([
    new ElementValuePair("left", integer(2)),
    new ElementValuePair("right", new ElementValueArrayInitializerElementValue(values)),
  ]);

  const noInitializer = new LocalVariableDeclarator(7, "plain", null);
  noInitializer.setDimension(1);
  const initialized = new LocalVariableDeclarator(
    99,
    "set",
    new ExpressionVariableInitializer(
      new IntegerConstantExpression(8, PrimitiveType.TYPE_INT, 3),
    ),
  );
  initialized.setDimension(2);
  const declarators = new LocalVariableDeclarators([noInitializer, initialized]);
  const local = new LocalVariableDeclaration(PrimitiveType.TYPE_INT, declarators);
  local.setFinal(true);

  return {
    inlineAnnotations: visitor.emitReference(annotations),
    memberAnnotations: visitor.emitMemberAnnotations(annotations),
    annotationValues: visitor.emitReference(
      new AnnotationReference(
        new ObjectType("sample/Values", "sample.Values", "Values"),
        pairs,
      ),
    ),
    emptyElementArray: visitor.emitReference(
      new ElementValueArrayInitializerElementValue(null),
    ),
    emptyArray: visitor.emitArray(arrayInitializer(0), false),
    elevenArray: visitor.emitArray(arrayInitializer(11), false),
    parameterArray: visitor.emitArray(arrayInitializer(1), true),
    localDeclaration: visitor.emitDeclaration(local),
    failures: visitor.failures(),
    forwarding: new ForwardingVisitor().observe(),
    replacementTiming: new ReplacementTimingVisitor().observe(),
  };
}

export function observationText(): string {
  return Object.entries(observeCompilationUnitVisitor())
    .map(([key, value]) => `${key}=${value}`)
    .join("\n") + "\n";
}
