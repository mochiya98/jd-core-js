/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type {
  DefaultList,
  JavaIterator,
} from "../../../util/DefaultList.ts";
import type { BaseType } from "./BaseType.ts";
import type { BaseTypeArgument } from "./BaseTypeArgument.ts";
import type { Type as TypeProtocol } from "./Type.ts";
import type { TypeArgument as TypeArgumentProtocol } from "./TypeArgument.ts";
import type { TypeArgumentVisitor } from "./TypeArgumentVisitor.ts";
import type { TypeVisitor } from "./TypeVisitor.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function javaStringHashCode(value: string): number {
  let result = 0;

  for (let index = 0; index < value.length; index++) {
    result = (Math.imul(31, result) + value.charCodeAt(index)) | 0;
  }

  return result;
}

let nextIdentityHash = 1;
const identityHashes = new WeakMap<object, number>();

function javaObjectEquals(left: object, right: unknown): boolean {
  const equals = (left as { equals?: (other: unknown) => boolean }).equals;
  return typeof equals === "function" ? equals.call(left, right) : left === right;
}

function javaObjectHashCode(value: object): number {
  const hashCode = (value as { hashCode?: () => number }).hashCode;

  if (typeof hashCode === "function") {
    return hashCode.call(value) | 0;
  }

  const existing = identityHashes.get(value);

  if (existing !== undefined) {
    return existing;
  }

  const assigned = nextIdentityHash | 0;
  nextIdentityHash = (nextIdentityHash + 1) | 0;
  identityHashes.set(value, assigned);
  return assigned;
}

function createDescriptor(descriptor: string, dimension: number): string {
  switch (dimension) {
    case 0:
      return descriptor;
    case 1:
      return `[${descriptor}`;
    case 2:
      return `[[${descriptor}`;
    default:
      if (dimension < 0) {
        throw javaError("NegativeArraySizeException", String(dimension));
      }

      return `${"[".repeat(dimension)}${descriptor}`;
  }
}

abstract class TypeArgumentRuntime implements TypeArgumentProtocol {
  public abstract acceptTypeArgumentVisitor(visitor: TypeArgumentVisitor): void;

  public isTypeArgumentAssignableFrom(
    _typeBounds: Map<string, BaseType>,
    _typeArgument: BaseTypeArgument,
  ): boolean {
    return false;
  }

  public isTypeArgumentList(): boolean {
    return false;
  }

  public getTypeArgumentFirst(): TypeArgumentProtocol {
    return this as unknown as TypeArgumentProtocol;
  }

  public getTypeArgumentList(): DefaultList<TypeArgumentProtocol> {
    throw javaError("ClassCastException");
  }

  public typeArgumentSize(): number {
    return 1;
  }

  public isGenericTypeArgument(): boolean {
    return false;
  }

  public isInnerObjectTypeArgument(): boolean {
    return false;
  }

  public isObjectTypeArgument(): boolean {
    return false;
  }

  public isPrimitiveTypeArgument(): boolean {
    return false;
  }

  public isWildcardExtendsTypeArgument(): boolean {
    return false;
  }

  public isWildcardSuperTypeArgument(): boolean {
    return false;
  }

  public isWildcardTypeArgument(): boolean {
    return false;
  }

  public getType(): TypeProtocol {
    return ObjectType.TYPE_UNDEFINED_OBJECT;
  }
}

abstract class TypeRuntime
  extends TypeArgumentRuntime
  implements TypeProtocol
{
  public abstract getName(): string;

  public abstract getDescriptor(): string;

  public abstract getDimension(): number;

  public abstract createType(dimension: number): TypeProtocol;

  public abstract acceptTypeVisitor(visitor: TypeVisitor): void;

  public isList(): boolean {
    return false;
  }

  public getFirst(): TypeProtocol {
    return this;
  }

  public getLast(): TypeProtocol {
    return this;
  }

  public getList(): DefaultList<TypeProtocol> {
    throw javaError("UnsupportedOperationException");
  }

  public size(): number {
    return 1;
  }

  public iterator(): JavaIterator<TypeProtocol> {
    let hasNext = true;
    const value: TypeProtocol = this;

    return {
      hasNext: (): boolean => hasNext,
      next: (): TypeProtocol => {
        if (hasNext) {
          hasNext = false;
          return value;
        }

        throw javaError("NoSuchElementException");
      },
      remove: (): void => {
        throw javaError("UnsupportedOperationException");
      },
    };
  }

  public [Symbol.iterator](): Iterator<TypeProtocol> {
    const iterator = this.iterator();

    return {
      next: (): IteratorResult<TypeProtocol> => {
        if (!iterator.hasNext()) {
          return { done: true, value: undefined };
        }

        return { done: false, value: iterator.next() };
      },
    };
  }

  public isGenericType(): boolean {
    return false;
  }

  public isInnerObjectType(): boolean {
    return false;
  }

  public isObjectType(): boolean {
    return false;
  }

  public isPrimitiveType(): boolean {
    return false;
  }

  public isTypes(): boolean {
    return false;
  }

  public getOuterType(): TypeProtocol {
    return ObjectType.TYPE_UNDEFINED_OBJECT;
  }

  public getInternalName(): string {
    return "";
  }
}

