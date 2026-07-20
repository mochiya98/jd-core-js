/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Loader } from "../../../../api/loader/Loader.ts";
import { EndMovableJavaBlockFragment } from "../../../../model/javafragment/EndMovableJavaBlockFragment.ts";
import { ImportsFragment } from "../../../../model/javafragment/ImportsFragment.ts";
import { StartMovableJavaBlockFragment } from "../../../../model/javafragment/StartMovableJavaBlockFragment.ts";
import { TokensFragment } from "../../../../model/javafragment/TokensFragment.ts";
import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { CompilationUnit } from "../../../../model/javasyntax/CompilationUnit.ts";
import type { AnnotationDeclaration } from "../../../../model/javasyntax/declaration/AnnotationDeclaration.ts";
import type { ArrayVariableInitializer } from "../../../../model/javasyntax/declaration/ArrayVariableInitializer.ts";
import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { ClassDeclaration } from "../../../../model/javasyntax/declaration/ClassDeclaration.ts";
import type { ConstructorDeclaration } from "../../../../model/javasyntax/declaration/ConstructorDeclaration.ts";
import { DeclarationFlag } from "../../../../model/javasyntax/declaration/Declaration.ts";
import type { EnumDeclaration, EnumDeclarationConstant } from "../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import type { FieldDeclaration } from "../../../../model/javasyntax/declaration/FieldDeclaration.ts";
import type { FieldDeclarator } from "../../../../model/javasyntax/declaration/FieldDeclarator.ts";
import type { FieldDeclarators } from "../../../../model/javasyntax/declaration/FieldDeclarators.ts";
import type { FormalParameter } from "../../../../model/javasyntax/declaration/FormalParameter.ts";
import type { FormalParameters } from "../../../../model/javasyntax/declaration/FormalParameters.ts";
import type { InstanceInitializerDeclaration } from "../../../../model/javasyntax/declaration/InstanceInitializerDeclaration.ts";
import type { InterfaceDeclaration } from "../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { LocalVariableDeclaration } from "../../../../model/javasyntax/declaration/LocalVariableDeclaration.ts";
import type { LocalVariableDeclarator } from "../../../../model/javasyntax/declaration/LocalVariableDeclarator.ts";
import type { LocalVariableDeclarators } from "../../../../model/javasyntax/declaration/LocalVariableDeclarators.ts";
import type { MemberDeclarations } from "../../../../model/javasyntax/declaration/MemberDeclarations.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { ModuleDeclaration, ModuleDeclarationModuleInfo, ModuleDeclarationPackageInfo, ModuleDeclarationServiceInfo } from "../../../../model/javasyntax/declaration/ModuleDeclaration.ts";
import type { StaticInitializerDeclaration } from "../../../../model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import type { TypeDeclaration } from "../../../../model/javasyntax/declaration/TypeDeclaration.ts";
import type { TypeDeclarations } from "../../../../model/javasyntax/declaration/TypeDeclarations.ts";
import type { AnnotationElementValue } from "../../../../model/javasyntax/reference/AnnotationElementValue.ts";
import type { AnnotationReference } from "../../../../model/javasyntax/reference/AnnotationReference.ts";
import type { AnnotationReferences } from "../../../../model/javasyntax/reference/AnnotationReferences.ts";
import type { ElementValueArrayInitializerElementValue } from "../../../../model/javasyntax/reference/ElementValueArrayInitializerElementValue.ts";
import type { ElementValuePair } from "../../../../model/javasyntax/reference/ElementValuePair.ts";
import type { ElementValuePairs } from "../../../../model/javasyntax/reference/ElementValuePairs.ts";
import type { ElementValues } from "../../../../model/javasyntax/reference/ElementValues.ts";
import type { ExpressionElementValue } from "../../../../model/javasyntax/reference/ExpressionElementValue.ts";
import type { InnerObjectReference } from "../../../../model/javasyntax/reference/InnerObjectReference.ts";
import type { ObjectReference } from "../../../../model/javasyntax/reference/ObjectReference.ts";
import type { BaseTypeParameter } from "../../../../model/javasyntax/type/BaseTypeParameter.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import { DeclarationToken } from "../../../../model/token/DeclarationToken.ts";
import { EndBlockToken } from "../../../../model/token/EndBlockToken.ts";
import { EndMarkerToken } from "../../../../model/token/EndMarkerToken.ts";
import { KeywordToken } from "../../../../model/token/KeywordToken.ts";
import { NewLineToken } from "../../../../model/token/NewLineToken.ts";
import { ReferenceToken } from "../../../../model/token/ReferenceToken.ts";
import { StartBlockToken } from "../../../../model/token/StartBlockToken.ts";
import { StartMarkerToken } from "../../../../model/token/StartMarkerToken.ts";
import { TextToken } from "../../../../model/token/TextToken.ts";
import { JavaFragmentFactory } from "../util/JavaFragmentFactory.ts";
import { SingleLineStatementVisitor } from "./SingleLineStatementVisitor.ts";
import { StatementVisitor } from "./StatementVisitor.ts";
import { TypeVisitorTokens } from "./TypeVisitor.ts";
import type { SearchImportsVisitor } from "./SearchImportsVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function javaRequire<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

interface IndexedJavaList<E> {
  size(): number;
  get(index: number): E;
}

type EnumConstantList =
  | readonly (EnumDeclarationConstant | null)[]
  | IndexedJavaList<EnumDeclarationConstant | null>;

function listSize<E>(values: readonly E[] | IndexedJavaList<E>): number {
  return Array.isArray(values)
    ? values.length
    : (values as IndexedJavaList<E>).size();
}

function listGet<E>(
  values: readonly E[] | IndexedJavaList<E>,
  index: number,
): E {
  return Array.isArray(values)
    ? javaRequire(values[index])
    : (values as IndexedJavaList<E>).get(index);
}

class CompilationUnitAnnotationVisitor extends AbstractJavaSyntaxVisitor {
  private readonly visitSingle: (reference: AnnotationReference) => void;
  private readonly visitList: (
    references: AnnotationReferences<AnnotationReference>,
  ) => void;

  public constructor(
    visitSingle: (reference: AnnotationReference) => void,
    visitList: (references: AnnotationReferences<AnnotationReference>) => void,
  ) {
    super();
    this.visitSingle = visitSingle;
    this.visitList = visitList;
  }

  public override visitAnnotationReferences(
    references: AnnotationReferences<AnnotationReference>,
  ): void {
    this.visitList(references);
  }

  public override visitAnnotationElementValue(
    reference: AnnotationElementValue,
  ): void {
    this.visitSingle(reference);
  }

  public override visitAnnotationReference(reference: AnnotationReference): void {
    this.visitSingle(reference);
  }
}

export class CompilationUnitVisitor extends StatementVisitor {
  public static readonly ABSTRACT = new KeywordToken("abstract");
  public static readonly ANNOTATION = new KeywordToken("@interface");
  public static override readonly CLASS = new KeywordToken("class");
  public static override readonly DEFAULT = new KeywordToken("default");
  public static readonly ENUM = new KeywordToken("enum");
  public static readonly IMPLEMENTS = new KeywordToken("implements");
  public static readonly INTERFACE = new KeywordToken("interface");
  public static readonly NATIVE = new KeywordToken("native");
  public static readonly PACKAGE = new KeywordToken("package");
  public static readonly PRIVATE = new KeywordToken("private");
  public static readonly PROTECTED = new KeywordToken("protected");
  public static readonly PUBLIC = new KeywordToken("public");
  public static readonly STATIC = new KeywordToken("static");
  public static readonly THROWS = new KeywordToken("throws");
  public static readonly COMMENT_BRIDGE = new TextToken("/* bridge */");
  public static readonly COMMENT_SYNTHETIC = new TextToken("/* synthetic */");

