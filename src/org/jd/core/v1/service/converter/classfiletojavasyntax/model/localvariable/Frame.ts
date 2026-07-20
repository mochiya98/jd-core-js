/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { ExpressionVariableInitializer } from "../../../../../model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { LocalVariableDeclaration } from "../../../../../model/javasyntax/declaration/LocalVariableDeclaration.ts";
import { LocalVariableDeclarator } from "../../../../../model/javasyntax/declaration/LocalVariableDeclarator.ts";
import { LocalVariableDeclarators } from "../../../../../model/javasyntax/declaration/LocalVariableDeclarators.ts";
import type { VariableInitializer } from "../../../../../model/javasyntax/declaration/VariableInitializer.ts";
import { BinaryOperatorExpression } from "../../../../../model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../../../../model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../../../../model/javasyntax/expression/Expressions.ts";
import { NewExpression } from "../../../../../model/javasyntax/expression/NewExpression.ts";
import { NewInitializedArray } from "../../../../../model/javasyntax/expression/NewInitializedArray.ts";
import { ExpressionStatement } from "../../../../../model/javasyntax/statement/ExpressionStatement.ts";
import type { Statement } from "../../../../../model/javasyntax/statement/Statement.ts";
import { LocalVariableDeclarationStatement } from "../../../../../model/javasyntax/statement/LocalVariableDeclarationStatement.ts";
import type { Statements } from "../../../../../model/javasyntax/statement/Statements.ts";
import type { BaseType } from "../../../../../model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../../../../model/javasyntax/type/BaseTypeArgument.ts";
import { GenericType } from "../../../../../model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../../../../model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../../../../model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../../model/javasyntax/type/Type.ts";
import type { TypeArgumentVisitor } from "../../../../../model/javasyntax/type/TypeArgumentVisitor.ts";
import {
  DefaultList,
  type JavaListIterator,
} from "../../../../../util/DefaultList.ts";
import { ClassFileLocalVariableDeclarator } from "../javasyntax/declaration/ClassFileLocalVariableDeclarator.ts";
import { ClassFileLocalVariableReferenceExpression } from "../javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import { ClassFileForStatement } from "../javasyntax/statement/ClassFileForStatement.ts";
import { PrimitiveTypeUtil } from "../../util/PrimitiveTypeUtil.ts";
import type { LocalVariableMaker } from "../../util/LocalVariableMaker.ts";
import type { TypeMaker } from "../../util/TypeMaker.ts";
import { CreateLocalVariableVisitor } from "../../visitor/CreateLocalVariableVisitor.ts";
import { SearchLocalVariableVisitor } from "../../visitor/SearchLocalVariableVisitor.ts";
import { SearchUndeclaredLocalVariableVisitor } from "../../visitor/SearchUndeclaredLocalVariableVisitor.ts";
import type { AbstractLocalVariable } from "./AbstractLocalVariable.ts";
import { ObjectLocalVariable } from "./ObjectLocalVariable.ts";
import { PrimitiveLocalVariable } from "./PrimitiveLocalVariable.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function checkNonNegativeArrayIndex(index: number, length: number): void {
  if (index < 0) {
    throw javaError(
      "ArrayIndexOutOfBoundsException",
      `Index ${index} out of bounds for length ${length}`,
    );
  }
}

function requireValue<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  return value;
}

function requireBinaryOperatorExpression(
  expression: Expression,
): BinaryOperatorExpression {
  if (!(expression instanceof BinaryOperatorExpression)) {
    throw javaError("ClassCastException");
  }

  return expression;
}

function requireClassFileLocalVariableReferenceExpression(
  expression: Expression,
): ClassFileLocalVariableReferenceExpression {
  if (!(expression instanceof ClassFileLocalVariableReferenceExpression)) {
    throw javaError("ClassCastException");
  }

  return expression;
}

function requireNewInitializedArray(expression: Expression): NewInitializedArray {
  if (!(expression instanceof NewInitializedArray)) {
    throw javaError("ClassCastException");
  }

  return expression;
}

function requireObjectType(type: Type): ObjectType {
  if (!(type instanceof ObjectType)) {
    throw javaError("ClassCastException");
  }

  return type;
}

function requirePrimitiveLocalVariable(
  localVariable: AbstractLocalVariable,
): PrimitiveLocalVariable {
  if (!(localVariable instanceof PrimitiveLocalVariable)) {
    throw javaError("ClassCastException");
  }

  return localVariable;
}

function requireObjectLocalVariable(
  localVariable: AbstractLocalVariable,
): ObjectLocalVariable {
  if (!(localVariable instanceof ObjectLocalVariable)) {
    throw javaError("ClassCastException");
  }

  return localVariable;
}

function requireExpressionStatement(statement: Statement): ExpressionStatement {
  if (!(statement instanceof ExpressionStatement)) {
    throw javaError("ClassCastException");
  }

  return statement;
}

interface TypeMultiplicity {
  readonly type: Type;
  multiple: boolean;
}

function javaObjectEquals(left: object, right: unknown): boolean {
  const equals = (left as { equals?: (value: unknown) => boolean }).equals;
  return typeof equals === "function" ? equals.call(left, right) : left === right;
}

function findTypeMultiplicity(
  types: readonly TypeMultiplicity[],
  type: Type,
): TypeMultiplicity | undefined {
  for (const entry of types) {
    if (javaObjectEquals(type, entry.type)) {
      return entry;
    }
  }

  return undefined;
}

function javaCaseCodeUnit(value: string, upperCase: boolean): string {
  const firstCodeUnit = value.charAt(0);
  const converted = upperCase
    ? firstCodeUnit.toUpperCase()
    : firstCodeUnit.toLowerCase();

  if (converted.length === 1) {
    return converted;
  }

  return !upperCase && firstCodeUnit === "İ" ? "i" : firstCodeUnit;
}

