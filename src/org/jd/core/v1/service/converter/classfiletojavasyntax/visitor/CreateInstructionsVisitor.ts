/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { AttributeCode } from "../../../../model/classfile/attribute/AttributeCode.ts";
import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { AnnotationDeclaration } from "../../../../model/javasyntax/declaration/AnnotationDeclaration.ts";
import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { ClassDeclaration } from "../../../../model/javasyntax/declaration/ClassDeclaration.ts";
import type { ConstructorDeclaration } from "../../../../model/javasyntax/declaration/ConstructorDeclaration.ts";
import { DeclarationFlag } from "../../../../model/javasyntax/declaration/Declaration.ts";
import type { EnumDeclaration } from "../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import type { FieldDeclaration } from "../../../../model/javasyntax/declaration/FieldDeclaration.ts";
import type { InterfaceDeclaration } from "../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { StaticInitializerDeclaration } from "../../../../model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import { ByteCodeStatement } from "../../../../model/javasyntax/statement/ByteCodeStatement.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ByteCodeWriter } from "../util/ByteCodeWriter.ts";
import { ControlFlowGraphGotoReducer } from "../util/ControlFlowGraphGotoReducer.ts";
import { ControlFlowGraphLoopReducer } from "../util/ControlFlowGraphLoopReducer.ts";
import { ControlFlowGraphMaker } from "../util/ControlFlowGraphMaker.ts";
import { ControlFlowGraphReducer } from "../util/ControlFlowGraphReducer.ts";
import { LocalVariableMaker } from "../util/LocalVariableMaker.ts";
import { StatementMaker } from "../util/StatementMaker.ts";
import type { TypeMaker } from "../util/TypeMaker.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

function castClassFileBodyDeclaration(
  declaration: BodyDeclaration | null,
): ClassFileBodyDeclaration | null {
  if (declaration === null) {
    return null;
  }

  if (!(declaration instanceof ClassFileBodyDeclaration)) {
    throw javaError("ClassCastException");
  }

  return declaration;
}

function isClassFileConstructorOrMethodDeclaration(
  value: unknown,
): value is ClassFileConstructorOrMethodDeclaration {
  if ((typeof value !== "object" && typeof value !== "function") || value === null) {
    return false;
  }

  const candidate = value as Partial<
    Record<keyof ClassFileConstructorOrMethodDeclaration, unknown>
  >;

  return (
    typeof candidate.accept === "function" &&
    typeof candidate.getFirstLineNumber === "function" &&
    typeof candidate.getFlags === "function" &&
    typeof candidate.setFlags === "function" &&
    typeof candidate.getClassFile === "function" &&
    typeof candidate.getMethod === "function" &&
    typeof candidate.getTypeParameters === "function" &&
    typeof candidate.getParameterTypes === "function" &&
    typeof candidate.getReturnedType === "function" &&
    typeof candidate.getBodyDeclaration === "function" &&
    typeof candidate.getBindings === "function" &&
    typeof candidate.getTypeBounds === "function" &&
    typeof candidate.setFormalParameters === "function" &&
    typeof candidate.getStatements === "function" &&
    typeof candidate.setStatements === "function" &&
    typeof candidate.isClassDeclaration === "function"
  );
}

function castClassFileConstructorOrMethodDeclaration(
  declaration: unknown,
): ClassFileConstructorOrMethodDeclaration | null {
  if (declaration === null) {
    return null;
  }

  if (!isClassFileConstructorOrMethodDeclaration(declaration)) {
    throw javaError("ClassCastException");
  }

  return declaration;
}

function hasUnnamedObjectType(type: Type | null): boolean {
  const nonNullType = requireJavaReference(type);
  return nonNullType.isObjectType() && nonNullType.getName() === null;
}

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.visitor.CreateInstructionsVisitor. */
export class CreateInstructionsVisitor extends AbstractJavaSyntaxVisitor {
  protected typeMaker: TypeMaker;

  public constructor(typeMaker: TypeMaker) {
    super();
    this.typeMaker = typeMaker;
  }

