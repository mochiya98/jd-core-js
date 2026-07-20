/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Loader } from "../../../../api/loader/Loader.ts";
import type { ClassFile } from "../../../../model/classfile/ClassFile.ts";
import type { Field } from "../../../../model/classfile/Field.ts";
import type { Method } from "../../../../model/classfile/Method.ts";
import type { AttributeExceptions } from "../../../../model/classfile/attribute/AttributeExceptions.ts";
import type { AttributeSignature } from "../../../../model/classfile/attribute/AttributeSignature.ts";
import type { BaseExpression } from "../../../../model/javasyntax/expression/BaseExpression.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../../../model/javasyntax/type/BaseTypeArgument.ts";
import type { BaseTypeParameter } from "../../../../model/javasyntax/type/BaseTypeParameter.ts";
import { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../../../model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../../../model/javasyntax/type/TypeArgument.ts";
import { TypeArguments } from "../../../../model/javasyntax/type/TypeArguments.ts";
import { TypeParameter } from "../../../../model/javasyntax/type/TypeParameter.ts";
import { TypeParameters } from "../../../../model/javasyntax/type/TypeParameters.ts";
import { TypeParameterWithTypeBounds } from "../../../../model/javasyntax/type/TypeParameterWithTypeBounds.ts";
import { UnmodifiableTypes } from "../../../../model/javasyntax/type/UnmodifiableTypes.ts";
import { WildcardExtendsTypeArgument } from "../../../../model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../../../model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";
import { ClassFileFormatException } from "../../../deserializer/classfile/ClassFileFormatException.ts";
import { ClassFileReader } from "../../../deserializer/classfile/ClassFileReader.ts";
import { BindTypesToTypesVisitor } from "../visitor/BindTypesToTypesVisitor.ts";
import { SignatureFormatException } from "./SignatureFormatException.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function javaStringHashCode(value: string): number {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }

  let result = 0;

  for (let index = 0; index < value.length; index++) {
    result = (Math.imul(31, result) + value.charCodeAt(index)) | 0;
  }

  return result;
}