const CAPITALIZED_JAVA_LANGUAGE_KEYWORDS = new Set([
  "Abstract",
  "Continue",
  "For",
  "New",
  "Switch",
  "Assert",
  "Default",
  "Goto",
  "Package",
  "Synchronized",
  "Boolean",
  "Do",
  "If",
  "Private",
  "This",
  "Break",
  "Double",
  "Implements",
  "Protected",
  "Throw",
  "Byte",
  "Else",
  "Import",
  "Public",
  "Throws",
  "Case",
  "Enum",
  "Instanceof",
  "Return",
  "Transient",
  "Catch",
  "Extends",
  "Int",
  "Short",
  "Try",
  "Char",
  "Final",
  "Interface",
  "Static",
  "Void",
  "Class",
  "Finally",
  "Long",
  "Strictfp",
  "Volatile",
  "Const",
  "Float",
  "Native",
  "Super",
  "While",
]);

class GenerateLocalVariableNameVisitor
  implements
    TypeArgumentVisitor<
      BaseTypeArgument,
      BaseTypeArgument,
      BaseTypeArgument,
      BaseTypeArgument,
      BaseTypeArgument,
      PrimitiveType,
      ObjectType,
      InnerObjectType,
      GenericType
    >
{
  private static readonly INTEGER_NAMES = ["i", "j", "k", "m", "n"];

  private buffer = "";
  private name = "";

  private readonly blackListNames: Set<string>;
  private readonly types: readonly TypeMultiplicity[];

  public constructor(
    blackListNames: Set<string>,
    types: readonly TypeMultiplicity[],
  ) {
    this.blackListNames = blackListNames;
    this.types = types;
  }

  public getName(): string {
    return this.name;
  }

  public visitPrimitiveType(type: PrimitiveType): void {
    this.buffer = "";

    switch (type.getJavaPrimitiveFlags()) {
      case PrimitiveType.FLAG_BYTE:
        this.buffer = "b";
        break;
      case PrimitiveType.FLAG_CHAR:
        this.buffer = "c";
        break;
      case PrimitiveType.FLAG_DOUBLE:
        this.buffer = "d";
        break;
      case PrimitiveType.FLAG_FLOAT:
        this.buffer = "f";
        break;
      case PrimitiveType.FLAG_INT:
        for (const integerName of GenerateLocalVariableNameVisitor.INTEGER_NAMES) {
          if (!this.blackListNames.has(integerName)) {
            this.name = integerName;
            this.blackListNames.add(integerName);
            return;
          }
        }
        this.buffer = "i";
        break;
      case PrimitiveType.FLAG_LONG:
        this.buffer = "l";
        break;
      case PrimitiveType.FLAG_SHORT:
        this.buffer = "s";
        break;
      case PrimitiveType.FLAG_BOOLEAN:
        this.buffer = "bool";
        break;
    }

    this.generate(type);
  }

  public visitObjectType(type: ObjectType): void {
    this.visitNamedType(type, type.getName());
  }

  public visitInnerObjectType(type: InnerObjectType): void {
    this.visitNamedType(type, type.getName());
  }

  public visitGenericType(type: GenericType): void {
    this.visitNamedType(type, type.getName());
  }

  private visitNamedType(type: Type, value: string): void {
    this.buffer = "";

    if (type.getDimension() === 0) {
      if (value === "Class") {
        this.buffer = "clazz";
      } else if (value === "String") {
        this.buffer = "str";
      } else if (value === "Boolean") {
        this.buffer = "bool";
      } else {
        this.uncapitalize(value);

        if (CAPITALIZED_JAVA_LANGUAGE_KEYWORDS.has(value)) {
          this.buffer += "_";
        }
      }
    } else {
      this.buffer = "arrayOf";
      this.capitalize(value);
    }

    this.generate(type);
  }

  private capitalize(value: string | null): void {
    if (value !== null && value.length > 0) {
      this.buffer += javaCaseCodeUnit(value, true);

      if (value.length > 1) {
        this.buffer += value.slice(1);
      }
    }
  }

  private uncapitalize(value: string | null): void {
    if (value !== null && value.length > 0) {
      this.buffer += javaCaseCodeUnit(value, false);

      if (value.length > 1) {
        this.buffer += value.slice(1);
      }
    }
  }

  private generate(type: Type): void {
    const baseLength = this.buffer.length;
    let counter = 1;
    const multiplicity = findTypeMultiplicity(this.types, type);

    if (multiplicity === undefined) {
      throw javaError("NullPointerException");
    }

    if (multiplicity.multiple) {
      this.buffer += String(counter++);
    }

    this.name = this.buffer;

    while (this.blackListNames.has(this.name)) {
      this.buffer = this.buffer.slice(0, baseLength);
      this.buffer += String(counter++);
      this.name = this.buffer;
    }

    this.blackListNames.add(this.name);
  }

  public visitTypeArguments(_type: BaseTypeArgument): void {}
  public visitDiamondTypeArgument(_type: BaseTypeArgument): void {}
  public visitWildcardExtendsTypeArgument(_type: BaseTypeArgument): void {}
  public visitWildcardSuperTypeArgument(_type: BaseTypeArgument): void {}
  public visitWildcardTypeArgument(_type: BaseTypeArgument): void {}
}

class AbstractLocalVariableComparator {
  public compare(
    left: AbstractLocalVariable,
    right: AbstractLocalVariable,
  ): number {
    return (left.getIndex() - right.getIndex()) | 0;
  }

  public equals(_value: unknown): boolean {
    return false;
  }
}

export class Frame {
  protected static readonly ABSTRACT_LOCAL_VARIABLE_COMPARATOR =
    new AbstractLocalVariableComparator();
  protected static readonly CAPITALIZED_JAVA_LANGUAGE_KEYWORDS =
    CAPITALIZED_JAVA_LANGUAGE_KEYWORDS;