export class PrimitiveType extends TypeRuntime {
  public static readonly FLAG_BOOLEAN = 1;
  public static readonly FLAG_CHAR = 2;
  public static readonly FLAG_FLOAT = 4;
  public static readonly FLAG_DOUBLE = 8;
  public static readonly FLAG_BYTE = 16;
  public static readonly FLAG_SHORT = 32;
  public static readonly FLAG_INT = 64;
  public static readonly FLAG_LONG = 128;
  public static readonly FLAG_VOID = 256;

  public static readonly TYPE_BOOLEAN = new PrimitiveType(
    "boolean",
    PrimitiveType.FLAG_BOOLEAN,
    PrimitiveType.FLAG_BOOLEAN,
    PrimitiveType.FLAG_BOOLEAN,
  );
  public static readonly TYPE_BYTE = new PrimitiveType(
    "byte",
    PrimitiveType.FLAG_BYTE,
    PrimitiveType.FLAG_BYTE,
    PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_INT |
      PrimitiveType.FLAG_SHORT,
  );
  public static readonly TYPE_CHAR = new PrimitiveType(
    "char",
    PrimitiveType.FLAG_CHAR,
    PrimitiveType.FLAG_CHAR,
    PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_INT,
  );
  public static readonly TYPE_DOUBLE = new PrimitiveType(
    "double",
    PrimitiveType.FLAG_DOUBLE,
    PrimitiveType.FLAG_DOUBLE,
    PrimitiveType.FLAG_DOUBLE,
  );
  public static readonly TYPE_FLOAT = new PrimitiveType(
    "float",
    PrimitiveType.FLAG_FLOAT,
    PrimitiveType.FLAG_FLOAT,
    PrimitiveType.FLAG_FLOAT,
  );
  public static readonly TYPE_INT = new PrimitiveType(
    "int",
    PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_INT |
      PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT,
    PrimitiveType.FLAG_INT,
  );
  public static readonly TYPE_LONG = new PrimitiveType(
    "long",
    PrimitiveType.FLAG_LONG,
    PrimitiveType.FLAG_LONG,
    PrimitiveType.FLAG_LONG,
  );
  public static readonly TYPE_SHORT = new PrimitiveType(
    "short",
    PrimitiveType.FLAG_SHORT,
    PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_BYTE,
    PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT,
  );
  public static readonly TYPE_VOID = new PrimitiveType(
    "void",
    PrimitiveType.FLAG_VOID,
    PrimitiveType.FLAG_VOID,
    PrimitiveType.FLAG_VOID,
  );

  public static readonly MAYBE_CHAR_TYPE = new PrimitiveType(
    "maybe_char",
    PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_CHAR | PrimitiveType.FLAG_INT,
  );
  public static readonly MAYBE_SHORT_TYPE = new PrimitiveType(
    "maybe_short",
    PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
  );
  public static readonly MAYBE_BYTE_TYPE = new PrimitiveType(
    "maybe_byte",
    PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
  );
  public static readonly MAYBE_BOOLEAN_TYPE = new PrimitiveType(
    "maybe_boolean",
    PrimitiveType.FLAG_BOOLEAN |
      PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_BOOLEAN |
      PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_BOOLEAN |
      PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_CHAR |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
  );
  public static readonly MAYBE_NEGATIVE_BYTE_TYPE = new PrimitiveType(
    "maybe_negative_byte",
    PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
  );
  public static readonly MAYBE_NEGATIVE_SHORT_TYPE = new PrimitiveType(
    "maybe_negative_short",
    PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT,
  );
  public static readonly MAYBE_INT_TYPE = new PrimitiveType(
    "maybe_int",
    PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_INT,
  );
  public static readonly MAYBE_NEGATIVE_BOOLEAN_TYPE = new PrimitiveType(
    "maybe_negative_boolean",
    PrimitiveType.FLAG_BOOLEAN |
      PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_BOOLEAN |
      PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
    PrimitiveType.FLAG_BOOLEAN |
      PrimitiveType.FLAG_BYTE |
      PrimitiveType.FLAG_SHORT |
      PrimitiveType.FLAG_INT,
  );

