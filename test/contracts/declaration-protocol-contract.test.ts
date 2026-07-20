import assert from "node:assert/strict";
import test from "node:test";

import type { Base } from "../../src/org/jd/core/v1/util/Base.ts";
import type { BaseFieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseFieldDeclarator.ts";
import type { BaseFormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseFormalParameter.ts";
import type { BaseLocalVariableDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseLocalVariableDeclarator.ts";
import type { BaseMemberDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseMemberDeclaration.ts";
import type { BaseTypeDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseTypeDeclaration.ts";
import {
  DeclarationFlag,
  type Declaration,
} from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import type { MemberDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclaration.ts";
import type { VariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/VariableInitializer.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;

type Expect<Value extends true> = Value;
type Extends<Left, Right> = Left extends Right ? true : false;
type Parameter<Method> = Method extends (value: infer Value) => void
  ? Value
  : never;

type Marker<Name extends string> = Declaration & { readonly kind: Name };

type AnnotationDeclarationValue = Marker<"annotation">;
type ArrayVariableInitializerValue = Marker<"array-initializer">;
type BodyDeclarationValue = Marker<"body">;
type ClassDeclarationValue = Marker<"class">;
type ConstructorDeclarationValue = Marker<"constructor">;
type EnumDeclarationValue = Marker<"enum">;
type EnumConstantValue = Marker<"enum-constant">;
type ExpressionVariableInitializerValue = Marker<"expression-initializer">;
type FieldDeclarationValue = Marker<"field">;
type FieldDeclaratorValue = Marker<"field-declarator">;
type FieldDeclaratorsValue = Marker<"field-declarators">;
type FormalParameterValue = Marker<"formal-parameter">;
type FormalParametersValue = Marker<"formal-parameters">;
type InstanceInitializerDeclarationValue = Marker<"instance-initializer">;
type InterfaceDeclarationValue = Marker<"interface">;
type LocalVariableDeclarationValue = Marker<"local-variable">;
type LocalVariableDeclaratorValue = Marker<"local-variable-declarator">;
type LocalVariableDeclaratorsValue = Marker<"local-variable-declarators">;
type MethodDeclarationValue = Marker<"method">;
type MemberDeclarationsValue = Marker<"member-declarations">;
type ModuleDeclarationValue = Marker<"module">;
type StaticInitializerDeclarationValue = Marker<"static-initializer">;
type TypeDeclarationsValue = Marker<"type-declarations">;

type ConcreteDeclarationVisitor = DeclarationVisitor<
  AnnotationDeclarationValue,
  ArrayVariableInitializerValue,
  BodyDeclarationValue,
  ClassDeclarationValue,
  ConstructorDeclarationValue,
  EnumDeclarationValue,
  EnumConstantValue,
  ExpressionVariableInitializerValue,
  FieldDeclarationValue,
  FieldDeclaratorValue,
  FieldDeclaratorsValue,
  FormalParameterValue,
  FormalParametersValue,
  InstanceInitializerDeclarationValue,
  InterfaceDeclarationValue,
  LocalVariableDeclarationValue,
  LocalVariableDeclaratorValue,
  LocalVariableDeclaratorsValue,
  MethodDeclarationValue,
  MemberDeclarationsValue,
  ModuleDeclarationValue,
  StaticInitializerDeclarationValue,
  TypeDeclarationsValue
>;

type DeclarationVisitorHasExactMethods = Expect<
  Equal<
    keyof ConcreteDeclarationVisitor,
    | "visitAnnotationDeclaration"
    | "visitArrayVariableInitializer"
    | "visitBodyDeclaration"
    | "visitClassDeclaration"
    | "visitConstructorDeclaration"
    | "visitEnumDeclaration"
    | "visitEnumDeclarationConstant"
    | "visitExpressionVariableInitializer"
    | "visitFieldDeclaration"
    | "visitFieldDeclarator"
    | "visitFieldDeclarators"
    | "visitFormalParameter"
    | "visitFormalParameters"
    | "visitInstanceInitializerDeclaration"
    | "visitInterfaceDeclaration"
    | "visitLocalVariableDeclaration"
    | "visitLocalVariableDeclarator"
    | "visitLocalVariableDeclarators"
    | "visitMethodDeclaration"
    | "visitMemberDeclarations"
    | "visitModuleDeclaration"
    | "visitStaticInitializerDeclaration"
    | "visitTypeDeclarations"
  >
>;

type VisitorParameters = [
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitAnnotationDeclaration"]>, AnnotationDeclarationValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitArrayVariableInitializer"]>, ArrayVariableInitializerValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitBodyDeclaration"]>, BodyDeclarationValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitClassDeclaration"]>, ClassDeclarationValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitConstructorDeclaration"]>, ConstructorDeclarationValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitEnumDeclaration"]>, EnumDeclarationValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitEnumDeclarationConstant"]>, EnumConstantValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitExpressionVariableInitializer"]>, ExpressionVariableInitializerValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitFieldDeclaration"]>, FieldDeclarationValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitFieldDeclarator"]>, FieldDeclaratorValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitFieldDeclarators"]>, FieldDeclaratorsValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitFormalParameter"]>, FormalParameterValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitFormalParameters"]>, FormalParametersValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitInstanceInitializerDeclaration"]>, InstanceInitializerDeclarationValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitInterfaceDeclaration"]>, InterfaceDeclarationValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitLocalVariableDeclaration"]>, LocalVariableDeclarationValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitLocalVariableDeclarator"]>, LocalVariableDeclaratorValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitLocalVariableDeclarators"]>, LocalVariableDeclaratorsValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitMethodDeclaration"]>, MethodDeclarationValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitMemberDeclarations"]>, MemberDeclarationsValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitModuleDeclaration"]>, ModuleDeclarationValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitStaticInitializerDeclaration"]>, StaticInitializerDeclarationValue>>,
  Expect<Equal<Parameter<ConcreteDeclarationVisitor["visitTypeDeclarations"]>, TypeDeclarationsValue>>,
];