  protected localVariableArray: Array<AbstractLocalVariable | null> =
    new Array<AbstractLocalVariable | null>(10).fill(null);
  protected newExpressions: Map<NewExpression, AbstractLocalVariable> | null = null;
  protected children: DefaultList<Frame> | null = null;
  protected parent: Frame | null;
  protected statements: Statements | null;
  protected exceptionLocalVariable: AbstractLocalVariable | null = null;

  public constructor(parent: Frame | null, statements: Statements | null) {
    this.parent = parent;
    this.statements = statements;
  }

  public addLocalVariable(localVariable: AbstractLocalVariable): void {
    const index = localVariable.getIndex();
    checkNonNegativeArrayIndex(index, this.localVariableArray.length);

    if (index >= this.localVariableArray.length) {
      const newLength = Math.imul(index, 2);

      if (newLength < 0) {
        throw javaError("NegativeArraySizeException", String(newLength));
      }

      const previous = this.localVariableArray;
      this.localVariableArray =
        new Array<AbstractLocalVariable | null>(newLength).fill(null);

      for (let slot = 0; slot < previous.length; slot++) {
        this.localVariableArray[slot] = previous[slot] as
          | AbstractLocalVariable
          | null;
      }
    }

    const next = this.localVariableArray[index] as AbstractLocalVariable | null;

    if (next !== localVariable) {
      this.localVariableArray[index] = localVariable;
      localVariable.setNext(next);
      localVariable.setFrame(this);
    }
  }

  public getLocalVariable(index: number): AbstractLocalVariable | null {
    const javaIndex = index | 0;
    checkNonNegativeArrayIndex(javaIndex, this.localVariableArray.length);

    if (javaIndex < this.localVariableArray.length) {
      const localVariable = this.localVariableArray[javaIndex] as
        | AbstractLocalVariable
        | null;

      if (localVariable !== null) {
        return localVariable;
      }
    }

    if (this.parent === null) {
      throw javaError("NullPointerException");
    }

    return this.parent.getLocalVariable(javaIndex);
  }

  public getParent(): Frame | null {
    return this.parent;
  }

  public setExceptionLocalVariable(
    exceptionLocalVariable: AbstractLocalVariable,
  ): void {
    this.exceptionLocalVariable = exceptionLocalVariable;
  }

  public mergeLocalVariable(
    typeBounds: Map<string, BaseType>,
    localVariableMaker: LocalVariableMaker,
    localVariable: AbstractLocalVariable,
  ): void {
    const index = localVariable.getIndex();
    checkNonNegativeArrayIndex(index, this.localVariableArray.length);

    let localVariableToMerge =
      index < this.localVariableArray.length
        ? (this.localVariableArray[index] as AbstractLocalVariable | null)
        : null;

    if (localVariableToMerge !== null) {
      if (
        !localVariable.isAssignableFrom(typeBounds, localVariableToMerge) &&
        !localVariableToMerge.isAssignableFrom(typeBounds, localVariable)
      ) {
        localVariableToMerge = null;
      } else {
        const name = localVariable.getName();
        const nameToMerge = localVariableToMerge.getName();

        if (
          name !== null &&
          nameToMerge !== null &&
          name !== nameToMerge
        ) {
          localVariableToMerge = null;
        }
      }
    }

    if (localVariableToMerge === null) {
      if (this.children !== null) {
        for (const child of this.children) {
          child.mergeLocalVariable(
            typeBounds,
            localVariableMaker,
            localVariable,
          );
        }
      }
      return;
    }

    if (localVariable === localVariableToMerge) {
      return;
    }

    for (const reference of localVariableToMerge.getReferences()) {
      reference.setLocalVariable(localVariable);
    }

    localVariable
      .getReferences()
      .addAll(localVariableToMerge.getReferences());
    localVariable.setFromOffset(localVariableToMerge.getFromOffset());

    const type = localVariable.getType();
    const typeToMerge = localVariableToMerge.getType();

    if (
      localVariable.isAssignableFrom(typeBounds, localVariableToMerge) ||
      localVariableMaker.isCompatible(localVariable, typeToMerge)
    ) {
      if (type.isPrimitiveType()) {
        const primitiveLocalVariable =
          requirePrimitiveLocalVariable(localVariable);
        const primitiveToMerge =
          requirePrimitiveLocalVariable(localVariableToMerge);
        let commonType = PrimitiveTypeUtil.getCommonPrimitiveType(
          primitiveLocalVariable.getType(),
          primitiveToMerge.getType(),
        );

        if (commonType === null) {
          commonType = PrimitiveType.TYPE_INT;
        }

        primitiveLocalVariable.setType(
          commonType.createType(type.getDimension()) as PrimitiveType,
        );
      }
    } else if (type.isPrimitiveType()) {
      const primitiveLocalVariable =
        requirePrimitiveLocalVariable(localVariable);

      if (
        localVariableToMerge.isAssignableFrom(typeBounds, localVariable) ||
        localVariableMaker.isCompatible(localVariableToMerge, type)
      ) {
        primitiveLocalVariable.setType(typeToMerge as PrimitiveType);
      } else {
        primitiveLocalVariable.setType(PrimitiveType.TYPE_INT);
      }
    } else if (type.isObjectType()) {
      const objectLocalVariable = requireObjectLocalVariable(localVariable);

      if (
        localVariableToMerge.isAssignableFrom(typeBounds, localVariable) ||
        localVariableMaker.isCompatible(localVariableToMerge, type)
      ) {
        objectLocalVariable.setType(typeBounds, typeToMerge);
      } else {
        const dimension = Math.max(
          localVariable.getDimension(),
          localVariableToMerge.getDimension(),
        );
        objectLocalVariable.setType(
          typeBounds,
          ObjectType.TYPE_OBJECT.createType(dimension),
        );
      }
    }

    this.localVariableArray[index] = localVariableToMerge.getNext();
  }

