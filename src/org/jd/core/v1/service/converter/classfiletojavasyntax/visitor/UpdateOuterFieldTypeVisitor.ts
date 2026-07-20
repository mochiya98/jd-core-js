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
import type { EnumDeclaration } from "../../../../model/javasyntax/declaration/EnumDeclaration.ts";
import type { FieldDeclarator } from "../../../../model/javasyntax/declaration/FieldDeclarator.ts";
import type { InterfaceDeclaration } from "../../../../model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { MethodDeclaration } from "../../../../model/javasyntax/declaration/MethodDeclaration.ts";
import type { StaticInitializerDeclaration } from "../../../../model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import type { BaseTypeArgument } from "../../../../model/javasyntax/type/BaseTypeArgument.ts";
import { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import type { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import type { TypeParameter } from "../../../../model/javasyntax/type/TypeParameter.ts";
import { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import { AttributeCode } from "../../../../model/classfile/attribute/AttributeCode.ts";
import { ConstantMemberRef } from "../../../../model/classfile/constant/ConstantMemberRef.ts";
import { ConstantNameAndType } from "../../../../model/classfile/constant/ConstantNameAndType.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import type { ClassFileFieldDeclaration } from "../model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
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

function readUnsignedByte(code: Uint8Array | null | undefined, index: number): number {
  const bytes = requireValue(code);
  const narrowedIndex = index | 0;

  if (narrowedIndex < 0 || narrowedIndex >= bytes.length) {
    throw javaError("ArrayIndexOutOfBoundsException");
  }

  return bytes[narrowedIndex] as number;
}

function javaSubstring(value: string, beginIndex: number, endIndex: number): string {
  if (
    beginIndex < 0 ||
    endIndex > value.length ||
    beginIndex > endIndex
  ) {
    throw javaError("StringIndexOutOfBoundsException");
  }

  return value.substring(beginIndex, endIndex);
}

function createGenericTypeArgument(
  typeParameters: Iterable<TypeParameter> & {
    isList(): boolean;
    size(): number;
    getFirst(): TypeParameter;
  },
): BaseTypeArgument {
  if (typeParameters.isList()) {
    const typeArguments = new TypeArguments(typeParameters.size());

    for (const typeParameter of typeParameters) {
      typeArguments.add(
        new GenericType(requireValue(typeParameter).getIdentifier()),
      );
    }

    return typeArguments;
  }

  return new GenericType(
    requireValue(typeParameters.getFirst()).getIdentifier(),
  );
}

export class UpdateOuterFieldTypeVisitor extends AbstractJavaSyntaxVisitor {
  protected typeMaker: TypeMaker;
  protected searchFieldVisitor = new SearchFieldVisitor();

  public constructor(typeMaker: TypeMaker) {
    super();
    this.typeMaker = typeMaker;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const bodyDeclaration = requireValue(
      castClassFileBodyDeclaration(declaration),
    );

    if (!bodyDeclaration.getClassFile().isStatic()) {
      this.safeAcceptListDeclaration(bodyDeclaration.getMethodDeclarations());
    }

    this.safeAcceptListDeclaration(bodyDeclaration.getInnerTypeDeclarations());
  }

  public override visitConstructorDeclaration(
    declaration: ConstructorDeclaration,
  ): void {
    if (!requireValue(declaration).isStatic()) {
      const classFileConstructorDeclaration = requireValue(
        castClassFileConstructorDeclaration(declaration),
      );
      const classFile = requireValue(
        classFileConstructorDeclaration.getClassFile(),
      );

      if (
        classFile.getOuterClassFile() !== null &&
        !declaration.isStatic()
      ) {
        const method = classFileConstructorDeclaration.getMethod();
        const attributeCode = requireValue(
          castAttributeCode(method.getAttribute("Code")),
        );
        const code = attributeCode.getCode();
        let offset = 0;
        let opcode = readUnsignedByte(code, offset);

        if (opcode !== 42) {
          return;
        }

        opcode = readUnsignedByte(code, ++offset);

        if (opcode !== 43) {
          return;
        }

        opcode = readUnsignedByte(code, ++offset);

        if (opcode !== 181) {
          return;
        }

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
            constants.getConstant(constantMemberRef.getNameAndTypeIndex()),
          ),
        );
        const descriptor = requireValue(
          constants.getConstantUtf8(constantNameAndType.getDescriptorIndex()),
        );
        const typeTypes = requireValue(this.typeMaker).makeTypeTypes(
          javaSubstring(descriptor, 1, descriptor.length - 1),
        );

        if (typeTypes !== null && typeTypes.typeParameters !== null) {
          const name = constants.getConstantUtf8(
            constantNameAndType.getNameIndex(),
          );
          this.searchFieldVisitor.init(name);
          const bodyDeclaration = requireValue(
            classFileConstructorDeclaration.getBodyDeclaration(),
          );
          const fieldDeclarations = requireValue(
            bodyDeclaration.getFieldDeclarations(),
          );

          for (const field of fieldDeclarations) {
            const nonNullField = requireValue(
              field as ClassFileFieldDeclaration | null,
            );
            requireValue(nonNullField.getFieldDeclarators()).accept(
              this.searchFieldVisitor,
            );

            if (this.searchFieldVisitor.found()) {
              const typeArguments = createGenericTypeArgument(
                typeTypes.typeParameters,
              );
              const thisType = requireValue(
                typeTypes.thisType as ObjectType | null,
              );

              requireValue(this.typeMaker).setFieldType(
                typeName as string,
                name as string,
                thisType.createType(typeArguments),
              );
              break;
            }
          }
        }
      }
    }
  }

  public override visitMethodDeclaration(_declaration: MethodDeclaration): void {}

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

class SearchFieldVisitor extends AbstractJavaSyntaxVisitor {
  protected name: string | null = null;
  protected foundValue = false;

  public init(name: string | null): void {
    this.name = name;
    this.foundValue = false;
  }

  public found(): boolean {
    return this.foundValue;
  }

  public override visitFieldDeclarator(declaration: FieldDeclarator): void {
    const previous = this.foundValue;
    const fieldName = requireValue(requireValue(declaration).getName());
    const matches = fieldName === this.name;
    this.foundValue = previous || matches;
  }
}