const completeVisitor: ConcreteDeclarationVisitor = {
  visitAnnotationDeclaration() {},
  visitArrayVariableInitializer() {},
  visitBodyDeclaration() {},
  visitClassDeclaration() {},
  visitConstructorDeclaration() {},
  visitEnumDeclaration() {},
  visitEnumDeclarationConstant() {},
  visitExpressionVariableInitializer() {},
  visitFieldDeclaration() {},
  visitFieldDeclarator() {},
  visitFieldDeclarators() {},
  visitFormalParameter() {},
  visitFormalParameters() {},
  visitInstanceInitializerDeclaration() {},
  visitInterfaceDeclaration() {},
  visitLocalVariableDeclaration() {},
  visitLocalVariableDeclarator() {},
  visitLocalVariableDeclarators() {},
  visitMethodDeclaration() {},
  visitMemberDeclarations() {},
  visitModuleDeclaration() {},
  visitStaticInitializerDeclaration() {},
  visitTypeDeclarations() {},
};

const { visitTypeDeclarations: omittedVisitTypeDeclarations, ...visitorWithoutTypeDeclarations } =
  completeVisitor;
// @ts-expect-error Every Java DeclarationVisitor overload must remain mandatory.
const incompleteVisitor: ConcreteDeclarationVisitor = visitorWithoutTypeDeclarations;

type DeclarationAccept = Expect<
  Equal<Declaration["accept"], (visitor: DeclarationVisitor) => void>
>;
type BaseFieldProtocol = Expect<
  Extends<
    BaseFieldDeclarator<FieldDeclaratorValue, FieldDeclarationValue>,
    Declaration & Base<FieldDeclaratorValue>
  >