  public removeLocalVariable(localVariable: AbstractLocalVariable): void {
    const index = localVariable.getIndex();
    checkNonNegativeArrayIndex(index, this.localVariableArray.length);

    const localVariableToRemove =
      index < this.localVariableArray.length &&
      this.localVariableArray[index] === localVariable
        ? localVariable
        : null;

    if (localVariableToRemove === null) {
      if (this.children !== null) {
        for (const child of this.children) {
          child.removeLocalVariable(localVariable);
        }
      }
      return;
    }

    this.localVariableArray[index] = localVariableToRemove.getNext();
    localVariableToRemove.setNext(null);
  }

  public close(): void {
    if (this.newExpressions === null) {
      return;
    }

    for (const [expression, localVariable] of this.newExpressions) {
      const expressionType = expression.getObjectType();
      const localVariableType = requireObjectType(localVariable.getType());

      if (
        expressionType.getTypeArguments() === null &&
        localVariableType.getTypeArguments() !== null
      ) {
        expression.setObjectType(
          expressionType.createType(localVariableType.getTypeArguments()),
        );
      }
    }
  }

  public addChild(child: Frame): void {
    if (this.children === null) {
      this.children = new DefaultList<Frame>();
    }

    this.children.add(child);
  }

  public createNames(parentNames: Set<string>): void {
    if (parentNames === null || parentNames === undefined) {
      throw javaError("NullPointerException");
    }

    const names = new Set(parentNames);
    const types: TypeMultiplicity[] = [];
    const length = this.localVariableArray.length;

    for (let index = 0; index < length; index++) {
      let localVariable = this.localVariableArray[index] as
        | AbstractLocalVariable
        | null;

      while (localVariable !== null) {
        const type = localVariable.getType();
        const multiplicity = findTypeMultiplicity(types, type);

        if (multiplicity === undefined) {
          types.push({ type, multiple: false });
        } else {
          multiplicity.multiple = true;
        }

        const name = localVariable.getName();

        if (name !== null) {
          if (names.has(name)) {
            localVariable.setName(null);
          } else {
            names.add(name);
          }
        }

        localVariable = localVariable.getNext();
      }
    }

    if (this.exceptionLocalVariable !== null) {
      const type = this.exceptionLocalVariable.getType();
      const multiplicity = findTypeMultiplicity(types, type);

      if (multiplicity === undefined) {
        types.push({ type, multiple: false });
      } else {
        multiplicity.multiple = true;
      }
    }

    if (types.length > 0) {
      const visitor = new GenerateLocalVariableNameVisitor(names, types);

      for (let index = 0; index < length; index++) {
        let localVariable = this.localVariableArray[index] as
          | AbstractLocalVariable
          | null;

        while (localVariable !== null) {
          if (localVariable.getName() === null) {
            localVariable.getType().acceptTypeArgumentVisitor(visitor);
            localVariable.setName(visitor.getName());
          }

          localVariable = localVariable.getNext();
        }
      }

      if (this.exceptionLocalVariable !== null) {
        this.exceptionLocalVariable
          .getType()
          .acceptTypeArgumentVisitor(visitor);
        this.exceptionLocalVariable.setName(visitor.getName());
      }
    }

    if (this.children !== null) {
      for (const child of this.children) {
        child.createNames(names);
      }
    }
  }

  public updateLocalVariableInForStatements(typeMaker: TypeMaker): void {
    if (this.children !== null) {
      for (const child of this.children) {
        child.updateLocalVariableInForStatements(typeMaker);
      }
    }

    const statements = requireValue(this.statements);
    const searchLocalVariableVisitor = new SearchLocalVariableVisitor();
    const undeclaredInExpressionStatements = new Set<AbstractLocalVariable>();

    for (const statement of statements) {
      if (statement.isForStatement()) {
        if (statement.getInit() === null) {
          const condition = statement.getCondition();

          if (condition !== null) {
            searchLocalVariableVisitor.init();
            condition.accept(searchLocalVariableVisitor);
            for (const localVariable of searchLocalVariableVisitor.getVariables()) {
              undeclaredInExpressionStatements.add(localVariable);
            }
          }

          const update = statement.getUpdate();

          if (update !== null) {
            searchLocalVariableVisitor.init();
            update.accept(searchLocalVariableVisitor);
            for (const localVariable of searchLocalVariableVisitor.getVariables()) {
              undeclaredInExpressionStatements.add(localVariable);
            }
          }

          const nestedStatements = statement.getStatements();

          if (nestedStatements !== null) {
            searchLocalVariableVisitor.init();
            nestedStatements.accept(searchLocalVariableVisitor);
            for (const localVariable of searchLocalVariableVisitor.getVariables()) {
              undeclaredInExpressionStatements.add(localVariable);
            }
          }
        }
      } else {
        searchLocalVariableVisitor.init();
        statement.accept(searchLocalVariableVisitor);
        for (const localVariable of searchLocalVariableVisitor.getVariables()) {
          undeclaredInExpressionStatements.add(localVariable);
        }
      }
    }

    const searchUndeclaredLocalVariableVisitor =
      new SearchUndeclaredLocalVariableVisitor();
    const undeclaredInForStatements = new Map<
      AbstractLocalVariable,
      ClassFileForStatement[]
    >();

    for (const statement of statements) {
      if (!statement.isForStatement()) {
        continue;
      }
      if (!(statement instanceof ClassFileForStatement)) {
        throw javaError("ClassCastException");
      }

      const init = statement.getInit();

      if (init === null) {
        continue;
      }

      searchUndeclaredLocalVariableVisitor.init();
      init.accept(searchUndeclaredLocalVariableVisitor);
      const variables = searchUndeclaredLocalVariableVisitor.getVariables();

      for (const localVariable of undeclaredInExpressionStatements) {
        variables.delete(localVariable);
      }

      for (const localVariable of variables) {
        let forStatements = undeclaredInForStatements.get(localVariable);

        if (forStatements === undefined) {
          forStatements = [];
          undeclaredInForStatements.set(localVariable, forStatements);
        }

        forStatements.push(statement);
      }
    }

    if (undeclaredInForStatements.size === 0) {
      return;
    }

    const createLocalVariableVisitor = new CreateLocalVariableVisitor(typeMaker);

    for (const [localVariable, forStatements] of undeclaredInForStatements) {
      const firstForStatement = requireValue(forStatements[0]);

      for (let index = 1; index < forStatements.length; index++) {
        this.createNewLocalVariable(
          createLocalVariableVisitor,
          requireValue(forStatements[index]),
          localVariable,
        );
      }

      if (localVariable.getFrame() === this) {
        localVariable.setFromOffset(firstForStatement.getFromOffset());
        localVariable.setToOffset(firstForStatement.getToOffset(), true);
      } else {
        this.createNewLocalVariable(
          createLocalVariableVisitor,
          firstForStatement,
          localVariable,
        );

        if (localVariable.getReferences().isEmpty()) {
          requireValue(localVariable.getFrame()).removeLocalVariableForRangeSplit(
            localVariable,
          );
        }
      }
    }
  }

