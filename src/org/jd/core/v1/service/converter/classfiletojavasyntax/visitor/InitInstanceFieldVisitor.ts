/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { UNKNOWN_LINE_NUMBER } from "../../../../api/printer/Printer.ts";
import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { AnnotationDeclaration } from "../../../../model/javasyntax/declaration/AnnotationDeclaration.ts";
import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { ClassDeclaration } from "../../../../model/javasyntax/declaration/ClassDeclaration.ts";
import type { ConstructorDeclaration } from "../../../../model/javasyntax/declaration/ConstructorDeclaration.ts";
import { DeclarationFlag } from "../../../../model/javasyntax/declaration/Declaration.ts";
import type { EnumDeclaration } from "../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import { ExpressionVariableInitializer } from "../../../../model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import type { FieldDeclaration } from "../../../../model/javasyntax/declaration/FieldDeclaration.ts";
import type { FieldDeclarator } from "../../../../model/javasyntax/declaration/FieldDeclarator.ts";
import type { InterfaceDeclaration } from "../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { StaticInitializerDeclaration } from "../../../../model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import type { Expression } from "../../../../model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import type { LocalVariableReferenceExpression } from "../../../../model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import type { NewExpression } from "../../../../model/javasyntax/expression/NewExpression.ts";
import { SuperConstructorInvocationExpression } from "../../../../model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import type { Statement } from "../../../../model/javasyntax/statement/Statement.ts";
import { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import { DefaultList, type JavaListIterator } from "../../../../util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import { ClassFileFieldDeclaration } from "../model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import { ClassFileMethodDeclaration } from "../model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { SearchFirstLineNumberVisitor } from "./SearchFirstLineNumberVisitor.ts";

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

function castClassFileBodyDeclaration(value: BodyDeclaration | null | undefined): ClassFileBodyDeclaration | null | undefined {
  if (value !== null && value !== undefined && !(value instanceof ClassFileBodyDeclaration)) {
    throw javaError("ClassCastException");
  }
  return value;
}

function castClassFileConstructorDeclaration(value: ConstructorDeclaration | null | undefined): ClassFileConstructorDeclaration | null | undefined {
  if (value !== null && value !== undefined && !(value instanceof ClassFileConstructorDeclaration)) {
    throw javaError("ClassCastException");
  }
  return value;
}

function castClassFileMethodDeclaration(value: MethodDeclaration | null | undefined): ClassFileMethodDeclaration | null | undefined {
  if (value !== null && value !== undefined && !(value instanceof ClassFileMethodDeclaration)) {
    throw javaError("ClassCastException");
  }
  return value;
}

function castClassFileFieldDeclaration(
  value: unknown,
): ClassFileFieldDeclaration | null | undefined {
  if (
    value !== null &&
    value !== undefined &&
    !(value instanceof ClassFileFieldDeclaration)
  ) {
    throw javaError("ClassCastException");
  }
  return value as ClassFileFieldDeclaration | null | undefined;
}

function castFieldReferenceExpression(value: Expression | null | undefined): FieldReferenceExpression | null | undefined {
  if (value !== null && value !== undefined && !(value instanceof FieldReferenceExpression)) {
    throw javaError("ClassCastException");
  }
  return value;
}

function castSuperConstructorInvocationExpression(value: Expression | null | undefined): SuperConstructorInvocationExpression | null | undefined {
  if (value !== null && value !== undefined && !(value instanceof SuperConstructorInvocationExpression)) {
    throw javaError("ClassCastException");
  }
  return value;
}

class Data {
  public declaration: ClassFileConstructorDeclaration;
  public statements: Statements;
  public index: number;

  public constructor(
    declaration: ClassFileConstructorDeclaration,
    statements: Statements,
    index: number,
  ) {
    this.declaration = declaration;
    this.statements = statements;
    this.index = index;
  }
}

export class InitInstanceFieldVisitor extends AbstractJavaSyntaxVisitor {
  protected searchFirstLineNumberVisitor = new SearchFirstLineNumberVisitor();
  protected fieldDeclarators = new Map<string | null, FieldDeclarator>();
  protected datas = new DefaultList<Data>();
  protected putFields = new DefaultList<Expression>();
  protected lineNumber = UNKNOWN_LINE_NUMBER;
  protected containsLocalVariableReference = false;

  public override visitAnnotationDeclaration(declaration: AnnotationDeclaration): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitEnumDeclaration(declaration: EnumDeclaration): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitInterfaceDeclaration(declaration: InterfaceDeclaration): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const bodyDeclaration = requireValue(castClassFileBodyDeclaration(declaration));
    this.fieldDeclarators.clear();
    this.datas.clear();
    this.putFields.clear();
    this.safeAcceptListDeclaration(bodyDeclaration.getFieldDeclarations());
    this.safeAcceptListDeclaration(bodyDeclaration.getMethodDeclarations());
    this.updateFieldsAndConstructors();
  }

  public override visitFieldDeclaration(declaration: FieldDeclaration): void {
    const field = requireValue(declaration);
    if ((field.getFlags() & DeclarationFlag.STATIC) === 0) {
      requireValue(field.getFieldDeclarators()).accept(this);
    }
  }

  public override visitConstructorDeclaration(declaration: ConstructorDeclaration): void {
    const constructorDeclaration = requireValue(castClassFileConstructorDeclaration(declaration));
    const baseStatements = constructorDeclaration.getStatements();

    if (baseStatements !== null && baseStatements.isStatements()) {
      if (!(baseStatements instanceof Statements)) {
        throw javaError("ClassCastException");
      }
      const statements = baseStatements;
      const iterator = statements.listIterator();
      const superConstructorCall = this.searchSuperConstructorCall(iterator);

      if (superConstructorCall !== null) {
        const internalTypeName = requireValue(constructorDeclaration.getClassFile()).getInternalTypeName();
        this.datas.add(new Data(constructorDeclaration, statements, iterator.nextIndex()));

        if (this.datas.size() === 1) {
          let firstLineNumber: number;
          if ((constructorDeclaration.getFlags() & DeclarationFlag.SYNTHETIC) !== 0) {
            firstLineNumber = UNKNOWN_LINE_NUMBER;
          } else {
            firstLineNumber = superConstructorCall.getLineNumber();
            if (
              requireValue(superConstructorCall.getDescriptor()) === "()V" &&
              firstLineNumber !== UNKNOWN_LINE_NUMBER &&
              iterator.hasNext()
            ) {
              if (this.lineNumber === UNKNOWN_LINE_NUMBER || this.lineNumber >= firstLineNumber) {
                this.searchFirstLineNumberVisitor.init();
                requireValue(iterator.next()).accept(this.searchFirstLineNumberVisitor);
                iterator.previous();
                const nextLineNumber = this.searchFirstLineNumberVisitor.getLineNumber();
                if (nextLineNumber !== UNKNOWN_LINE_NUMBER && nextLineNumber >= firstLineNumber) {
                  firstLineNumber = UNKNOWN_LINE_NUMBER;
                }
              }
            }
          }
          this.initPutFields(internalTypeName, firstLineNumber, iterator);
        } else {
          this.filterPutFields(internalTypeName, iterator);
        }
      }
    }
  }

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    this.lineNumber = requireValue(castClassFileMethodDeclaration(declaration)).getFirstLineNumber();
  }

  public override visitNewExpression(expression: NewExpression): void {
    this.safeAccept(requireValue(expression).getParameters());
  }

  public override visitStaticInitializerDeclaration(_declaration: StaticInitializerDeclaration): void {}

  public override visitFieldDeclarator(declaration: FieldDeclarator): void {
    const fieldDeclarator = requireValue(declaration);
    this.fieldDeclarators.set(fieldDeclarator.getName(), fieldDeclarator);
  }

  public override visitLocalVariableReferenceExpression(_expression: LocalVariableReferenceExpression): void {
    this.containsLocalVariableReference = true;
  }

  protected searchSuperConstructorCall(iterator: JavaListIterator<Statement>): SuperConstructorInvocationExpression | null {
    while (iterator.hasNext()) {
      const expression = requireValue(requireValue(iterator.next()).getExpression());
      if (expression.isSuperConstructorInvocationExpression()) {
        return requireValue(castSuperConstructorInvocationExpression(expression));
      }
      if (expression.isConstructorInvocationExpression()) {
        break;
      }
    }
    return null;
  }

  protected initPutFields(
    internalTypeName: string | null,
    firstLineNumber: number,
    iterator: JavaListIterator<Statement>,
  ): void {
    const fieldNames = new Set<string | null>();
    let expression: Expression | null = null;

    while (iterator.hasNext()) {
      const statement = requireValue(iterator.next());
      if (!statement.isExpressionStatement()) break;
      expression = requireValue(statement.getExpression());
      if (!expression.isBinaryOperatorExpression()) break;
      if (
        requireValue(expression.getOperator()) !== "=" ||
        !requireValue(expression.getLeftExpression()).isFieldReferenceExpression()
      ) break;

      const fieldReference = requireValue(castFieldReferenceExpression(expression.getLeftExpression()));
      if (
        requireValue(fieldReference.getInternalTypeName()) !== internalTypeName ||
        !requireValue(fieldReference.getExpression()).isThisExpression()
      ) break;

      const fieldName = fieldReference.getName();
      if (fieldNames.has(fieldName)) break;

      this.containsLocalVariableReference = false;
      requireValue(expression.getRightExpression()).accept(this);
      if (this.containsLocalVariableReference) break;

      this.putFields.add(expression);
      fieldNames.add(fieldName);
      expression = null;
    }

    let lastLineNumber = expression === null
      ? (firstLineNumber === UNKNOWN_LINE_NUMBER ? UNKNOWN_LINE_NUMBER : (firstLineNumber + 1) | 0)
      : expression.getLineNumber();

    if (firstLineNumber < lastLineNumber) {
      const putFieldIterator = this.putFields.iterator();
      while (putFieldIterator.hasNext()) {
        const currentLineNumber = requireValue(putFieldIterator.next()).getLineNumber();
        // Preserve the source's tautological second comparison and equality test.
        if (firstLineNumber <= currentLineNumber && lastLineNumber <= lastLineNumber) {
          if (lastLineNumber === lastLineNumber) {
            lastLineNumber = (lastLineNumber + 1) | 0;
          }
          putFieldIterator.remove();
        }
      }
    }
  }

  protected filterPutFields(
    internalTypeName: string | null,
    iterator: JavaListIterator<Statement>,
  ): void {
    const putFieldIterator = this.putFields.iterator();
    let index = 0;

    while (iterator.hasNext() && putFieldIterator.hasNext()) {
      const expression = requireValue(requireValue(iterator.next()).getExpression());
      if (!expression.isBinaryOperatorExpression()) break;
      if (
        requireValue(expression.getOperator()) !== "=" ||
        !requireValue(expression.getLeftExpression()).isFieldReferenceExpression()
      ) break;

      const fieldReference = requireValue(castFieldReferenceExpression(expression.getLeftExpression()));
      if (requireValue(fieldReference.getInternalTypeName()) !== internalTypeName) break;

      const putField = requireValue(putFieldIterator.next());
      if (expression.getLineNumber() !== putField.getLineNumber()) break;
      if (
        requireValue(fieldReference.getName()) !==
        requireValue(putField.getLeftExpression()).getName()
      ) break;
      index++;
    }

    while (this.putFields.size() > index) {
      this.putFields.remove(index);
    }
  }

  protected updateFieldsAndConstructors(): void {
    const count = this.putFields.size();
    if (count === 0) return;

    for (const putField of this.putFields) {
      const declaration =
        this.fieldDeclarators.get(
          requireValue(putField.getLeftExpression()).getName(),
        ) ?? null;
      if (declaration !== null) {
        const expression = putField.getRightExpression();
        declaration.setVariableInitializer(new ExpressionVariableInitializer(expression));
        requireValue(
          castClassFileFieldDeclaration(declaration.getFieldDeclaration()),
        ).setFirstLineNumber(requireValue(expression).getLineNumber());
      }
    }

    for (const data of this.datas) {
      const toIndex = (data.index + count) | 0;
      if (
        data.index < 0 ||
        toIndex > data.statements.size()
      ) {
        throw javaError("IndexOutOfBoundsException");
      }
      if (data.index > toIndex) {
        throw javaError("IllegalArgumentException");
      }
      for (let index = 0; index < count; index++) {
        data.statements.remove(data.index);
      }

      if (data.statements.isEmpty()) {
        data.declaration.setStatements(null);
        data.declaration.setFirstLineNumber(0);
      } else {
        this.searchFirstLineNumberVisitor.init();
        this.searchFirstLineNumberVisitor.visitStatements(data.statements);
        const firstLineNumber = this.searchFirstLineNumberVisitor.getLineNumber();
        data.declaration.setFirstLineNumber(firstLineNumber === -1 ? 0 : firstLineNumber);
      }
    }
  }
}