>;
type BaseFieldSetter = Expect<
  Equal<
    BaseFieldDeclarator<FieldDeclaratorValue, FieldDeclarationValue>["setFieldDeclaration"],
    (fieldDeclaration: FieldDeclarationValue) => void
  >
>;
type BaseFormalProtocol = Expect<
  Extends<BaseFormalParameter<FormalParameterValue>, Declaration & Base<FormalParameterValue>>
>;
type BaseLocalProtocol = Expect<
  Extends<
    BaseLocalVariableDeclarator<LocalVariableDeclaratorValue>,
    Declaration & Base<LocalVariableDeclaratorValue>
  >
>;
type BaseLocalLineNumber = Expect<
  Equal<BaseLocalVariableDeclarator["getLineNumber"], () => number>
>;
type BaseMemberProtocol = Expect<
  Extends<
    BaseMemberDeclaration,
    Declaration & Base<MemberDeclaration>
  >
>;
type BaseMemberClassPredicate = Expect<
  Equal<BaseMemberDeclaration["isClassDeclaration"], () => boolean>
>;
type BaseTypeProtocol = Expect<
  Extends<BaseTypeDeclaration, BaseMemberDeclaration>
>;
type MemberProtocol = Expect<
  Extends<MemberDeclaration, BaseMemberDeclaration>
>;

type ExpressionValue = { readonly expression: true };
type InitializerProtocol = VariableInitializer<ExpressionValue>;
type VariableInitializerMembers = Expect<
  Equal<
    Exclude<keyof InitializerProtocol, keyof Declaration>,
    "getLineNumber" | "isExpressionVariableInitializer" | "getExpression"
  >
>;
type VariableInitializerLineNumber = Expect<
  Equal<InitializerProtocol["getLineNumber"], () => number>
>;
type VariableInitializerPredicate = Expect<
  Equal<InitializerProtocol["isExpressionVariableInitializer"], () => boolean>
>;
type VariableInitializerExpression = Expect<
  Equal<InitializerProtocol["getExpression"], () => ExpressionValue>
>;

test("Declaration flags retain every Java value and alias", () => {
  assert.deepEqual(DeclarationFlag, {
    PUBLIC: 0x0001,
    PRIVATE: 0x0002,
    PROTECTED: 0x0004,
    STATIC: 0x0008,
    FINAL: 0x0010,
    SYNCHRONIZED: 0x0020,
    SUPER: 0x0020,
    OPEN: 0x0020,
    TRANSITIVE: 0x0020,
    VOLATILE: 0x0040,
    BRIDGE: 0x0040,
    STATIC_PHASE: 0x0040,
    TRANSIENT: 0x0080,
    VARARGS: 0x0080,
    NATIVE: 0x0100,
    INTERFACE: 0x0200,
    ANONYMOUS: 0x0200,
    ABSTRACT: 0x0400,
    STRICT: 0x0800,
    SYNTHETIC: 0x1000,
    ANNOTATION: 0x2000,
    ENUM: 0x4000,
    MODULE: 0x8000,
    MANDATED: 0x8000,
    DEFAULT: 0x10000,
  });
});

void completeVisitor;
void omittedVisitTypeDeclarations;
void incompleteVisitor;
void (0 as unknown as DeclarationVisitorHasExactMethods);
void (0 as unknown as VisitorParameters);
void (0 as unknown as DeclarationAccept);
void (0 as unknown as BaseFieldProtocol);
void (0 as unknown as BaseFieldSetter);
void (0 as unknown as BaseFormalProtocol);
void (0 as unknown as BaseLocalProtocol);
void (0 as unknown as BaseLocalLineNumber);
void (0 as unknown as BaseMemberProtocol);
void (0 as unknown as BaseMemberClassPredicate);
void (0 as unknown as BaseTypeProtocol);
void (0 as unknown as MemberProtocol);
void (0 as unknown as VariableInitializerMembers);
void (0 as unknown as VariableInitializerLineNumber);
void (0 as unknown as VariableInitializerPredicate);
void (0 as unknown as VariableInitializerExpression);