  protected createNewLocalVariable(
    createLocalVariableVisitor: CreateLocalVariableVisitor,
    forStatement: ClassFileForStatement,
    localVariable: AbstractLocalVariable,
  ): void {
    const fromOffset = forStatement.getFromOffset();
    const toOffset = forStatement.getToOffset();

    createLocalVariableVisitor.init(localVariable.getIndex(), fromOffset);
    localVariable.accept(createLocalVariableVisitor);
    const newLocalVariable = requireValue(
      createLocalVariableVisitor.getLocalVariable(),
    );

    newLocalVariable.setToOffset(toOffset, true);
    this.addLocalVariable(newLocalVariable);

    const iterator = localVariable.getReferences().iterator();

    while (iterator.hasNext()) {
      const reference = iterator.next();

      if (!(reference instanceof ClassFileLocalVariableReferenceExpression)) {
        throw javaError("ClassCastException");
      }

      const offset = reference.getOffset();

      if (fromOffset <= offset && offset <= toOffset) {
        reference.setLocalVariable(newLocalVariable);
        newLocalVariable.addReference(reference);
        iterator.remove();
      }
    }
  }

  protected removeLocalVariableForRangeSplit(
    localVariable: AbstractLocalVariable,
  ): void {
    const index = localVariable.getIndex();

    if (
      index < this.localVariableArray.length &&
      this.localVariableArray[index] === localVariable
    ) {
      this.localVariableArray[index] = localVariable.getNext();
      localVariable.setNext(null);
      return;
    }

    if (this.children !== null) {
      for (const child of this.children) {
        child.removeLocalVariableForRangeSplit(localVariable);
      }
    }
  }

  public createDeclarations(containsLineNumber: boolean): void {
    this.createInlineDeclarations();
    this.createStartBlockDeclarations();

    if (containsLineNumber) {
      this.mergeDeclarations();
    }

    if (this.children !== null) {
      for (const child of this.children) {
        child.createDeclarations(containsLineNumber);
      }
    }
  }

  protected createStartBlockDeclarations(): void {
    let addIndex = -1;
    let index = this.localVariableArray.length;

    while (index-- > 0) {
      let localVariable = this.localVariableArray[index] as
        | AbstractLocalVariable
        | null;

      while (localVariable !== null) {
        if (!localVariable.isDeclared()) {
          if (addIndex === -1) {
            addIndex = this.getAddIndex();
          }

          requireValue(this.statements).add(
            addIndex,
            new LocalVariableDeclarationStatement(
              localVariable.getType(),
              new ClassFileLocalVariableDeclarator(localVariable),
            ),
          );
          localVariable.setDeclared(true);
        }

        localVariable = localVariable.getNext();
      }
    }
  }

  protected getAddIndex(): number {
    let addIndex = 0;
    const parent = requireValue(this.parent);

    if (parent.parent === null) {
      const statements = requireValue(this.statements);
      const length = statements.size();

      while (addIndex < length) {
        const statement = statements.get(addIndex++);

        if (statement.isExpressionStatement()) {
          const expression = requireValue(statement.getExpression());

          if (
            expression.isSuperConstructorInvocationExpression() ||
            expression.isConstructorInvocationExpression()
          ) {
            break;
          }
        }
      }

      if (addIndex >= length) {
        addIndex = 0;
      }
    }

    return addIndex;
  }

  protected mergeDeclarations(): void {
    const statements = requireValue(this.statements);
    const size = statements.size();

    if (size <= 1) {
      return;
    }

    const declarations =
      new DefaultList<LocalVariableDeclarationStatement>();
    const iterator = statements.listIterator();

    while (iterator.hasNext()) {
      let previous: Statement;

      do {
        previous = iterator.next();
      } while (
        !previous.isLocalVariableDeclarationStatement() &&
        iterator.hasNext()
      );

      if (!previous.isLocalVariableDeclarationStatement()) {
        continue;
      }

      if (!(previous instanceof LocalVariableDeclarationStatement)) {
        throw javaError("ClassCastException");
      }

      const firstDeclaration = previous;
      let firstType = requireValue(firstDeclaration.getType());
      let baseType = firstType.createType(0);
      let minDimension = firstType.getDimension();
      let maxDimension = minDimension;
      let previousLineNumber = requireValue(
        firstDeclaration.getLocalVariableDeclarators(),
      ).getLineNumber();

      declarations.clear();
      declarations.add(firstDeclaration);

      while (iterator.hasNext()) {
        const statement = iterator.next();

        if (!statement.isLocalVariableDeclarationStatement()) {
          iterator.previous();
          break;
        }

        if (!(statement instanceof LocalVariableDeclarationStatement)) {
          throw javaError("ClassCastException");
        }

        const declaration = statement;
        const lineNumber = requireValue(
          declaration.getLocalVariableDeclarators(),
        ).getLineNumber();

        if (previousLineNumber !== lineNumber) {
          iterator.previous();
          break;
        }

        previousLineNumber = lineNumber;
        let secondType = requireValue(declaration.getType());

        if (firstType.isPrimitiveType() && secondType.isPrimitiveType()) {
          const commonType = PrimitiveTypeUtil.getCommonPrimitiveType(
            firstType as PrimitiveType,
            secondType as PrimitiveType,
          );

          if (commonType === null) {
            iterator.previous();
            break;
          }

          baseType = commonType;
          firstType = commonType.createType(firstType.getDimension());
          secondType = commonType.createType(secondType.getDimension());
        } else if (
          !javaObjectEquals(firstType, secondType) &&
          !javaObjectEquals(baseType, secondType.createType(0))
        ) {
          iterator.previous();
          break;
        }

        const dimension = secondType.getDimension();
        minDimension = Math.min(minDimension, dimension);
        maxDimension = Math.max(maxDimension, dimension);
        declarations.add(declaration);
      }

      let declarationSize = declarations.size();

      if (declarationSize > 1) {
        while (--declarationSize > 0) {
          iterator.previous();
          iterator.remove();
        }

        iterator.previous();

        if (minDimension === maxDimension) {
          iterator.set(
            new LocalVariableDeclarationStatement(
              firstType,
              this.createDeclarators2(declarations, false),
            ),
          );
        } else {
          iterator.set(
            new LocalVariableDeclarationStatement(
              baseType,
              this.createDeclarators2(declarations, true),
            ),
          );
        }

        iterator.next();
      }
    }
  }