  protected annotationVisitor: AbstractJavaSyntaxVisitor;
  protected singleLineStatementVisitor = new SingleLineStatementVisitor();
  protected mainInternalName: string;
  protected importsCollector: SearchImportsVisitor | null;

  public constructor(
    loader: Loader,
    mainInternalTypeName: string,
    majorVersion: number,
    importsFragment: ImportsFragment,
    importsCollector: SearchImportsVisitor | null = null,
  ) {
    super(loader, mainInternalTypeName, majorVersion, importsFragment);
    this.mainInternalName = mainInternalTypeName;
    this.importsCollector = importsCollector;
    this.annotationVisitor = new CompilationUnitAnnotationVisitor(
      (reference) => this.visitAnnotationReference(reference),
      (references) => this.visitMemberAnnotationReferences(references),
    );
  }

  public override visitAnnotationElementValue(
    reference: AnnotationElementValue,
  ): void {
    this.visitAnnotationReference(reference);
  }

  public override visitAnnotationReference(reference: AnnotationReference): void {
    this.currentTokens().add(TextToken.AT);
    javaRequire(reference.getType()).acceptTypeVisitor(this);

    const elementValue = reference.getElementValue();

    if (elementValue === null) {
      const elementValuePairs = reference.getElementValuePairs();

      if (elementValuePairs !== null) {
        this.currentTokens().add(StartBlockToken.START_PARAMETERS_BLOCK);
        elementValuePairs.accept(this);
        this.currentTokens().add(EndBlockToken.END_PARAMETERS_BLOCK);
      }
    } else {
      this.currentTokens().add(StartBlockToken.START_PARAMETERS_BLOCK);
      elementValue.accept(this);
      this.currentTokens().add(EndBlockToken.END_PARAMETERS_BLOCK);
    }
  }

  public override visitAnnotationReferences(
    references: AnnotationReferences<AnnotationReference>,
  ): void {
    const size = references.size();

    if (size > 0) {
      const iterator = references.iterator();
      javaRequire(iterator.next()).accept(this);

      for (let index = 1; index < size; index += 1) {
        this.currentTokens().add(TextToken.SPACE);
        javaRequire(iterator.next()).accept(this);
      }
    }
  }

  public override visitArrayVariableInitializer(
    declaration: ArrayVariableInitializer,
  ): void {
    const size = declaration.size();

    if (size > 0) {
      this.fragments.addTokensFragment(this.currentTokens());
      const start = JavaFragmentFactory.addStartArrayInitializerBlock(
        this.fragments,
      );

      if (size > 10) {
        JavaFragmentFactory.addNewLineBetweenArrayInitializerBlock(
          this.fragments,
        );
      }

      this.tokens = new TypeVisitorTokens(this);
      javaRequire(declaration.get(0)).accept(this);

      for (let index = 1; index < size; index += 1) {
        const tokens = this.currentTokens();

        if (tokens.isEmpty()) {
          JavaFragmentFactory.addSpacerBetweenArrayInitializerBlock(
            this.fragments,
          );

          if (size > 10 && index % 10 === 0) {
            JavaFragmentFactory.addNewLineBetweenArrayInitializerBlock(
              this.fragments,
            );
          }
        } else if (size > 10 && index % 10 === 0) {
          this.fragments.addTokensFragment(tokens);
          JavaFragmentFactory.addSpacerBetweenArrayInitializerBlock(
            this.fragments,
          );
          JavaFragmentFactory.addNewLineBetweenArrayInitializerBlock(
            this.fragments,
          );
          this.tokens = new TypeVisitorTokens(this);
        } else {
          tokens.add(TextToken.COMMA_SPACE);
        }

        javaRequire(declaration.get(index)).accept(this);
      }

      this.fragments.addTokensFragment(this.currentTokens());

      if (this.inExpressionFlag) {
        JavaFragmentFactory.addEndArrayInitializerInParameter(
          this.fragments,
          start,
        );
      } else {
        JavaFragmentFactory.addEndArrayInitializer(this.fragments, start);
      }

      this.tokens = new TypeVisitorTokens(this);
    } else {
      this.currentTokens().add(TextToken.LEFTRIGHTCURLYBRACKETS);
    }
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.safeAccept(declaration.getMemberDeclarations());
  }

  public override visitAnnotationDeclaration(
    declaration: AnnotationDeclaration,
  ): void {
    if ((declaration.getFlags() & DeclarationFlag.SYNTHETIC) !== 0) return;

    this.fragments.add(StartMovableJavaBlockFragment.START_MOVABLE_TYPE_BLOCK);
    this.buildFragmentsForTypeDeclaration(
      declaration,
      declaration.getFlags() & ~DeclarationFlag.ABSTRACT,
      CompilationUnitVisitor.ANNOTATION,
    );
    this.fragments.addTokensFragment(this.currentTokens());

    const annotationDeclarators = declaration.getAnnotationDeclarators();
    const bodyDeclaration = declaration.getBodyDeclaration();

    if (annotationDeclarators === null && bodyDeclaration === null) {
      this.currentTokens().add(TextToken.SPACE);
      this.currentTokens().add(TextToken.LEFTRIGHTCURLYBRACKETS);
    } else {
      const fragmentCount1 = this.fragments.size();
      const start = JavaFragmentFactory.addStartTypeBody(this.fragments);
      const fragmentCount2 = this.fragments.size();
      this.storeContext();
      this.currentInternalTypeName = declaration.getInternalTypeName();
      this.currentTypeName = declaration.getName();

      if (annotationDeclarators !== null) {
        annotationDeclarators.accept(this);
        if (bodyDeclaration !== null) {
          JavaFragmentFactory.addSpacerBetweenMembers(this.fragments);
        }
      }
      this.safeAccept(bodyDeclaration);
      this.restoreContext();

      if (fragmentCount2 === this.fragments.size()) {
        while (fragmentCount1 < this.fragments.size()) {
          this.fragments.remove(fragmentCount1);
        }
        this.currentTokens().add(TextToken.SPACE);
        this.currentTokens().add(TextToken.LEFTRIGHTCURLYBRACKETS);
      } else {
        JavaFragmentFactory.addEndTypeBody(this.fragments, start);
      }
    }

    this.fragments.add(EndMovableJavaBlockFragment.END_MOVABLE_BLOCK);
  }

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    if ((declaration.getFlags() & DeclarationFlag.SYNTHETIC) !== 0) return;

    this.fragments.add(StartMovableJavaBlockFragment.START_MOVABLE_TYPE_BLOCK);
    this.buildFragmentsForClassOrInterfaceDeclaration(
      declaration,
      declaration.getFlags(),
      CompilationUnitVisitor.CLASS,
    );
    this.currentTokens().add(StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK);

    const superType = declaration.getSuperType();
    if (superType !== null && !superType.equals(ObjectType.TYPE_OBJECT)) {
      this.fragments.addTokensFragment(this.currentTokens());
      JavaFragmentFactory.addSpacerBeforeExtends(this.fragments);
      this.tokens = new TypeVisitorTokens(this);
      this.currentTokens().add(CompilationUnitVisitor.EXTENDS);
      this.currentTokens().add(TextToken.SPACE);
      superType.acceptTypeVisitor(this);
      this.fragments.addTokensFragment(this.currentTokens());
      this.tokens = new TypeVisitorTokens(this);
    }

