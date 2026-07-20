/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { ClassFile } from "../../../../model/classfile/ClassFile.ts";
import type { AnnotationDeclaration } from "../../../../model/javasyntax/declaration/AnnotationDeclaration.ts";
import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { ClassDeclaration } from "../../../../model/javasyntax/declaration/ClassDeclaration.ts";
import type { ConstructorDeclaration } from "../../../../model/javasyntax/declaration/ConstructorDeclaration.ts";
import type { LocalVariableDeclaration } from "../../../../model/javasyntax/declaration/LocalVariableDeclaration.ts";
import type { LocalVariableDeclarator } from "../../../../model/javasyntax/declaration/LocalVariableDeclarator.ts";
import { DeclarationFlag } from "../../../../model/javasyntax/declaration/Declaration.ts";
import type { EnumDeclaration } from "../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import type { FieldDeclaration } from "../../../../model/javasyntax/declaration/FieldDeclaration.ts";
import type { FieldDeclarator } from "../../../../model/javasyntax/declaration/FieldDeclarator.ts";
import type { FormalParameter } from "../../../../model/javasyntax/declaration/FormalParameter.ts";
import type { InterfaceDeclaration } from "../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { StaticInitializerDeclaration } from "../../../../model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import {
  UNKNOWN_LINE_NUMBER,
  type Expression,
} from "../../../../model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../../../model/javasyntax/expression/FieldReferenceExpression.ts";
import type { ConstructorInvocationExpression } from "../../../../model/javasyntax/expression/ConstructorInvocationExpression.ts";
import type { NewExpression } from "../../../../model/javasyntax/expression/NewExpression.ts";
import type { SuperConstructorInvocationExpression } from "../../../../model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import { ObjectTypeReferenceExpression } from "../../../../model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import type { BaseStatement } from "../../../../model/javasyntax/statement/BaseStatement.ts";
import type { LocalVariableDeclarationStatement } from "../../../../model/javasyntax/statement/LocalVariableDeclarationStatement.ts";
import { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import { TypeDeclarationStatement } from "../../../../model/javasyntax/statement/TypeDeclarationStatement.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import { DefaultList } from "../../../../util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import { ClassFileMethodDeclaration } from "../model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { ClassFileStaticInitializerDeclaration } from "../model/javasyntax/declaration/ClassFileStaticInitializerDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { ClassFileConstructorInvocationExpression } from "../model/javasyntax/expression/ClassFileConstructorInvocationExpression.ts";
import { ClassFileLocalVariableReferenceExpression } from "../model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileNewExpression } from "../model/javasyntax/expression/ClassFileNewExpression.ts";
import { ClassFileSuperConstructorInvocationExpression } from "../model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import type { TypeMaker } from "../util/TypeMaker.ts";
import { AbstractUpdateExpressionVisitor } from "./AbstractUpdateExpressionVisitor.ts";
import { SearchFirstLineNumberVisitor } from "./SearchFirstLineNumberVisitor.ts";

const javaDecimalDigit = /^\p{Decimal_Number}$/u;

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

function castClassFileConstructorDeclaration(
  declaration: ConstructorDeclaration | null | undefined,
): ClassFileConstructorDeclaration | null | undefined {
  if (
    declaration !== null &&
    declaration !== undefined &&
    !(declaration instanceof ClassFileConstructorDeclaration)
  ) {
    throw javaError("ClassCastException");
  }

  return declaration;
}

function castObjectType(
  type: Type | null | undefined,
): ObjectType | null | undefined {
  if (type !== null && type !== undefined && !(type instanceof ObjectType)) {
    throw javaError("ClassCastException");
  }

  return type;
}

function javaCharAt(value: string, index: number): string {
  const narrowedIndex = index | 0;

  if (narrowedIndex < 0 || narrowedIndex >= value.length) {
    throw javaError("StringIndexOutOfBoundsException");
  }

  return value.charAt(narrowedIndex);
}

function javaSubstring(value: string, beginIndex: number): string {
  const narrowedIndex = beginIndex | 0;

  if (narrowedIndex < 0 || narrowedIndex > value.length) {
    throw javaError("StringIndexOutOfBoundsException");
  }

  return value.slice(narrowedIndex);
}

function removeTrailingRange<T>(list: DefaultList<T>, count: number): void {
  const size = list.size();
  const start = (size - count) | 0;

  if (start < 0 || start > size) {
    throw javaError("IndexOutOfBoundsException");
  }

  for (let index = start; index < size; index++) {
    list.remove(start);
  }
}

function castClassFileMethodDeclaration(
  declaration: MethodDeclaration | null | undefined,
): ClassFileMethodDeclaration | null | undefined {
  if (
    declaration !== null &&
    declaration !== undefined &&
    !(declaration instanceof ClassFileMethodDeclaration)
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

function castClassFileNewExpression(
  expression: NewExpression | null | undefined,
): ClassFileNewExpression | null | undefined {
  if (
    expression !== null &&
    expression !== undefined &&
    !(expression instanceof ClassFileNewExpression)
  ) {
    throw javaError("ClassCastException");
  }

  return expression;
}

function castClassFileClassDeclaration(
  declaration: ClassFileTypeDeclaration,
): ClassFileClassDeclaration {
  if (!(declaration instanceof ClassFileClassDeclaration)) {
    throw javaError("ClassCastException");
  }

  return declaration;
}

function castClassFileConstructorInvocationExpression(
  expression: ConstructorInvocationExpression | null | undefined,
): ClassFileConstructorInvocationExpression | null | undefined {
  if (
    expression !== null &&
    expression !== undefined &&
    !(expression instanceof ClassFileConstructorInvocationExpression)
  ) {
    throw javaError("ClassCastException");
  }

  return expression;
}

function castClassFileSuperConstructorInvocationExpression(
  expression: SuperConstructorInvocationExpression | null | undefined,
): ClassFileSuperConstructorInvocationExpression | null | undefined {
  if (
    expression !== null &&
    expression !== undefined &&
    !(expression instanceof ClassFileSuperConstructorInvocationExpression)
  ) {
    throw javaError("ClassCastException");
  }

  return expression;
}

function castClassFileLocalVariableReferenceExpression(
  expression: Expression,
): ClassFileLocalVariableReferenceExpression {
  if (!(expression instanceof ClassFileLocalVariableReferenceExpression)) {
    throw javaError("ClassCastException");
  }

  return expression;
}

function checkedRangeStart(size: number, count: number, end = size): number {
  const start = (end - count) | 0;
  if (start < 0 || end > size || start > end) {
    throw javaError("IndexOutOfBoundsException");
  }
  return start;
}

function removeRange<T>(
  list: DefaultList<T>,
  start: number,
  end: number,
): void {
  if (start < 0 || end > list.size() || start > end) {
    throw javaError("IndexOutOfBoundsException");
  }
  for (let index = start; index < end; index++) list.remove(start);
}

export class UpdateNewExpressionVisitor extends AbstractJavaSyntaxVisitor {
  protected readonly typeMaker: TypeMaker;
  protected bodyDeclaration: ClassFileBodyDeclaration | null = null;
  protected classFile: ClassFile | null = null;
  protected readonly finalLocalVariableNameMap = new Map<
    string | null,
    string
  >();
  protected readonly localClassDeclarations =
    new DefaultList<ClassFileClassDeclaration>();
  protected readonly newExpressions = new Set<NewExpression>();
  protected lineNumber = 0;

  public constructor(typeMaker: TypeMaker) {
    super();
    this.typeMaker = typeMaker;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.bodyDeclaration = castClassFileBodyDeclaration(declaration) ?? null;
    this.safeAcceptListDeclaration(
      requireValue(this.bodyDeclaration).getMethodDeclarations(),
    );
  }

  public override visitConstructorDeclaration(
    declaration: ConstructorDeclaration,
  ): void {
    const classFileDeclaration = requireValue(
      castClassFileConstructorDeclaration(declaration),
    );
    this.classFile = classFileDeclaration.getClassFile();
    this.prepareExecutable();
    this.safeAccept(classFileDeclaration.getStatements());
    this.finishExecutable(classFileDeclaration);
  }

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    this.prepareExecutable();
    const requiredDeclaration = requireValue(declaration);
    this.safeAccept(requiredDeclaration.getStatements());
    this.finishExecutable(requiredDeclaration);
  }

  public override visitStaticInitializerDeclaration(
    declaration: StaticInitializerDeclaration,
  ): void {
    this.prepareExecutable();
    const requiredDeclaration = requireValue(declaration);
    this.safeAccept(requiredDeclaration.getStatements());

    if (this.finalLocalVariableNameMap.size > 0) {
      requireValue(requiredDeclaration.getStatements()).accept(
        new UpdateParametersAndLocalVariablesVisitor(this),
      );
    }

    this.insertLocalClasses(requiredDeclaration);
  }

  public override visitStatements(list: Statements): void {
    const requiredList = requireValue(list);
    if (requiredList.isEmpty()) return;

    const iterator = requiredList.listIterator();

    while (iterator.hasNext()) {
      const statement = requireValue(iterator.next());
      statement.accept(this);

      if (
        this.lineNumber === UNKNOWN_LINE_NUMBER &&
        !this.localClassDeclarations.isEmpty()
      ) {
        iterator.previous();

        for (const declaration of this.localClassDeclarations) {
          iterator.add(new TypeDeclarationStatement(declaration));
        }

        this.localClassDeclarations.clear();
        iterator.next();
      }
    }
  }

  public override visitNewExpression(expression: NewExpression): void {
    if (!this.newExpressions.has(expression)) {
      this.newExpressions.add(expression);
      const newExpression = requireValue(
        castClassFileNewExpression(expression),
      );
      let classFileBodyDeclaration: ClassFileBodyDeclaration | null = null;

      if (newExpression.getBodyDeclaration() === null) {
        const type = requireValue(newExpression.getObjectType());
        const internalName = type.getInternalName();
        const bodyDeclaration = requireValue(this.bodyDeclaration);
        const typeDeclaration =
          bodyDeclaration.getInnerTypeDeclaration(internalName);

        if (typeDeclaration === null) {
          for (
            let current: ClassFileBodyDeclaration | null = bodyDeclaration;
            current !== null;
            current = current.getOuterBodyDeclaration()
          ) {
            if (requireValue(current.getInternalTypeName()) === internalName) {
              classFileBodyDeclaration = current;
              break;
            }
          }
        } else if (typeDeclaration.isClassDeclaration()) {
          const classDeclaration =
            castClassFileClassDeclaration(typeDeclaration);
          classFileBodyDeclaration =
            castClassFileBodyDeclaration(
              classDeclaration.getBodyDeclaration(),
            ) ?? null;

          if (type.getQualifiedName() === null && type.getName() !== null) {
            classDeclaration.setFlags(
              classDeclaration.getFlags() & ~DeclarationFlag.SYNTHETIC,
            );
            this.localClassDeclarations.add(classDeclaration);
            bodyDeclaration.removeInnerType(internalName);
            this.lineNumber = newExpression.getLineNumber();
          }
        }
      } else {
        classFileBodyDeclaration = requireValue(
          castClassFileBodyDeclaration(newExpression.getBodyDeclaration()),
        );
      }

      if (classFileBodyDeclaration !== null) {
        this.updateNewExpressionParameters(
          newExpression,
          classFileBodyDeclaration,
        );
      }
    }

    this.safeAccept(requireValue(expression).getParameters());
  }

  public override visitSuperConstructorInvocationExpression(
    expression: SuperConstructorInvocationExpression,
  ): void {
    const invocation = requireValue(
      castClassFileSuperConstructorInvocationExpression(expression),
    );
    let parameters = invocation.getParameters();

    if (parameters !== null && parameters.size() > 0) {
      const firstParameterType = requireValue(
        requireValue(parameters.getFirst()).getType(),
      );

      if (firstParameterType.isObjectType()) {
        const classFile = requireValue(this.classFile);

        if (
          !classFile.isStatic() &&
          requireValue(this.bodyDeclaration).getOuterTypeFieldName() !== null
        ) {
          const superTypeTypes = requireValue(this.typeMaker).makeTypeTypes(
            classFile.getSuperTypeName() as string,
          );

          if (
            superTypeTypes !== null &&
            requireValue(superTypeTypes.thisType).isInnerObjectType()
          ) {
            if (
              requireValue(this.typeMaker).isRawTypeAssignable(
                castObjectType(
                  requireValue(superTypeTypes.thisType).getOuterType(),
                ) as ObjectType,
                castObjectType(firstParameterType) as ObjectType,
              )
            ) {
              invocation.setParameters(this.removeFirstExpression(parameters));
              invocation.setParameterTypes(
                this.removeFirstType(
                  requireValue(invocation.getParameterTypes()),
                ),
              );
            }
          }
        }
      }

      parameters = invocation.getParameters();
      expression.setParameters(
        this.removeLastSyntheticParameter(
          parameters,
          invocation.getParameterTypes(),
        ),
      );
    }
  }

  public override visitConstructorInvocationExpression(
    expression: ConstructorInvocationExpression,
  ): void {
    const invocation = requireValue(
      castClassFileConstructorInvocationExpression(expression),
    );
    let parameters = invocation.getParameters();

    if (parameters !== null && parameters.size() > 0) {
      if (requireValue(this.bodyDeclaration).getOuterTypeFieldName() !== null) {
        invocation.setParameters(this.removeFirstExpression(parameters));
        invocation.setParameterTypes(
          this.removeFirstType(requireValue(invocation.getParameterTypes())),
        );
      }

      parameters = invocation.getParameters();
      invocation.setParameters(
        this.removeLastSyntheticParameter(
          parameters,
          invocation.getParameterTypes(),
        ),
      );
    }
  }

  protected removeFirstExpression(
    parameters: BaseExpression,
  ): BaseExpression | null {
    const requiredParameters = requireValue(parameters);

    if (requiredParameters.isList()) {
      requiredParameters.getList().removeFirst();
      return requiredParameters;
    }

    return null;
  }

  protected removeFirstType(types: BaseType): BaseType | null {
    const requiredTypes = requireValue(types);

    if (requiredTypes.isList()) {
      requiredTypes.getList().removeFirst();
      return requiredTypes;
    }

    return null;
  }

  protected removeLastSyntheticParameter(
    parameters: BaseExpression | null,
    parameterTypes: BaseType | null,
  ): BaseExpression | null {
    if (
      parameters !== null &&
      parameters.size() > 0 &&
      requireValue(parameters.getLast()).isNullExpression() &&
      requireValue(requireValue(parameterTypes).getLast()).getName() === null
    ) {
      if (parameters.isList()) {
        parameters.getList().removeLast();
      } else {
        return null;
      }
    }

    return parameters;
  }

  private prepareExecutable(): void {
    this.finalLocalVariableNameMap.clear();
    this.localClassDeclarations.clear();
  }

  private finishExecutable(
    declaration: ConstructorDeclaration | MethodDeclaration,
  ): void {
    if (this.finalLocalVariableNameMap.size > 0) {
      const visitor = new UpdateParametersAndLocalVariablesVisitor(this);
      requireValue(declaration.getStatements()).accept(visitor);

      if (declaration.getFormalParameters() !== null) {
        requireValue(declaration.getFormalParameters()).accept(visitor);
      }
    }

    this.insertLocalClasses(declaration);
  }

  private insertLocalClasses(
    declaration:
      ConstructorDeclaration | MethodDeclaration | StaticInitializerDeclaration,
  ): void {
    if (!this.localClassDeclarations.isEmpty()) {
      this.localClassDeclarations.sort(
        (left, right) =>
          (left.getFirstLineNumber() - right.getFirstLineNumber()) | 0,
      );
      declaration.accept(new AddLocalClassDeclarationVisitor(this));
    }
  }

  private updateNewExpressionParameters(
    expression: ClassFileNewExpression,
    bodyDeclaration: ClassFileBodyDeclaration,
  ): void {
    let parameters = expression.getParameters();
    let parameterTypes = expression.getParameterTypes();

    if (parameters === null) return;

    const syntheticNames = bodyDeclaration.getSyntheticInnerFieldNames();

    if (parameters.isList()) {
      const list = parameters.getList();
      const types = requireValue(parameterTypes).getList();

      if (bodyDeclaration.getOuterTypeFieldName() !== null) {
        list.removeFirst();
        types.removeFirst();
      }

      if (syntheticNames !== null) {
        const size = list.size();
        const count = syntheticNames.size();
        const start = checkedRangeStart(size, count);

        for (
          let index = start, nameIndex = 0;
          index < size;
          index++, nameIndex++
        ) {
          this.captureLocalVariableName(
            list.get(index),
            syntheticNames.get(nameIndex),
          );
        }

        removeRange(list, start, size);
        const typeStart = checkedRangeStart(types.size(), count, size);
        removeRange(types, typeStart, size);
      }
    } else if (bodyDeclaration.getOuterTypeFieldName() !== null) {
      expression.setParameters(null);
      expression.setParameterTypes(null);
    } else if (syntheticNames !== null) {
      if (
        this.captureLocalVariableName(
          parameters.getFirst(),
          syntheticNames.getFirst(),
        )
      ) {
        expression.setParameters(null);
        expression.setParameterTypes(null);
      }
    }

    parameters = expression.getParameters();

    if (
      parameters !== null &&
      parameters.size() > 0 &&
      requireValue(parameters.getLast()).isNullExpression()
    ) {
      parameterTypes = requireValue(expression.getParameterTypes());

      if (requireValue(parameterTypes.getLast()).getName() === null) {
        if (parameters.isList()) {
          parameters.getList().removeLast();
          parameterTypes.getList().removeLast();
        } else {
          expression.setParameters(null);
          expression.setParameterTypes(null);
        }
      }
    }
  }

  private captureLocalVariableName(
    parameter: Expression,
    syntheticName: string | null,
  ): boolean {
    let current = requireValue(parameter);

    if (current.isCastExpression()) {
      current = requireValue(current.getExpression());
    }

    if (!current.isLocalVariableReferenceExpression()) return false;

    const localVariable = requireValue(
      requireValue(
        castClassFileLocalVariableReferenceExpression(current),
      ).getLocalVariable(),
    );
    this.finalLocalVariableNameMap.set(
      localVariable.getName(),
      javaSubstring(requireValue(syntheticName), 4),
    );
    return true;
  }
}

function getFinalLocalVariableNameMap(
  visitor: UpdateNewExpressionVisitor,
): Map<string | null, string> {
  return Reflect.get(visitor, "finalLocalVariableNameMap") as Map<
    string | null,
    string
  >;
}

function getLocalClassDeclarations(
  visitor: UpdateNewExpressionVisitor,
): DefaultList<ClassFileClassDeclaration> {
  return Reflect.get(
    visitor,
    "localClassDeclarations",
  ) as DefaultList<ClassFileClassDeclaration>;
}

class UpdateParametersAndLocalVariablesVisitor extends AbstractJavaSyntaxVisitor {
  private readonly owner: UpdateNewExpressionVisitor;
  private fina1 = false;

  public constructor(owner: UpdateNewExpressionVisitor) {
    super();
    this.owner = owner;
  }

  public override visitFormalParameter(declaration: FormalParameter): void {
    const name = declaration.getName();
    const names = getFinalLocalVariableNameMap(this.owner);

    if (names.has(name)) {
      declaration.setFinal(true);
      declaration.setName(requireValue(names.get(name)));
    }
  }

  public override visitLocalVariableDeclarationStatement(
    statement: LocalVariableDeclarationStatement,
  ): void {
    this.updateLocalVariableDeclaration(statement);
  }

  public override visitLocalVariableDeclaration(
    declaration: LocalVariableDeclaration,
  ): void {
    this.updateLocalVariableDeclaration(declaration);
  }

  public override visitLocalVariableDeclarator(
    declarator: LocalVariableDeclarator,
  ): void {
    const name = declarator.getName();
    const names = getFinalLocalVariableNameMap(this.owner);

    if (names.has(name)) {
      this.fina1 = true;
      declarator.setName(requireValue(names.get(name)));
    }
  }

  private updateLocalVariableDeclaration(
    declaration: LocalVariableDeclaration,
  ): void {
    this.fina1 = false;
    requireValue(declaration.getLocalVariableDeclarators()).accept(this);
    declaration.setFinal(this.fina1);
  }
}

class AddLocalClassDeclarationVisitor extends AbstractJavaSyntaxVisitor {
  private readonly owner: UpdateNewExpressionVisitor;
  private readonly searchFirstLineNumberVisitor =
    new SearchFirstLineNumberVisitor();
  private lineNumber = UNKNOWN_LINE_NUMBER;

  public constructor(owner: UpdateNewExpressionVisitor) {
    super();
    this.owner = owner;
  }

  public override visitConstructorDeclaration(
    declaration: ConstructorDeclaration,
  ): void {
    const classFileDeclaration = requireValue(
      castClassFileConstructorDeclaration(declaration),
    );
    classFileDeclaration.setStatements(
      this.addLocalClassDeclarations(
        requireValue(classFileDeclaration.getStatements()),
      ),
    );
  }

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    const classFileDeclaration = requireValue(
      castClassFileMethodDeclaration(declaration),
    );
    classFileDeclaration.setStatements(
      this.addLocalClassDeclarations(
        requireValue(classFileDeclaration.getStatements()),
      ),
    );
  }

  public override visitStaticInitializerDeclaration(
    declaration: StaticInitializerDeclaration,
  ): void {
    const classFileDeclaration = requireValue(
      castClassFileStaticInitializerDeclaration(declaration),
    );
    classFileDeclaration.setStatements(
      this.addLocalClassDeclarations(
        requireValue(classFileDeclaration.getStatements()),
      ),
    );
  }

  public override visitStatements(list: Statements): void {
    const declarations = getLocalClassDeclarations(this.owner);

    if (declarations.isEmpty() || list.isEmpty()) return;

    const statementIterator = list.listIterator();
    const declarationIterator = declarations.iterator();
    let declaration = requireValue(declarationIterator.next());

    while (statementIterator.hasNext()) {
      const statement = requireValue(statementIterator.next());
      this.searchFirstLineNumberVisitor.init();
      statement.accept(this.searchFirstLineNumberVisitor);

      if (this.searchFirstLineNumberVisitor.getLineNumber() !== -1) {
        this.lineNumber = this.searchFirstLineNumberVisitor.getLineNumber();
      }

      while (declaration.getFirstLineNumber() <= this.lineNumber) {
        statementIterator.previous();
        statementIterator.add(new TypeDeclarationStatement(declaration));
        statementIterator.next();
        declarationIterator.remove();

        if (!declarationIterator.hasNext()) return;
        declaration = requireValue(declarationIterator.next());
      }
    }
  }

  private addLocalClassDeclarations(statements: BaseStatement): BaseStatement {
    const declarations = getLocalClassDeclarations(this.owner);

    if (declarations.isEmpty()) return statements;

    if (statements.isStatements()) {
      statements.accept(this);
      return statements;
    }

    let declaration = declarations.get(0);
    this.searchFirstLineNumberVisitor.init();
    statements.accept(this.searchFirstLineNumberVisitor);

    if (this.searchFirstLineNumberVisitor.getLineNumber() !== -1) {
      this.lineNumber = this.searchFirstLineNumberVisitor.getLineNumber();
    }

    if (declaration.getFirstLineNumber() <= this.lineNumber) {
      const list = new Statements();
      const iterator = declarations.iterator();
      list.add(new TypeDeclarationStatement(declaration));
      iterator.next();
      iterator.remove();

      while (iterator.hasNext()) {
        declaration = requireValue(iterator.next());
        if (declaration.getFirstLineNumber() > this.lineNumber) break;
        list.add(new TypeDeclarationStatement(declaration));
        iterator.remove();
      }

      if (statements.isList()) {
        list.addAll(statements.getList());
      } else {
        list.add(statements.getFirst());
      }

      return list;
    }

    statements.accept(this);
    return statements;
  }
}

export class InitInnerClassVisitor extends AbstractJavaSyntaxVisitor {
  public static readonly UpdateNewExpressionVisitor =
    UpdateNewExpressionVisitor;
  protected updateFieldDeclarationsAndReferencesVisitor: UpdateFieldDeclarationsAndReferencesVisitor;
  protected syntheticInnerFieldNames = new DefaultList<string | null>();
  protected outerTypeFieldName: string | null = null;

  public constructor() {
    super();
    this.updateFieldDeclarationsAndReferencesVisitor =
      new UpdateFieldDeclarationsAndReferencesVisitor(
        () => this.outerTypeFieldName,
        () => this.syntheticInnerFieldNames,
      );
  }

  public override visitAnnotationDeclaration(
    declaration: AnnotationDeclaration,
  ): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitEnumDeclaration(declaration: EnumDeclaration): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitInterfaceDeclaration(
    declaration: InterfaceDeclaration,
  ): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const bodyDeclaration = castClassFileBodyDeclaration(declaration);

    this.outerTypeFieldName = null;
    this.syntheticInnerFieldNames.clear();
    const classFileBodyDeclaration = requireValue(bodyDeclaration);
    this.safeAcceptListDeclaration(
      classFileBodyDeclaration.getMethodDeclarations(),
    );
    classFileBodyDeclaration.setOuterTypeFieldName(this.outerTypeFieldName);

    if (!this.syntheticInnerFieldNames.isEmpty()) {
      classFileBodyDeclaration.setSyntheticInnerFieldNames(
        new DefaultList(this.syntheticInnerFieldNames),
      );
    }

    if (
      this.outerTypeFieldName !== null ||
      !this.syntheticInnerFieldNames.isEmpty()
    ) {
      this.updateFieldDeclarationsAndReferencesVisitor.visitBodyDeclaration(
        classFileBodyDeclaration,
      );
    }
  }

  public override visitConstructorDeclaration(
    declaration: ConstructorDeclaration,
  ): void {
    const classFileConstructorDeclaration = requireValue(
      castClassFileConstructorDeclaration(declaration),
    );
    const classFile = requireValue(
      classFileConstructorDeclaration.getClassFile(),
    );
    const outerClassFile = classFile.getOuterClassFile();
    let removeFirstParameter = false;

    this.syntheticInnerFieldNames.clear();

    const statements = requireValue(
      classFileConstructorDeclaration.getStatements(),
    );

    if (statements.isList()) {
      const iterator = statements.iterator();

      while (iterator.hasNext()) {
        const statement = requireValue(iterator.next());

        if (statement.isExpressionStatement()) {
          const expression = requireValue(statement.getExpression());

          if (expression.isSuperConstructorInvocationExpression()) {
            break;
          }

          if (expression.isConstructorInvocationExpression()) {
            if (outerClassFile !== null && !classFile.isStatic()) {
              removeFirstParameter = true;
            }
            break;
          }

          if (expression.isBinaryOperatorExpression()) {
            const leftExpression = requireValue(expression.getLeftExpression());

            if (leftExpression.isFieldReferenceExpression()) {
              const name = requireValue(leftExpression.getName());

              if (name.startsWith("this$")) {
                this.outerTypeFieldName = name;
                removeFirstParameter = true;
              } else if (name.startsWith("val$")) {
                this.syntheticInnerFieldNames.add(name);
              }
            }
          }
        }

        iterator.remove();
      }
    }

    const parameters = classFileConstructorDeclaration.getFormalParameters();

    if (parameters !== null) {
      if (parameters.isList()) {
        const list =
          parameters.getList() as DefaultList<FormalParameter> | null;

        if (removeFirstParameter) {
          requireValue(list).remove(0);
        }

        const count = this.syntheticInnerFieldNames.size();

        if (count > 0) {
          removeTrailingRange(requireValue(list), count);
        }
      } else if (
        removeFirstParameter ||
        !this.syntheticInnerFieldNames.isEmpty()
      ) {
        classFileConstructorDeclaration.setFormalParameters(null);
      }
    }

    if (outerClassFile !== null) {
      const outerTypeName = outerClassFile.getInternalTypeName();
      const constructorClassFile = requireValue(
        classFileConstructorDeclaration.getClassFile(),
      );
      const internalTypeName = requireValue(
        constructorClassFile.getInternalTypeName(),
      );
      let min: number;

      if (internalTypeName.startsWith(`${String(outerTypeName)}$`)) {
        min = requireValue(outerTypeName).length + 1;
      } else {
        min = internalTypeName.lastIndexOf("$") + 1;
      }

      if (javaDecimalDigit.test(javaCharAt(internalTypeName, min))) {
        let index = internalTypeName.length;
        let anonymousFlag = true;

        while (--index > min) {
          if (!javaDecimalDigit.test(javaCharAt(internalTypeName, index))) {
            anonymousFlag = false;
            break;
          }
        }

        if (anonymousFlag) {
          classFileConstructorDeclaration.setFlags(
            classFileConstructorDeclaration.getFlags() |
              DeclarationFlag.ANONYMOUS,
          );
        }
      }
    }
  }

  public override visitMethodDeclaration(
    _declaration: MethodDeclaration,
  ): void {}

  public override visitStaticInitializerDeclaration(
    _declaration: StaticInitializerDeclaration,
  ): void {}
}