  protected createDeclarators2(
    declarations: DefaultList<LocalVariableDeclarationStatement>,
    setDimension: boolean,
  ): LocalVariableDeclarators {
    const declarators = new LocalVariableDeclarators(declarations.size());

    for (const declaration of declarations) {
      const value = requireValue(declaration.getLocalVariableDeclarators());

      if (!(value instanceof LocalVariableDeclarator)) {
        throw javaError("ClassCastException");
      }

      if (setDimension) {
        value.setDimension(requireValue(declaration.getType()).getDimension());
      }

      declarators.add(value);
    }

    return declarators;
  }

  protected createInlineDeclarations(): void;
  protected createInlineDeclarations(
    undeclaredLocalVariables: Set<AbstractLocalVariable>,
    undeclaredLocalVariablesInStatement: Set<AbstractLocalVariable>,
    iterator: JavaListIterator<Statement>,
    statement: ExpressionStatement,
  ): void;
  protected createInlineDeclarations(
    undeclaredLocalVariables: Set<AbstractLocalVariable>,
    undeclaredLocalVariablesInStatement: Set<AbstractLocalVariable>,
    forStatement: ClassFileForStatement,
  ): void;
  protected createInlineDeclarations(
    undeclaredLocalVariables?: Set<AbstractLocalVariable>,
    undeclaredLocalVariablesInStatement?: Set<AbstractLocalVariable>,
    iteratorOrForStatement?: JavaListIterator<Statement> | ClassFileForStatement,
    expressionStatement?: ExpressionStatement,
  ): void {
    if (arguments.length === 3) {
      const currentUndeclaredLocalVariables = requireValue(
        undeclaredLocalVariables,
      );
      const currentUndeclaredLocalVariablesInStatement = requireValue(
        undeclaredLocalVariablesInStatement,
      );
      const forStatement = requireValue(iteratorOrForStatement);

      if (!(forStatement instanceof ClassFileForStatement)) {
        throw javaError("ClassCastException");
      }

      const init = forStatement.getInit();

      if (init !== null) {
        const expressions = new Expressions();
        const toOffset = forStatement.getToOffset();

        if (init.isList()) {
          for (const expression of init) {
            this.splitMultiAssignment(
              toOffset,
              currentUndeclaredLocalVariablesInStatement,
              expressions,
              expression,
            );

            if (expressions.isEmpty()) {
              expressions.add(expression);
            }
          }
        } else {
          const first = init.getFirst();
          this.splitMultiAssignment(
            toOffset,
            currentUndeclaredLocalVariablesInStatement,
            expressions,
            first,
          );

          if (expressions.isEmpty()) {
            expressions.add(first);
          }
        }

        if (expressions.size() === 1) {
          this.updateForStatement(
            currentUndeclaredLocalVariables,
            currentUndeclaredLocalVariablesInStatement,
            forStatement,
            expressions.getFirst(),
          );
        } else {
          this.updateForStatement(
            currentUndeclaredLocalVariables,
            currentUndeclaredLocalVariablesInStatement,
            forStatement,
            expressions,
          );
        }
      }

      return;
    }

    if (arguments.length !== 0) {
      const currentUndeclaredLocalVariables = requireValue(
        undeclaredLocalVariables,
      );
      const currentUndeclaredLocalVariablesInStatement = requireValue(
        undeclaredLocalVariablesInStatement,
      );
      const currentIterator = requireValue(iteratorOrForStatement);

      if (!("remove" in currentIterator)) {
        throw javaError("ClassCastException");
      }

      const currentStatement = requireValue(expressionStatement);
      const expression = currentStatement.getExpression();

      if (!expression.isBinaryOperatorExpression()) {
        return;
      }

      const assignment = requireBinaryOperatorExpression(expression);

      if (requireValue(assignment.getOperator()) !== "=") {
        return;
      }

      const expressions = new Expressions();
      this.splitMultiAssignment(
        0x7fff_ffff,
        currentUndeclaredLocalVariablesInStatement,
        expressions,
        assignment,
      );
      currentIterator.remove();

      for (const splitExpression of expressions) {
        currentIterator.add(
          this.newDeclarationStatement(
            currentUndeclaredLocalVariables,
            currentUndeclaredLocalVariablesInStatement,
            splitExpression,
          ),
        );
      }

      if (expressions.isEmpty()) {
        currentIterator.add(currentStatement);
      }

      return;
    }

    const frameVariables = this.createMapForInlineDeclarations();

    if (frameVariables.size === 0) {
      return;
    }

    const visitor = new SearchUndeclaredLocalVariableVisitor();

    for (const [frame, undeclaredLocalVariables] of frameVariables) {
      const statements = requireValue(frame.statements);
      const iterator = statements.listIterator();

      while (iterator.hasNext()) {
        const statement = iterator.next();
        visitor.init();
        statement.accept(visitor);

        const undeclaredLocalVariablesInStatement = visitor.getVariables();

        for (const localVariable of undeclaredLocalVariablesInStatement) {
          if (!undeclaredLocalVariables.has(localVariable)) {
            undeclaredLocalVariablesInStatement.delete(localVariable);
          }
        }

        if (undeclaredLocalVariablesInStatement.size > 0) {
          const indexBeforeInsertions = iterator.nextIndex();

          if (statement.isExpressionStatement()) {
            this.createInlineDeclarations(
              undeclaredLocalVariables,
              undeclaredLocalVariablesInStatement,
              iterator,
              requireExpressionStatement(statement),
            );
          } else if (statement.isForStatement()) {
            if (!(statement instanceof ClassFileForStatement)) {
              throw javaError("ClassCastException");
            }

            this.createInlineDeclarations(
              undeclaredLocalVariables,
              undeclaredLocalVariablesInStatement,
              statement,
            );
          }

          if (undeclaredLocalVariablesInStatement.size > 0) {
            const indexAfterStatement =
              iterator.nextIndex() + undeclaredLocalVariablesInStatement.size;

            while (iterator.nextIndex() >= indexBeforeInsertions) {
              iterator.previous();
            }

            const sorted = Array.from(undeclaredLocalVariablesInStatement);
            sorted.sort((left, right) =>
              Frame.ABSTRACT_LOCAL_VARIABLE_COMPARATOR.compare(left, right),
            );

            for (const localVariable of sorted) {
              iterator.add(
                new LocalVariableDeclarationStatement(
                  localVariable.getType(),
                  new ClassFileLocalVariableDeclarator(localVariable),
                ),
              );
              localVariable.setDeclared(true);
              undeclaredLocalVariables.delete(localVariable);
            }

            while (iterator.nextIndex() < indexAfterStatement) {
              iterator.next();
            }
          }
        }

        if (undeclaredLocalVariables.size === 0) {
          break;
        }
      }
    }
  }