    const interfaces = declaration.getInterfaces();
    if (interfaces !== null) {
      if (!this.currentTokens().isEmpty()) {
        this.fragments.addTokensFragment(this.currentTokens());
      }
      JavaFragmentFactory.addSpacerBeforeImplements(this.fragments);
      this.tokens = new TypeVisitorTokens(this);
      this.currentTokens().add(CompilationUnitVisitor.IMPLEMENTS);
      this.currentTokens().add(TextToken.SPACE);
      interfaces.acceptTypeVisitor(this);
      this.fragments.addTokensFragment(this.currentTokens());
      this.tokens = new TypeVisitorTokens(this);
    }

    this.currentTokens().add(EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK);
    this.fragments.addTokensFragment(this.currentTokens());
    this.finishTypeBody(declaration);
    this.fragments.add(EndMovableJavaBlockFragment.END_MOVABLE_BLOCK);
  }

  protected override newTypeReferenceToken(
    objectType: ObjectType,
    ownerInternalName: string | null,
  ): ReferenceToken {
    this.importsCollector?.collectObjectType(objectType);
    return super.newTypeReferenceToken(objectType, ownerInternalName);
  }

  public override visitCompilationUnit(compilationUnit: CompilationUnit): void {
    this.fragments.clear();
    this.contextStack.length = 0;
    this.currentInternalTypeName = null;
    this.maxLineNumber = 0;

    const mainInternalName = javaRequire(this.mainInternalName);
    const index = mainInternalName.lastIndexOf("/");
    if (index !== -1) {
      const tokens = new TypeVisitorTokens(this);
      tokens.add(CompilationUnitVisitor.PACKAGE);
      tokens.add(TextToken.SPACE);
      tokens.add(this.newTextToken(mainInternalName.substring(0, index).replaceAll("/", ".")));
      tokens.add(TextToken.SEMICOLON);
      this.fragments.addTokensFragment(tokens);
      JavaFragmentFactory.addSpacerAfterPackage(this.fragments);
    }

    const importsInsertionIndex = this.fragments.size();
    JavaFragmentFactory.addSpacerBeforeMainDeclaration(this.fragments);
    super.visitCompilationUnit(compilationUnit);

    this.importsFragment.initLineCounts();
    if (!this.importsFragment.isEmpty()) {
      const importFragments = this.createFragments();
      importFragments.add(this.importsFragment);
      JavaFragmentFactory.addSpacerAfterImports(importFragments);
      this.fragments.addAll(importsInsertionIndex, importFragments);
    }
  }

  public override visitEnumDeclaration(declaration: EnumDeclaration): void {
    if ((declaration.getFlags() & DeclarationFlag.SYNTHETIC) !== 0) return;

    this.fragments.add(StartMovableJavaBlockFragment.START_MOVABLE_TYPE_BLOCK);
    this.buildFragmentsForTypeDeclaration(declaration, declaration.getFlags(), CompilationUnitVisitor.ENUM);

    const interfaces = declaration.getInterfaces();
    if (interfaces !== null) {
      this.currentTokens().add(StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK);
      this.fragments.addTokensFragment(this.currentTokens());
      JavaFragmentFactory.addSpacerBeforeImplements(this.fragments);
      this.tokens = new TypeVisitorTokens(this);
      this.currentTokens().add(CompilationUnitVisitor.IMPLEMENTS);
      this.currentTokens().add(TextToken.SPACE);
      interfaces.acceptTypeVisitor(this);
      this.fragments.addTokensFragment(this.currentTokens());
      this.tokens = new TypeVisitorTokens(this);
      this.currentTokens().add(EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK);
    }
    this.fragments.addTokensFragment(this.currentTokens());

    const start = JavaFragmentFactory.addStartTypeBody(this.fragments);
    this.storeContext();
    this.currentInternalTypeName = declaration.getInternalTypeName();
    this.currentTypeName = declaration.getName();

    const constants = declaration.getConstants() as unknown as EnumConstantList | null;
    const constantCount = constants === null ? 0 : listSize(constants);
    if (constants !== null && constantCount > 0) {
      let preferredLineNumber = 0;
      for (let index = 0; index < constantCount; index += 1) {
        const value = javaRequire(listGet(constants, index));
        if (value.getArguments() !== null || value.getBodyDeclaration() !== null) {
          preferredLineNumber = 1;
          break;
        }
      }

      this.fragments.add(StartMovableJavaBlockFragment.START_MOVABLE_FIELD_BLOCK);
      javaRequire(listGet(constants, 0)).accept(this);
      for (let index = 1; index < constantCount; index += 1) {
        JavaFragmentFactory.addSpacerBetweenEnumValues(this.fragments, preferredLineNumber);
        javaRequire(listGet(constants, index)).accept(this);
      }
      this.fragments.add(TokensFragment.SEMICOLON);
      this.fragments.add(EndMovableJavaBlockFragment.END_MOVABLE_BLOCK);
    }

    const bodyDeclaration = declaration.getBodyDeclaration();
    if (bodyDeclaration !== null) {
      if (constants !== null && constantCount > 0) {
        const previousFragments = this.fragments;
        this.fragments = this.createFragments();
        bodyDeclaration.accept(this);
        if (!this.fragments.isEmpty()) {
          JavaFragmentFactory.addSpacerBetweenMembers(previousFragments);
          previousFragments.addAll(this.fragments);
        }
        this.fragments = previousFragments;
      } else {
        bodyDeclaration.accept(this);
      }
    }

    this.restoreContext();
    JavaFragmentFactory.addEndTypeBody(this.fragments, start);
    this.fragments.add(EndMovableJavaBlockFragment.END_MOVABLE_BLOCK);
  }

  public override visitEnumDeclarationConstant(declaration: EnumDeclarationConstant): void {
    this.tokens = new TypeVisitorTokens(this);
    const annotationReferences = declaration.getAnnotationReferences();
    if (annotationReferences !== null) {
      annotationReferences.accept(this.annotationVisitor);
      this.fragments.addTokensFragment(this.currentTokens());
      JavaFragmentFactory.addSpacerAfterMemberAnnotations(this.fragments);
      this.tokens = new TypeVisitorTokens(this);
    }

    this.currentTokens().addLineNumberToken(declaration.getLineNumber());
    this.currentTokens().add(new DeclarationToken(
      DeclarationToken.FIELD,
      this.currentInternalTypeName,
      declaration.getName(),
      `L${String(this.currentInternalTypeName)};`,
    ));

    this.storeContext();
    this.currentMethodParamNames.clear();
    const argumentsValue = declaration.getArguments();
    if (argumentsValue !== null) {
      this.currentTokens().add(StartBlockToken.START_PARAMETERS_BLOCK);
      argumentsValue.accept(this);
      this.currentTokens().add(EndBlockToken.END_PARAMETERS_BLOCK);
    }
    this.fragments.addTokensFragment(this.currentTokens());

    const bodyDeclaration = declaration.getBodyDeclaration();
    if (bodyDeclaration !== null) {
      const start = JavaFragmentFactory.addStartTypeBody(this.fragments);
      bodyDeclaration.accept(this);
      JavaFragmentFactory.addEndTypeBody(this.fragments, start);
    }
    this.restoreContext();
  }

  public override visitInterfaceDeclaration(declaration: InterfaceDeclaration): void {
    if ((declaration.getFlags() & DeclarationFlag.SYNTHETIC) !== 0) return;

    this.fragments.add(StartMovableJavaBlockFragment.START_MOVABLE_TYPE_BLOCK);
    this.buildFragmentsForClassOrInterfaceDeclaration(
      declaration,
      declaration.getFlags() & ~DeclarationFlag.ABSTRACT,
      CompilationUnitVisitor.INTERFACE,
    );
    this.currentTokens().add(StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK);

    const interfaces = declaration.getInterfaces();
    if (interfaces !== null) {
      this.fragments.addTokensFragment(this.currentTokens());
      JavaFragmentFactory.addSpacerBeforeImplements(this.fragments);
      this.tokens = new TypeVisitorTokens(this);
      this.currentTokens().add(CompilationUnitVisitor.EXTENDS);
      this.currentTokens().add(TextToken.SPACE);
      interfaces.acceptTypeVisitor(this);
      this.fragments.addTokensFragment(this.currentTokens());
      this.tokens = new TypeVisitorTokens(this);
    }

    this.currentTokens().add(EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK);
    this.fragments.addTokensFragment(this.currentTokens());
    this.finishTypeBody(declaration);
    this.fragments.add(EndMovableJavaBlockFragment.END_MOVABLE_BLOCK);
  }

  public override visitModuleDeclaration(declaration: ModuleDeclaration): void {
    let needNewLine = false;
    this.fragments.clear();
    this.fragments.add(StartMovableJavaBlockFragment.START_MOVABLE_TYPE_BLOCK);
    this.tokens = new TypeVisitorTokens(this);

    if ((declaration.getFlags() & DeclarationFlag.OPEN) !== 0) {
      this.currentTokens().add(CompilationUnitVisitor.OPEN);
      this.currentTokens().add(TextToken.SPACE);
    }
    this.currentTokens().add(CompilationUnitVisitor.MODULE);
    this.currentTokens().add(TextToken.SPACE);
    this.currentTokens().add(new DeclarationToken(
      DeclarationToken.MODULE,
      declaration.getInternalTypeName(),
      declaration.getName(),
      null,
    ));
    this.fragments.addTokensFragment(this.currentTokens());

    const start = JavaFragmentFactory.addStartTypeBody(this.fragments);
    this.tokens = new TypeVisitorTokens(this);

    const requires = declaration.getRequires();
    if (requires !== null && !requires.isEmpty()) {
      const iterator = requires.iterator();
      this.visitModuleInfo(iterator.next());
      while (iterator.hasNext()) {
        this.currentTokens().add(NewLineToken.NEWLINE_1);
        this.visitModuleInfo(iterator.next());
      }
      needNewLine = true;
    }

    const exportsValue = declaration.getExports();
    if (exportsValue !== null && !exportsValue.isEmpty()) {
      if (needNewLine) this.currentTokens().add(NewLineToken.NEWLINE_2);
      const iterator = exportsValue.iterator();
      this.visitModulePackageInfo(iterator.next(), CompilationUnitVisitor.EXPORTS);
      while (iterator.hasNext()) {
        this.currentTokens().add(NewLineToken.NEWLINE_1);
        this.visitModulePackageInfo(iterator.next(), CompilationUnitVisitor.EXPORTS);
      }
      needNewLine = true;
    }

    const opens = declaration.getOpens();
    if (opens !== null && !opens.isEmpty()) {
      if (needNewLine) this.currentTokens().add(NewLineToken.NEWLINE_2);
      const iterator = opens.iterator();
      this.visitModulePackageInfo(iterator.next(), CompilationUnitVisitor.OPENS);
      while (iterator.hasNext()) {
        this.currentTokens().add(NewLineToken.NEWLINE_1);
        this.visitModulePackageInfo(iterator.next(), CompilationUnitVisitor.OPENS);
      }
      needNewLine = true;
    }

    const uses = declaration.getUses();
    if (uses !== null && !uses.isEmpty()) {
      if (needNewLine) this.currentTokens().add(NewLineToken.NEWLINE_2);
      const iterator = uses.iterator();
      this.visitModuleUse(iterator.next());
      while (iterator.hasNext()) {
        this.currentTokens().add(NewLineToken.NEWLINE_1);
        this.visitModuleUse(iterator.next());
      }
      needNewLine = true;
    }

    const provides = declaration.getProvides();
    if (provides !== null && !provides.isEmpty()) {
      if (needNewLine) this.currentTokens().add(NewLineToken.NEWLINE_2);
      const iterator = provides.iterator();
      this.visitModuleServiceInfo(iterator.next());
      while (iterator.hasNext()) {
        this.currentTokens().add(NewLineToken.NEWLINE_1);
        this.visitModuleServiceInfo(iterator.next());
      }
    }

    this.fragments.addTokensFragment(this.currentTokens());
    JavaFragmentFactory.addEndTypeBody(this.fragments, start);
    this.fragments.add(EndMovableJavaBlockFragment.END_MOVABLE_BLOCK);
  }

  public override visitTypeDeclarations(declarations: TypeDeclarations): void {
    if (declarations.size() > 0) {
      const iterator = declarations.iterator();
      javaRequire(iterator.next()).accept(this);
      while (iterator.hasNext()) {
        JavaFragmentFactory.addSpacerBetweenMembers(this.fragments);
        javaRequire(iterator.next()).accept(this);
      }
    }
  }

  public override visitConstructorDeclaration(
    declaration: ConstructorDeclaration,
  ): void {
    if (
      (declaration.getFlags() &
        (DeclarationFlag.SYNTHETIC | DeclarationFlag.BRIDGE)) !==
      0
    ) {
      return;
    }

    const statements = declaration.getStatements();

    if ((declaration.getFlags() & DeclarationFlag.ANONYMOUS) === 0) {
      this.fragments.add(
        StartMovableJavaBlockFragment.START_MOVABLE_METHOD_BLOCK,
      );
      this.tokens = new TypeVisitorTokens(this);

      const annotationReferences = declaration.getAnnotationReferences();

      if (annotationReferences !== null) {
        annotationReferences.accept(this.annotationVisitor);
        this.fragments.addTokensFragment(this.currentTokens());
        JavaFragmentFactory.addSpacerAfterMemberAnnotations(this.fragments);
        this.tokens = new TypeVisitorTokens(this);
      }

      this.buildTokensForMethodAccessFlags(declaration.getFlags());

      const typeParameters = declaration.getTypeParameters();

      if (typeParameters !== null) {
        const tokens = this.currentTokens();
        tokens.add(TextToken.LEFTANGLEBRACKET);
        typeParameters.accept(this);
        tokens.add(TextToken.RIGHTANGLEBRACKET);
        tokens.add(TextToken.SPACE);
      }

      this.currentTokens().add(
        new DeclarationToken(
          DeclarationToken.CONSTRUCTOR,
          this.currentInternalTypeName,
          this.currentTypeName,
          declaration.getDescriptor(),
        ),
      );

      this.storeContext();
      this.currentMethodParamNames.clear();

      const formalParameters = declaration.getFormalParameters();

      if (formalParameters === null) {
        this.currentTokens().add(TextToken.LEFTRIGHTROUNDBRACKETS);
      } else {
        this.currentTokens().add(StartBlockToken.START_PARAMETERS_BLOCK);
        this.fragments.addTokensFragment(this.currentTokens());
        formalParameters.accept(this);
        this.tokens = new TypeVisitorTokens(this);
        this.currentTokens().add(EndBlockToken.END_PARAMETERS_BLOCK);
      }

      const exceptionTypes = declaration.getExceptionTypes();

      if (exceptionTypes !== null) {
        const tokens = this.currentTokens();
        tokens.add(TextToken.SPACE);
        tokens.add(CompilationUnitVisitor.THROWS);
        tokens.add(TextToken.SPACE);
        exceptionTypes.acceptTypeVisitor(this);
      }

      if (statements !== null) {
        const tokens = this.currentTokens();
        this.fragments.addTokensFragment(tokens);
        this.singleLineStatementVisitor.init();
        statements.accept(this.singleLineStatementVisitor);

        const singleLineStatement =
          this.singleLineStatementVisitor.isSingleLineStatement();
        const fragmentCount1 = this.fragments.size();
        const start = singleLineStatement
          ? JavaFragmentFactory.addStartSingleStatementMethodBody(this.fragments)
          : JavaFragmentFactory.addStartMethodBody(this.fragments);
        const fragmentCount2 = this.fragments.size();

        statements.accept(this);

        if (fragmentCount2 === this.fragments.size()) {
          for (let index = fragmentCount1; index < fragmentCount2; index += 1) {
            this.fragments.remove(fragmentCount1);
          }

          tokens.add(TextToken.SPACE);
          tokens.add(TextToken.LEFTRIGHTCURLYBRACKETS);
        } else if (singleLineStatement) {
          JavaFragmentFactory.addEndSingleStatementMethodBody(
            this.fragments,
            start,
          );
        } else {
          JavaFragmentFactory.addEndMethodBody(this.fragments, start);
        }
      }

      this.restoreContext();
      this.fragments.add(EndMovableJavaBlockFragment.END_MOVABLE_BLOCK);
    } else if (statements !== null && statements.size() > 0) {
      const fragmentCount0 = this.fragments.size();
      this.fragments.add(
        StartMovableJavaBlockFragment.START_MOVABLE_METHOD_BLOCK,
      );
      const start = JavaFragmentFactory.addStartInstanceInitializerBlock(
        this.fragments,
      );
      const fragmentCount2 = this.fragments.size();
      this.tokens = new TypeVisitorTokens(this);

      statements.accept(this);

      if (fragmentCount2 === this.fragments.size()) {
        for (let index = fragmentCount0; index < fragmentCount2; index += 1) {
          this.fragments.remove(fragmentCount0);
        }
      } else {
        JavaFragmentFactory.addEndInstanceInitializerBlock(
          this.fragments,
          start,
        );
      }

      this.fragments.add(EndMovableJavaBlockFragment.END_MOVABLE_BLOCK);
    }
  }

  public override visitElementValueArrayInitializerElementValue(
    reference: ElementValueArrayInitializerElementValue,
  ): void {
    this.currentTokens().add(StartBlockToken.START_ARRAY_INITIALIZER_BLOCK);
    this.safeAccept(reference.getElementValueArrayInitializer());
    this.currentTokens().add(EndBlockToken.END_ARRAY_INITIALIZER_BLOCK);
  }

  public override visitElementValues(references: ElementValues): void {
    const iterator = references.iterator();
    javaRequire(iterator.next()).accept(this);

    while (iterator.hasNext()) {
      this.currentTokens().add(TextToken.COMMA_SPACE);
      javaRequire(iterator.next()).accept(this);
    }
  }

  public override visitExpressionElementValue(
    reference: ExpressionElementValue,
  ): void {
    javaRequire(reference.getExpression()).accept(this);
  }

  public override visitElementValuePairs(references: ElementValuePairs): void {
    const iterator = references.iterator();
    javaRequire(iterator.next()).accept(this);

    while (iterator.hasNext()) {
      this.currentTokens().add(TextToken.COMMA_SPACE);
      javaRequire(iterator.next()).accept(this);
    }
  }

  public override visitElementValuePair(reference: ElementValuePair): void {
    const tokens = this.currentTokens();
    tokens.add(this.newTextToken(reference.getName()));
    tokens.add(TextToken.SPACE_EQUAL_SPACE);
    javaRequire(reference.getElementValue()).accept(this);
  }

  public override visitFieldDeclaration(declaration: FieldDeclaration): void {
    if ((declaration.getFlags() & DeclarationFlag.SYNTHETIC) !== 0) {
      return;
    }

    this.fragments.add(StartMovableJavaBlockFragment.START_MOVABLE_FIELD_BLOCK);
    this.tokens = new TypeVisitorTokens(this);

    const annotationReferences = declaration.getAnnotationReferences();

    if (annotationReferences !== null) {
      annotationReferences.accept(this.annotationVisitor);
      this.fragments.addTokensFragment(this.currentTokens());
      JavaFragmentFactory.addSpacerAfterMemberAnnotations(this.fragments);
      this.tokens = new TypeVisitorTokens(this);
    }

    this.buildTokensForFieldAccessFlags(declaration.getFlags());
    javaRequire(declaration.getType()).acceptTypeVisitor(this);
    this.currentTokens().add(
      StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK,
    );
    this.fragments.addTokensFragment(this.currentTokens());
    declaration.getFieldDeclarators().accept(this);
    this.fragments.add(
      TokensFragment.END_DECLARATION_OR_STATEMENT_BLOCK_SEMICOLON,
    );
    this.fragments.add(EndMovableJavaBlockFragment.END_MOVABLE_BLOCK);
  }

  public override visitFieldDeclarator(fieldDeclarator: FieldDeclarator): void {
    const fieldDeclaration = javaRequire(
      fieldDeclarator.getFieldDeclaration(),
    );
    const variableInitializer = fieldDeclarator.getVariableInitializer();
    const type = javaRequire(fieldDeclaration.getType());
    let descriptor = type.getDescriptor();
    const dimension = fieldDeclarator.getDimension();

    this.tokens = new TypeVisitorTokens(this);
    const tokens = this.currentTokens();
    tokens.add(TextToken.SPACE);

    switch (dimension) {
      case 0:
        tokens.add(
          new DeclarationToken(
            DeclarationToken.FIELD,
            this.currentInternalTypeName,
            fieldDeclarator.getName(),
            descriptor,
          ),
        );
        break;
      case 1:
        tokens.add(
          new DeclarationToken(
            DeclarationToken.FIELD,
            this.currentInternalTypeName,
            fieldDeclarator.getName(),
            `[${descriptor}`,
          ),
        );
        tokens.add(TextToken.DIMENSION_1);
        break;
      case 2:
        tokens.add(
          new DeclarationToken(
            DeclarationToken.FIELD,
            this.currentInternalTypeName,
            fieldDeclarator.getName(),
            `[[${descriptor}`,
          ),
        );
        tokens.add(TextToken.DIMENSION_2);
        break;
      default:
        if (dimension < 0) {
          throw javaError("NegativeArraySizeException");
        }

        descriptor = `${"[".repeat(dimension)}${descriptor}`;
        tokens.add(
          new DeclarationToken(
            DeclarationToken.FIELD,
            this.currentInternalTypeName,
            fieldDeclarator.getName(),
            descriptor,
          ),
        );
        tokens.add(this.newTextToken("[]".repeat(dimension)));
        break;
    }

    if (variableInitializer !== null) {
      tokens.add(TextToken.SPACE_EQUAL_SPACE);
      variableInitializer.accept(this);
    }

    this.fragments.addTokensFragment(this.currentTokens());
  }

  public override visitFieldDeclarators(declarators: FieldDeclarators): void {
    const size = declarators.size();

    if (size > 0) {
      const iterator = declarators.iterator();
      javaRequire(iterator.next()).accept(this);

      for (let index = 1; index < size; index += 1) {
        JavaFragmentFactory.addSpacerBetweenFieldDeclarators(this.fragments);
        javaRequire(iterator.next()).accept(this);
      }
    }
  }

  public override visitFormalParameter(declaration: FormalParameter): void {
    const annotationReferences = declaration.getAnnotationReferences();

    if (annotationReferences !== null) {
      annotationReferences.accept(this);
      this.currentTokens().add(TextToken.SPACE);
    }

    if (declaration.isVarargs()) {
      const arrayType = javaRequire(declaration.getType()) as Type;
      const type = arrayType.createType((arrayType.getDimension() - 1) | 0);
      type.acceptTypeVisitor(this);
      this.currentTokens().add(TextToken.VARARGS);
    } else {
      const tokens = this.currentTokens();

      if (declaration.isFinal()) {
        tokens.add(StatementVisitor.FINAL);
        tokens.add(TextToken.SPACE);
      }

      javaRequire(declaration.getType()).acceptTypeVisitor(this);
      tokens.add(TextToken.SPACE);
    }

    const name = declaration.getName();
    this.currentTokens().add(this.newTextToken(name));
    this.currentMethodParamNames.add(name as string);
  }

  public override visitFormalParameters(declarations: FormalParameters): void {
    const size = declarations.size();

    if (size > 0) {
      const iterator = declarations.iterator();
      javaRequire(iterator.next()).accept(this);

      for (let index = 1; index < size; index += 1) {
        this.currentTokens().add(TextToken.COMMA_SPACE);
        javaRequire(iterator.next()).accept(this);
      }
    }
  }

  public override visitInstanceInitializerDeclaration(
    declaration: InstanceInitializerDeclaration,
  ): void {
    const statements = declaration.getStatements();

    if (statements !== null) {
      this.fragments.add(
        StartMovableJavaBlockFragment.START_MOVABLE_METHOD_BLOCK,
      );
      this.storeContext();
      this.currentMethodParamNames.clear();

      const start = JavaFragmentFactory.addStartMethodBody(this.fragments);
      statements.accept(this);
      JavaFragmentFactory.addEndMethodBody(this.fragments, start);
      this.fragments.add(EndMovableJavaBlockFragment.END_MOVABLE_BLOCK);

      this.restoreContext();
    }
  }

  public override visitLocalVariableDeclaration(
    declaration: LocalVariableDeclaration,
  ): void {
    const tokens = this.currentTokens();

    if (declaration.isFinal()) {
      tokens.add(StatementVisitor.FINAL);
      tokens.add(TextToken.SPACE);
    }

    javaRequire(declaration.getType()).acceptTypeVisitor(this);
    this.currentTokens().add(TextToken.SPACE);
    javaRequire(declaration.getLocalVariableDeclarators()).accept(this);
  }

  public override visitLocalVariableDeclarator(
    declarator: LocalVariableDeclarator,
  ): void {
    const tokens = this.currentTokens();
    const variableInitializer = declarator.getVariableInitializer();

    if (variableInitializer === null) {
      tokens.addLineNumberToken(declarator.getLineNumber());
      tokens.add(this.newTextToken(declarator.getName()));
      this.visitDimension(declarator.getDimension());
    } else {
      tokens.add(this.newTextToken(declarator.getName()));
      this.visitDimension(declarator.getDimension());
      tokens.add(TextToken.SPACE_EQUAL_SPACE);
      variableInitializer.accept(this);
    }
  }

  public override visitLocalVariableDeclarators(
    declarators: LocalVariableDeclarators,
  ): void {
    const size = declarators.size();

    if (size > 0) {
      const iterator = declarators.iterator();
      javaRequire(iterator.next()).accept(this);

      for (let index = 1; index < size; index += 1) {
        this.currentTokens().add(TextToken.COMMA_SPACE);
        javaRequire(iterator.next()).accept(this);
      }
    }
  }

  public override visitMemberDeclarations(list: MemberDeclarations): void {
    const size = list.size();

    if (size > 0) {
      let fragmentCount2 = this.fragments.size();
      const iterator = list.iterator();
      javaRequire(iterator.next()).accept(this);

      if (size > 1) {
        let fragmentCount1 = -1;

        for (let index = 1; index < size; index += 1) {
          if (fragmentCount2 < this.fragments.size()) {
            fragmentCount1 = this.fragments.size();
            JavaFragmentFactory.addSpacerBetweenMembers(this.fragments);
            fragmentCount2 = this.fragments.size();
          }

          javaRequire(iterator.next()).accept(this);
        }

        if (
          fragmentCount1 !== -1 &&
          fragmentCount2 === this.fragments.size()
        ) {
          while (fragmentCount1 < this.fragments.size()) {
            this.fragments.remove(fragmentCount1);
          }
        }
      }
    }
  }

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    if (
      (declaration.getFlags() &
        (DeclarationFlag.SYNTHETIC | DeclarationFlag.BRIDGE)) !==
      0
    ) {
      return;
    }

    this.fragments.add(StartMovableJavaBlockFragment.START_MOVABLE_METHOD_BLOCK);
    this.tokens = new TypeVisitorTokens(this);

    const annotationReferences = declaration.getAnnotationReferences();

    if (annotationReferences !== null) {
      annotationReferences.accept(this.annotationVisitor);
      this.fragments.addTokensFragment(this.currentTokens());
      JavaFragmentFactory.addSpacerAfterMemberAnnotations(this.fragments);
      this.tokens = new TypeVisitorTokens(this);
    }

    this.buildTokensForMethodAccessFlags(declaration.getFlags());

    const typeParameters = declaration.getTypeParameters();

    if (typeParameters !== null) {
      const tokens = this.currentTokens();
      tokens.add(TextToken.LEFTANGLEBRACKET);
      typeParameters.accept(this);
      tokens.add(TextToken.RIGHTANGLEBRACKET);
      tokens.add(TextToken.SPACE);
    }

    javaRequire(declaration.getReturnedType()).acceptTypeVisitor(this);
    this.currentTokens().add(TextToken.SPACE);
    this.currentTokens().add(
      new DeclarationToken(
        DeclarationToken.METHOD,
        this.currentInternalTypeName,
        declaration.getName(),
        declaration.getDescriptor(),
      ),
    );

    this.storeContext();
    this.currentMethodParamNames.clear();

    const formalParameters = declaration.getFormalParameters();

    if (formalParameters === null) {
      this.currentTokens().add(TextToken.LEFTRIGHTROUNDBRACKETS);
    } else {
      this.currentTokens().add(StartBlockToken.START_PARAMETERS_BLOCK);
      this.fragments.addTokensFragment(this.currentTokens());
      formalParameters.accept(this);
      this.tokens = new TypeVisitorTokens(this);
      this.currentTokens().add(EndBlockToken.END_PARAMETERS_BLOCK);
    }

    const exceptionTypes = declaration.getExceptionTypes();

    if (exceptionTypes !== null) {
      const tokens = this.currentTokens();
      tokens.add(TextToken.SPACE);
      tokens.add(CompilationUnitVisitor.THROWS);
      tokens.add(TextToken.SPACE);
      exceptionTypes.acceptTypeVisitor(this);
    }

    const statements = declaration.getStatements();

    if (statements === null) {
      const elementValue = declaration.getDefaultAnnotationValue();

      if (elementValue === null) {
        this.currentTokens().add(TextToken.SEMICOLON);
        this.fragments.addTokensFragment(this.currentTokens());
      } else {
        const tokens = this.currentTokens();
        tokens.add(TextToken.SPACE);
        tokens.add(CompilationUnitVisitor.DEFAULT);
        tokens.add(TextToken.SPACE);
        this.fragments.addTokensFragment(tokens);
        elementValue.accept(this);
        this.tokens = new TypeVisitorTokens(this);
        this.currentTokens().add(TextToken.SEMICOLON);
        this.fragments.addTokensFragment(this.currentTokens());
      }
    } else {
      const tokens = this.currentTokens();
      this.fragments.addTokensFragment(tokens);
      this.singleLineStatementVisitor.init();
      statements.accept(this.singleLineStatementVisitor);

      const singleLineStatement =
        this.singleLineStatementVisitor.isSingleLineStatement();
      const fragmentCount1 = this.fragments.size();
      const start = singleLineStatement
        ? JavaFragmentFactory.addStartSingleStatementMethodBody(this.fragments)
        : JavaFragmentFactory.addStartMethodBody(this.fragments);
      const fragmentCount2 = this.fragments.size();

      statements.accept(this);

      if (fragmentCount2 === this.fragments.size()) {
        for (let index = fragmentCount1; index < fragmentCount2; index += 1) {
          this.fragments.remove(fragmentCount1);
        }

        tokens.add(TextToken.SPACE);
        tokens.add(TextToken.LEFTRIGHTCURLYBRACKETS);
      } else if (singleLineStatement) {
        JavaFragmentFactory.addEndSingleStatementMethodBody(
          this.fragments,
          start,
        );
      } else {
        JavaFragmentFactory.addEndMethodBody(this.fragments, start);
      }
    }

    this.restoreContext();
    this.fragments.add(EndMovableJavaBlockFragment.END_MOVABLE_BLOCK);
  }

  public override visitStaticInitializerDeclaration(
    declaration: StaticInitializerDeclaration,
  ): void {
    const statements = declaration.getStatements();

    if (statements !== null) {
      this.fragments.add(
        StartMovableJavaBlockFragment.START_MOVABLE_METHOD_BLOCK,
      );
      this.storeContext();
      this.currentMethodParamNames.clear();

      this.tokens = new TypeVisitorTokens(this);
      this.currentTokens().add(CompilationUnitVisitor.STATIC);
      this.fragments.addTokensFragment(this.currentTokens());

      const start = JavaFragmentFactory.addStartMethodBody(this.fragments);
      statements.accept(this);
      JavaFragmentFactory.addEndMethodBody(this.fragments, start);
      this.fragments.add(EndMovableJavaBlockFragment.END_MOVABLE_BLOCK);

      this.restoreContext();
    }
  }

  public override visitObjectReference(reference: ObjectReference): void {
    this.visitObjectType(reference);
  }

  public override visitInnerObjectReference(reference: InnerObjectReference): void {
    this.visitInnerObjectType(reference);
  }

  protected buildFragmentsForTypeDeclaration(
    declaration: TypeDeclaration,
    flags: number,
    keyword: KeywordToken,
  ): void {
    this.tokens = new TypeVisitorTokens(this);
    const annotationReferences = declaration.getAnnotationReferences();
    if (annotationReferences !== null) {
      annotationReferences.accept(this.annotationVisitor);
      this.fragments.addTokensFragment(this.currentTokens());
      JavaFragmentFactory.addSpacerAfterMemberAnnotations(this.fragments);
      this.tokens = new TypeVisitorTokens(this);
    }

    this.buildTokensForTypeAccessFlags(flags);
    this.currentTokens().add(keyword);
    this.currentTokens().add(TextToken.SPACE);
    this.currentTokens().add(new DeclarationToken(
      DeclarationToken.TYPE,
      declaration.getInternalTypeName(),
      declaration.getName(),
      null,
    ));
  }

  protected buildFragmentsForClassOrInterfaceDeclaration(
    declaration: InterfaceDeclaration,
    flags: number,
    keyword: KeywordToken,
  ): void {
    this.buildFragmentsForTypeDeclaration(declaration, flags, keyword);
    const typeParameters: BaseTypeParameter | null = declaration.getTypeParameters();
    if (typeParameters !== null) {
      this.currentTokens().add(TextToken.LEFTANGLEBRACKET);
      typeParameters.accept(this);
      this.currentTokens().add(TextToken.RIGHTANGLEBRACKET);
    }
  }

  protected buildTokensForTypeAccessFlags(flags: number): void {
    const tokens = this.currentTokens();
    if ((flags & DeclarationFlag.PUBLIC) !== 0) { tokens.add(CompilationUnitVisitor.PUBLIC); tokens.add(TextToken.SPACE); }
    if ((flags & DeclarationFlag.PROTECTED) !== 0) { tokens.add(CompilationUnitVisitor.PROTECTED); tokens.add(TextToken.SPACE); }
    if ((flags & DeclarationFlag.PRIVATE) !== 0) { tokens.add(CompilationUnitVisitor.PRIVATE); tokens.add(TextToken.SPACE); }
    if ((flags & DeclarationFlag.STATIC) !== 0) { tokens.add(CompilationUnitVisitor.STATIC); tokens.add(TextToken.SPACE); }
    if ((flags & DeclarationFlag.FINAL) !== 0) { tokens.add(StatementVisitor.FINAL); tokens.add(TextToken.SPACE); }
    if ((flags & DeclarationFlag.ABSTRACT) !== 0) { tokens.add(CompilationUnitVisitor.ABSTRACT); tokens.add(TextToken.SPACE); }
    if ((flags & DeclarationFlag.SYNTHETIC) !== 0) {
      tokens.add(StartMarkerToken.COMMENT);
      tokens.add(CompilationUnitVisitor.COMMENT_SYNTHETIC);
      tokens.add(EndMarkerToken.COMMENT);
      tokens.add(TextToken.SPACE);
    }
  }

  private finishTypeBody(declaration: TypeDeclaration): void {
    const bodyDeclaration = declaration.getBodyDeclaration();
    if (bodyDeclaration === null) {
      this.currentTokens().add(TextToken.SPACE);
      this.currentTokens().add(TextToken.LEFTRIGHTCURLYBRACKETS);
      return;
    }

    const fragmentCount1 = this.fragments.size();
    const start = JavaFragmentFactory.addStartTypeBody(this.fragments);
    const fragmentCount2 = this.fragments.size();
    this.storeContext();
    this.currentInternalTypeName = declaration.getInternalTypeName();
    this.currentTypeName = declaration.getName();
    bodyDeclaration.accept(this);
    this.restoreContext();

    if (fragmentCount2 === this.fragments.size()) {
      while (fragmentCount1 < this.fragments.size()) {
        this.fragments.remove(fragmentCount1);
      }
      this.currentTokens().add(TextToken.SPACE);
      this.currentTokens().add(TextToken.LEFTRIGHTCURLYBRACKETS);
    } else {
      JavaFragmentFactory.addEndTypeBody(this.fragments, start);
    }
  }

  protected visitModuleInfo(moduleInfo: ModuleDeclarationModuleInfo | null): void {
    const tokens = this.currentTokens();
    tokens.add(CompilationUnitVisitor.REQUIRES);
    const value = javaRequire(moduleInfo);
    if ((value.getFlags() & DeclarationFlag.STATIC) !== 0) {
      tokens.add(TextToken.SPACE);
      tokens.add(CompilationUnitVisitor.STATIC);
    }
    if ((value.getFlags() & DeclarationFlag.TRANSITIVE) !== 0) {
      tokens.add(TextToken.SPACE);
      tokens.add(CompilationUnitVisitor.TRANSITIVE);
    }
    tokens.add(TextToken.SPACE);
    tokens.add(new ReferenceToken(ReferenceToken.MODULE, "module-info", value.getName(), null, null));
    tokens.add(TextToken.SEMICOLON);
  }

  protected visitModulePackageInfo(
    packageInfo: ModuleDeclarationPackageInfo | null,
    keyword: KeywordToken,
  ): void {
    const tokens = this.currentTokens();
    tokens.add(keyword);
    tokens.add(TextToken.SPACE);
    const value = javaRequire(packageInfo);
    const internalName = value.getInternalName();
    tokens.add(new ReferenceToken(
      ReferenceToken.PACKAGE,
      internalName,
      javaRequire(value.getInternalName()).replaceAll("/", "."),
      null,
      null,
    ));

    const names = value.getModuleInfoNames();
    if (names !== null && !names.isEmpty()) {
      tokens.add(TextToken.SPACE);
      tokens.add(CompilationUnitVisitor.TO);
      if (names.size() === 1) {
        tokens.add(TextToken.SPACE);
        tokens.add(new ReferenceToken(
          ReferenceToken.MODULE,
          "module-info",
          names.get(0),
          null,
          null,
        ));
      } else {
        tokens.add(StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK);
        tokens.add(NewLineToken.NEWLINE_1);
        const iterator = names.iterator();
        tokens.add(new ReferenceToken(ReferenceToken.MODULE, "module-info", iterator.next(), null, null));
        while (iterator.hasNext()) {
          tokens.add(TextToken.COMMA);
          tokens.add(NewLineToken.NEWLINE_1);
          tokens.add(new ReferenceToken(ReferenceToken.MODULE, "module-info", iterator.next(), null, null));
        }
        tokens.add(EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK);
      }
    }
    tokens.add(TextToken.SEMICOLON);
  }

  protected visitModuleUse(internalTypeName: string | null): void {
    const tokens = this.currentTokens();
    tokens.add(CompilationUnitVisitor.USES);
    tokens.add(TextToken.SPACE);
    tokens.add(new ReferenceToken(
      ReferenceToken.TYPE,
      internalTypeName,
      javaRequire(internalTypeName).replaceAll("/", "."),
      null,
      null,
    ));
    tokens.add(TextToken.SEMICOLON);
  }

  protected visitModuleServiceInfo(serviceInfo: ModuleDeclarationServiceInfo | null): void {
    const tokens = this.currentTokens();
    tokens.add(CompilationUnitVisitor.PROVIDES);
    tokens.add(TextToken.SPACE);
    const value = javaRequire(serviceInfo);
    let internalTypeName = value.getInterfaceTypeName();
    tokens.add(new ReferenceToken(
      ReferenceToken.TYPE,
      internalTypeName,
      javaRequire(internalTypeName).replaceAll("/", "."),
      null,
      null,
    ));
    tokens.add(TextToken.SPACE);
    tokens.add(CompilationUnitVisitor.WITH);

    const implementations = javaRequire(value.getImplementationTypeNames());
    if (implementations.size() === 1) {
      tokens.add(TextToken.SPACE);
      internalTypeName = implementations.get(0);
      tokens.add(new ReferenceToken(
        ReferenceToken.TYPE,
        internalTypeName,
        javaRequire(internalTypeName).replaceAll("/", "."),
        null,
        null,
      ));
    } else {
      tokens.add(StartBlockToken.START_DECLARATION_OR_STATEMENT_BLOCK);
      tokens.add(NewLineToken.NEWLINE_1);
      const iterator = implementations.iterator();
      internalTypeName = iterator.next();
      tokens.add(new ReferenceToken(
        ReferenceToken.TYPE,
        internalTypeName,
        javaRequire(internalTypeName).replaceAll("/", "."),
        null,
        null,
      ));
      while (iterator.hasNext()) {
        tokens.add(TextToken.COMMA);
        tokens.add(NewLineToken.NEWLINE_1);
        internalTypeName = iterator.next();
        tokens.add(new ReferenceToken(
          ReferenceToken.TYPE,
          internalTypeName,
          javaRequire(internalTypeName).replaceAll("/", "."),
          null,
          null,
        ));
      }
      tokens.add(EndBlockToken.END_DECLARATION_OR_STATEMENT_BLOCK);
    }
    tokens.add(TextToken.SEMICOLON);
  }

  protected buildTokensForFieldAccessFlags(flags: number): void {
    const tokens = this.currentTokens();

    if ((flags & DeclarationFlag.PUBLIC) !== 0) {
      tokens.add(CompilationUnitVisitor.PUBLIC);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.PROTECTED) !== 0) {
      tokens.add(CompilationUnitVisitor.PROTECTED);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.PRIVATE) !== 0) {
      tokens.add(CompilationUnitVisitor.PRIVATE);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.STATIC) !== 0) {
      tokens.add(CompilationUnitVisitor.STATIC);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.FINAL) !== 0) {
      tokens.add(StatementVisitor.FINAL);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.VOLATILE) !== 0) {
      tokens.add(StatementVisitor.VOLATILE);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.TRANSIENT) !== 0) {
      tokens.add(StatementVisitor.TRANSIENT);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.SYNTHETIC) !== 0) {
      tokens.add(StartMarkerToken.COMMENT);
      tokens.add(CompilationUnitVisitor.COMMENT_SYNTHETIC);
      tokens.add(EndMarkerToken.COMMENT);
      tokens.add(TextToken.SPACE);
    }
  }

  protected buildTokensForMethodAccessFlags(flags: number): void {
    const tokens = this.currentTokens();

    if ((flags & DeclarationFlag.PUBLIC) !== 0) {
      tokens.add(CompilationUnitVisitor.PUBLIC);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.PROTECTED) !== 0) {
      tokens.add(CompilationUnitVisitor.PROTECTED);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.PRIVATE) !== 0) {
      tokens.add(CompilationUnitVisitor.PRIVATE);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.STATIC) !== 0) {
      tokens.add(CompilationUnitVisitor.STATIC);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.FINAL) !== 0) {
      tokens.add(StatementVisitor.FINAL);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.SYNCHRONIZED) !== 0) {
      tokens.add(StatementVisitor.SYNCHRONIZED);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.BRIDGE) !== 0) {
      tokens.add(StartMarkerToken.COMMENT);
      tokens.add(CompilationUnitVisitor.COMMENT_BRIDGE);
      tokens.add(EndMarkerToken.COMMENT);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.NATIVE) !== 0) {
      tokens.add(CompilationUnitVisitor.NATIVE);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.ABSTRACT) !== 0) {
      tokens.add(CompilationUnitVisitor.ABSTRACT);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.STRICT) !== 0) {
      tokens.add(StatementVisitor.STRICT);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.SYNTHETIC) !== 0) {
      tokens.add(StartMarkerToken.COMMENT);
      tokens.add(CompilationUnitVisitor.COMMENT_SYNTHETIC);
      tokens.add(EndMarkerToken.COMMENT);
      tokens.add(TextToken.SPACE);
    }
    if ((flags & DeclarationFlag.DEFAULT) !== 0) {
      tokens.add(CompilationUnitVisitor.DEFAULT);
      tokens.add(TextToken.SPACE);
    }
  }

  private visitMemberAnnotationReferences(
    references: AnnotationReferences<AnnotationReference>,
  ): void {
    if (references.size() > 0) {
      const iterator = references.iterator();
      javaRequire(iterator.next()).accept(this.annotationVisitor);

      while (iterator.hasNext()) {
        this.fragments.addTokensFragment(this.currentTokens());
        JavaFragmentFactory.addSpacerBetweenMemberAnnotations(this.fragments);
        this.tokens = new TypeVisitorTokens(this);
        javaRequire(iterator.next()).accept(this.annotationVisitor);
      }
    }
  }
}
