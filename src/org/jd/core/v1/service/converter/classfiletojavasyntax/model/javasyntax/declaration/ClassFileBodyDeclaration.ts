/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ClassFile } from "../../../../../../model/classfile/ClassFile.ts";
import type { BaseMemberDeclaration } from "../../../../../../model/javasyntax/declaration/BaseMemberDeclaration.ts";
import { BodyDeclaration } from "../../../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { BaseType } from "../../../../../../model/javasyntax/type/BaseType.ts";
import type { TypeArgument } from "../../../../../../model/javasyntax/type/TypeArgument.ts";
import {
  DefaultList,
  type JavaIterator,
} from "../../../../../../util/DefaultList.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "./ClassFileConstructorOrMethodDeclaration.ts";
import type { ClassFileFieldDeclaration } from "./ClassFileFieldDeclaration.ts";
import type { ClassFileMemberDeclaration } from "./ClassFileMemberDeclaration.ts";
import type { ClassFileTypeDeclaration } from "./ClassFileTypeDeclaration.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireClassFile(classFile: ClassFile | null | undefined): ClassFile {
  if (classFile === null || classFile === undefined) {
    throw javaError("NullPointerException");
  }

  return classFile;
}

function requireMember<T>(member: T | null | undefined): T {
  if (member === null || member === undefined) {
    throw javaError("NullPointerException");
  }

  return member;
}