  protected createMapForInlineDeclarations(): Map<
    Frame,
    Set<AbstractLocalVariable>
  > {
    const frameVariables = new Map<Frame, Set<AbstractLocalVariable>>();
    let index = this.localVariableArray.length;

    while (index-- > 0) {
      let localVariable = this.localVariableArray[index] as
        | AbstractLocalVariable
        | null;

      while (localVariable !== null) {
        if (localVariable.getFrame() === this && !localVariable.isDeclared()) {
          let variablesToDeclare = frameVariables.get(this);

          if (variablesToDeclare === undefined) {
            variablesToDeclare = new Set<AbstractLocalVariable>();
            frameVariables.set(this, variablesToDeclare);
          }

          variablesToDeclare.add(localVariable);
        }

        localVariable = localVariable.getNext();
      }
    }

    return frameVariables;
  }

  protected splitMultiAssignment(
    toOffset: number,
    undeclaredLocalVariablesInStatement: Set<AbstractLocalVariable>,
    expressions: DefaultList<Expression>,
    expression: Expression,
  ): Expression {
    if (
      expression.isBinaryOperatorExpression() &&
      requireValue(expression.getOperator()) === "="
    ) {
      const assignment = requireBinaryOperatorExpression(expression);
      const originalRightExpression = assignment.getRightExpression();
      const rightExpression = this.splitMultiAssignment(
        toOffset | 0,
        undeclaredLocalVariablesInStatement,
        expressions,
        originalRightExpression,
      );

      const leftExpression = assignment.getLeftExpression();

      if (leftExpression.isLocalVariableReferenceExpression()) {
        const reference =
          requireClassFileLocalVariableReferenceExpression(leftExpression);
        const localVariable = requireValue(reference.getLocalVariable());

        if (
          undeclaredLocalVariablesInStatement.has(localVariable) &&
          localVariable.getToOffset() <= (toOffset | 0)
        ) {
          if (rightExpression === originalRightExpression) {
            expressions.add(assignment);
          } else {
            expressions.add(
              new BinaryOperatorExpression(
                assignment.getLineNumber(),
                assignment.getType(),
                reference,
                "=",
                rightExpression,
                assignment.getPriority(),
              ),
            );
          }

          return reference;
        }
      }
    }

    return expression;
  }