  public override visitAnnotationDeclaration(
    declaration: AnnotationDeclaration,
  ): void {
    this.safeAccept(declaration.getBodyDeclaration());
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const bodyDeclaration = requireJavaReference(
      castClassFileBodyDeclaration(declaration),
    );
    const methods = bodyDeclaration.getMethodDeclarations();

    if (methods !== null) {
      firstPass: for (const methodValue of methods) {
        const method = requireJavaReference(
          castClassFileConstructorOrMethodDeclaration(methodValue),
        );
        const flags = method.getFlags();

        if (
          (flags & (DeclarationFlag.SYNTHETIC | DeclarationFlag.BRIDGE)) !== 0
        ) {
          method.accept(this);
        } else if (
          (flags & (DeclarationFlag.STATIC | DeclarationFlag.BRIDGE)) ===
          DeclarationFlag.STATIC
        ) {
          const name = requireJavaReference(method.getMethod().getName());
          if (name.startsWith("access$")) {
            method.setFlags(method.getFlags() | DeclarationFlag.BRIDGE);
            method.accept(this);
          }
        } else {
          const parameterTypes = method.getParameterTypes();
          if (parameterTypes !== null) {
            if (parameterTypes.isList()) {
              for (const type of parameterTypes) {
                if (hasUnnamedObjectType(type)) {
                  method.setFlags(method.getFlags() | DeclarationFlag.SYNTHETIC);
                  method.accept(this);
                  break;
                }
              }
            } else if (hasUnnamedObjectType(parameterTypes.getFirst())) {
              method.setFlags(method.getFlags() | DeclarationFlag.SYNTHETIC);
              method.accept(this);
              break firstPass;
            }
          }
        }
      }

      for (const methodValue of methods) {
        const method = requireJavaReference(
          castClassFileConstructorOrMethodDeclaration(methodValue),
        );
        if (
          (method.getFlags() &
            (DeclarationFlag.SYNTHETIC | DeclarationFlag.BRIDGE)) ===
          0
        ) {
          method.accept(this);
        }
      }
    }
  }

  public override visitFieldDeclaration(_declaration: FieldDeclaration): void {}

  public override visitConstructorDeclaration(
    declaration: ConstructorDeclaration,
  ): void {
    this.createParametersVariablesAndStatements(
      requireJavaReference(
        castClassFileConstructorOrMethodDeclaration(declaration),
      ),
      true,
    );
  }

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    this.createParametersVariablesAndStatements(
      requireJavaReference(
        castClassFileConstructorOrMethodDeclaration(declaration),
      ),
      false,
    );
  }

  public override visitStaticInitializerDeclaration(
    declaration: StaticInitializerDeclaration,
  ): void {
    this.createParametersVariablesAndStatements(
      requireJavaReference(
        castClassFileConstructorOrMethodDeclaration(declaration),
      ),
      false,
    );
  }

  protected createParametersVariablesAndStatements(
    comd: ClassFileConstructorOrMethodDeclaration,
    constructor: boolean,
  ): void {
    const classFile = requireJavaReference(comd.getClassFile());
    const method = requireJavaReference(comd.getMethod());
    const attributeCode = method.getAttribute<AttributeCode>("Code");
    const localVariableMaker = new LocalVariableMaker(
      this.typeMaker,
      comd,
      constructor,
    );

    if (attributeCode === null) {
      localVariableMaker.make(false, this.typeMaker);
    } else {
      const statementMaker = new StatementMaker(
        this.typeMaker,
        localVariableMaker,
        comd,
      );
      const containsLineNumber =
        attributeCode.getAttribute("LineNumberTable") !== null;

      try {
        const cfg = ControlFlowGraphMaker.make(method);

        if (cfg !== null) {
          ControlFlowGraphGotoReducer.reduce(cfg);
          ControlFlowGraphLoopReducer.reduce(cfg);

          if (ControlFlowGraphReducer.reduce(cfg)) {
            comd.setStatements(statementMaker.make(cfg));
          } else {
            comd.setStatements(
              new ByteCodeStatement(ByteCodeWriter.write("// ", method)),
            );
          }
        }
      } catch {
        comd.setStatements(
          new ByteCodeStatement(ByteCodeWriter.write("// ", method)),
        );
      }

      localVariableMaker.make(containsLineNumber, this.typeMaker);
    }

    comd.setFormalParameters(localVariableMaker.getFormalParameters());

    if (classFile.isInterface()) {
      comd.setFlags(
        comd.getFlags() &
          ~(DeclarationFlag.PUBLIC | DeclarationFlag.ABSTRACT),
      );
    }
  }

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    this.safeAccept(declaration.getBodyDeclaration());
  }

  public override visitEnumDeclaration(declaration: EnumDeclaration): void {
    this.safeAccept(declaration.getBodyDeclaration());
  }

  public override visitInterfaceDeclaration(
    declaration: InterfaceDeclaration,
  ): void {
    this.safeAccept(declaration.getBodyDeclaration());
  }
}
