import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import { ImportsFragment } from "../../src/org/jd/core/v1/model/javafragment/ImportsFragment.ts";
import { LineNumberTokensFragment } from "../../src/org/jd/core/v1/model/javafragment/LineNumberTokensFragment.ts";
import { TokensFragment } from "../../src/org/jd/core/v1/model/javafragment/TokensFragment.ts";
import { CompilationUnit } from "../../src/org/jd/core/v1/model/javasyntax/CompilationUnit.ts";
import { AnnotationDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AnnotationDeclaration.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { ClassDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ClassDeclaration.ts";
import type { Declaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { EnumDeclaration, EnumDeclarationConstant } from "../../src/org/jd/core/v1/model/javasyntax/declaration/EnumDeclaration.ts";
import { FieldDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclaration.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { InterfaceDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/InterfaceDeclaration.ts";
import { MemberDeclarations } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclarations.ts";
import {
  ModuleDeclaration,
  ModuleDeclarationModuleInfo,
  ModuleDeclarationPackageInfo,
  ModuleDeclarationServiceInfo,
} from "../../src/org/jd/core/v1/model/javasyntax/declaration/ModuleDeclaration.ts";
import { TypeDeclarations } from "../../src/org/jd/core/v1/model/javasyntax/declaration/TypeDeclarations.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { DeclarationToken } from "../../src/org/jd/core/v1/model/token/DeclarationToken.ts";
import { EndBlockToken } from "../../src/org/jd/core/v1/model/token/EndBlockToken.ts";
import { EndMarkerToken } from "../../src/org/jd/core/v1/model/token/EndMarkerToken.ts";
import { KeywordToken } from "../../src/org/jd/core/v1/model/token/KeywordToken.ts";
import { LineNumberToken } from "../../src/org/jd/core/v1/model/token/LineNumberToken.ts";
import { NewLineToken } from "../../src/org/jd/core/v1/model/token/NewLineToken.ts";
import { NumericConstantToken } from "../../src/org/jd/core/v1/model/token/NumericConstantToken.ts";
import { ReferenceToken } from "../../src/org/jd/core/v1/model/token/ReferenceToken.ts";
import { StartBlockToken } from "../../src/org/jd/core/v1/model/token/StartBlockToken.ts";
import { StartMarkerToken } from "../../src/org/jd/core/v1/model/token/StartMarkerToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { CompilationUnitVisitor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/CompilationUnitVisitor.ts";
import { ClassFileEnumDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileEnumDeclaration.ts";
import { TypeVisitorTokens } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/TypeVisitor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class EmptyLoader implements Loader {
  public canLoad(_internalName: string): boolean { return false; }
  public load(_internalName: string): Uint8Array | null { return null; }
}

function tokenRecord(token: Token): string {
  if (token instanceof ReferenceToken) return `reference:${token.getType()}:${String(token.getName())}`;
  if (token instanceof DeclarationToken) return `declaration:${token.getType()}:${String(token.getName())}`;
  if (token instanceof LineNumberToken) return `line:${token.getLineNumber()}`;
  if (token instanceof KeywordToken) return `keyword:${String(token.getKeyword())}`;
  if (token instanceof StartBlockToken) return `start:${String(token.getText())}`;
  if (token instanceof EndBlockToken) return `end:${String(token.getText())}`;
  if (token instanceof NewLineToken) return `newline:${token.getCount()}`;
  if (token instanceof StartMarkerToken) return `start-marker:${token.getType()}`;
  if (token instanceof EndMarkerToken) return `end-marker:${token.getType()}`;
  if (token instanceof NumericConstantToken) return `number:${String(token.getText())}`;
  if (token instanceof TextToken) return `text:${String(token.getText())}`;
  return token.constructor.name;
}

function tokenSequence(tokens: Iterable<Token>): string {
  return Array.from(tokens, tokenRecord).join(";");
}

function fragmentRecords(fragments: Iterable<Fragment>): string {
  return Array.from(fragments, (fragment) => {
    if (fragment instanceof TokensFragment || fragment instanceof LineNumberTokensFragment) {
      return `${fragment.constructor.name}[${tokenSequence(fragment.getTokens())}]`;
    }
    return fragment.constructor.name;
  }).join(",");
}

function flags(...values: number[]): number {
  return values.reduce((result, value) => (result | value) | 0, 0);
}

class ExposedVisitor extends CompilationUnitVisitor {
  public constructor(importsFragment: ImportsFragment) {
    super(new EmptyLoader(), "sample/pkg/Main", 52, importsFragment);
  }

  private reset(): void {
    this.fragments.clear();
    this.tokens = new TypeVisitorTokens(this);
    this.currentInternalTypeName = "sample/pkg/Main";
    this.currentTypeName = "Main";
  }

  public emit(declaration: Declaration): string {
    this.reset();
    declaration.accept(this);
    return `${fragmentRecords(this.fragments)}|tokens=${tokenSequence(this.currentTokens())}`;
  }

  public emitCompilation(compilationUnit: CompilationUnit): string {
    this.reset();
    this.fragments.add(TokensFragment.SEMICOLON);
    this.visitCompilationUnit(compilationUnit);
    return `${fragmentRecords(this.fragments)}|tokens=${tokenSequence(this.currentTokens())}`;
  }

  public failure(declaration: Declaration): string {
    this.reset();
    try {
      declaration.accept(this);
      return `none|${fragmentRecords(this.fragments)}|tokens=${tokenSequence(this.currentTokens())}`;
    } catch (error: unknown) {
      const name = error instanceof Error ? error.name : String(error);
      return `${name}|${fragmentRecords(this.fragments)}|tokens=${tokenSequence(this.currentTokens())}`;
    }
  }

  public accessFlags(): string {
    this.reset();
    this.buildTokensForTypeAccessFlags(flags(
      DeclarationFlag.PUBLIC,
      DeclarationFlag.PROTECTED,
      DeclarationFlag.PRIVATE,
      DeclarationFlag.STATIC,
      DeclarationFlag.FINAL,
      DeclarationFlag.ABSTRACT,
      DeclarationFlag.SYNTHETIC,
    ));
    const type = tokenSequence(this.currentTokens());

    this.tokens = new TypeVisitorTokens(this);
    this.buildTokensForFieldAccessFlags(flags(
      DeclarationFlag.PUBLIC,
      DeclarationFlag.PROTECTED,
      DeclarationFlag.PRIVATE,
      DeclarationFlag.STATIC,
      DeclarationFlag.FINAL,
      DeclarationFlag.VOLATILE,
      DeclarationFlag.TRANSIENT,
      DeclarationFlag.SYNTHETIC,
    ));
    const field = tokenSequence(this.currentTokens());

    this.tokens = new TypeVisitorTokens(this);
    this.buildTokensForMethodAccessFlags(flags(
      DeclarationFlag.PUBLIC,
      DeclarationFlag.PROTECTED,
      DeclarationFlag.PRIVATE,
      DeclarationFlag.STATIC,
      DeclarationFlag.FINAL,
      DeclarationFlag.SYNCHRONIZED,
      DeclarationFlag.BRIDGE,
      DeclarationFlag.NATIVE,
      DeclarationFlag.ABSTRACT,
      DeclarationFlag.STRICT,
      DeclarationFlag.SYNTHETIC,
      DeclarationFlag.DEFAULT,
    ));

    return `${type}|${field}|${tokenSequence(this.currentTokens())}|end`;
  }
}


class ModuleHookVisitor extends ExposedVisitor {
  private readonly records: string[] = [];

  protected override visitModuleInfo(moduleInfo: ModuleDeclarationModuleInfo | null): void {
    this.records.push("requires");
    super.visitModuleInfo(moduleInfo);
  }

  protected override visitModulePackageInfo(
    packageInfo: ModuleDeclarationPackageInfo | null,
    keyword: KeywordToken,
  ): void {
    this.records.push(keyword === CompilationUnitVisitor.EXPORTS ? "exports" : "opens");
    super.visitModulePackageInfo(packageInfo, keyword);
  }

  protected override visitModuleUse(internalTypeName: string | null): void {
    this.records.push("uses");
    super.visitModuleUse(internalTypeName);
  }

  protected override visitModuleServiceInfo(
    serviceInfo: ModuleDeclarationServiceInfo | null,
  ): void {
    this.records.push("provides");
    super.visitModuleServiceInfo(serviceInfo);
  }

  public observeHooks(declaration: ModuleDeclaration): string {
    this.records.length = 0;
    this.emit(declaration);
    return this.records.join(",");
  }
}

export interface CompilationUnitTopLevelObservations {
  classEmpty: string;
  interfaceEmpty: string;
  annotationEmpty: string;
  enumWithBody: string;
  compilationUnit: string;
  module: string;
  moduleNullTargetName: string;
  moduleNullRequire: string;
  moduleNullExportEntry: string;
  moduleNullExportName: string;
  moduleNullUse: string;
  moduleNullProvideEntry: string;
  moduleNullServiceInterface: string;
  typeDeclarations: string;
  syntheticSuppression: string;
  accessFlags: string;
}

export function observeCompilationUnitTopLevelVisitor(): CompilationUnitTopLevelObservations {
  const importsFragment = new ImportsFragment(1);
  importsFragment.addImport("java/util/List", "java.util.List");
  const visitor = new ExposedVisitor(importsFragment);
  const emptyBody = new BodyDeclaration("sample/pkg/Main", new MemberDeclarations());

  const classEmpty = new ClassDeclaration(
    DeclarationFlag.PUBLIC,
    "sample/pkg/Main",
    "Main",
    emptyBody,
  );
  const interfaceEmpty = new InterfaceDeclaration(
    null,
    flags(DeclarationFlag.PUBLIC, DeclarationFlag.ABSTRACT),
    "sample/pkg/I",
    "I",
    null,
    null,
    emptyBody,
  );
  const annotationEmpty = new AnnotationDeclaration(
    null,
    flags(DeclarationFlag.PUBLIC, DeclarationFlag.ABSTRACT),
    "sample/pkg/A",
    "A",
    null,
    emptyBody,
  );

  const first = new EnumDeclarationConstant(3, "A");
  const second = new EnumDeclarationConstant(
    4,
    "B",
    new IntegerConstantExpression(PrimitiveType.TYPE_INT, 1),
  );
  const enumBody = new BodyDeclaration(
    "sample/pkg/E",
    new FieldDeclaration(
      DeclarationFlag.PRIVATE,
      PrimitiveType.TYPE_INT,
      new FieldDeclarator("value"),
    ),
  );
  const enumDeclaration = new EnumDeclaration(
    DeclarationFlag.PUBLIC,
    "sample/pkg/E",
    "E",
    [first, second],
    enumBody,
  );
  const compilationClass = new ClassDeclaration(
    DeclarationFlag.PUBLIC,
    "sample/pkg/Main",
    "Main",
    null,
  );
  const compilationUnit = new CompilationUnit(compilationClass);

  const moduleDeclaration = new ModuleDeclaration(
    DeclarationFlag.OPEN,
    "module-info",
    "sample.module",
    null,
    new DefaultList([
      new ModuleDeclarationModuleInfo(
        "java.base",
        flags(DeclarationFlag.STATIC, DeclarationFlag.TRANSITIVE),
        null,
      ),
    ]),
    new DefaultList([
      new ModuleDeclarationPackageInfo(
        "sample/api",
        0,
        new DefaultList(["consumer.one", "consumer.two"]),
      ),
    ]),
    new DefaultList([
      new ModuleDeclarationPackageInfo(
        "sample/internal",
        0,
        new DefaultList(["friend"]),
      ),
    ]),
    new DefaultList(["sample/spi/Service"]),
    new DefaultList([
      new ModuleDeclarationServiceInfo(
        "sample/spi/Service",
        new DefaultList(["sample/impl/One", "sample/impl/Two"]),
      ),
    ]),
  );

  const declarations = new TypeDeclarations([
    new ClassDeclaration(DeclarationFlag.PUBLIC, "sample/pkg/One", "One", null),
    new ClassDeclaration(DeclarationFlag.PUBLIC, "sample/pkg/Two", "Two", null),
  ]);

  const nullTargetNameModule = new ModuleDeclaration(
    0,
    "module-info",
    "null.target",
    null,
    null,
    new DefaultList<ModuleDeclarationPackageInfo | null>([
      new ModuleDeclarationPackageInfo(
        "sample/api",
        0,
        new DefaultList<string | null>([null]),
      ),
    ]),
    null,
    null,
    null,
  );
  const nullRequireModule = new ModuleDeclaration(
    0,
    "module-info",
    "null.require",
    null,
    new DefaultList<ModuleDeclarationModuleInfo | null>([null]),
    null,
    null,
    null,
    null,
  );
  const nullExportEntryModule = new ModuleDeclaration(
    0,
    "module-info",
    "null.export.entry",
    null,
    null,
    new DefaultList<ModuleDeclarationPackageInfo | null>([null]),
    null,
    null,
    null,
  );
  const nullExportNameModule = new ModuleDeclaration(
    0,
    "module-info",
    "null.export.name",
    null,
    null,
    new DefaultList<ModuleDeclarationPackageInfo | null>([
      new ModuleDeclarationPackageInfo(null, 0, null),
    ]),
    null,
    null,
    null,
  );
  const nullUseModule = new ModuleDeclaration(
    0,
    "module-info",
    "null.use",
    null,
    null,
    null,
    null,
    new DefaultList<string | null>([null]),
    null,
  );
  const nullProvideEntryModule = new ModuleDeclaration(
    0,
    "module-info",
    "null.provide.entry",
    null,
    null,
    null,
    null,
    null,
    new DefaultList<ModuleDeclarationServiceInfo | null>([null]),
  );
  const nullServiceInterfaceModule = new ModuleDeclaration(
    0,
    "module-info",
    "null.service.interface",
    null,
    null,
    null,
    null,
    null,
    new DefaultList<ModuleDeclarationServiceInfo | null>([
      new ModuleDeclarationServiceInfo(
        null,
        new DefaultList<string | null>(["sample/impl/One"]),
      ),
    ]),
  );

  return {
    classEmpty: visitor.emit(classEmpty),
    interfaceEmpty: visitor.emit(interfaceEmpty),
    annotationEmpty: visitor.emit(annotationEmpty),
    enumWithBody: visitor.emit(enumDeclaration),
    compilationUnit: visitor.emitCompilation(compilationUnit),
    module: visitor.emit(moduleDeclaration),
    moduleNullTargetName: visitor.emit(nullTargetNameModule),
    moduleNullRequire: visitor.failure(nullRequireModule),
    moduleNullExportEntry: visitor.failure(nullExportEntryModule),
    moduleNullExportName: visitor.failure(nullExportNameModule),
    moduleNullUse: visitor.failure(nullUseModule),
    moduleNullProvideEntry: visitor.failure(nullProvideEntryModule),
    moduleNullServiceInterface: visitor.failure(nullServiceInterfaceModule),
    typeDeclarations: visitor.emit(declarations),
    syntheticSuppression: visitor.emit(
      new ClassDeclaration(DeclarationFlag.SYNTHETIC, "sample/pkg/S", "S", null),
    ),
    accessFlags: visitor.accessFlags(),
  };
}

export function observeDefaultListEnumConstants(): string {
  const declaration = new ClassFileEnumDeclaration(
    null,
    DeclarationFlag.PUBLIC,
    "sample/pkg/ListBacked",
    "ListBacked",
    null,
    null,
  );
  declaration.setConstants(
    new DefaultList([
      new ClassFileEnumDeclaration.ClassFileConstant(5, "ONE", 0, null, null),
      new ClassFileEnumDeclaration.ClassFileConstant(6, "TWO", 1, null, null),
    ]) as unknown as Array<EnumDeclarationConstant | null>,
  );

  return new ExposedVisitor(new ImportsFragment(1)).emit(declaration);
}

export function compilationUnitTopLevelObservationText(): string {
  return Object.entries(observeCompilationUnitTopLevelVisitor())
    .map(([key, value]) => `${key}=${value}`)
    .join("\n") + "\n";
}


export function observeCompilationUnitModuleHelperHooks(): string {
  const visitor = new ModuleHookVisitor(new ImportsFragment(0));
  return visitor.observeHooks(new ModuleDeclaration(
    0,
    "module-info",
    "sample.module",
    null,
    new DefaultList([new ModuleDeclarationModuleInfo("java.base", 0, null)]),
    new DefaultList([
      new ModuleDeclarationPackageInfo("sample/api", 0, null),
    ]),
    new DefaultList([
      new ModuleDeclarationPackageInfo("sample/internal", 0, null),
    ]),
    new DefaultList(["sample/spi/Service"]),
    new DefaultList([
      new ModuleDeclarationServiceInfo(
        "sample/spi/Service",
        new DefaultList(["sample/impl/One"]),
      ),
    ]),
  ));
}