  protected updateForStatement(
    undeclaredLocalVariables: Set<AbstractLocalVariable>,
    undeclaredLocalVariablesInStatement: Set<AbstractLocalVariable>,
    forStatement: ClassFileForStatement,
    init: Expression,
  ): void;
  protected updateForStatement(
    undeclaredLocalVariables: Set<AbstractLocalVariable>,
    undeclaredLocalVariablesInStatement: Set<AbstractLocalVariable>,
    forStatement: ClassFileForStatement,
    init: Expressions,
  ): void;
  protected updateForStatement(
    undeclaredLocalVariables: Set<AbstractLocalVariable>,
    undeclaredLocalVariablesInStatement: Set<AbstractLocalVariable>,
    forStatement: ClassFileForStatement,
    init: Expression | Expressions,
  ): void {
    if (init instanceof Expressions) {
      const assignments = new DefaultList<Expression>();
      const localVariables = new DefaultList<AbstractLocalVariable>();
      let baseType: Type | null = null;
      let declarationType: Type | null = null;
      let minDimension = 0;
      let maxDimension = 0;

      for (const expression of init) {
        if (!expression.isBinaryOperatorExpression()) {
          return;
        }

        const assignment = requireBinaryOperatorExpression(expression);
        const leftExpression = assignment.getLeftExpression();

        if (!leftExpression.isLocalVariableReferenceExpression()) {
          return;
        }

        const reference = requireClassFileLocalVariableReferenceExpression(
          leftExpression,
        );
        const localVariable = requireValue(reference.getLocalVariable());

        if (
          localVariable.isDeclared() ||
          localVariable.getToOffset() > forStatement.getToOffset()
        ) {
          return;
        }

        if (declarationType === null) {
          declarationType = localVariable.getType();
          baseType = declarationType.createType(0);
          minDimension = declarationType.getDimension();
          maxDimension = minDimension;
        } else {
          let currentType = localVariable.getType();

          if (
            declarationType.isPrimitiveType() &&
            currentType.isPrimitiveType()
          ) {
            const commonType = PrimitiveTypeUtil.getCommonPrimitiveType(
              declarationType as PrimitiveType,
              currentType as PrimitiveType,
            );

            if (commonType === null) {
              return;
            }

            baseType = commonType;
            declarationType = commonType.createType(
              declarationType.getDimension(),
            );
            currentType = commonType.createType(currentType.getDimension());
          } else if (
            !javaObjectEquals(declarationType, currentType) &&
            !javaObjectEquals(requireValue(baseType), currentType.createType(0))
          ) {
            return;
          }

          const dimension = currentType.getDimension();
          minDimension = Math.min(minDimension, dimension);
          maxDimension = Math.max(maxDimension, dimension);
        }

        localVariables.add(localVariable);
        assignments.add(assignment);
      }

      for (const localVariable of localVariables) {
        undeclaredLocalVariables.delete(localVariable);
        undeclaredLocalVariablesInStatement.delete(localVariable);
        localVariable.setDeclared(true);
      }

      if (minDimension === maxDimension) {
        forStatement.setDeclaration(
          new LocalVariableDeclaration(
            declarationType,
            this.createDeclarators1(assignments, false),
          ),
        );
      } else {
        forStatement.setDeclaration(
          new LocalVariableDeclaration(
            baseType,
            this.createDeclarators1(assignments, true),
          ),
        );
      }

      forStatement.setInit(null);
      return;
    }

    if (!init.isBinaryOperatorExpression()) {
      return;
    }

    const assignment = requireBinaryOperatorExpression(init);
    const leftExpression = assignment.getLeftExpression();

    if (!leftExpression.isLocalVariableReferenceExpression()) {
      return;
    }

    const reference = requireClassFileLocalVariableReferenceExpression(
      leftExpression,
    );
    const localVariable = requireValue(reference.getLocalVariable());

    if (
      localVariable.isDeclared() ||
      localVariable.getToOffset() > forStatement.getToOffset()
    ) {
      return;
    }

    undeclaredLocalVariables.delete(localVariable);
    undeclaredLocalVariablesInStatement.delete(localVariable);
    localVariable.setDeclared(true);

    const rightExpression = assignment.getRightExpression();
    const variableInitializer = rightExpression.isNewInitializedArray()
      ? requireNewInitializedArray(rightExpression).getArrayInitializer()
      : new ExpressionVariableInitializer(rightExpression);

    forStatement.setDeclaration(
      new LocalVariableDeclaration(
        localVariable.getType(),
        new ClassFileLocalVariableDeclarator(
          assignment.getLineNumber(),
          reference.getLocalVariable(),
          variableInitializer,
        ),
      ),
    );
    forStatement.setInit(null);
  }

  protected createDeclarators1(
    assignments: DefaultList<Expression>,
    setDimension: boolean,
  ): LocalVariableDeclarators {
    const declarators = new LocalVariableDeclarators(assignments.size());

    for (const expression of assignments) {
      const assignment = requireBinaryOperatorExpression(expression);
      const reference = requireClassFileLocalVariableReferenceExpression(
        assignment.getLeftExpression(),
      );
      const rightExpression = assignment.getRightExpression();
      const variableInitializer = rightExpression.isNewInitializedArray()
        ? requireNewInitializedArray(rightExpression).getArrayInitializer()
        : new ExpressionVariableInitializer(rightExpression);
      const declarator = new ClassFileLocalVariableDeclarator(
        assignment.getLineNumber(),
        reference.getLocalVariable(),
        variableInitializer,
      );

      if (setDimension) {
        declarator.setDimension(
          requireValue(reference.getLocalVariable()).getDimension(),
        );
      }

      declarators.add(declarator);
    }

    return declarators;
  }

  protected newDeclarationStatement(
    undeclaredLocalVariables: Set<AbstractLocalVariable>,
    undeclaredLocalVariablesInStatement: Set<AbstractLocalVariable>,
    expression: Expression,
  ): LocalVariableDeclarationStatement {
    const assignment = requireBinaryOperatorExpression(expression);
    const reference = requireClassFileLocalVariableReferenceExpression(
      assignment.getLeftExpression(),
    );
    const localVariable = requireValue(reference.getLocalVariable());

    undeclaredLocalVariables.delete(localVariable);
    undeclaredLocalVariablesInStatement.delete(localVariable);
    localVariable.setDeclared(true);

    const type = localVariable.getType();
    const rightExpression = assignment.getRightExpression();
    let variableInitializer: VariableInitializer;

    if (rightExpression.isNewInitializedArray()) {
      if (
        type.isObjectType() &&
        (type as ObjectType).getTypeArguments() !== null
      ) {
        variableInitializer = new ExpressionVariableInitializer(rightExpression);
      } else {
        variableInitializer =
          requireNewInitializedArray(rightExpression).getArrayInitializer();
      }
    } else {
      variableInitializer = new ExpressionVariableInitializer(rightExpression);
    }

    return new LocalVariableDeclarationStatement(
      type,
      new ClassFileLocalVariableDeclarator(
        assignment.getLineNumber(),
        reference.getLocalVariable(),
        variableInitializer,
      ),
    );
  }
}