function castObjectType(value: BaseType | null | undefined): ObjectType {
  if (value === null || value === undefined) {
    return value as unknown as ObjectType;
  }

  if (!(value instanceof ObjectType)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function isType(value: unknown): value is Type {
  if ((typeof value !== "object" && typeof value !== "function") || value === null) {
    return false;
  }

  const candidate = value as Partial<Record<keyof Type, unknown>>;

  return (
    typeof candidate.getName === "function" &&
    typeof candidate.getDescriptor === "function" &&
    typeof candidate.getDimension === "function" &&
    typeof candidate.createType === "function" &&
    typeof candidate.acceptTypeVisitor === "function"
  );
}

function castType(value: unknown): Type {
  if (value === null || value === undefined) {
    return value as unknown as Type;
  }

  if (!isType(value)) {
    throw javaError("ClassCastException");
  }

  return value;
}

function javaObjectTypeEquals(left: ObjectType, right: unknown): boolean {
  if (left === right) {
    return true;
  }

  if (
    !(right instanceof ObjectType) ||
    left.constructor !== right.constructor ||
    left.getDimension() !== right.getDimension()
  ) {
    return false;
  }

  if (left.getInternalName() === null || left.getInternalName() === undefined) {
    throw javaError("NullPointerException");
  }

  return left.equals(right);
}

function javaTypeEquals(left: Type, right: Type): boolean {
  if (left === right) {
    return true;
  }

  const equals = (left as Type & { equals?: (other: unknown) => boolean })
    .equals;
  return typeof equals === "function" && equals.call(left, right);
}

function javaBaseTypeEquals(left: BaseType, right: BaseType): boolean {
  if (left === right) {
    return true;
  }

  if (left.isTypes() && right.isTypes()) {
    if (left.size() !== right.size()) {
      return false;
    }

    const leftList = left.getList();
    const rightList = right.getList();

    for (let index = 0; index < left.size(); index++) {
      if (!javaTypeEquals(leftList.get(index), rightList.get(index))) {
        return false;
      }
    }

    return true;
  }

  const equals = (left as BaseType & { equals?: (other: unknown) => boolean })
    .equals;
  return typeof equals === "function" && equals.call(left, right);
}

class JavaBaseTypeSet implements Iterable<BaseType> {
  public static readonly EMPTY = new JavaBaseTypeSet(false);

  private readonly values: BaseType[] = [];
  private readonly mutable: boolean;

  public constructor(mutable = true) {
    this.mutable = mutable;
  }

  public add(value: BaseType): boolean {
    if (!this.mutable) {
      throw javaError("UnsupportedOperationException");
    }

    for (const current of this.values) {
      if (javaBaseTypeEquals(value, current)) {
        return false;
      }
    }

    this.values.push(value);
    return true;
  }

  public addAll(values: Iterable<BaseType>): boolean {
    let modified = false;

    for (const value of values) {
      modified = this.add(value) || modified;
    }

    return modified;
  }

  public size(): number {
    return this.values.length;
  }

  public [Symbol.iterator](): Iterator<BaseType> {
    return this.values[Symbol.iterator]();
  }
}

type ClassFileConstant = string | number | null;

class ClassPathLoader implements Loader {
  public canLoad(_internalName: string): boolean {
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    return null;
  }
}

const INTERNAL_NAME_TO_OBJECT_PRIMITIVE_TYPE = new Map<string, ObjectType>([
  [ObjectType.TYPE_PRIMITIVE_BOOLEAN.getInternalName(), ObjectType.TYPE_PRIMITIVE_BOOLEAN],
  [ObjectType.TYPE_PRIMITIVE_BYTE.getInternalName(), ObjectType.TYPE_PRIMITIVE_BYTE],
  [ObjectType.TYPE_PRIMITIVE_CHAR.getInternalName(), ObjectType.TYPE_PRIMITIVE_CHAR],
  [ObjectType.TYPE_PRIMITIVE_DOUBLE.getInternalName(), ObjectType.TYPE_PRIMITIVE_DOUBLE],
  [ObjectType.TYPE_PRIMITIVE_FLOAT.getInternalName(), ObjectType.TYPE_PRIMITIVE_FLOAT],
  [ObjectType.TYPE_PRIMITIVE_INT.getInternalName(), ObjectType.TYPE_PRIMITIVE_INT],
  [ObjectType.TYPE_PRIMITIVE_LONG.getInternalName(), ObjectType.TYPE_PRIMITIVE_LONG],
  [ObjectType.TYPE_PRIMITIVE_SHORT.getInternalName(), ObjectType.TYPE_PRIMITIVE_SHORT],
  [ObjectType.TYPE_PRIMITIVE_VOID.getInternalName(), ObjectType.TYPE_PRIMITIVE_VOID],
]);

class SignatureReader {
  public index: number;
  public readonly length: number;
  public readonly signature: string;

  public constructor(signature: string, index = 0) {
    this.signature = signature;
    this.length = signature.length;
    this.index = index;
  }

  public read(): string {
    const index = this.index++;
    return this.characterAt(index);
  }

  public nextEqualsTo(character: string): boolean {
    return this.index < this.length && this.characterAt(this.index) === character;
  }

  public search(character: string): boolean {
    for (let index = this.index; index < this.length; index++) {
      if (this.characterAt(index) === character) {
        this.index = index;
        return true;
      }
    }

    return false;
  }

  public searchEndMarker(): string {
    while (this.index < this.length) {
      const character = this.characterAt(this.index);

      if (character === ";" || character === "<" || character === ".") {
        return character;
      }

      this.index++;
    }

    return "";
  }

  public available(): boolean {
    return this.index < this.length;
  }

  public substring(beginIndex: number): string {
    return this.signature.substring(beginIndex, this.index);
  }

  private characterAt(index: number): string {
    if (index < 0 || index >= this.length) {
      throw javaError(
        "ArrayIndexOutOfBoundsException",
        `Index ${index} out of bounds for length ${this.length}`,
      );
    }

    return this.signature.charAt(index);
  }
}

export class TypeTypes {
  public thisType: ObjectType | null = null;
  public typeParameters: BaseTypeParameter<TypeParameter> | null = null;
  public superType: ObjectType | null = null;
  public interfaces: BaseType | null = null;
}

export class MethodTypes {
  public typeParameters: BaseTypeParameter<TypeParameter> | null = null;
  public parameterTypes: BaseType | null = null;
  public returnedType: Type | null = null;
  public exceptionTypes: BaseType | null = null;
}

export class TypeMaker {
  private readonly signatureToType = new Map<string, Type | null>();
  private readonly internalTypeNameFieldNameToType = new Map<
    string,
    Type | null
  >();
  private readonly descriptorToObjectType = new Map<string, ObjectType>();
  private readonly internalTypeNameToObjectType = new Map<
    string,
    ObjectType | null
  >();
  private readonly internalTypeNameToTypeTypes = new Map<
    string,
    TypeTypes | null
  >();
  private readonly internalTypeNameMethodNameParameterCountToDeclaredParameterTypes =
    new Map<string, JavaBaseTypeSet>();
  private readonly internalTypeNameMethodNameParameterCountToParameterTypes =
    new Map<string, JavaBaseTypeSet>();
  private readonly internalTypeNameMethodNameDescriptorToMethodTypes = new Map<
    string,
    MethodTypes
  >();
  private readonly signatureToMethodTypes = new Map<string, MethodTypes>();
  private readonly assignableRawTypes = new Map<bigint, boolean>();
  private readonly superParameterizedObjectTypes = new Map<
    bigint,
    ObjectType | null
  >();
  private readonly hierarchy = new Map<string, (string | null)[]>();
  private readonly classPathLoader: Loader = new ClassPathLoader();
  private readonly loader: Loader;

  public constructor(loader: Loader) {
    this.loader = loader;

    this.signatureToType.set("B", PrimitiveType.TYPE_BYTE);
    this.signatureToType.set("C", PrimitiveType.TYPE_CHAR);
    this.signatureToType.set("D", PrimitiveType.TYPE_DOUBLE);
    this.signatureToType.set("F", PrimitiveType.TYPE_FLOAT);
    this.signatureToType.set("I", PrimitiveType.TYPE_INT);
    this.signatureToType.set("J", PrimitiveType.TYPE_LONG);
    this.signatureToType.set("S", PrimitiveType.TYPE_SHORT);
    this.signatureToType.set("V", PrimitiveType.TYPE_VOID);
    this.signatureToType.set("Z", PrimitiveType.TYPE_BOOLEAN);

    this.seedObjectType("Ljava/lang/Class;", ObjectType.TYPE_CLASS);
    this.seedObjectType("Ljava/lang/Exception;", ObjectType.TYPE_EXCEPTION);
    this.seedObjectType("Ljava/lang/Object;", ObjectType.TYPE_OBJECT);
    this.seedObjectType("Ljava/lang/Throwable;", ObjectType.TYPE_THROWABLE);
    this.seedObjectType("Ljava/lang/String;", ObjectType.TYPE_STRING);
    this.seedObjectType("Ljava/lang/System;", ObjectType.TYPE_SYSTEM);
  }

  public parseClassFileSignature(classFile: ClassFile): TypeTypes {
    const typeTypes = new TypeTypes();
    const internalTypeName = classFile.getInternalTypeName() as string;

    typeTypes.thisType = this.makeFromInternalTypeName(internalTypeName);

    const attributeSignature = classFile.getAttribute<AttributeSignature>(
      "Signature",
    );

    if (attributeSignature === null) {
      const superTypeName = classFile.getSuperTypeName();
      const interfaceTypeNames = classFile.getInterfaceTypeNames();

      if (superTypeName !== "java/lang/Object") {
        typeTypes.superType = this.makeFromInternalTypeName(
          superTypeName as string,
        );
      }

      if (interfaceTypeNames !== null) {
        if (interfaceTypeNames.length === 1) {
          typeTypes.interfaces = this.makeFromInternalTypeName(
            interfaceTypeNames[0] as string,
          );
        } else {
          const list = new UnmodifiableTypes(interfaceTypeNames.length);

          for (const interfaceTypeName of interfaceTypeNames) {
            list.add(
              this.makeFromInternalTypeName(interfaceTypeName as string),
            );
          }

          typeTypes.interfaces = list;
        }
      }
    } else {
      const signatureReader = new SignatureReader(
        attributeSignature.getSignature() as string,
      );

      typeTypes.typeParameters = this.parseTypeParameters(signatureReader);
      typeTypes.superType = this.parseClassTypeSignature(signatureReader, 0);

      const firstInterface = this.parseClassTypeSignature(signatureReader, 0);

      if (firstInterface !== null) {
        let nextInterface = this.parseClassTypeSignature(signatureReader, 0);

        if (nextInterface === null) {
          typeTypes.interfaces = firstInterface;
        } else {
          const list = new UnmodifiableTypes(
            (classFile.getInterfaceTypeNames() as (string | null)[]).length,
          );

          list.add(firstInterface);

          do {
            list.add(nextInterface);
            nextInterface = this.parseClassTypeSignature(signatureReader, 0);
          } while (nextInterface !== null);

          typeTypes.interfaces = list;
        }
      }
    }

    this.internalTypeNameToTypeTypes.set(internalTypeName, typeTypes);
    return typeTypes;
  }

  public parseMethodSignature(
    classFile: ClassFile,
    method: Method,
  ): MethodTypes {
    const key = `${classFile.getInternalTypeName()}:${method.getName()}${method.getDescriptor()}`;
    const attributeSignature = method.getAttribute<AttributeSignature>(
      "Signature",
    );
    const exceptionTypeNames = this.getExceptionTypeNames(method);
    const descriptor = method.getDescriptor() as string;
    const methodTypes =
      attributeSignature === null
        ? this.parseMethodSignatureText(descriptor, exceptionTypeNames)
        : this.parseMethodDescriptorAndSignature(
            descriptor,
            attributeSignature.getSignature() as string,
            exceptionTypeNames,
          );

    this.internalTypeNameMethodNameDescriptorToMethodTypes.set(
      key,
      methodTypes,
    );
    return methodTypes;
  }

  public parseFieldSignature(classFile: ClassFile, field: Field): Type {
    const key = `${classFile.getInternalTypeName()}:${field.getName()}`;
    const attributeSignature = field.getAttribute<AttributeSignature>(
      "Signature",
    );
    const signature =
      attributeSignature === null
        ? (field.getDescriptor() as string)
        : (attributeSignature.getSignature() as string);
    const type = this.makeFromSignature(signature);

    this.internalTypeNameFieldNameToType.set(key, type);
    return type as Type;
  }

  public setMethodReturnedType(
    internalTypeName: string,
    methodName: string,
    descriptor: string,
    type: Type,
  ): void {
    this.makeMethodTypes(
      internalTypeName,
      methodName,
      descriptor,
    ).returnedType = type;
  }

  public makeMethodTypes(descriptor: string): MethodTypes;
  public makeMethodTypes(
    internalTypeName: string,
    methodName: string,
    descriptor: string,
  ): MethodTypes;
  public makeMethodTypes(
    descriptorOrInternalTypeName: string,
    methodName?: string,
    descriptor?: string,
  ): MethodTypes {
    if (arguments.length === 1) {
      return this.parseMethodSignatureText(descriptorOrInternalTypeName, null);
    }

    let methodTypes = this.loadMethodTypesByInternalName(
      descriptorOrInternalTypeName,
      methodName as string,
      descriptor as string,
    );

    if (methodTypes === null) {
      const key = `${descriptorOrInternalTypeName}:${methodName}${descriptor}`;
      methodTypes = this.parseMethodSignatureText(
        descriptor as string,
        null,
      );
      this.internalTypeNameMethodNameDescriptorToMethodTypes.set(
        key,
        methodTypes,
      );
    }

    return methodTypes;
  }

  public makeFromSignature(signature: string): Type | null {
    let type = this.signatureToType.get(signature) ?? null;

    if (type === null) {
      type = this.parseReferenceTypeSignature(new SignatureReader(signature));
      this.signatureToType.set(signature, type);
    }

    return type;
  }

  public static countDimension(descriptor: string): number {
    if (descriptor === null || descriptor === undefined) {
      const error = new Error(
        'Cannot invoke "String.length()" because "descriptor" is null',
      );
      error.name = "NullPointerException";
      throw error;
    }

    let count = 0;

    for (
      let index = 0, length = descriptor.length;
      index < length && descriptor.charAt(index) === "[";
      index++
    ) {
      count++;
    }

    return count;
  }

  private getExceptionTypeNames(
    method: Method | null,
  ): (string | null)[] | null {
    if (method !== null) {
      const attributeExceptions = method.getAttribute<AttributeExceptions>(
        "Exceptions",
      );

      if (attributeExceptions !== null) {
        return attributeExceptions.getExceptionTypeNames();
      }
    }

    return null;
  }

  private parseMethodDescriptorAndSignature(
    descriptor: string,
    signature: string | null,
    exceptionTypeNames: (string | null)[] | null,
  ): MethodTypes {
    if (signature === null) {
      return this.parseMethodSignatureText(descriptor, exceptionTypeNames);
    }

    const descriptorTypes = this.parseMethodSignatureText(
      descriptor,
      exceptionTypeNames,
    );
    const signatureTypes = this.parseMethodSignatureText(
      signature,
      exceptionTypeNames,
    );

    if (descriptorTypes.parameterTypes === null) {
      return signatureTypes;
    }

    if (signatureTypes.parameterTypes === null) {
      const methodTypes = new MethodTypes();
      methodTypes.typeParameters = signatureTypes.typeParameters;
      methodTypes.parameterTypes = descriptorTypes.parameterTypes;
      methodTypes.returnedType = signatureTypes.returnedType;
      methodTypes.exceptionTypes = signatureTypes.exceptionTypes;
      return methodTypes;
    }

    if (
      descriptorTypes.parameterTypes.size() ===
      signatureTypes.parameterTypes.size()
    ) {
      return signatureTypes;
    }

    const syntheticParameterCount =
      descriptorTypes.parameterTypes.size() -
      signatureTypes.parameterTypes.size();
    const parameterTypes = new UnmodifiableTypes(syntheticParameterCount);

    for (let index = 0; index < syntheticParameterCount; index++) {
      parameterTypes.add(descriptorTypes.parameterTypes.getList().get(index));
    }

    parameterTypes.addAll(signatureTypes.parameterTypes.getList());

    const methodTypes = new MethodTypes();
    methodTypes.typeParameters = signatureTypes.typeParameters;
    methodTypes.parameterTypes = parameterTypes;
    methodTypes.returnedType = signatureTypes.returnedType;
    methodTypes.exceptionTypes = signatureTypes.exceptionTypes;
    return methodTypes;
  }

  private parseMethodSignatureText(
    signature: string,
    exceptionTypeNames: (string | null)[] | null,
  ): MethodTypes {
    let cacheKey = signature;
    const containsThrowsSignature = signature.indexOf("^") !== -1;

    if (!containsThrowsSignature && exceptionTypeNames !== null) {
      for (const exceptionTypeName of exceptionTypeNames) {
        cacheKey += `^L${String(exceptionTypeName)};`;
      }
    }

    const cached = this.signatureToMethodTypes.get(cacheKey);

    if (cached !== undefined) {
      return cached;
    }

    const reader = new SignatureReader(signature);
    const methodTypes = new MethodTypes();

    methodTypes.typeParameters = this.parseTypeParameters(reader);

    if (reader.read() !== "(") {
      throw new SignatureFormatException(signature);
    }

    const firstParameterType = this.parseReferenceTypeSignature(reader);

    if (firstParameterType === null) {
      methodTypes.parameterTypes = null;
    } else {
      const types = new UnmodifiableTypes();
      types.add(firstParameterType);

      let nextParameterType = this.parseReferenceTypeSignature(reader);

      while (nextParameterType !== null) {
        types.add(nextParameterType);
        nextParameterType = this.parseReferenceTypeSignature(reader);
      }

      methodTypes.parameterTypes = types;
    }

    if (reader.read() !== ")") {
      throw new SignatureFormatException(signature);
    }

    methodTypes.returnedType = this.parseReferenceTypeSignature(reader);

    const firstException = this.parseExceptionSignature(reader);

    if (firstException === null) {
      if (exceptionTypeNames !== null) {
        if (exceptionTypeNames.length === 1) {
          methodTypes.exceptionTypes = this.makeFromInternalTypeName(
            exceptionTypeNames[0] as string,
          );
        } else {
          const list = new UnmodifiableTypes(exceptionTypeNames.length);

          for (const exceptionTypeName of exceptionTypeNames) {
            list.add(
              this.makeFromInternalTypeName(exceptionTypeName as string),
            );
          }

          methodTypes.exceptionTypes = list;
        }
      }
    } else {
      let nextException = this.parseExceptionSignature(reader);

      if (nextException === null) {
        methodTypes.exceptionTypes = firstException;
      } else {
        const list = new UnmodifiableTypes();
        list.add(firstException);

        do {
          list.add(nextException);
          nextException = this.parseExceptionSignature(reader);
        } while (nextException !== null);

        methodTypes.exceptionTypes = list;
      }
    }

    this.signatureToMethodTypes.set(cacheKey, methodTypes);
    return methodTypes;
  }

  private parseExceptionSignature(reader: SignatureReader): Type | null {
    if (!reader.nextEqualsTo("^")) {
      return null;
    }

    reader.index++;
    return this.parseReferenceTypeSignature(reader);
  }

  public makeFromDescriptorOrInternalTypeName(
    descriptorOrInternalTypeName: string,
  ): ObjectType {
    return descriptorOrInternalTypeName.charAt(0) === "["
      ? this.makeFromDescriptor(descriptorOrInternalTypeName)
      : this.makeFromInternalTypeName(descriptorOrInternalTypeName);
  }

  public makeFromDescriptor(descriptor: string): ObjectType {
    let objectType = this.descriptorToObjectType.get(descriptor) ?? null;

    if (objectType === null) {
      if (descriptor.charAt(0) === "[") {
        let dimension = 1;

        while (descriptor.charAt(dimension) === "[") {
          dimension++;
        }

        objectType = this.makeFromDescriptorWithoutBracket(
          descriptor.substring(dimension),
        ).createType(dimension) as ObjectType;
      } else {
        objectType = this.makeFromDescriptorWithoutBracket(descriptor);
      }

      this.descriptorToObjectType.set(descriptor, objectType);
    }

    return objectType;
  }

  public makeFromInternalTypeName(internalTypeName: string): ObjectType {
    let objectType = this.loadType(internalTypeName);

    if (objectType === null) {
      objectType = this.create(internalTypeName);
    }

    return objectType;
  }

  public searchSuperParameterizedType(
    superObjectType: ObjectType,
    objectType: ObjectType,
  ): ObjectType | null {
    if (superObjectType === ObjectType.TYPE_UNDEFINED_OBJECT) {
      return objectType;
    }

    if (superObjectType === null || superObjectType === undefined) {
      throw javaError("NullPointerException");
    }

    if (
      javaObjectTypeEquals(superObjectType, ObjectType.TYPE_OBJECT) ||
      javaObjectTypeEquals(superObjectType, objectType)
    ) {
      return objectType;
    }

    if (superObjectType.getDimension() > 0) {
      return null;
    }

    if (objectType === null || objectType === undefined) {
      throw javaError("NullPointerException");
    }

    if (objectType.getDimension() > 0) {
      return null;
    }

    const superInternalTypeName = superObjectType.getInternalName();
    const superHashCode = BigInt(
      Math.imul(javaStringHashCode(superInternalTypeName), 31),
    );

    return this.searchSuperParameterizedTypeByName(
      superHashCode,
      superInternalTypeName,
      objectType,
    );
  }

  public isAssignable(
    typeBounds: Map<string, BaseType>,
    left: ObjectType,
    right: ObjectType,
  ): boolean {
    if (right === ObjectType.TYPE_UNDEFINED_OBJECT) {
      return true;
    }

    if (left === ObjectType.TYPE_UNDEFINED_OBJECT) {
      return true;
    }

    if (left === null || left === undefined) {
      throw javaError("NullPointerException");
    }

    if (
      javaObjectTypeEquals(left, ObjectType.TYPE_OBJECT) ||
      javaObjectTypeEquals(left, right)
    ) {
      return true;
    }

    if (left.getDimension() > 0) {
      return false;
    }

    if (right === null || right === undefined) {
      throw javaError("NullPointerException");
    }

    if (right.getDimension() > 0) {
      return false;
    }

    const leftInternalTypeName = left.getInternalName();
    const leftHashCode = BigInt(
      Math.imul(javaStringHashCode(leftInternalTypeName), 31),
    );
    const objectType = this.searchSuperParameterizedTypeByName(
      leftHashCode,
      leftInternalTypeName,
      right,
    );

    if (
      objectType !== null &&
      leftInternalTypeName === objectType.getInternalName()
    ) {
      const leftTypeArguments = left.getTypeArguments();
      const rightTypeArguments = objectType.getTypeArguments();

      if (leftTypeArguments === null || rightTypeArguments === null) {
        return true;
      }

      return leftTypeArguments.isTypeArgumentAssignableFrom(
        typeBounds,
        rightTypeArguments,
      );
    }

    return false;
  }

  private searchSuperParameterizedTypeByName(
    leftHashCode: bigint,
    leftInternalTypeName: string,
    right: ObjectType,
  ): ObjectType | null {
    if (right === null || right === undefined) {
      throw javaError("NullPointerException");
    }

    if (javaObjectTypeEquals(right, ObjectType.TYPE_OBJECT)) {
      return null;
    }

    const key = BigInt.asIntN(
      64,
      leftHashCode + BigInt(right.hashCode()),
    );

    if (this.superParameterizedObjectTypes.has(key)) {
      return this.superParameterizedObjectTypes.get(key) ?? null;
    }

    const rightInternalTypeName = right.getInternalName();

    if (leftInternalTypeName === rightInternalTypeName) {
      this.superParameterizedObjectTypes.set(key, right);
      return right;
    }

    const rightTypeTypes = this.makeTypeTypes(rightInternalTypeName);

    if (rightTypeTypes !== null) {
      const bindTypesToTypesVisitor = new BindTypesToTypesVisitor();
      let bindings: Map<string | null, TypeArgument | null>;
      const rightTypeArguments = right.getTypeArguments();

      if (
        rightTypeTypes.typeParameters === null ||
        rightTypeArguments === null
      ) {
        bindings = new Map();
      } else {
        bindings = new Map();

        if (
          rightTypeTypes.typeParameters.isList() &&
          rightTypeArguments.isTypeArgumentList()
        ) {
          const iteratorTypeParameter =
            rightTypeTypes.typeParameters.iterator();
          const iteratorTypeArgument =
            rightTypeArguments.getTypeArgumentList().iterator();

          while (iteratorTypeParameter.hasNext()) {
            bindings.set(
              iteratorTypeParameter.next().getIdentifier(),
              iteratorTypeArgument.next(),
            );
          }
        } else {
          bindings.set(
            rightTypeTypes.typeParameters.getFirst().getIdentifier(),
            rightTypeArguments.getTypeArgumentFirst(),
          );
        }
      }

      bindTypesToTypesVisitor.setBindings(bindings);

      if (rightTypeTypes.superType !== null) {
        bindTypesToTypesVisitor.init();
        rightTypeTypes.superType.acceptTypeVisitor(bindTypesToTypesVisitor);
        let objectType = castObjectType(bindTypesToTypesVisitor.getType());
        objectType = this.searchSuperParameterizedTypeByName(
          leftHashCode,
          leftInternalTypeName,
          objectType,
        ) as ObjectType;

        if (objectType !== null) {
          this.superParameterizedObjectTypes.set(key, objectType);
          return objectType;
        }
      }

      if (rightTypeTypes.interfaces !== null) {
        for (const interfaze of rightTypeTypes.interfaces) {
          bindTypesToTypesVisitor.init();
          interfaze.acceptTypeVisitor(bindTypesToTypesVisitor);
          let objectType = castObjectType(bindTypesToTypesVisitor.getType());
          objectType = this.searchSuperParameterizedTypeByName(
            leftHashCode,
            leftInternalTypeName,
            objectType,
          ) as ObjectType;

          if (objectType !== null) {
            this.superParameterizedObjectTypes.set(key, objectType);
            return objectType;
          }
        }
      }
    }

    this.superParameterizedObjectTypes.set(key, null);
    return null;
  }

  public isRawTypeAssignable(left: ObjectType, right: ObjectType): boolean {
    if (left === ObjectType.TYPE_UNDEFINED_OBJECT) {
      return true;
    }

    if (left === null || left === undefined) {
      throw javaError("NullPointerException");
    }

    if (
      javaObjectTypeEquals(left, ObjectType.TYPE_OBJECT) ||
      javaObjectTypeEquals(left, right)
    ) {
      return true;
    }

    if (left.getDimension() > 0) {
      return false;
    }

    if (right === null || right === undefined) {
      throw javaError("NullPointerException");
    }

    if (right.getDimension() > 0) {
      return false;
    }

    const leftInternalName = left.getInternalName();
    const rightInternalName = right.getInternalName();

    if (leftInternalName === null || leftInternalName === undefined) {
      throw javaError("NullPointerException");
    }

    if (leftInternalName === rightInternalName) {
      return true;
    }

    const leftHashCode = BigInt(
      Math.imul(javaStringHashCode(leftInternalName), 31),
    );
    return this.isRawTypeAssignableByName(
      leftHashCode,
      leftInternalName,
      rightInternalName,
    );
  }

  private isRawTypeAssignableByName(
    leftHashCode: bigint,
    leftInternalName: string,
    rightInternalName: string,
  ): boolean {
    if (rightInternalName === null || rightInternalName === undefined) {
      throw javaError("NullPointerException");
    }

    if (rightInternalName === "java/lang/Object") {
      return false;
    }

    const key = BigInt.asIntN(
      64,
      leftHashCode + BigInt(javaStringHashCode(rightInternalName)),
    );
    const cached = this.assignableRawTypes.get(key);

    if (cached !== undefined) {
      return cached;
    }

    let superClassAndInterfaceNames =
      this.hierarchy.get(rightInternalName) ?? null;

    if (superClassAndInterfaceNames === null) {
      this.loadType(rightInternalName);
      superClassAndInterfaceNames =
        this.hierarchy.get(rightInternalName) ?? null;
    }

    if (superClassAndInterfaceNames !== null) {
      for (const name of superClassAndInterfaceNames) {
        if (leftInternalName === name) {
          this.assignableRawTypes.set(key, true);
          return true;
        }
      }

      for (const name of superClassAndInterfaceNames) {
        if (
          this.isRawTypeAssignableByName(
            leftHashCode,
            leftInternalName,
            name as unknown as string,
          )
        ) {
          this.assignableRawTypes.set(key, true);
          return true;
        }
      }
    }

    this.assignableRawTypes.set(key, false);
    return false;
  }

  public makeTypeTypes(internalTypeName: string): TypeTypes | null {
    if (this.internalTypeNameToTypeTypes.has(internalTypeName)) {
      return this.internalTypeNameToTypeTypes.get(internalTypeName) ?? null;
    }

    let typeTypes: TypeTypes | null = null;

    try {
      if (this.loader.canLoad(internalTypeName)) {
        typeTypes = this.makeTypeTypesFromData(
          internalTypeName,
          this.loader.load(internalTypeName),
        );
        this.internalTypeNameToTypeTypes.set(internalTypeName, typeTypes);
      } else if (this.classPathLoader.canLoad(internalTypeName)) {
        typeTypes = this.makeTypeTypesFromData(
          internalTypeName,
          this.classPathLoader.load(internalTypeName),
        );
        this.internalTypeNameToTypeTypes.set(internalTypeName, typeTypes);
      }
    } catch {
      // Java reports these only through an assertion expression. Assertions are
      // disabled in the production TypeScript runtime, so the exception is swallowed.
    }

    return typeTypes;
  }

  private makeTypeTypesFromData(
    internalTypeName: string,
    data: Uint8Array | null,
  ): TypeTypes | null {
    if (data === null) {
      return null;
    }

    const reader = new ClassFileReader(data);
    const constants = this.loadClassFile(internalTypeName, reader);

    this.skipMembers(reader);
    this.skipMembers(reader);

    let signature: string | null = null;
    const count = reader.readUnsignedShort();

    for (let index = 0; index < count; index++) {
      const attributeNameIndex = reader.readUnsignedShort();
      const attributeLength = reader.readInt();

      if (this.getConstant(constants, attributeNameIndex) === "Signature") {
        const value = this.getConstant(constants, reader.readUnsignedShort());

        if (value !== null && typeof value !== "string") {
          throw javaError("ClassCastException");
        }

        signature = value;
        break;
      }

      reader.skip(attributeLength);
    }

    const superClassAndInterfaceNames = this.hierarchy.get(internalTypeName);

    if (superClassAndInterfaceNames === undefined) {
      throw javaError("NullPointerException");
    }

    const typeTypes = new TypeTypes();
    typeTypes.thisType = this.makeFromInternalTypeName(internalTypeName);

    if (signature === null) {
      const superTypeName = superClassAndInterfaceNames[0] ?? null;
      typeTypes.superType =
        superTypeName === null
          ? null
          : this.makeFromInternalTypeName(superTypeName);

      switch (superClassAndInterfaceNames.length) {
        case 0:
        case 1:
          break;
        case 2:
          typeTypes.interfaces = this.makeFromInternalTypeName(
            superClassAndInterfaceNames[1] as string,
          );
          break;
        default: {
          const list = new UnmodifiableTypes(
            superClassAndInterfaceNames.length - 1,
          );

          for (
            let index = 1;
            index < superClassAndInterfaceNames.length;
            index++
          ) {
            list.add(
              this.makeFromInternalTypeName(
                superClassAndInterfaceNames[index] as string,
              ),
            );
          }

          typeTypes.interfaces = list;
          break;
        }
      }
    } else {
      const signatureReader = new SignatureReader(signature);
      typeTypes.typeParameters = this.parseTypeParameters(signatureReader);
      typeTypes.superType = this.parseClassTypeSignature(signatureReader, 0);

      const firstInterface = this.parseClassTypeSignature(signatureReader, 0);

      if (firstInterface !== null) {
        let nextInterface = this.parseClassTypeSignature(signatureReader, 0);

        if (nextInterface === null) {
          typeTypes.interfaces = firstInterface;
        } else {
          const list = new UnmodifiableTypes(
            superClassAndInterfaceNames.length - 1,
          );
          list.add(firstInterface);

          do {
            list.add(nextInterface);
            nextInterface = this.parseClassTypeSignature(signatureReader, 0);
          } while (nextInterface !== null);

          typeTypes.interfaces = list;
        }
      }
    }

    return typeTypes;
  }

  public setFieldType(
    internalTypeName: string,
    fieldName: string,
    type: Type,
  ): void {
    const key = `${internalTypeName}:${fieldName}`;
    this.internalTypeNameFieldNameToType.set(key, type);
  }

  public makeFieldType(
    internalTypeName: string,
    fieldName: string,
    descriptor: string,
  ): Type {
    let type = this.loadFieldTypeByInternalName(
      internalTypeName,
      fieldName,
      descriptor,
    );

    if (type === null) {
      const key = `${internalTypeName}:${fieldName}`;
      type = this.makeFromSignature(descriptor);
      this.internalTypeNameFieldNameToType.set(key, type);
    }

    return type as Type;
  }

  private loadFieldTypeByInternalName(
    internalTypeName: string,
    fieldName: string,
    descriptor: string,
  ): Type | null {
    const key = `${internalTypeName}:${fieldName}`;
    let type = this.internalTypeNameFieldNameToType.get(key) ?? null;

    if (type === null && this.loadFieldsAndMethods(internalTypeName)) {
      type = this.internalTypeNameFieldNameToType.get(key) ?? null;

      if (type === null) {
        const typeTypes = this.makeTypeTypes(internalTypeName);

        if (typeTypes !== null) {
          if (typeTypes.superType !== null) {
            type = this.loadFieldTypeByObjectType(
              typeTypes.superType,
              fieldName,
              descriptor,
            );
          }

          if (type === null && typeTypes.interfaces !== null) {
            if (typeTypes.interfaces.isList()) {
              for (const interfaceType of typeTypes.interfaces) {
                type = this.loadFieldTypeByObjectType(
                  castObjectType(interfaceType),
                  fieldName,
                  descriptor,
                );

                if (type !== null) {
                  break;
                }
              }
            } else {
              type = this.loadFieldTypeByObjectType(
                castObjectType(typeTypes.interfaces.getFirst()),
                fieldName,
                descriptor,
              );
            }
          }
        }
      }

      if (type !== null) {
        this.internalTypeNameFieldNameToType.set(key, type);
      }
    }

    return type;
  }

  private loadFieldTypeByObjectType(
    objectType: ObjectType,
    fieldName: string,
    descriptor: string,
  ): Type | null {
    if (objectType === null || objectType === undefined) {
      throw javaError("NullPointerException");
    }

    const internalTypeName = objectType.getInternalName();
    const typeArguments = objectType.getTypeArguments();
    let type = this.loadFieldTypeByInternalName(
      internalTypeName,
      fieldName,
      descriptor,
    );

    if (type !== null && typeArguments !== null) {
      const typeTypes = this.makeTypeTypes(internalTypeName);

      if (typeTypes !== null && typeTypes.typeParameters !== null) {
        const bindTypesToTypesVisitor = new BindTypesToTypesVisitor();
        const bindings = new Map<string | null, TypeArgument | null>();

        if (
          typeTypes.typeParameters.isList() &&
          typeArguments.isTypeArgumentList()
        ) {
          const iteratorTypeParameter = typeTypes.typeParameters.iterator();
          const iteratorTypeArgument =
            typeArguments.getTypeArgumentList().iterator();

          while (iteratorTypeParameter.hasNext()) {
            bindings.set(
              iteratorTypeParameter.next().getIdentifier(),
              iteratorTypeArgument.next(),
            );
          }
        } else {
          bindings.set(
            typeTypes.typeParameters.getFirst().getIdentifier(),
            typeArguments.getTypeArgumentFirst(),
          );
        }

        bindTypesToTypesVisitor.setBindings(bindings);
        bindTypesToTypesVisitor.init();
        type.acceptTypeVisitor(bindTypesToTypesVisitor);
        type = castType(bindTypesToTypesVisitor.getType());
      }
    }

    return type;
  }

  private loadMethodTypesByInternalName(
    internalTypeName: string,
    methodName: string,
    descriptor: string,
  ): MethodTypes | null {
    const key = `${internalTypeName}:${methodName}${descriptor}`;
    let methodTypes =
      this.internalTypeNameMethodNameDescriptorToMethodTypes.get(key) ?? null;

    if (methodTypes === null && this.loadFieldsAndMethods(internalTypeName)) {
      methodTypes =
        this.internalTypeNameMethodNameDescriptorToMethodTypes.get(key) ?? null;

      if (methodTypes === null) {
        const typeTypes = this.makeTypeTypes(internalTypeName);

        if (typeTypes !== null) {
          if (typeTypes.superType !== null) {
            methodTypes = this.loadMethodTypesByObjectType(
              typeTypes.superType,
              methodName,
              descriptor,
            );
          }

          if (methodTypes === null && typeTypes.interfaces !== null) {
            if (typeTypes.interfaces.isList()) {
              for (const interfaceType of typeTypes.interfaces) {
                methodTypes = this.loadMethodTypesByObjectType(
                  castObjectType(interfaceType),
                  methodName,
                  descriptor,
                );

                if (methodTypes !== null) {
                  break;
                }
              }
            } else {
              methodTypes = this.loadMethodTypesByObjectType(
                castObjectType(typeTypes.interfaces.getFirst()),
                methodName,
                descriptor,
              );
            }
          }
        }
      }

      if (methodTypes !== null) {
        this.internalTypeNameMethodNameDescriptorToMethodTypes.set(
          key,
          methodTypes,
        );
      }
    }

    return methodTypes;
  }

  private loadMethodTypesByObjectType(
    objectType: ObjectType,
    methodName: string,
    descriptor: string,
  ): MethodTypes | null {
    if (objectType === null || objectType === undefined) {
      throw javaError("NullPointerException");
    }

    const internalTypeName = objectType.getInternalName();
    const typeArguments = objectType.getTypeArguments();
    let methodTypes = this.loadMethodTypesByInternalName(
      internalTypeName,
      methodName,
      descriptor,
    );

    if (methodTypes !== null && typeArguments !== null) {
      const typeTypes = this.makeTypeTypes(internalTypeName);

      if (typeTypes !== null && typeTypes.typeParameters !== null) {
        const bindTypesToTypesVisitor = new BindTypesToTypesVisitor();
        const bindings = new Map<string | null, TypeArgument | null>();
        const newMethodTypes = new MethodTypes();

        if (
          typeTypes.typeParameters.isList() &&
          typeArguments.isTypeArgumentList()
        ) {
          const iteratorTypeParameter = typeTypes.typeParameters.iterator();
          const iteratorTypeArgument =
            typeArguments.getTypeArgumentList().iterator();

          while (iteratorTypeParameter.hasNext()) {
            bindings.set(
              iteratorTypeParameter.next().getIdentifier(),
              iteratorTypeArgument.next(),
            );
          }
        } else {
          bindings.set(
            typeTypes.typeParameters.getFirst().getIdentifier(),
            typeArguments.getTypeArgumentFirst(),
          );
        }

        bindTypesToTypesVisitor.setBindings(bindings);

        if (methodTypes.parameterTypes === null) {
          newMethodTypes.parameterTypes = null;
        } else {
          bindTypesToTypesVisitor.init();
          methodTypes.parameterTypes.acceptTypeVisitor(bindTypesToTypesVisitor);
          let baseType = bindTypesToTypesVisitor.getType();

          if (baseType === null) {
            throw javaError("NullPointerException");
          }

          if (baseType.isList() && baseType.isTypes()) {
            baseType = new UnmodifiableTypes(baseType.getList());
          }

          newMethodTypes.parameterTypes = baseType;
        }

        bindTypesToTypesVisitor.init();

        if (methodTypes.returnedType === null) {
          throw javaError("NullPointerException");
        }

        methodTypes.returnedType.acceptTypeVisitor(bindTypesToTypesVisitor);
        newMethodTypes.returnedType = castType(
          bindTypesToTypesVisitor.getType(),
        );
        newMethodTypes.typeParameters = null;
        newMethodTypes.exceptionTypes = methodTypes.exceptionTypes;
        methodTypes = newMethodTypes;
      }
    }

    return methodTypes;
  }

  private seedObjectType(descriptor: string, objectType: ObjectType): void {
    this.signatureToType.set(descriptor, objectType);
    this.descriptorToObjectType.set(descriptor, objectType);
    this.internalTypeNameToObjectType.set(
      objectType.getInternalName(),
      objectType,
    );
  }

  private parseTypeParameters(
    reader: SignatureReader,
  ): BaseTypeParameter<TypeParameter> | null {
    if (!reader.nextEqualsTo("<")) {
      return null;
    }

    reader.index++;
    const firstTypeParameter = this.parseTypeParameter(reader);

    if (firstTypeParameter === null) {
      throw new SignatureFormatException(reader.signature);
    }

    let nextTypeParameter = this.parseTypeParameter(reader);
    let typeParameters: BaseTypeParameter<TypeParameter>;

    if (nextTypeParameter === null) {
      typeParameters = firstTypeParameter;
    } else {
      const list = new TypeParameters();
      list.add(firstTypeParameter);

      do {
        list.add(nextTypeParameter);
        nextTypeParameter = this.parseTypeParameter(reader);
      } while (nextTypeParameter !== null);

      typeParameters = list;
    }

    if (reader.read() !== ">") {
      throw new SignatureFormatException(reader.signature);
    }

    return typeParameters;
  }

  private parseTypeParameter(reader: SignatureReader): TypeParameter | null {
    const firstIndex = reader.index;

    if (!reader.search(":")) {
      return null;
    }

    const identifier = reader.substring(firstIndex);
    let firstBound: Type | null = null;
    let types: UnmodifiableTypes | null = null;

    while (reader.nextEqualsTo(":")) {
      reader.index++;
      const bound = this.parseReferenceTypeSignature(reader);

      if (bound !== null && bound.getDescriptor() !== "Ljava/lang/Object;") {
        if (firstBound === null) {
          firstBound = bound;
        } else if (types === null) {
          types = new UnmodifiableTypes();
          types.add(firstBound);
          types.add(bound);
        } else {
          types.add(bound);
        }
      }
    }

    if (firstBound === null) {
      return new TypeParameter(identifier);
    }

    return new TypeParameterWithTypeBounds(
      identifier,
      types === null ? firstBound : types,
    );
  }

  private parseClassTypeSignature(
    reader: SignatureReader,
    dimension: number,
  ): ObjectType | null {
    if (!reader.nextEqualsTo("L")) {
      return null;
    }

    let index = ++reader.index;
    let endMarker = reader.searchEndMarker();

    if (endMarker === "") {
      throw new SignatureFormatException(reader.signature);
    }

    let internalTypeName = reader.substring(index);
    let objectType = this.makeFromInternalTypeName(internalTypeName);

    if (endMarker === "<") {
      reader.index++;
      objectType = objectType.createType(this.parseTypeArguments(reader));

      if (reader.read() !== ">") {
        throw new SignatureFormatException(reader.signature);
      }
    }

    while (reader.nextEqualsTo(".")) {
      index = ++reader.index;
      endMarker = reader.searchEndMarker();

      if (endMarker === "") {
        throw new SignatureFormatException(reader.signature);
      }

      let name: string | null = reader.substring(index);
      internalTypeName += `$${name}`;
      let qualifiedName: string | null;

      if (this.isJavaDigit(name.charAt(0))) {
        name = this.extractLocalClassName(name);
        qualifiedName = null;
      } else {
        qualifiedName = `${String(objectType.getQualifiedName())}.${name}`;
      }

      if (endMarker === "<") {
        reader.index++;
        const typeArguments = this.parseTypeArguments(reader);

        if (reader.read() !== ">") {
          return null;
        }

        objectType = new InnerObjectType(
          internalTypeName,
          qualifiedName,
          name as unknown as string,
          typeArguments,
          objectType,
        );
      } else {
        objectType = new InnerObjectType(
          internalTypeName,
          qualifiedName,
          name as unknown as string,
          objectType,
        );
      }
    }

    reader.index++;

    return dimension === 0
      ? objectType
      : (objectType.createType(dimension) as ObjectType);
  }

  private parseTypeArguments(reader: SignatureReader): BaseTypeArgument {
    const firstTypeArgument = this.parseTypeArgument(reader);

    if (firstTypeArgument === null) {
      throw new SignatureFormatException(reader.signature);
    }

    let nextTypeArgument = this.parseTypeArgument(reader);

    if (nextTypeArgument === null) {
      return firstTypeArgument;
    }

    const typeArguments = new TypeArguments();
    typeArguments.add(firstTypeArgument);

    do {
      typeArguments.add(nextTypeArgument);
      nextTypeArgument = this.parseTypeArgument(reader);
    } while (nextTypeArgument !== null);

    return typeArguments;
  }

  private parseTypeArgument(reader: SignatureReader): TypeArgument | null {
    switch (reader.read()) {
      case "+":
        return new WildcardExtendsTypeArgument(
          this.parseReferenceTypeSignature(reader),
        );
      case "-":
        return new WildcardSuperTypeArgument(
          this.parseReferenceTypeSignature(reader),
        );
      case "*":
        return WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT;
      default:
        reader.index--;
        return this.parseReferenceTypeSignature(reader);
    }
  }

  private parseReferenceTypeSignature(reader: SignatureReader): Type | null {
    if (!reader.available()) {
      return null;
    }

    let dimension = 0;
    let marker = reader.read();

    while (marker === "[") {
      dimension++;
      marker = reader.read();
    }

    switch (marker) {
      case "B":
        return dimension === 0
          ? PrimitiveType.TYPE_BYTE
          : PrimitiveType.TYPE_BYTE.createType(dimension);
      case "C":
        return dimension === 0
          ? PrimitiveType.TYPE_CHAR
          : PrimitiveType.TYPE_CHAR.createType(dimension);
      case "D":
        return dimension === 0
          ? PrimitiveType.TYPE_DOUBLE
          : PrimitiveType.TYPE_DOUBLE.createType(dimension);
      case "F":
        return dimension === 0
          ? PrimitiveType.TYPE_FLOAT
          : PrimitiveType.TYPE_FLOAT.createType(dimension);
      case "I":
        return dimension === 0
          ? PrimitiveType.TYPE_INT
          : PrimitiveType.TYPE_INT.createType(dimension);
      case "J":
        return dimension === 0
          ? PrimitiveType.TYPE_LONG
          : PrimitiveType.TYPE_LONG.createType(dimension);
      case "L":
        reader.index--;
        return this.parseClassTypeSignature(reader, dimension);
      case "S":
        return dimension === 0
          ? PrimitiveType.TYPE_SHORT
          : PrimitiveType.TYPE_SHORT.createType(dimension);
      case "T": {
        const index = reader.index;

        if (!reader.search(";")) {
          return null;
        }

        const identifier = reader.substring(index);
        reader.index++;
        return new GenericType(identifier, dimension);
      }
      case "V":
        return PrimitiveType.TYPE_VOID;
      case "Z":
        return dimension === 0
          ? PrimitiveType.TYPE_BOOLEAN
          : PrimitiveType.TYPE_BOOLEAN.createType(dimension);
      default:
        reader.index--;
        return null;
    }
  }

  private makeFromDescriptorWithoutBracket(descriptor: string): ObjectType {
    const primitiveObjectType =
      INTERNAL_NAME_TO_OBJECT_PRIMITIVE_TYPE.get(descriptor) ?? null;

    if (primitiveObjectType !== null) {
      return primitiveObjectType;
    }

    return this.makeFromInternalTypeName(
      descriptor.substring(1, descriptor.length - 1),
    );
  }

  private loadType(internalTypeName: string): ObjectType | null;
  private loadType(
    internalTypeName: string,
    data: Uint8Array | null,
  ): ObjectType | null;
  private loadType(
    internalTypeName: string,
    data?: Uint8Array | null,
  ): ObjectType | null {
    if (arguments.length === 2) {
      if (data === null || data === undefined) {
        return null;
      }

      const reader = new ClassFileReader(data);
      const constants = this.loadClassFile(internalTypeName, reader);

      this.skipMembers(reader);
      this.skipMembers(reader);

      let outerTypeName: string | null = null;
      let outerObjectType: ObjectType | null = null;
      const count = reader.readUnsignedShort();

      for (let index = 0; index < count; index++) {
        const attributeNameIndex = reader.readUnsignedShort();
        const attributeLength = reader.readInt();

        if (this.getConstant(constants, attributeNameIndex) === "InnerClasses") {
          const innerClassesCount = reader.readUnsignedShort();

          for (let innerIndex = 0; innerIndex < innerClassesCount; innerIndex++) {
            const innerTypeIndex = reader.readUnsignedShort();
            const outerTypeIndex = reader.readUnsignedShort();

            reader.skip(2 * 2);

            const innerTypeName = this.getClassName(constants, innerTypeIndex);

            if (innerTypeName === null) {
              throw javaError("NullPointerException");
            }

            if (innerTypeName === internalTypeName) {
              if (outerTypeIndex === 0) {
                const lastDollar = internalTypeName.lastIndexOf("$");

                if (lastDollar !== -1) {
                  outerTypeName = internalTypeName.substring(0, lastDollar);
                  outerObjectType = this.loadType(outerTypeName);
                }
              } else {
                outerTypeName = this.getClassName(constants, outerTypeIndex);
                outerObjectType = this.loadType(
                  outerTypeName as unknown as string,
                );
              }

              break;
            }
          }

          break;
        }

        reader.skip(attributeLength);
      }

      if (outerObjectType === null) {
        const lastSlash = internalTypeName.lastIndexOf("/");
        const qualifiedName = internalTypeName.replaceAll("/", ".");
        const name = qualifiedName.substring(lastSlash + 1);

        return new ObjectType(internalTypeName, qualifiedName, name);
      }

      let index: number;

      if (internalTypeName.length > (outerTypeName as string).length + 1) {
        index = (outerTypeName as string).length;
      } else {
        index = internalTypeName.lastIndexOf("$");
      }

      let innerName: string | null = internalTypeName.substring(index + 1);

      if (innerName.length === 0) {
        throw javaError(
          "StringIndexOutOfBoundsException",
          "String index out of range: 0",
        );
      }

      if (this.isJavaDigit(innerName.charAt(0))) {
        innerName = this.extractLocalClassName(innerName);
        return new InnerObjectType(
          internalTypeName,
          null,
          innerName as unknown as string,
          outerObjectType,
        );
      }

      const qualifiedName = `${String(
        outerObjectType.getQualifiedName(),
      )}.${innerName}`;
      return new InnerObjectType(
        internalTypeName,
        qualifiedName,
        innerName,
        outerObjectType,
      );
    }

    let objectType =
      this.internalTypeNameToObjectType.get(internalTypeName) ?? null;

    if (objectType === null) {
      try {
        if (this.loader.canLoad(internalTypeName)) {
          objectType = this.loadType(
            internalTypeName,
            this.loader.load(internalTypeName),
          );
          this.internalTypeNameToObjectType.set(internalTypeName, objectType);
        } else if (this.classPathLoader.canLoad(internalTypeName)) {
          objectType = this.loadType(
            internalTypeName,
            this.classPathLoader.load(internalTypeName),
          );
          this.internalTypeNameToObjectType.set(internalTypeName, objectType);
        }
      } catch {
        // Java reports these only through an assertion expression. Assertions are
        // disabled in the production TypeScript runtime, so the exception is swallowed.
      }
    }

    return objectType;
  }

  private loadFieldsAndMethods(internalTypeName: string): boolean;
  private loadFieldsAndMethods(
    internalTypeName: string,
    data: Uint8Array | null,
  ): void;
  private loadFieldsAndMethods(
    internalTypeName: string,
    data?: Uint8Array | null,
  ): boolean | void {
    if (arguments.length === 2) {
      if (data === null || data === undefined) {
        return;
      }

      const reader = new ClassFileReader(data);
      const constants = this.loadClassFile(internalTypeName, reader);

      let count = reader.readUnsignedShort();

      for (let index = 0; index < count; index++) {
        reader.skip(2);

        const nameIndex = reader.readUnsignedShort();
        const descriptorIndex = reader.readUnsignedShort();
        let signature: string | null = null;
        const attributeCount = reader.readUnsignedShort();

        for (
          let attributeIndex = 0;
          attributeIndex < attributeCount;
          attributeIndex++
        ) {
          const attributeNameIndex = reader.readUnsignedShort();
          const attributeLength = reader.readInt();

          if (
            this.getConstant(constants, attributeNameIndex) === "Signature"
          ) {
            const value = this.getConstant(
              constants,
              reader.readUnsignedShort(),
            );

            if (value !== null && typeof value !== "string") {
              throw javaError("ClassCastException");
            }

            signature = value;
          } else {
            reader.skip(attributeLength);
          }
        }

        const name = this.getConstant(constants, nameIndex);
        const descriptor = this.getConstant(constants, descriptorIndex);

        if (name !== null && typeof name !== "string") {
          throw javaError("ClassCastException");
        }
        if (descriptor !== null && typeof descriptor !== "string") {
          throw javaError("ClassCastException");
        }

        const key = `${internalTypeName}:${String(name)}`;
        this.internalTypeNameFieldNameToType.set(
          key,
          this.makeFromSignature(
            (signature === null ? descriptor : signature) as string,
          ),
        );
      }

      count = reader.readUnsignedShort();

      for (let index = 0; index < count; index++) {
        reader.skip(2);

        const nameIndex = reader.readUnsignedShort();
        const descriptorIndex = reader.readUnsignedShort();
        let signature: string | null = null;
        let exceptionTypeNames: (string | null)[] | null = null;
        const attributeCount = reader.readUnsignedShort();

        for (
          let attributeIndex = 0;
          attributeIndex < attributeCount;
          attributeIndex++
        ) {
          const attributeNameIndex = reader.readUnsignedShort();
          const attributeLength = reader.readInt();
          const attributeName = this.getConstant(
            constants,
            attributeNameIndex,
          );

          if (attributeName !== null && typeof attributeName !== "string") {
            throw javaError("ClassCastException");
          }

          switch (attributeName) {
            case "Signature": {
              const value = this.getConstant(
                constants,
                reader.readUnsignedShort(),
              );

              if (value !== null && typeof value !== "string") {
                throw javaError("ClassCastException");
              }

              signature = value;
              break;
            }
            case "Exceptions": {
              const exceptionCount = reader.readUnsignedShort();

              if (exceptionCount > 0) {
                exceptionTypeNames = new Array<string | null>(exceptionCount);

                for (
                  let exceptionIndex = 0;
                  exceptionIndex < exceptionCount;
                  exceptionIndex++
                ) {
                  exceptionTypeNames[exceptionIndex] = this.getClassName(
                    constants,
                    reader.readUnsignedShort(),
                  );
                }
              }
              break;
            }
            default:
              reader.skip(attributeLength);
              break;
          }
        }

        const name = this.getConstant(constants, nameIndex);
        const descriptor = this.getConstant(constants, descriptorIndex);

        if (name !== null && typeof name !== "string") {
          throw javaError("ClassCastException");
        }
        if (descriptor !== null && typeof descriptor !== "string") {
          throw javaError("ClassCastException");
        }

        const methodTypes =
          signature === null
            ? this.parseMethodSignatureText(
                descriptor as string,
                exceptionTypeNames,
              )
            : this.parseMethodDescriptorAndSignature(
                descriptor as string,
                signature,
                exceptionTypeNames,
              );
        const key = `${internalTypeName}:${String(name)}${String(descriptor)}`;
        this.internalTypeNameMethodNameDescriptorToMethodTypes.set(
          key,
          methodTypes,
        );

        const parameterCount =
          methodTypes.parameterTypes === null
            ? 0
            : methodTypes.parameterTypes.size();
        const parameterKey = `${internalTypeName}:${String(
          name,
        )}:${String(parameterCount)}`;
        let parameterTypes =
          this.internalTypeNameMethodNameParameterCountToDeclaredParameterTypes.get(
            parameterKey,
          );

        if (parameterCount > 0) {
          if (parameterTypes === undefined) {
            parameterTypes = new JavaBaseTypeSet();
            this.internalTypeNameMethodNameParameterCountToDeclaredParameterTypes.set(
              parameterKey,
              parameterTypes,
            );
          }

          parameterTypes.add(methodTypes.parameterTypes as BaseType);
        } else if (parameterTypes === undefined) {
          this.internalTypeNameMethodNameParameterCountToDeclaredParameterTypes.set(
            parameterKey,
            JavaBaseTypeSet.EMPTY,
          );
        }
      }

      return;
    }

    try {
      if (this.loader.canLoad(internalTypeName)) {
        this.loadFieldsAndMethods(
          internalTypeName,
          this.loader.load(internalTypeName),
        );
        return true;
      }

      if (this.classPathLoader.canLoad(internalTypeName)) {
        this.loadFieldsAndMethods(
          internalTypeName,
          this.classPathLoader.load(internalTypeName),
        );
        return true;
      }
    } catch {
      // Java reports these only through an assertion expression. Assertions are
      // disabled in the production TypeScript runtime, so the exception is swallowed.
    }

    return false;
  }

  private loadClassFile(
    internalTypeName: string,
    reader: ClassFileReader,
  ): ClassFileConstant[] | null {
    const magic = reader.readInt();

    if (magic !== ClassFileReader.JAVA_MAGIC_NUMBER) {
      throw new ClassFileFormatException("Invalid CLASS file");
    }

    reader.skip(2 * 2);
    const constants = this.loadConstants(reader);

    reader.skip(2 * 2);

    const superClassIndex = reader.readUnsignedShort();
    const superClassName =
      superClassIndex === 0
        ? null
        : this.getClassName(constants, superClassIndex);

    const count = reader.readUnsignedShort();
    const superClassAndInterfaceNames = new Array<string | null>(count + 1);
    superClassAndInterfaceNames[0] = superClassName;

    for (let index = 1; index <= count; index++) {
      superClassAndInterfaceNames[index] = this.getClassName(
        constants,
        reader.readUnsignedShort(),
      );
    }

    this.hierarchy.set(internalTypeName, superClassAndInterfaceNames);
    return constants;
  }

  private skipMembers(reader: ClassFileReader): void {
    const count = reader.readUnsignedShort();

    for (let index = 0; index < count; index++) {
      reader.skip(3 * 2);
      this.skipAttributes(reader);
    }
  }

  private loadConstants(reader: ClassFileReader): ClassFileConstant[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const constants = new Array<ClassFileConstant>(count).fill(null);

    for (let index = 1; index < count; index++) {
      const tag = reader.readByte();

      switch (tag) {
        case 1:
          constants[index] = reader.readUTF8();
          break;
        case 7:
          constants[index] = reader.readUnsignedShort();
          break;
        case 8:
        case 16:
        case 19:
        case 20:
          reader.skip(2);
          break;
        case 15:
          reader.skip(3);
          break;
        case 3:
        case 4:
        case 9:
        case 10:
        case 11:
        case 12:
        case 17:
        case 18:
          reader.skip(4);
          break;
        case 5:
        case 6:
          reader.skip(8);
          index++;
          break;
        default:
          throw new ClassFileFormatException("Invalid constant pool entry");
      }
    }

    return constants;
  }

  private skipAttributes(reader: ClassFileReader): void {
    const count = reader.readUnsignedShort();

    for (let index = 0; index < count; index++) {
      reader.skip(2);
      const attributeLength = reader.readInt();
      reader.skip(attributeLength);
    }
  }

  private getConstant(
    constants: ClassFileConstant[] | null,
    index: number,
  ): ClassFileConstant {
    if (constants === null) {
      throw javaError("NullPointerException");
    }
    if (index < 0 || index >= constants.length) {
      throw javaError(
        "ArrayIndexOutOfBoundsException",
        `Index ${index} out of bounds for length ${constants.length}`,
      );
    }

    return constants[index] as ClassFileConstant;
  }

  private getClassName(
    constants: ClassFileConstant[] | null,
    classIndex: number,
  ): string | null {
    if (constants === null) {
      throw javaError("NullPointerException");
    }
    if (classIndex < 0 || classIndex >= constants.length) {
      throw javaError(
        "ArrayIndexOutOfBoundsException",
        `Index ${classIndex} out of bounds for length ${constants.length}`,
      );
    }

    const nameIndex = constants[classIndex];

    if (nameIndex === null) {
      throw javaError("NullPointerException");
    }

    if (typeof nameIndex !== "number") {
      throw javaError("ClassCastException");
    }
    if (nameIndex < 0 || nameIndex >= constants.length) {
      throw javaError(
        "ArrayIndexOutOfBoundsException",
        `Index ${nameIndex} out of bounds for length ${constants.length}`,
      );
    }

    const name = constants[nameIndex];

    if (name === null) {
      return null;
    }

    if (typeof name !== "string") {
      throw javaError("ClassCastException");
    }

    return name;
  }

  public matchCount(
    internalTypeName: string,
    name: string,
    parameterCount: number,
    constructor: boolean,
  ): number;
  public matchCount(
    typeBounds: Map<string, BaseType>,
    internalTypeName: string,
    name: string,
    parameters: BaseExpression,
    constructor: boolean,
  ): number;
  public matchCount(
    internalTypeNameOrTypeBounds: string | Map<string, BaseType>,
    nameOrInternalTypeName: string,
    parameterCountOrName: number | string,
    constructorOrParameters: boolean | BaseExpression,
    constructor?: boolean,
  ): number {
    if (arguments.length === 4) {
      const internalTypeName = internalTypeNameOrTypeBounds as string;
      const name = nameOrInternalTypeName;
      const parameterCount = parameterCountOrName as number;
      const constructorFlag = constructorOrParameters as boolean;
      const suffixKey = `:${name}:${String(parameterCount | 0)}`;

      return this.getSetOfParameterTypes(
        internalTypeName,
        suffixKey,
        constructorFlag,
      ).size();
    }

    const typeBounds = internalTypeNameOrTypeBounds as Map<string, BaseType>;
    const internalTypeName = nameOrInternalTypeName;
    const name = parameterCountOrName as string;
    const parameters = constructorOrParameters as BaseExpression;

    if (parameters === null || parameters === undefined) {
      throw javaError("NullPointerException");
    }

    const parameterCount = parameters.size();
    const suffixKey = `:${name}:${String(parameterCount)}`;
    const parameterTypeCandidates = this.getSetOfParameterTypes(
      internalTypeName,
      suffixKey,
      constructor as boolean,
    );

    if (parameterCount === 0 || parameterTypeCandidates.size() <= 1) {
      return parameterTypeCandidates.size();
    }

    let counter = 0;

    for (const parameterTypes of parameterTypeCandidates) {
      if (this.matchesParameters(typeBounds, parameterTypes, parameters)) {
        counter++;
      }
    }

    return counter;
  }

  private matchesParameters(
    typeBounds: Map<string, BaseType>,
    parameterTypes: BaseType,
    parameters: BaseExpression,
  ): boolean {
    if (parameterTypes.size() !== parameters.size()) {
      return false;
    }

    switch (parameterTypes.size()) {
      case 0:
        return true;
      case 1:
        return this.matchesType(
          typeBounds,
          parameterTypes.getFirst(),
          parameters.getFirst().getType(),
        );
      default: {
        const typeIterator = parameterTypes.getList().iterator();
        const expressionIterator = parameters.getList().iterator();

        while (typeIterator.hasNext()) {
          if (
            !this.matchesType(
              typeBounds,
              typeIterator.next(),
              expressionIterator.next().getType(),
            )
          ) {
            return false;
          }
        }

        return true;
      }
    }
  }

  private matchesType(
    typeBounds: Map<string, BaseType>,
    leftType: Type,
    rightType: Type,
  ): boolean {
    if (javaTypeEquals(leftType, rightType)) {
      return true;
    }

    if (leftType.isPrimitiveType()) {
      if (rightType === null || rightType === undefined) {
        throw javaError("NullPointerException");
      }

      if (rightType.isPrimitiveType()) {
        if (!(leftType instanceof PrimitiveType)) {
          throw javaError("ClassCastException");
        }
        if (!(rightType instanceof PrimitiveType)) {
          throw javaError("ClassCastException");
        }

        return (leftType.getFlags() | rightType.getFlags()) !== 0;
      }
    }

    if (leftType.isObjectType()) {
      if (rightType === null || rightType === undefined) {
        throw javaError("NullPointerException");
      }

      if (rightType.isObjectType()) {
        return this.isAssignable(
          typeBounds,
          castObjectType(leftType),
          castObjectType(rightType),
        );
      }
    }

    return false;
  }

  private getSetOfParameterTypes(
    internalTypeName: string,
    suffixKey: string,
    constructor: boolean,
  ): JavaBaseTypeSet {
    const key = `${internalTypeName}${suffixKey}`;
    let parameterTypes =
      this.internalTypeNameMethodNameParameterCountToParameterTypes.get(key);

    if (parameterTypes === undefined) {
      parameterTypes = new JavaBaseTypeSet();

      if (!constructor) {
        const typeTypes = this.makeTypeTypes(internalTypeName);

        if (typeTypes !== null && typeTypes.superType !== null) {
          parameterTypes.addAll(
            this.getSetOfParameterTypes(
              typeTypes.superType.getInternalName(),
              suffixKey,
              constructor,
            ),
          );
        }
      }

      let declaredParameterTypes =
        this.internalTypeNameMethodNameParameterCountToDeclaredParameterTypes.get(
          key,
        );

      if (
        declaredParameterTypes === undefined &&
        this.loadFieldsAndMethods(internalTypeName)
      ) {
        declaredParameterTypes =
          this.internalTypeNameMethodNameParameterCountToDeclaredParameterTypes.get(
            key,
          );
      }

      if (declaredParameterTypes !== undefined) {
        parameterTypes.addAll(declaredParameterTypes);
      }

      this.internalTypeNameMethodNameParameterCountToParameterTypes.set(
        key,
        parameterTypes,
      );
    }

    return parameterTypes;
  }

  private create(internalTypeName: string): ObjectType {
    const lastSlash = internalTypeName.lastIndexOf("/");
    const lastDollar = internalTypeName.lastIndexOf("$");
    let objectType: ObjectType;

    if (lastSlash < lastDollar) {
      const outerTypeName = internalTypeName.substring(0, lastDollar);
      const outerObjectType = this.create(outerTypeName);
      let innerName: string | null = internalTypeName.substring(
        outerTypeName.length + 1,
      );

      if (innerName.length === 0) {
        const qualifiedName = internalTypeName.replaceAll("/", ".");
        const name = qualifiedName.substring(lastSlash + 1);
        objectType = new ObjectType(internalTypeName, qualifiedName, name);
      } else if (this.isJavaDigit(innerName.charAt(0))) {
        innerName = this.extractLocalClassName(innerName);
        objectType = new InnerObjectType(
          internalTypeName,
          null,
          innerName as unknown as string,
          outerObjectType,
        );
      } else {
        const qualifiedName = `${String(
          outerObjectType.getQualifiedName(),
        )}.${innerName}`;
        objectType = new InnerObjectType(
          internalTypeName,
          qualifiedName,
          innerName,
          outerObjectType,
        );
      }
    } else {
      const qualifiedName = internalTypeName.replaceAll("/", ".");
      const name = qualifiedName.substring(lastSlash + 1);
      objectType = new ObjectType(internalTypeName, qualifiedName, name);
    }

    this.internalTypeNameToObjectType.set(internalTypeName, objectType);
    return objectType;
  }

  private extractLocalClassName(name: string): string | null {
    if (!this.isJavaDigit(name.charAt(0))) {
      return name;
    }

    let index = 0;

    while (index < name.length && this.isJavaDigit(name.charAt(index))) {
      index++;
    }

    return index === name.length ? null : name.substring(index);
  }

  private isJavaDigit(character: string): boolean {
    return /^\p{Nd}$/u.test(character);
  }
}