export class ClassFileBodyDeclaration
  extends BodyDeclaration
  implements ClassFileMemberDeclaration
{
  protected classFile: ClassFile;
  protected fieldDeclarations: DefaultList<ClassFileFieldDeclaration | null> | null = null;
  protected methodDeclarations: DefaultList<ClassFileConstructorOrMethodDeclaration | null> | null = null;
  protected innerTypeDeclarations: DefaultList<ClassFileTypeDeclaration | null> | null = null;
  protected innerTypeMap = new Map<string | null, ClassFileTypeDeclaration | null>();
  protected firstLineNumber = 0;
  protected outerTypeFieldName: string | null = null;
  protected syntheticInnerFieldNames: DefaultList<string | null> | null = null;
  protected outerBodyDeclaration: ClassFileBodyDeclaration | null;
  protected bindings: Map<string | null, TypeArgument | null> | null;
  protected typeBounds: Map<string | null, BaseType | null> | null;

  public constructor(
    classFile: ClassFile,
    bindings: Map<string | null, TypeArgument | null> | null,
    typeBounds: Map<string | null, BaseType | null> | null,
    outerBodyDeclaration: ClassFileBodyDeclaration | null,
  ) {
    const nonNullClassFile = requireClassFile(classFile);
    super(
      nonNullClassFile.getInternalTypeName() as string,
      null as unknown as BaseMemberDeclaration,
    );
    this.classFile = classFile;
    this.bindings = bindings;
    this.typeBounds = typeBounds;
    this.outerBodyDeclaration = outerBodyDeclaration;
  }

  public setMemberDeclarations(
    memberDeclarations: BaseMemberDeclaration | null,
  ): void {
    this.memberDeclarations = memberDeclarations as BaseMemberDeclaration;
  }

  public getFieldDeclarations(): DefaultList<ClassFileFieldDeclaration | null> | null {
    return this.fieldDeclarations;
  }

  public setFieldDeclarations(
    fieldDeclarations: DefaultList<ClassFileFieldDeclaration | null> | null,
  ): void {
    if (fieldDeclarations !== null) {
      this.fieldDeclarations = fieldDeclarations;
      this.updateFirstLineNumber(fieldDeclarations);
    }
  }

  public getMethodDeclarations(): DefaultList<ClassFileConstructorOrMethodDeclaration | null> | null {
    return this.methodDeclarations;
  }

  public setMethodDeclarations(
    methodDeclarations: DefaultList<ClassFileConstructorOrMethodDeclaration | null> | null,
  ): void {
    if (methodDeclarations !== null) {
      this.methodDeclarations = methodDeclarations;
      this.updateFirstLineNumber(methodDeclarations);
    }
  }

  public getInnerTypeDeclarations(): DefaultList<ClassFileTypeDeclaration | null> | null {
    return this.innerTypeDeclarations;
  }

  public setInnerTypeDeclarations(
    innerTypeDeclarations: DefaultList<ClassFileTypeDeclaration | null> | null,
  ): void {
    if (innerTypeDeclarations !== null) {
      this.innerTypeDeclarations = innerTypeDeclarations;
      this.updateFirstLineNumber(innerTypeDeclarations);

      this.innerTypeMap = new Map<string | null, ClassFileTypeDeclaration | null>();

      for (const innerType of innerTypeDeclarations) {
        const nonNullInnerType = requireMember(innerType);
        this.innerTypeMap.set(
          nonNullInnerType.getInternalTypeName(),
          nonNullInnerType,
        );
      }
    }
  }

  public getInnerTypeDeclaration(
    internalName: string | null,
  ): ClassFileTypeDeclaration | null {
    const declaration = this.innerTypeMap.get(internalName) ?? null;

    if (declaration === null && this.outerBodyDeclaration !== null) {
      return this.outerBodyDeclaration.getInnerTypeDeclaration(internalName);
    }

    return declaration;
  }

  public removeInnerType(
    internalName: string | null,
  ): ClassFileMemberDeclaration | null {
    const removed = this.innerTypeMap.get(internalName) ?? null;
    this.innerTypeMap.delete(internalName);

    if (this.innerTypeDeclarations === null) {
      throw javaError("NullPointerException");
    }

    this.innerTypeDeclarations.removeElement(removed);
    return removed;
  }

  protected updateFirstLineNumber(
    members: Iterable<ClassFileMemberDeclaration | null>,
  ): void {
    for (const member of members) {
      const lineNumber = requireMember(member).getFirstLineNumber() | 0;

      if (lineNumber > 0) {
        if (this.firstLineNumber === 0) {
          this.firstLineNumber = lineNumber;
        } else if (this.firstLineNumber > lineNumber) {
          this.firstLineNumber = lineNumber;
        }

        break;
      }
    }
  }

  public getClassFile(): ClassFile {
    return this.classFile;
  }

  public getFirstLineNumber(): number {
    return this.firstLineNumber;
  }

  public getOuterTypeFieldName(): string | null {
    return this.outerTypeFieldName;
  }

  public setOuterTypeFieldName(outerTypeFieldName: string | null): void {
    this.outerTypeFieldName = outerTypeFieldName;
  }

  public getSyntheticInnerFieldNames(): DefaultList<string | null> | null {
    return this.syntheticInnerFieldNames;
  }

  public setSyntheticInnerFieldNames(
    syntheticInnerFieldNames: DefaultList<string | null> | null,
  ): void {
    this.syntheticInnerFieldNames = syntheticInnerFieldNames;
  }

  public getOuterBodyDeclaration(): ClassFileBodyDeclaration | null {
    return this.outerBodyDeclaration;
  }

  public getBindings(): Map<string | null, TypeArgument | null> | null {
    return this.bindings;
  }

  public getTypeBounds(): Map<string | null, BaseType | null> | null {
    return this.typeBounds;
  }

  public isList(): boolean {
    return false;
  }

  public isClassDeclaration(): boolean {
    return false;
  }

  public getFirst(): ClassFileMemberDeclaration {
    return this;
  }

  public getLast(): ClassFileMemberDeclaration {
    return this;
  }

  public getList(): DefaultList<ClassFileMemberDeclaration> {
    throw javaError("UnsupportedOperationException");
  }

  public size(): number {
    return 1;
  }

  public iterator(): JavaIterator<ClassFileMemberDeclaration> {
    let hasNext = true;

    return {
      hasNext: (): boolean => hasNext,
      next: (): ClassFileMemberDeclaration => {
        if (hasNext) {
          hasNext = false;
          return this;
        }

        throw javaError("NoSuchElementException");
      },
      remove: (): void => {
        throw javaError("UnsupportedOperationException");
      },
    };
  }

  public [Symbol.iterator](): Iterator<ClassFileMemberDeclaration> {
    const iterator = this.iterator();

    return {
      next: (): IteratorResult<ClassFileMemberDeclaration> => {
        if (!iterator.hasNext()) {
          return { done: true, value: undefined };
        }

        return { done: false, value: iterator.next() };
      },
    };
  }

  public override toString(): string {
    return `ClassFileBodyDeclaration{firstLineNumber=${this.firstLineNumber}}`;
  }
}