class UpdateFieldDeclarationsAndReferencesVisitor extends AbstractUpdateExpressionVisitor {
  protected bodyDeclaration: ClassFileBodyDeclaration | null = null;
  protected syntheticField = false;
  private readonly getOuterTypeFieldName: () => string | null;
  private readonly getSyntheticInnerFieldNames: () => DefaultList<
    string | null
  >;

  public constructor(
    getOuterTypeFieldName: () => string | null,
    getSyntheticInnerFieldNames: () => DefaultList<string | null>,
  ) {
    super();
    this.getOuterTypeFieldName = getOuterTypeFieldName;
    this.getSyntheticInnerFieldNames = getSyntheticInnerFieldNames;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.bodyDeclaration = castClassFileBodyDeclaration(declaration) ?? null;
    const bodyDeclaration = requireValue(this.bodyDeclaration);
    this.safeAcceptListDeclaration(bodyDeclaration.getFieldDeclarations());
    this.safeAcceptListDeclaration(bodyDeclaration.getMethodDeclarations());
  }

  public override visitFieldDeclaration(declaration: FieldDeclaration): void {
    this.syntheticField = false;
    const fieldDeclaration = requireValue(declaration);
    requireValue(fieldDeclaration.getFieldDeclarators()).accept(this);

    if (this.syntheticField) {
      fieldDeclaration.setFlags(
        fieldDeclaration.getFlags() | DeclarationFlag.SYNTHETIC,
      );
    }
  }