  protected static readonly descriptorToType: Array<PrimitiveType | null> =
    new Array<PrimitiveType | null>(
      "Z".charCodeAt(0) - "B".charCodeAt(0) + 1,
    ).fill(null);

  static {
    PrimitiveType.descriptorToType[
      "B".charCodeAt(0) - "B".charCodeAt(0)
    ] = PrimitiveType.TYPE_BYTE;
    PrimitiveType.descriptorToType[
      "C".charCodeAt(0) - "B".charCodeAt(0)
    ] = PrimitiveType.TYPE_CHAR;
    PrimitiveType.descriptorToType[
      "D".charCodeAt(0) - "B".charCodeAt(0)
    ] = PrimitiveType.TYPE_DOUBLE;
    PrimitiveType.descriptorToType[
      "F".charCodeAt(0) - "B".charCodeAt(0)
    ] = PrimitiveType.TYPE_FLOAT;
    PrimitiveType.descriptorToType[
      "I".charCodeAt(0) - "B".charCodeAt(0)
    ] = PrimitiveType.TYPE_INT;
    PrimitiveType.descriptorToType[
      "J".charCodeAt(0) - "B".charCodeAt(0)
    ] = PrimitiveType.TYPE_LONG;
    PrimitiveType.descriptorToType[
      "S".charCodeAt(0) - "B".charCodeAt(0)
    ] = PrimitiveType.TYPE_SHORT;
    PrimitiveType.descriptorToType[
      "V".charCodeAt(0) - "B".charCodeAt(0)
    ] = PrimitiveType.TYPE_VOID;
    PrimitiveType.descriptorToType[
      "Z".charCodeAt(0) - "B".charCodeAt(0)
    ] = PrimitiveType.TYPE_BOOLEAN;
  }

  protected readonly name: string;
  protected readonly flags: number;
  protected readonly leftFlags: number;
  protected readonly rightFlags: number;
  protected readonly descriptor: string;

  protected constructor(primitiveType: PrimitiveType);
  protected constructor(
    name: string,
    flags: number,
    leftFlags: number,
    rightFlags: number,
  );
  protected constructor(
    nameOrPrimitiveType: string | PrimitiveType,
    flags?: number,
    leftFlags?: number,
    rightFlags?: number,
  ) {
    super();

    if (nameOrPrimitiveType instanceof PrimitiveType) {
      this.name = nameOrPrimitiveType.name;
      this.flags = nameOrPrimitiveType.flags;
      this.leftFlags = nameOrPrimitiveType.leftFlags;
      this.rightFlags = nameOrPrimitiveType.rightFlags;
    } else {
      this.name = nameOrPrimitiveType;
      this.flags = flags! | 0;
      this.leftFlags = leftFlags! | 0;
      this.rightFlags = rightFlags! | 0;
    }

    if ((this.flags & PrimitiveType.FLAG_DOUBLE) !== 0) {
      this.descriptor = "D";
    } else if ((this.flags & PrimitiveType.FLAG_FLOAT) !== 0) {
      this.descriptor = "F";
    } else if ((this.flags & PrimitiveType.FLAG_LONG) !== 0) {
      this.descriptor = "J";
    } else if ((this.flags & PrimitiveType.FLAG_BOOLEAN) !== 0) {
      this.descriptor = "Z";
    } else if ((this.flags & PrimitiveType.FLAG_BYTE) !== 0) {
      this.descriptor = "B";
    } else if ((this.flags & PrimitiveType.FLAG_CHAR) !== 0) {
      this.descriptor = "C";
    } else if ((this.flags & PrimitiveType.FLAG_SHORT) !== 0) {
      this.descriptor = "S";
    } else {
      this.descriptor = "I";
    }
  }

