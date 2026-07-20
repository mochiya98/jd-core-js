/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { AnnotationDeclaration } from "../../../../model/javasyntax/declaration/AnnotationDeclaration.ts";
import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { ClassDeclaration } from "../../../../model/javasyntax/declaration/ClassDeclaration.ts";
import type { ConstructorDeclaration } from "../../../../model/javasyntax/declaration/ConstructorDeclaration.ts";
import { DeclarationFlag } from "../../../../model/javasyntax/declaration/Declaration.ts";
import type { EnumDeclaration } from "../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import { ExpressionVariableInitializer } from "../../../../model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import type { FieldDeclarator } from "../../../../model/javasyntax/declaration/FieldDeclarator.ts";
import type { InstanceInitializerDeclaration } from "../../../../model/javasyntax/declaration/InstanceInitializerDeclaration.ts";
import type { InterfaceDeclaration } from "../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { StaticInitializerDeclaration } from "../../../../model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import type { BaseStatement } from "../../../../model/javasyntax/statement/BaseStatement.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { DefaultList } from "../../../../util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileFieldDeclaration } from "../model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import { ClassFileStaticInitializerDeclaration } from "../model/javasyntax/declaration/ClassFileStaticInitializerDeclaration.ts";
import { SearchFirstLineNumberVisitor } from "./SearchFirstLineNumberVisitor.ts";
import { SearchLocalVariableReferenceVisitor } from "./SearchLocalVariableReferenceVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireValue<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

function javaStringEquals(
  receiver: string | null | undefined,
  other: string | null | undefined,
): boolean {
  return requireValue(receiver) === other;
}

function castClassFileBodyDeclaration(
  declaration: BodyDeclaration | null | undefined,
): ClassFileBodyDeclaration | null | undefined {
  if (
    declaration !== null &&
    declaration !== undefined &&
    !(declaration instanceof ClassFileBodyDeclaration)
  ) {
    throw javaError("ClassCastException");
  }

  return declaration;
}

function castClassFileStaticInitializerDeclaration(
  declaration: StaticInitializerDeclaration | null | undefined,
): ClassFileStaticInitializerDeclaration | null | undefined {
  if (
    declaration !== null &&
    declaration !== undefined &&
    !(declaration instanceof ClassFileStaticInitializerDeclaration)
  ) {
    throw javaError("ClassCastException");
  }

  return declaration;
}

function castClassFileFieldDeclaration(
  declaration: unknown,
): ClassFileFieldDeclaration {
  if (!(declaration instanceof ClassFileFieldDeclaration)) {
    throw javaError("ClassCastException");
  }

  return declaration;
}

function castFieldReferenceExpression(
  expression: Expression | null | undefined,
): FieldReferenceExpression | null | undefined {
  if (
    expression !== null &&
    expression !== undefined &&
    !(expression instanceof FieldReferenceExpression)
  ) {
    throw javaError("ClassCastException");
  }

  return expression;
}

export class InitStaticFieldVisitor extends AbstractJavaSyntaxVisitor {
  protected searchFirstLineNumberVisitor = new SearchFirstLineNumberVisitor();
  protected searchLocalVariableReferenceVisitor =
    new SearchLocalVariableReferenceVisitor();
  protected internalTypeName: string | null = null;
  protected fields = new Map<string | null, FieldDeclarator>();
  protected methods: DefaultList<ClassFileConstructorOrMethodDeclaration | null> | null =
    null;
  protected deleteStaticDeclaration: boolean | null = null;

  public setInternalTypeName(internalTypeName: string | null): void {
    this.internalTypeName = internalTypeName;
  }