  public override visitFieldDeclarator(declarator: FieldDeclarator): void {
    const name = requireValue(requireValue(declarator).getName());

    if (
      name === this.getOuterTypeFieldName() ||
      this.getSyntheticInnerFieldNames().contains(name)
    ) {
      this.syntheticField = true;
    }
  }

  public override visitStaticInitializerDeclaration(
    _declaration: StaticInitializerDeclaration,
  ): void {}

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    this.safeAccept(requireValue(declaration).getStatements());
  }

  public override visitNewExpression(expression: NewExpression): void {
    const newExpression = requireValue(expression);

    if (newExpression.getParameters() !== null) {
      newExpression.setParameters(
        this.updateBaseExpression(newExpression.getParameters()),
      );
      requireValue(newExpression.getParameters()).accept(this);
    }

    this.safeAccept(newExpression.getBodyDeclaration());
  }

  public override visitFieldReferenceExpression(
    expression: FieldReferenceExpression,
  ): void {
    const fieldReferenceExpression = requireValue(expression);
    const name = requireValue(fieldReferenceExpression.getName());

    if (name.startsWith("this$")) {
      const internalTypeName = requireValue(
        fieldReferenceExpression.getInternalTypeName(),
      );
      const bodyDeclaration = requireValue(this.bodyDeclaration);

      if (internalTypeName === bodyDeclaration.getInternalTypeName()) {
        if (name === this.getOuterTypeFieldName()) {
          this.rewriteOuterReference(fieldReferenceExpression);
        }
      } else {
        const typeDeclaration =
          bodyDeclaration.getInnerTypeDeclaration(internalTypeName);

        if (typeDeclaration !== null && typeDeclaration.isClassDeclaration()) {
          const innerBodyDeclaration = requireValue(
            castClassFileBodyDeclaration(typeDeclaration.getBodyDeclaration()),
          );
          const outerInternalTypeName = requireValue(
            innerBodyDeclaration.getOuterBodyDeclaration(),
          ).getInternalTypeName();
          const objectType = castObjectType(fieldReferenceExpression.getType());
          const objectInternalName = requireValue(objectType).getInternalName();

          if (requireValue(outerInternalTypeName) === objectInternalName) {
            this.rewriteOuterReference(
              fieldReferenceExpression,
              requireValue(objectType),
            );
          }
        }
      }
    } else if (name.startsWith("val$")) {
      fieldReferenceExpression.setName(name.substring(4));
      fieldReferenceExpression.setExpression(null as never);
    } else {
      super.visitFieldReferenceExpression(fieldReferenceExpression);
    }
  }

  protected override updateExpression(expression: Expression): Expression {
    const currentExpression = requireValue(expression);

    if (currentExpression.isLocalVariableReferenceExpression()) {
      const name = currentExpression.getName();

      if (name !== null && name === this.getOuterTypeFieldName()) {
        const type = requireValue(currentExpression.getType());

        if (!type.isObjectType()) {
          return currentExpression;
        }

        const objectType = requireValue(castObjectType(type));
        const outerInternalTypeName = requireValue(
          requireValue(this.bodyDeclaration).getOuterBodyDeclaration(),
        ).getInternalTypeName();
        const objectInternalName = objectType.getInternalName();

        if (requireValue(outerInternalTypeName) === objectInternalName) {
          return new FieldReferenceExpression(
            objectType,
            new ObjectTypeReferenceExpression(
              currentExpression.getLineNumber(),
              objectType.createType(null),
            ),
            objectType.getInternalName(),
            "this",
            objectType.getDescriptor(),
          );
        }
      }
    }

    return currentExpression;
  }

  private rewriteOuterReference(
    expression: FieldReferenceExpression,
    knownObjectType?: ObjectType,
  ): void {
    const objectType = knownObjectType ?? castObjectType(expression.getType());
    const currentQualifier = expression.getExpression() as Expression | null;
    const sourceExpression =
      currentQualifier === null ? expression : currentQualifier;
    const lineNumber = sourceExpression.getLineNumber();
    const requiredObjectType = requireValue(objectType);

    expression.setExpression(
      new ObjectTypeReferenceExpression(
        lineNumber,
        requiredObjectType.createType(null),
      ),
    );
    expression.setName("this");
  }
}