  public static getPrimitiveType(
    primitiveDescriptor: string,
  ): PrimitiveType | null {
    const index =
      primitiveDescriptor.charCodeAt(0) - "B".charCodeAt(0);

    if (index < 0 || index >= PrimitiveType.descriptorToType.length) {
      throw javaError(
        "ArrayIndexOutOfBoundsException",
        `Index ${index} out of bounds for length ${PrimitiveType.descriptorToType.length}`,
      );
    }

    return PrimitiveType.descriptorToType[index] ?? null;
  }

  public override getName(): string {
    return this.name;
  }

  public override getDescriptor(): string {
    return this.descriptor;
  }

  public override getDimension(): number {
    return 0;
  }

  public getFlags(): number {
    return this.flags;
  }

  public getLeftFlags(): number {
    return this.leftFlags;
  }

  public getRightFlags(): number {
    return this.rightFlags;
  }

  public override createType(dimension: number): TypeProtocol {
    const javaDimension = dimension | 0;

    if (javaDimension === 0) {
      return this;
    }

    return new ObjectType(this.descriptor, javaDimension);
  }

  public equals(other: unknown): boolean {
    return (
      this === other ||
      (other instanceof PrimitiveType &&
        this.constructor === other.constructor &&
        this.flags === other.flags)
    );
  }

  public hashCode(): number {
    return (750039781 + this.flags) | 0;
  }

  public override acceptTypeVisitor(visitor: TypeVisitor): void {
    visitor.visitPrimitiveType(this);
  }

  public override acceptTypeArgumentVisitor(
    visitor: TypeArgumentVisitor,
  ): void {
    visitor.visitPrimitiveType(this);
  }

  public override isTypeArgumentAssignableFrom(
    _typeBounds: Map<string, BaseType>,
    typeArgument: BaseTypeArgument,
  ): boolean {
    return this.equals(typeArgument);
  }

  public override isPrimitiveType(): boolean {
    return true;
  }

  public override isPrimitiveTypeArgument(): boolean {
    return true;
  }

  public override toString(): string {
    return `PrimitiveType{primitive=${this.name}}`;
  }

  public getJavaPrimitiveFlags(): number {
    if ((this.flags & PrimitiveType.FLAG_BOOLEAN) !== 0) {
      return PrimitiveType.FLAG_BOOLEAN;
    }
    if ((this.flags & PrimitiveType.FLAG_INT) !== 0) {
      return PrimitiveType.FLAG_INT;
    }
    if ((this.flags & PrimitiveType.FLAG_CHAR) !== 0) {
      return PrimitiveType.FLAG_CHAR;
    }
    if ((this.flags & PrimitiveType.FLAG_SHORT) !== 0) {
      return PrimitiveType.FLAG_SHORT;
    }
    if ((this.flags & PrimitiveType.FLAG_BYTE) !== 0) {
      return PrimitiveType.FLAG_BYTE;
    }

    return this.flags;
  }
}

export class GenericType extends TypeRuntime {
  protected name: string;
  protected dimension: number;

  public constructor(name: string, dimension = 0) {
    super();
    this.name = name;
    this.dimension = dimension | 0;
  }

  public override getName(): string {
    return this.name;
  }

  public override getDescriptor(): string {
    return this.name;
  }

  public override getDimension(): number {
    return this.dimension;
  }

  public override createType(dimension: number): TypeProtocol {
    const javaDimension = dimension | 0;
    return this.dimension === javaDimension
      ? this
      : new GenericType(this.name, javaDimension);
  }

  public equals(other: unknown): boolean {
    return (
      this === other ||
      (other instanceof GenericType &&
        this.constructor === other.constructor &&
        this.dimension === other.dimension &&
        this.name === other.name)
    );
  }

  public hashCode(): number {
    let result = (991890290 + javaStringHashCode(this.name)) | 0;
    result = (Math.imul(31, result) + this.dimension) | 0;
    return result;
  }

  public override acceptTypeVisitor(visitor: TypeVisitor): void {
    visitor.visitGenericType(this);
  }

  public override acceptTypeArgumentVisitor(
    visitor: TypeArgumentVisitor,
  ): void {
    visitor.visitGenericType(this);
  }

  public override isTypeArgumentAssignableFrom(
    _typeBounds: Map<string, BaseType>,
    typeArgument: BaseTypeArgument,
  ): boolean {
    return this.equals(typeArgument);
  }

  public override isGenericType(): boolean {
    return true;
  }

  public override isGenericTypeArgument(): boolean {
    return true;
  }

