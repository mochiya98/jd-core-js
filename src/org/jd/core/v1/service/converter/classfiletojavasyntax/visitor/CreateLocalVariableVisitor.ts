/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AbstractNopTypeArgumentVisitor } from "../../../../model/javasyntax/type/AbstractNopTypeArgumentVisitor.ts";
import type { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import type { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { AbstractLocalVariable } from "../model/localvariable/AbstractLocalVariable.ts";
import { GenericLocalVariable } from "../model/localvariable/GenericLocalVariable.ts";
import type { LocalVariableVisitor } from "../model/localvariable/LocalVariableVisitor.ts";
import { ObjectLocalVariable } from "../model/localvariable/ObjectLocalVariable.ts";
import { PrimitiveLocalVariable } from "../model/localvariable/PrimitiveLocalVariable.ts";
import type { TypeMaker } from "../util/TypeMaker.ts";

function javaNullPointerException(): Error {
  const error = new Error();
  error.name = "NullPointerException";
  return error;
}

export class CreateLocalVariableVisitor
  extends AbstractNopTypeArgumentVisitor
  implements LocalVariableVisitor
{
  protected typeMaker: TypeMaker;
  protected index = 0;
  protected offset = 0;
  protected localVariable: AbstractLocalVariable | null = null;

  public constructor(typeMaker: TypeMaker) {
    super();
    this.typeMaker = typeMaker;
  }

  public init(index: number, offset: number): void {
    this.index = index | 0;
    this.offset = offset | 0;
  }

  public getLocalVariable(): AbstractLocalVariable | null {
    return this.localVariable;
  }

  public override visitPrimitiveType(type: PrimitiveType): void {
    if (type === null || type === undefined) {
      throw javaNullPointerException();
    }

    if (type.getDimension() === 0) {
      this.localVariable = new PrimitiveLocalVariable(
        this.index,
        this.offset,
        type,
        null,
      );
    } else {
      this.localVariable = new ObjectLocalVariable(
        this.typeMaker,
        this.index,
        this.offset,
        type,
        null,
      );
    }
  }

  public override visitObjectType(type: ObjectType): void {
    this.localVariable = new ObjectLocalVariable(
      this.typeMaker,
      this.index,
      this.offset,
      type,
      null,
    );
  }

  public override visitInnerObjectType(type: InnerObjectType): void {
    this.localVariable = new ObjectLocalVariable(
      this.typeMaker,
      this.index,
      this.offset,
      type,
      null,
    );
  }

  public override visitGenericType(type: GenericType): void {
    this.localVariable = new GenericLocalVariable(
      this.index,
      this.offset,
      type,
    );
  }

  public visitGenericLocalVariable(localVariable: GenericLocalVariable): void {
    if (localVariable === null || localVariable === undefined) {
      throw javaNullPointerException();
    }

    this.localVariable = new GenericLocalVariable(
      this.index,
      this.offset,
      localVariable.getType(),
    );
  }

  public visitObjectLocalVariable(localVariable: ObjectLocalVariable): void {
    if (localVariable === null || localVariable === undefined) {
      throw javaNullPointerException();
    }

    this.localVariable = new ObjectLocalVariable(
      this.typeMaker,
      this.index,
      this.offset,
      localVariable,
    );
  }

  public visitPrimitiveLocalVariable(
    localVariable: PrimitiveLocalVariable,
  ): void {
    if (localVariable === null || localVariable === undefined) {
      throw javaNullPointerException();
    }

    if (localVariable.getDimension() === 0) {
      this.localVariable = new PrimitiveLocalVariable(
        this.index,
        this.offset,
        localVariable,
      );
    } else {
      this.localVariable = new ObjectLocalVariable(
        this.typeMaker,
        this.index,
        this.offset,
        localVariable.getType(),
        null,
      );
    }
  }
}
