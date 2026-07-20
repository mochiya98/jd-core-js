/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { AttributeCode } from "../../../../model/classfile/attribute/AttributeCode.ts";
import { ConstantMemberRef } from "../../../../model/classfile/constant/ConstantMemberRef.ts";
import { ConstantNameAndType } from "../../../../model/classfile/constant/ConstantNameAndType.ts";
import { AbstractJavaSyntaxVisitor } from "../../../../model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { AnnotationDeclaration } from "../../../../model/javasyntax/declaration/AnnotationDeclaration.ts";
import type { BodyDeclaration } from "../../../../model/javasyntax/declaration/BodyDeclaration.ts";
import type { ClassDeclaration } from "../../../../model/javasyntax/declaration/ClassDeclaration.ts";
import type { ConstructorDeclaration } from "../../../../model/javasyntax/declaration/ConstructorDeclaration.ts";
import type { EnumDeclaration } from "../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import type { InterfaceDeclaration } from "../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { StaticInitializerDeclaration } from "../../../../model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileMethodDeclaration } from "../model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import type { TypeMaker } from "../util/TypeMaker.ts";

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

function castAttributeCode(value: unknown): AttributeCode | null {
  if (value !== null && value !== undefined && !(value instanceof AttributeCode)) {
    throw javaError("ClassCastException");
  }

  return (value ?? null) as AttributeCode | null;
}

function castConstantMemberRef(value: unknown): ConstantMemberRef | null {
  if (
    value !== null &&
    value !== undefined &&
    !(value instanceof ConstantMemberRef)
  ) {
    throw javaError("ClassCastException");
  }

  return (value ?? null) as ConstantMemberRef | null;
}

function castConstantNameAndType(value: unknown): ConstantNameAndType | null {
  if (
    value !== null &&
    value !== undefined &&
    !(value instanceof ConstantNameAndType)
  ) {
    throw javaError("ClassCastException");
  }

  return (value ?? null) as ConstantNameAndType | null;
}

function readUnsignedByte(
  code: Uint8Array | null | undefined,
  index: number,
): number {
  const bytes = requireValue(code);
  const narrowedIndex = index | 0;

  if (narrowedIndex < 0 || narrowedIndex >= bytes.length) {
    throw javaError("ArrayIndexOutOfBoundsException");
  }

  return bytes[narrowedIndex] as number;
}

export class UpdateBridgeMethodTypeVisitor extends AbstractJavaSyntaxVisitor {
  protected typeMaker: TypeMaker;

  public constructor(typeMaker: TypeMaker) {
    super();
    this.typeMaker = typeMaker;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const bodyDeclaration = requireValue(
      castClassFileBodyDeclaration(declaration),
    );

    this.safeAcceptListDeclaration(bodyDeclaration.getMethodDeclarations());
    this.safeAcceptListDeclaration(bodyDeclaration.getInnerTypeDeclarations());
  }

  public override visitMethodDeclaration(declaration: MethodDeclaration): void {
    const methodDeclaration = requireValue(declaration);

    if (methodDeclaration.isStatic()) {
      if (
        requireValue(methodDeclaration.getReturnedType()).isObjectType() &&
        requireValue(methodDeclaration.getName()).startsWith("access$")
      ) {
        const internalTypeName = requireValue(
          methodDeclaration.getReturnedType(),
        ).getInternalName();
        const typeTypes = requireValue(this.typeMaker).makeTypeTypes(
          internalTypeName,
        );

        if (typeTypes !== null && typeTypes.typeParameters !== null) {
          const classFileMethodDeclaration = requireValue(
            castClassFileMethodDeclaration(methodDeclaration),
          );
          const method = classFileMethodDeclaration.getMethod();
          const attributeCode = requireValue(
            castAttributeCode(method.getAttribute("Code")),
          );
          const code = attributeCode.getCode();
          let offset = 0;
          let opcode = readUnsignedByte(code, offset);

          while (
            (opcode >= 21 && opcode <= 45) ||
            (opcode >= 89 && opcode <= 95)
          ) {
            opcode = readUnsignedByte(code, ++offset);
          }

          switch (opcode) {
            case 178:
            case 179:
            case 180:
            case 181: {
              const index =
                (readUnsignedByte(code, ++offset) << 8) |
                readUnsignedByte(code, ++offset);
              const constants = requireValue(method.getConstants());
              const constantMemberRef = requireValue(
                castConstantMemberRef(constants.getConstant(index)),
              );
              const typeName = constants.getConstantTypeName(
                constantMemberRef.getClassIndex(),
              );
              const constantNameAndType = requireValue(
                castConstantNameAndType(
                  constants.getConstant(
                    constantMemberRef.getNameAndTypeIndex(),
                  ),
                ),
              );
              const name = constants.getConstantUtf8(
                constantNameAndType.getNameIndex(),
              );
              const descriptor = constants.getConstantUtf8(
                constantNameAndType.getDescriptorIndex(),
              );
              const type = requireValue(this.typeMaker).makeFieldType(
                typeName as string,
                name as string,
                descriptor as string,
              );

              requireValue(this.typeMaker).setMethodReturnedType(
                typeName as string,
                classFileMethodDeclaration.getName() as string,
                classFileMethodDeclaration.getDescriptor() as string,
                type,
              );
              break;
            }
            case 182:
            case 183:
            case 184:
            case 185: {
              const index =
                (readUnsignedByte(code, ++offset) << 8) |
                readUnsignedByte(code, ++offset);
              const constants = requireValue(method.getConstants());
              const constantMemberRef = requireValue(
                castConstantMemberRef(constants.getConstant(index)),
              );
              const typeName = constants.getConstantTypeName(
                constantMemberRef.getClassIndex(),
              );
              const constantNameAndType = requireValue(
                castConstantNameAndType(
                  constants.getConstant(
                    constantMemberRef.getNameAndTypeIndex(),
                  ),
                ),
              );
              const name = constants.getConstantUtf8(
                constantNameAndType.getNameIndex(),
              );
              const descriptor = constants.getConstantUtf8(
                constantNameAndType.getDescriptorIndex(),
              );
              const methodTypes = requireValue(this.typeMaker).makeMethodTypes(
                typeName as string,
                name as string,
                descriptor as string,
              );

              requireValue(this.typeMaker).setMethodReturnedType(
                typeName as string,
                classFileMethodDeclaration.getName() as string,
                classFileMethodDeclaration.getDescriptor() as string,
                methodTypes.returnedType as Type,
              );
              break;
            }
          }
        }
      }
    }
  }

  public override visitConstructorDeclaration(
    _declaration: ConstructorDeclaration,
  ): void {}

  public override visitStaticInitializerDeclaration(
    _declaration: StaticInitializerDeclaration,
  ): void {}

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitInterfaceDeclaration(
    declaration: InterfaceDeclaration,
  ): void {
    this.safeAccept(requireValue(declaration).getBodyDeclaration());
  }

  public override visitAnnotationDeclaration(
    _declaration: AnnotationDeclaration,
  ): void {}

  public override visitEnumDeclaration(_declaration: EnumDeclaration): void {}
}