  public override toString(): string {
    return this.dimension > 0
      ? `GenericType{${this.name}, dimension=${this.dimension}}`
      : `GenericType{${this.name}}`;
  }
}

export class WildcardTypeArgument extends TypeArgumentRuntime {
  public static readonly WILDCARD_TYPE_ARGUMENT = new WildcardTypeArgument();

  private constructor() {
    super();
  }

  public override isTypeArgumentAssignableFrom(
    _typeBounds: Map<string, BaseType>,
    _typeArgument: BaseTypeArgument,
  ): boolean {
    return true;
  }

  public override acceptTypeArgumentVisitor(
    visitor: TypeArgumentVisitor,
  ): void {
    visitor.visitWildcardTypeArgument(this);
  }

  public override isWildcardTypeArgument(): boolean {
    return true;
  }

  public override toString(): string {
    return "Wildcard{?}";
  }
}

export class ObjectType extends TypeRuntime {
  public static readonly TYPE_BOOLEAN = new ObjectType(
    "java/lang/Boolean",
    "java.lang.Boolean",
    "Boolean",
  );
  public static readonly TYPE_BYTE = new ObjectType(
    "java/lang/Byte",
    "java.lang.Byte",
    "Byte",
  );
  public static readonly TYPE_CHARACTER = new ObjectType(
    "java/lang/Character",
    "java.lang.Character",
    "Character",
  );
  public static readonly TYPE_CLASS = new ObjectType(
    "java/lang/Class",
    "java.lang.Class",
    "Class",
  );
  public static readonly TYPE_CLASS_WILDCARD =
    ObjectType.TYPE_CLASS.createType(
      WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
    );
  public static readonly TYPE_DOUBLE = new ObjectType(
    "java/lang/Double",
    "java.lang.Double",
    "Double",
  );
  public static readonly TYPE_EXCEPTION = new ObjectType(
    "java/lang/Exception",
    "java.lang.Exception",
    "Exception",
  );
  public static readonly TYPE_FLOAT = new ObjectType(
    "java/lang/Float",
    "java.lang.Float",
    "Float",
  );
  public static readonly TYPE_INTEGER = new ObjectType(
    "java/lang/Integer",
    "java.lang.Integer",
    "Integer",
  );
  public static readonly TYPE_ITERABLE = new ObjectType(
    "java/lang/Iterable",
    "java.lang.Iterable",
    "Iterable",
  );
  public static readonly TYPE_LONG = new ObjectType(
    "java/lang/Long",
    "java.lang.Long",
    "Long",
  );
  public static readonly TYPE_MATH = new ObjectType(
    "java/lang/Math",
    "java.lang.Math",
    "Math",
  );
  public static readonly TYPE_OBJECT = new ObjectType(
    "java/lang/Object",
    "java.lang.Object",
    "Object",
  );
  public static readonly TYPE_RUNTIME_EXCEPTION = new ObjectType(
    "java/lang/RuntimeException",
    "java.lang.RuntimeException",
    "RuntimeException",
  );
  public static readonly TYPE_SHORT = new ObjectType(
    "java/lang/Short",
    "java.lang.Short",
    "Short",
  );
  public static readonly TYPE_STRING = new ObjectType(
    "java/lang/String",
    "java.lang.String",
    "String",
  );
  public static readonly TYPE_STRING_BUFFER = new ObjectType(
    "java/lang/StringBuffer",
    "java.lang.StringBuffer",
    "StringBuffer",
  );
  public static readonly TYPE_STRING_BUILDER = new ObjectType(
    "java/lang/StringBuilder",
    "java.lang.StringBuilder",
    "StringBuilder",
  );
  public static readonly TYPE_SYSTEM = new ObjectType(
    "java/lang/System",
    "java.lang.System",
    "System",
  );
  public static readonly TYPE_THREAD = new ObjectType(
    "java/lang/Thread",
    "java.lang.Thread",
    "Thread",
  );
  public static readonly TYPE_THROWABLE = new ObjectType(
    "java/lang/Throwable",
    "java.lang.Throwable",
    "Throwable",
  );

