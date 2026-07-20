/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { LocalVariableType } from "../../../../model/classfile/attribute/LocalVariableType.ts";
import { AbstractNopTypeArgumentVisitor } from "../../../../model/javasyntax/type/AbstractNopTypeArgumentVisitor.ts";
import type { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { LocalVariableSet } from "../model/localvariable/LocalVariableSet.ts";
import { UpdateClassTypeArgumentsVisitor } from "./UpdateClassTypeArgumentsVisitor.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

export class UpdateTypeVisitor extends AbstractNopTypeArgumentVisitor {
  protected updateClassTypeArgumentsVisitor =
    new UpdateClassTypeArgumentsVisitor();
  protected localVariableSet: LocalVariableSet | null;
  protected localVariableType: LocalVariableType | null = null;

  public constructor(localVariableSet: LocalVariableSet | null) {
    super();
    this.localVariableSet = localVariableSet;
  }

  public setLocalVariableType(
    localVariableType: LocalVariableType | null,
  ): void {
    this.localVariableType = localVariableType;
  }

  public override visitObjectType(type: ObjectType): void {
    this.updateObjectType(type);
  }

  public override visitInnerObjectType(type: InnerObjectType): void {
    this.updateObjectType(type);
  }

  public override visitGenericType(type: GenericType): void {
    const localVariableType = this.requireLocalVariableType();
    const index = localVariableType.getIndex();
    const startPc = localVariableType.getStartPc();
    const localVariableSet = this.localVariableSet;

    if (localVariableSet === null || localVariableSet === undefined) {
      throw javaError("NullPointerException");
    }

    (
      localVariableSet as unknown as {
        updateGeneric(index: number, offset: number, type: GenericType): void;
      }
    ).updateGeneric(index, startPc, type);
  }

  protected updateType(type: ObjectType): ObjectType {
    if (type === null || type === undefined) {
      throw javaError("NullPointerException");
    }

    const typeArguments = type.getTypeArguments();

    if (typeArguments !== null && typeArguments !== undefined) {
      this.updateClassTypeArgumentsVisitor.init();
      typeArguments.acceptTypeArgumentVisitor(
        this.updateClassTypeArgumentsVisitor,
      );

      const updatedTypeArgument =
        this.updateClassTypeArgumentsVisitor.getTypeArgument();

      if (typeArguments !== updatedTypeArgument) {
        return type.createType(updatedTypeArgument);
      }
    }

    return type;
  }

  private updateObjectType(type: ObjectType): void {
    const localVariableType = this.requireLocalVariableType();
    const index = localVariableType.getIndex();
    const startPc = localVariableType.getStartPc();
    const updatedType = this.updateType(type);
    const localVariableSet = this.localVariableSet;

    if (localVariableSet === null || localVariableSet === undefined) {
      throw javaError("NullPointerException");
    }

    localVariableSet.update(index, startPc, updatedType);
  }

  private requireLocalVariableType(): LocalVariableType {
    if (
      this.localVariableType === null ||
      this.localVariableType === undefined
    ) {
      throw javaError("NullPointerException");
    }

    return this.localVariableType;
  }
}