  public override visitAnnotationDeclaration(
    declaration: AnnotationDeclaration,
  ): void {
    const typeDeclaration = requireValue(declaration);
    this.internalTypeName = typeDeclaration.getInternalTypeName();
    this.safeAccept(typeDeclaration.getBodyDeclaration());
  }

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    const typeDeclaration = requireValue(declaration);
    this.internalTypeName = typeDeclaration.getInternalTypeName();
    this.safeAccept(typeDeclaration.getBodyDeclaration());
  }

  public override visitEnumDeclaration(declaration: EnumDeclaration): void {
    const typeDeclaration = requireValue(declaration);
    this.internalTypeName = typeDeclaration.getInternalTypeName();
    this.safeAccept(typeDeclaration.getBodyDeclaration());
  }

  public override visitInterfaceDeclaration(
    declaration: InterfaceDeclaration,
  ): void {
    const typeDeclaration = requireValue(declaration);
    this.internalTypeName = typeDeclaration.getInternalTypeName();
    this.safeAccept(typeDeclaration.getBodyDeclaration());
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const bodyDeclaration = requireValue(
      castClassFileBodyDeclaration(declaration),
    );

    this.fields.clear();
    this.safeAcceptListDeclaration(bodyDeclaration.getFieldDeclarations());

    if (this.fields.size !== 0) {
      this.methods = bodyDeclaration.getMethodDeclarations();

      if (this.methods !== null) {
        this.deleteStaticDeclaration = null;

        for (let index = 0, length = this.methods.size(); index < length; index++) {
          requireValue(this.methods.get(index)).accept(this);

          if (this.deleteStaticDeclaration !== null) {
            if (this.deleteStaticDeclaration) {
              this.methods.remove(index);
            }
            break;
          }
        }
      }
    }

    this.safeAcceptListDeclaration(bodyDeclaration.getInnerTypeDeclarations());
  }

  public override visitFieldDeclarator(declaration: FieldDeclarator): void {
    const fieldDeclarator = requireValue(declaration);
    this.fields.set(fieldDeclarator.getName(), fieldDeclarator);
  }

  public override visitConstructorDeclaration(
    _declaration: ConstructorDeclaration,
  ): void {}

  public override visitMethodDeclaration(_declaration: MethodDeclaration): void {}

  public override visitInstanceInitializerDeclaration(
    _declaration: InstanceInitializerDeclaration,
  ): void {}

  public override visitStaticInitializerDeclaration(
    declaration: StaticInitializerDeclaration,
  ): void {
    const staticInitializer = requireValue(
      castClassFileStaticInitializerDeclaration(declaration),
    );
    let statements = staticInitializer.getStatements();

    if (statements !== null) {
      if (statements.isList()) {
        const list = statements.getList();

        if (
          list.size() > 0 &&
          this.isAssertionsDisabledStatement(requireValue(list.getFirst()))
        ) {
          list.removeFirst();
        }

        for (let index = 0, length = list.size(); index < length; index++) {
          if (this.setStaticFieldInitializer(requireValue(list.get(index)))) {
            if (index > 0) {
              let newStatements: BaseStatement;

              if (index === 1) {
                newStatements = requireValue(list.removeFirst());
              } else {
                const prefix: Statement[] = [];
                for (let prefixIndex = 0; prefixIndex < index; prefixIndex++) {
                  prefix.push(requireValue(list.get(prefixIndex)));
                }
                newStatements = new Statements(prefix);
                for (let prefixIndex = 0; prefixIndex < index; prefixIndex++) {
                  list.remove(0);
                }
              }

              length -= newStatements.size();
              index = 0;

              this.addStaticInitializerDeclaration(
                staticInitializer,
                this.getFirstLineNumber(newStatements),
                newStatements,
              );
            }

            list.remove(index--);
            length--;
          }
        }
      } else {
        if (
          this.isAssertionsDisabledStatement(
            requireValue(statements.getFirst()),
          )
        ) {
          statements = null;
        }
        if (
          statements !== null &&
          this.setStaticFieldInitializer(requireValue(statements.getFirst()))
        ) {
          statements = null;
        }
      }

      if (statements === null || statements.size() === 0) {
        this.deleteStaticDeclaration = true;
      } else {
        const firstLineNumber = this.getFirstLineNumber(statements);
        staticInitializer.setFirstLineNumber(
          firstLineNumber === -1 ? 0 : firstLineNumber,
        );
        this.deleteStaticDeclaration = false;
      }
    }
  }

  protected isAssertionsDisabledStatement(statement: Statement): boolean {
    const expression = requireValue(statement).getExpression();
    const leftExpression = requireValue(expression).getLeftExpression();

    if (leftExpression.isFieldReferenceExpression()) {
      const fieldReference = requireValue(
        castFieldReferenceExpression(leftExpression),
      );

      if (
        fieldReference.getType() === PrimitiveType.TYPE_BOOLEAN &&
        javaStringEquals(
          fieldReference.getInternalTypeName(),
          this.internalTypeName,
        ) &&
        javaStringEquals(fieldReference.getName(), "$assertionsDisabled")
      ) {
        return true;
      }
    }

    return false;
  }

  protected setStaticFieldInitializer(statement: Statement): boolean {
    let expression = requireValue(statement).getExpression();
    const leftExpression = requireValue(expression).getLeftExpression();

    if (leftExpression.isFieldReferenceExpression()) {
      const fieldReference = requireValue(
        castFieldReferenceExpression(leftExpression),
      );

      if (
        javaStringEquals(
          fieldReference.getInternalTypeName(),
          this.internalTypeName,
        )
      ) {
        const fieldDeclarator =
          this.fields.get(fieldReference.getName()) ?? null;

        if (
          fieldDeclarator !== null &&
          fieldDeclarator.getVariableInitializer() === null
        ) {
          const fieldDeclaration = requireValue(
            fieldDeclarator.getFieldDeclaration(),
          );
          const fieldType = requireValue(fieldDeclaration.getType());

          if (
            (fieldDeclaration.getFlags() & DeclarationFlag.STATIC) !== 0 &&
            javaStringEquals(
              fieldType.getDescriptor(),
              fieldReference.getDescriptor(),
            )
          ) {
            expression = requireValue(expression).getRightExpression();

            this.searchLocalVariableReferenceVisitor.init(-1);
            requireValue(expression).accept(
              this.searchLocalVariableReferenceVisitor,
            );

            if (!this.searchLocalVariableReferenceVisitor.containsReference()) {
              fieldDeclarator.setVariableInitializer(
                new ExpressionVariableInitializer(expression),
              );
              castClassFileFieldDeclaration(
                fieldDeclarator.getFieldDeclaration(),
              ).setFirstLineNumber(expression.getLineNumber());
              return true;
            }
          }
        }
      }
    }

    return false;
  }

  protected getFirstLineNumber(baseStatement: BaseStatement): number {
    this.searchFirstLineNumberVisitor.init();
    requireValue(baseStatement).accept(this.searchFirstLineNumberVisitor);
    return this.searchFirstLineNumberVisitor.getLineNumber();
  }

  protected addStaticInitializerDeclaration(
    staticInitializer: ClassFileStaticInitializerDeclaration,
    lineNumber: number,
    statements: BaseStatement,
  ): void {
    requireValue(this.methods).add(
      new ClassFileStaticInitializerDeclaration(
        staticInitializer.getBodyDeclaration(),
        staticInitializer.getClassFile(),
        staticInitializer.getMethod(),
        staticInitializer.getBindings(),
        staticInitializer.getTypeBounds(),
        lineNumber,
        statements,
      ),
    );
  }
}