  public static readonly TYPE_PRIMITIVE_BOOLEAN = new ObjectType("Z");
  public static readonly TYPE_PRIMITIVE_BYTE = new ObjectType("B");
  public static readonly TYPE_PRIMITIVE_CHAR = new ObjectType("C");
  public static readonly TYPE_PRIMITIVE_DOUBLE = new ObjectType("D");
  public static readonly TYPE_PRIMITIVE_FLOAT = new ObjectType("F");
  public static readonly TYPE_PRIMITIVE_INT = new ObjectType("I");
  public static readonly TYPE_PRIMITIVE_LONG = new ObjectType("J");
  public static readonly TYPE_PRIMITIVE_SHORT = new ObjectType("S");
  public static readonly TYPE_PRIMITIVE_VOID = new ObjectType("V");

  public static readonly TYPE_UNDEFINED_OBJECT: ObjectType = new (class extends ObjectType {
    public override toString(): string {
      return "UndefinedObjectType";
    }
  })("java/lang/Object", "java.lang.Object", "Object");

  protected internalName: string;
  protected qualifiedName: string | null;
  protected name: string;
  protected typeArguments: BaseTypeArgument | null;
  protected dimension: number;
  protected descriptor: string;

  public constructor(objectType: ObjectType);
  public constructor(primitiveDescriptor: string);
  public constructor(primitiveDescriptor: string, dimension: number);
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
  );
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    dimension: number,
  );
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    typeArguments: BaseTypeArgument | null,
  );
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    typeArguments: BaseTypeArgument | null,
    dimension: number,
  );
  public constructor(
    internalNameOrObjectType: string | ObjectType,
    qualifiedNameOrDimension?: string | number | null,
    name?: string,
    typeArgumentsOrDimension?: BaseTypeArgument | number | null,
    dimension = 0,
  ) {
    super();

    if (internalNameOrObjectType instanceof ObjectType) {
      this.internalName = internalNameOrObjectType.getInternalName();
      this.qualifiedName = internalNameOrObjectType.getQualifiedName();
      this.name = internalNameOrObjectType.getName();
      this.typeArguments = internalNameOrObjectType.getTypeArguments();
      this.dimension = internalNameOrObjectType.getDimension();
      this.descriptor = internalNameOrObjectType.getDescriptor();
      return;
    }

    if (
      name === undefined &&
      (qualifiedNameOrDimension === undefined ||
        typeof qualifiedNameOrDimension === "number")
    ) {
      const primitiveDescriptor = internalNameOrObjectType;
      const javaDimension =
        typeof qualifiedNameOrDimension === "number"
          ? qualifiedNameOrDimension | 0
          : 0;
      const primitiveType = PrimitiveType.getPrimitiveType(
        primitiveDescriptor.charAt(0),
      );

      if (primitiveType === null) {
        throw javaError(
          "NullPointerException",
          'Cannot invoke "org.jd.core.v1.model.javasyntax.type.PrimitiveType.getName()" because the return value of "org.jd.core.v1.model.javasyntax.type.PrimitiveType.getPrimitiveType(char)" is null',
        );
      }

      this.internalName = primitiveDescriptor;
      this.qualifiedName = primitiveType.getName();
      this.name = primitiveType.getName();
      this.typeArguments = null;
      this.dimension = javaDimension;
      this.descriptor = createDescriptor(primitiveDescriptor, javaDimension);
      return;
    }

    this.internalName = internalNameOrObjectType;
    this.qualifiedName = qualifiedNameOrDimension as string | null;
    this.name = name!;

    if (typeof typeArgumentsOrDimension === "number") {
      this.typeArguments = null;
      this.dimension = typeArgumentsOrDimension | 0;
    } else {
      this.typeArguments = typeArgumentsOrDimension ?? null;
      this.dimension = dimension | 0;
    }

    this.descriptor = createDescriptor(
      `L${this.internalName};`,
      this.dimension,
    );
  }

  public override getInternalName(): string {
    return this.internalName;
  }

  public getQualifiedName(): string | null {
    return this.qualifiedName;
  }

  public override getName(): string {
    return this.name;
  }

  public getTypeArguments(): BaseTypeArgument | null {
    return this.typeArguments;
  }

  public override getDescriptor(): string {
    return this.descriptor;
  }

  public override getDimension(): number {
    return this.dimension;
  }

  public override createType(dimension: number): TypeProtocol;
  public createType(typeArguments: BaseTypeArgument | null): ObjectType;
  public override createType(
    dimensionOrTypeArguments: number | BaseTypeArgument | null,
  ): TypeProtocol {
    if (typeof dimensionOrTypeArguments !== "number") {
      if (this.typeArguments === dimensionOrTypeArguments) {
        return this;
      }

      return new ObjectType(
        this.internalName,
        this.qualifiedName,
        this.name,
        dimensionOrTypeArguments,
        this.dimension,
      );
    }

    const javaDimension = dimensionOrTypeArguments | 0;

    if (this.dimension === javaDimension) {
      return this;
    }

    if (this.descriptor.charAt(this.descriptor.length - 1) !== ";") {
      if (javaDimension === 0) {
        return PrimitiveType.getPrimitiveType(
          this.descriptor.charAt(this.dimension),
        ) as unknown as TypeProtocol;
      }

      return new ObjectType(this.internalName, javaDimension);
    }

    return new ObjectType(
      this.internalName,
      this.qualifiedName,
      this.name,
      this.typeArguments,
      javaDimension,
    );
  }

  public rawEquals(other: unknown): boolean {
    return (
      this === other ||
      (other instanceof ObjectType &&
        this.constructor === other.constructor &&
        this.dimension === other.dimension &&
        this.internalName === other.internalName)
    );
  }

  public equals(other: unknown): boolean {
    if (this === other) {
      return true;
    }

    if (
      !(other instanceof ObjectType) ||
      this.constructor !== other.constructor ||
      this.dimension !== other.dimension ||
      this.internalName !== other.internalName
    ) {
      return false;
    }

    if (this.internalName === "java/lang/Class") {
      const wildcard1 =
        this.typeArguments === null ||
        this.typeArguments.constructor === WildcardTypeArgument;
      const wildcard2 =
        other.typeArguments === null ||
        other.typeArguments.constructor === WildcardTypeArgument;

      if (wildcard1 && wildcard2) {
        return true;
      }
    }

    return this.typeArguments !== null
      ? other.typeArguments !== null &&
          javaObjectEquals(this.typeArguments, other.typeArguments)
      : other.typeArguments === null;
  }

  public hashCode(): number {
    let result = (735485092 + javaStringHashCode(this.internalName)) | 0;
    result = (
      Math.imul(31, result) +
      (this.typeArguments === null
        ? 0
        : javaObjectHashCode(this.typeArguments))
    ) | 0;
    result = (Math.imul(31, result) + this.dimension) | 0;
    return result;
  }

  public override acceptTypeVisitor(visitor: TypeVisitor): void {
    visitor.visitObjectType(this);
  }

  public override acceptTypeArgumentVisitor(
    visitor: TypeArgumentVisitor,
  ): void {
    visitor.visitObjectType(this);
  }

  public override isTypeArgumentAssignableFrom(
    typeBounds: Map<string, BaseType>,
    typeArgument: BaseTypeArgument,
  ): boolean {
    if (typeArgument === null || typeArgument === undefined) {
      throw javaError("NullPointerException");
    }

    const typeArgumentClass = typeArgument.constructor;

    if (
      typeArgumentClass === ObjectType ||
      typeArgumentClass === InnerObjectType
    ) {
      return this.isObjectTypeArgumentAssignableFrom(
        typeBounds,
        typeArgument as ObjectType,
      );
    }

    if (typeArgumentClass === GenericType) {
      const genericType = typeArgument as GenericType;

      if (typeBounds === null || typeBounds === undefined) {
        throw javaError("NullPointerException");
      }

      const bound = typeBounds.get(genericType.getName());

      if (bound !== undefined) {
        for (const type of bound) {
          if (this.dimension === type.getDimension()) {
            const typeClass = type.constructor;

            if (typeClass === ObjectType || typeClass === InnerObjectType) {
              const objectType = type as ObjectType;

              if (this.internalName === objectType.getInternalName()) {
                return true;
              }
            }
          }
        }
      }
    }

    return false;
  }

  protected isObjectTypeArgumentAssignableFrom(
    typeBounds: Map<string, BaseType>,
    objectType: ObjectType,
  ): boolean {
    if (
      this.dimension !== objectType.getDimension() ||
      this.internalName !== objectType.getInternalName()
    ) {
      return false;
    }

    const objectTypeArguments = objectType.getTypeArguments();

    if (objectTypeArguments === null) {
      return this.typeArguments === null;
    }
    if (this.typeArguments === null) {
      return false;
    }

    return this.typeArguments.isTypeArgumentAssignableFrom(
      typeBounds,
      objectTypeArguments,
    );
  }

  public override isObjectType(): boolean {
    return true;
  }

  public override isObjectTypeArgument(): boolean {
    return true;
  }

  public override toString(): string {
    let result = `ObjectType{${this.internalName}`;

    if (this.typeArguments !== null) {
      result += `<${String(this.typeArguments)}>`;
    }

    if (this.dimension > 0) {
      result += `, dimension=${this.dimension}`;
    }

    return `${result}}`;
  }
}

