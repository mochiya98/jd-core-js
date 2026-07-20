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
import { ObjectLocalVariable } from "../model/localvariable/ObjectLocalVariable.ts";
import { PrimitiveLocalVariable } from "../model/localvariable/PrimitiveLocalVariable.ts";
import type { TypeMaker } from "../util/TypeMaker.ts";

function javaNullPointerException(): Error {
  const error = new Error();
  error.name = "NullPointerException";
  return error;
}

export class CreateParameterVisitor extends AbstractNopTypeArgumentVisitor {
  protected typeMaker: TypeMaker;
  protected index = 0;
  protected name: string | null = null;
  protected localVariable: AbstractLocalVariable | null = null;

  public constructor(typeMaker: TypeMaker) {
    super();
    this.typeMaker = typeMaker;
  }

  public init(index: number, name: string | null): void {
    this.index = index | 0;
    this.name = name;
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
        0,
        type,
        this.name,
      );
    } else {
      this.localVariable = new ObjectLocalVariable(
        this.typeMaker,
        this.index,
        0,
        type,
        this.name,
      );
    }
  }

  public override visitObjectType(type: ObjectType): void {
    this.localVariable = new ObjectLocalVariable(
      this.typeMaker,
      this.index,
      0,
      type,
      this.name,
    );
  }

  public override visitInnerObjectType(type: InnerObjectType): void {
    this.localVariable = new ObjectLocalVariable(
      this.typeMaker,
      this.index,
      0,
      type,
      this.name,
    );
  }

  public override visitGenericType(type: GenericType): void {
    this.localVariable = new GenericLocalVariable(
      this.index,
      0,
      type,
      this.name,
    );
  }
}
