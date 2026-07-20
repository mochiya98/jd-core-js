import type { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import type { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { BaseFormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseFormalParameter.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import type { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import type { MemberDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclaration.ts";
import type { BaseAnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/BaseAnnotationReference.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { BaseFieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseFieldDeclarator.ts";
import type { Reference } from "../../src/org/jd/core/v1/model/javasyntax/reference/Reference.ts";
import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { AnnotationDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AnnotationDeclaration.ts";
import type { ClassDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ClassDeclaration.ts";
import type { EnumDeclaration, EnumDeclarationConstant } from "../../src/org/jd/core/v1/model/javasyntax/declaration/EnumDeclaration.ts";
import type { InterfaceDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/InterfaceDeclaration.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import type { ClassFileMemberDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMemberDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { ClassFileAnnotationDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileAnnotationDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import { ClassFileEnumDeclaration, ClassFileEnumDeclarationClassFileConstant } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileEnumDeclaration.ts";
import { ClassFileInterfaceDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileInterfaceDeclaration.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;

type Expect<Value extends true> = Value;
type Extends<Left, Right> = Left extends Right ? true : false;

type MemberProtocol = Expect<
  Extends<ClassFileMemberDeclaration, MemberDeclaration>
>;
type MemberOwnMethods = Expect<
  Equal<
    Exclude<keyof ClassFileMemberDeclaration, keyof MemberDeclaration>,
    "getFirstLineNumber"
  >
>;
type MemberFirstLine = Expect<
  Equal<ClassFileMemberDeclaration["getFirstLineNumber"], () => number>
>;

type TypeProtocol = Expect<
  Extends<ClassFileTypeDeclaration, ClassFileMemberDeclaration>
>;
type TypeOwnMethods = Expect<
  Equal<
    Exclude<keyof ClassFileTypeDeclaration, keyof ClassFileMemberDeclaration>,
    "getBodyDeclaration" | "getInternalTypeName"
  >
>;
type TypeInternalName = Expect<
  Equal<ClassFileTypeDeclaration["getInternalTypeName"], () => string | null>
>;
type TypeBody = Expect<
  Equal<
    ClassFileTypeDeclaration["getBodyDeclaration"],
    () => BodyDeclaration | null
  >
>;

type ConstructorOrMethodProtocol = Expect<
  Extends<ClassFileConstructorOrMethodDeclaration, ClassFileMemberDeclaration>
>;
type ConstructorOrMethodOwnMethods = Expect<
  Equal<
    Exclude<
      keyof ClassFileConstructorOrMethodDeclaration,
      keyof ClassFileMemberDeclaration
    >,
    | "getBindings"
    | "getBodyDeclaration"
    | "getClassFile"
    | "getFlags"
    | "getMethod"
    | "getParameterTypes"
    | "getReturnedType"
    | "getStatements"
    | "getTypeBounds"
    | "getTypeParameters"
    | "setFlags"
    | "setFormalParameters"
    | "setStatements"
  >
>;
type ConstructorOrMethodMethods = Expect<
  Equal<
    Pick<
      ClassFileConstructorOrMethodDeclaration,
      Exclude<
        keyof ClassFileConstructorOrMethodDeclaration,
        keyof ClassFileMemberDeclaration
      >
    >,
    {
      getFlags(): number;
      setFlags(flags: number): void;
      getClassFile(): ClassFile | null;
      getMethod(): Method;
      getTypeParameters(): BaseTypeParameter | null;
      getParameterTypes(): BaseType | null;
      getReturnedType(): Type | null;
      getBodyDeclaration(): ClassFileBodyDeclaration | null;
      getBindings(): Map<string | null, TypeArgument | null> | null;
      getTypeBounds(): Map<string | null, BaseType | null> | null;
      setFormalParameters(formalParameters: BaseFormalParameter | null): void;
      getStatements(): BaseStatement | null;
      setStatements(statements: BaseStatement | null): void;
    }
  >
>;
type BodyProtocol = Expect<
  Extends<ClassFileBodyDeclaration, ClassFileMemberDeclaration>
>;
type ClassFileBodyConstructor = {
  new (
    classFile: ClassFile,
    bindings: Map<string | null, TypeArgument | null> | null,
    typeBounds: Map<string | null, BaseType | null> | null,
    outerBodyDeclaration: ClassFileBodyDeclaration | null,
  ): ClassFileBodyDeclaration;
};
const bodyConstructorContract: ClassFileBodyConstructor = ClassFileBodyDeclaration;

type AnnotationTypeProtocol = Expect<
  Extends<ClassFileAnnotationDeclaration, ClassFileTypeDeclaration>
>;
type AnnotationTypeOwnMethods = Expect<
  Equal<
    Exclude<keyof ClassFileAnnotationDeclaration, keyof AnnotationDeclaration>,
    "getFirstLineNumber"
  >
>;
type ClassTypeProtocol = Expect<
  Extends<ClassFileClassDeclaration, ClassFileTypeDeclaration>
>;
type ClassTypeOwnMethods = Expect<
  Equal<
    Exclude<keyof ClassFileClassDeclaration, keyof ClassDeclaration>,
    "getFirstLineNumber" | "setFlags"
  >
>;
type InterfaceTypeProtocol = Expect<
  Extends<ClassFileInterfaceDeclaration, ClassFileTypeDeclaration>
>;
type InterfaceTypeOwnMethods = Expect<
  Equal<
    Exclude<keyof ClassFileInterfaceDeclaration, keyof InterfaceDeclaration>,
    "getFirstLineNumber"
  >
>;
type EnumTypeProtocol = Expect<
  Extends<ClassFileEnumDeclaration, ClassFileTypeDeclaration>
>;
type EnumTypeOwnMethods = Expect<
  Equal<
    Exclude<keyof ClassFileEnumDeclaration, keyof EnumDeclaration>,
    "getFirstLineNumber" | "setConstants" | "setFlags"
  >
>;

type ClassFileAnnotationConstructor = {
  new (
    annotationReferences: Reference | null,
    flags: number,
    internalName: string | null,
    name: string | null,
    bodyDeclaration: ClassFileBodyDeclaration | null,
  ): ClassFileAnnotationDeclaration;
};
type ClassFileClassConstructor = {
  new (
    annotationReferences: Reference | null,
    flags: number,
    internalName: string | null,
    name: string | null,
    typeParameters: BaseTypeParameter | null,
    superType: ObjectType | null,
    interfaces: BaseType | null,
    bodyDeclaration: ClassFileBodyDeclaration | null,
  ): ClassFileClassDeclaration;
};
type ClassFileInterfaceConstructor = {
  new (
    annotationReferences: Reference | null,
    flags: number,
    internalName: string | null,
    name: string | null,
    typeParameters: BaseTypeParameter | null,
    interfaces: BaseType | null,
    bodyDeclaration: ClassFileBodyDeclaration | null,
  ): ClassFileInterfaceDeclaration;
};
type ClassFileEnumConstructor = {
  new (
    annotationReferences: Reference | null,
    flags: number,
    internalName: string | null,
    name: string | null,
    interfaces: BaseType | null,
    bodyDeclaration: ClassFileBodyDeclaration | null,
  ): ClassFileEnumDeclaration;
};
type ClassFileConstantConstructor = {
  new (
    lineNumber: number,
    name: string | null,
    index: number,
    argumentsValue: BaseExpression | null,
    bodyDeclaration: BodyDeclaration | null,
  ): ClassFileEnumDeclarationClassFileConstant;
};

const annotationTypeConstructorContract: ClassFileAnnotationConstructor =
  ClassFileAnnotationDeclaration;
const classTypeConstructorContract: ClassFileClassConstructor =
  ClassFileClassDeclaration;
const interfaceTypeConstructorContract: ClassFileInterfaceConstructor =
  ClassFileInterfaceDeclaration;
const enumTypeConstructorContract: ClassFileEnumConstructor =
  ClassFileEnumDeclaration;
const classFileConstantConstructorContract: ClassFileConstantConstructor =
  ClassFileEnumDeclaration.ClassFileConstant;
const classFileConstantBaseContract: {
  new (...args: never[]): EnumDeclarationConstant;
} = ClassFileEnumDeclaration.ClassFileConstant;

type FieldProtocol = Expect<
  Extends<ClassFileFieldDeclaration, ClassFileMemberDeclaration>
>;

type ClassFileFieldConstructor = {
  new (
    flags: number,
    type: Type | null,
    fieldDeclarators: BaseFieldDeclarator,
  ): ClassFileFieldDeclaration;
  new (
    flags: number,
    type: Type | null,
    fieldDeclarators: BaseFieldDeclarator,
    firstLineNumber: number,
  ): ClassFileFieldDeclaration;
  new (
    annotationReferences: BaseAnnotationReference | null,
    flags: number,
    type: Type | null,
    fieldDeclarators: BaseFieldDeclarator,
  ): ClassFileFieldDeclaration;
  new (
    annotationReferences: BaseAnnotationReference | null,
    flags: number,
    type: Type | null,
    fieldDeclarators: BaseFieldDeclarator,
    firstLineNumber: number,
  ): ClassFileFieldDeclaration;
};

const constructorContract: ClassFileFieldConstructor = ClassFileFieldDeclaration;

void annotationTypeConstructorContract;
void classTypeConstructorContract;
void interfaceTypeConstructorContract;
void enumTypeConstructorContract;
void classFileConstantConstructorContract;
void classFileConstantBaseContract;
void (0 as unknown as AnnotationTypeProtocol);
void (0 as unknown as AnnotationTypeOwnMethods);
void (0 as unknown as ClassTypeProtocol);
void (0 as unknown as ClassTypeOwnMethods);
void (0 as unknown as InterfaceTypeProtocol);
void (0 as unknown as InterfaceTypeOwnMethods);
void (0 as unknown as EnumTypeProtocol);
void (0 as unknown as EnumTypeOwnMethods);
void constructorContract;
void bodyConstructorContract;
void (0 as unknown as ConstructorOrMethodProtocol);
void (0 as unknown as ConstructorOrMethodOwnMethods);
void (0 as unknown as ConstructorOrMethodMethods);
void (0 as unknown as BodyProtocol);
void (0 as unknown as MemberProtocol);
void (0 as unknown as MemberOwnMethods);
void (0 as unknown as MemberFirstLine);
void (0 as unknown as TypeProtocol);
void (0 as unknown as TypeOwnMethods);
void (0 as unknown as TypeInternalName);
void (0 as unknown as TypeBody);
void (0 as unknown as FieldProtocol);