export class InnerObjectType extends ObjectType {
  protected outerType: ObjectType;

  public constructor(innerObjectType: InnerObjectType);
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    outerType: ObjectType,
  );
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    dimension: number,
    outerType: ObjectType,
  );
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    typeArguments: BaseTypeArgument | null,
    outerType: ObjectType,
  );
  public constructor(
    internalName: string,
    qualifiedName: string | null,
    name: string,
    typeArguments: BaseTypeArgument | null,
    dimension: number,
    outerType: ObjectType,
  );
  public constructor(
    internalNameOrInnerObjectType: string | InnerObjectType,
    qualifiedName?: string | null,
    name?: string,
    typeArgumentsDimensionOrOuterType?:
      | BaseTypeArgument
      | ObjectType
      | number
      | null,
    dimensionOrOuterType?: number | ObjectType,
    outerType?: ObjectType,
  ) {
    const argumentCount = arguments.length;

    if (internalNameOrInnerObjectType instanceof InnerObjectType) {
      super(internalNameOrInnerObjectType);
      this.outerType = internalNameOrInnerObjectType.outerType;
      return;
    }

    if (argumentCount === 4) {
      super(internalNameOrInnerObjectType, qualifiedName!, name!);
      this.outerType = typeArgumentsDimensionOrOuterType as ObjectType;
      return;
    }

    if (argumentCount === 5) {
      if (typeof typeArgumentsDimensionOrOuterType === "number") {
        super(
          internalNameOrInnerObjectType,
          qualifiedName!,
          name!,
          typeArgumentsDimensionOrOuterType,
        );
      } else {
        super(
          internalNameOrInnerObjectType,
          qualifiedName!,
          name!,
          typeArgumentsDimensionOrOuterType ?? null,
        );
      }

      this.outerType = dimensionOrOuterType as ObjectType;
      return;
    }

    super(
      internalNameOrInnerObjectType,
      qualifiedName!,
      name!,
      (typeArgumentsDimensionOrOuterType as BaseTypeArgument | null) ?? null,
      dimensionOrOuterType as number,
    );
    this.outerType = outerType!;
  }

  public override getOuterType(): ObjectType {
    return this.outerType;
  }

  public override createType(dimension: number): TypeProtocol;
  public override createType(typeArguments: BaseTypeArgument | null): ObjectType;
  public override createType(
    dimensionOrTypeArguments: number | BaseTypeArgument | null,
  ): TypeProtocol {
    if (typeof dimensionOrTypeArguments === "number") {
      return new InnerObjectType(
        this.internalName,
        this.qualifiedName,
        this.name,
        this.typeArguments,
        dimensionOrTypeArguments | 0,
        this.outerType,
      );
    }

    return new InnerObjectType(
      this.internalName,
      this.qualifiedName,
      this.name,
      dimensionOrTypeArguments,
      this.dimension,
      this.outerType,
    );
  }

  public override equals(other: unknown): boolean {
    if (this === other) {
      return true;
    }
    if (!(other instanceof InnerObjectType)) {
      return false;
    }
    if (!super.equals(other)) {
      return false;
    }

    return this.outerType.equals(other.outerType);
  }

  public override hashCode(): number {
    let result = (111476860 + super.hashCode()) | 0;
    result = (Math.imul(31, result) + this.outerType.hashCode()) | 0;
    return result;
  }

  public override isInnerObjectType(): boolean {
    return true;
  }

  public override isInnerObjectTypeArgument(): boolean {
    return true;
  }

  public override acceptTypeVisitor(visitor: TypeVisitor): void {
    visitor.visitInnerObjectType(this);
  }

  public override acceptTypeArgumentVisitor(
    visitor: TypeArgumentVisitor,
  ): void {
    visitor.visitInnerObjectType(this);
  }

  public override toString(): string {
    return this.typeArguments === null
      ? `InnerObjectType{${this.outerType.toString()}.${this.descriptor}}`
      : `InnerObjectType{${this.outerType.toString()}.${this.descriptor}<${String(this.typeArguments)}>` +
          "}";
  }
}
