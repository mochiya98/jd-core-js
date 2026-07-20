import assert from "node:assert/strict";
import test from "node:test";

import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import type { BaseFormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseFormalParameter.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import type { Reference } from "../../src/org/jd/core/v1/model/javasyntax/reference/Reference.ts";
import { AnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReference.ts";
import { AnnotationReferences } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReferences.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import { Field } from "../../src/org/jd/core/v1/model/classfile/Field.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { Annotation } from "../../src/org/jd/core/v1/model/classfile/attribute/Annotation.ts";
import { Annotations } from "../../src/org/jd/core/v1/model/classfile/attribute/Annotations.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { AttributeLocalVariableTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLocalVariableTable.ts";
import { AttributeLocalVariableTypeTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLocalVariableTypeTable.ts";
import { AttributeParameterAnnotations } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeParameterAnnotations.ts";
import { LocalVariable } from "../../src/org/jd/core/v1/model/classfile/attribute/LocalVariable.ts";
import { LocalVariableType } from "../../src/org/jd/core/v1/model/classfile/attribute/LocalVariableType.ts";
import type { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileFormalParameter } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFormalParameter.ts";
import type { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class TrackingTypeMaker extends TypeMaker {
  public readonly calls: string[] = [];
  private callDepth = 0;

  public constructor() {
    super({
      canLoad: () => false,
      load: () => null,
    });
  }

  private track<T>(label: string, action: () => T): T {
    if (this.callDepth === 0) {
      this.calls.push(label);
    }
    this.callDepth++;
    try {
      return action();
    } finally {
      this.callDepth--;
    }
  }

  public override makeFromDescriptor(descriptor: string): ObjectType {
    return this.track(`descriptor:${descriptor}`, () =>
      super.makeFromDescriptor(descriptor),
    );
  }

  public override makeFromInternalTypeName(internalTypeName: string): ObjectType {
    return this.track(`internal:${internalTypeName}`, () =>
      super.makeFromInternalTypeName(internalTypeName),
    );
  }

  public override makeFromSignature(signature: string): Type | null {
    return this.track(`signature:${signature}`, () =>
      super.makeFromSignature(signature),
    );
  }
}

class InspectableLocalVariableMaker extends LocalVariableMaker {
  public cacheAt(index: number): AbstractLocalVariable | null {
    return this.localVariableCache[index] ?? null;
  }

  public cacheLength(): number {
    return this.localVariableCache.length;
  }

  public rootAt(index: number): AbstractLocalVariable | null {
    return this.currentFrame!.getLocalVariable(index);
  }

  public pendingAt(index: number, offset: number): AbstractLocalVariable | null {
    return this.localVariableSet.get(index, offset);
  }

  public pendingIsEmpty(): boolean {
    return this.localVariableSet.isEmpty();
  }

  public namesSnapshot(): string[] {
    return [...this.names];
  }

  public blackListSnapshot(): string[] {
    return [...this.blackListNames];
  }
}

function createDeclaration(
  classFile: ClassFile,
  method: Method,
  parameterTypes: BaseType | null,
): ClassFileConstructorOrMethodDeclaration {
  let flags = 0;
  let statements: BaseStatement | null = null;

  return {
    accept(_visitor: DeclarationVisitor): void {},
    getFirstLineNumber: () => 0,
    getFlags: () => flags,
    setFlags: (value: number) => {
      flags = value | 0;
    },
    getClassFile: () => classFile,
    getMethod: () => method,
    getTypeParameters: () => null as BaseTypeParameter | null,
    getParameterTypes: () => parameterTypes,
    getReturnedType: () => null,
    getBodyDeclaration: () => null as ClassFileBodyDeclaration | null,
    getBindings: () => null as Map<string | null, TypeArgument | null> | null,
    getTypeBounds: () => new Map<string | null, BaseType | null>(),
    setFormalParameters: (_value: BaseFormalParameter | null) => {},
    getStatements: () => statements,
    setStatements: (value: BaseStatement | null) => {
      statements = value;
    },
    isClassDeclaration: () => false,
  } as unknown as ClassFileConstructorOrMethodDeclaration;
}

function attributeMap(
  entries: ReadonlyArray<readonly [string, Attribute]>,
): Map<string | null, Attribute | null> {
  return new Map<string | null, Attribute | null>(entries);
}

function annotationTypeNames(reference: Reference | null): string[] {
  if (reference === null) {
    return [];
  }

  if (reference instanceof AnnotationReference) {
    return [reference.getType()!.getInternalName()];
  }

  assert.ok(reference instanceof AnnotationReferences);
  return [...reference].map((item) => item.getType()!.getInternalName());
}

function formalParameter(
  maker: LocalVariableMaker,
  index: number,
): ClassFileFormalParameter {
  const formalParameters = maker.getFormalParameters();
  assert.ok(formalParameters !== null);
  return formalParameters.get(index) as ClassFileFormalParameter;
}

test("bootstraps generated parameters, annotations, blacklist calls, wide slots, and cache identity", () => {
  const typeMaker = new TrackingTypeMaker();
  const thing1 = new ObjectType("p/Thing", "p.Thing", "Thing");
  const thing2 = new ObjectType("p/Thing", "p.Thing", "Thing");
  assert.notEqual(thing1, thing2);
  assert.equal(thing1.equals(thing2), true);

  const parameterTypes = new Types(
    thing1,
    thing2,
    PrimitiveType.TYPE_LONG,
    PrimitiveType.TYPE_INT.createType(1),
    ObjectType.TYPE_STRING.createType(1),
  );
  const fields = [
    new Field(0, "field", "Lp/FieldType;", null),
    new Field(0, "array", "[Lp/ArrayType;", null),
    new Field(0, "count", "I", null),
  ];
  const visible = new Annotations([new Annotation("Lp/Visible;", null)]);
  const invisible = new Annotations([new Annotation("Lp/Invisible;", null)]);
  const method = new Method(
    Constants.ACC_STATIC | Constants.ACC_VARARGS,
    "call",
    "()V",
    attributeMap([
      [
        "RuntimeVisibleParameterAnnotations",
        new AttributeParameterAnnotations([visible]),
      ],
      [
        "RuntimeInvisibleParameterAnnotations",
        new AttributeParameterAnnotations([invisible]),
      ],
    ]),
    null,
  );
  const classFile = new ClassFile(
    52,
    0,
    0,
    "p/Owner$Inner",
    "p/Super",
    ["p/I1", "p/I2"],
    fields,
    [method],
    null,
  );
  classFile.setOuterClassFile(
    new ClassFile(52, 0, 0, "p/Top$Middle$Deep", "java/lang/Object", null, null, null, null),
  );

  const maker = new InspectableLocalVariableMaker(
    typeMaker,
    createDeclaration(classFile, method, parameterTypes),
    false,
  );

  assert.deepEqual(typeMaker.calls, [
    "descriptor:Lp/FieldType;",
    "descriptor:[Lp/ArrayType;",
    "internal:p/Owner$Inner",
    "internal:p/Super",
    "internal:p/I1",
    "internal:p/I2",
    "internal:p/Top$Middle$Deep",
    "descriptor:Lp/Visible;",
    "descriptor:Lp/Invisible;",
  ]);
  assert.deepEqual(maker.blackListSnapshot().sort(), [
    "ArrayType",
    "FieldType",
    "I1",
    "I2",
    "Inner",
    "String",
    "Super",
    "Thing",
    "int",
  ]);
  const expectedNames = [
    "param3Thing1",
    "param3Thing2",
    "param3Long",
    "param3ArrayOfint",
    "param3VarArgs",
  ];
  assert.deepEqual(maker.namesSnapshot().sort(), [...expectedNames].sort());

  const expectedSlots = [0, 1, 2, 4, 5];
  for (let index = 0; index < expectedSlots.length; index++) {
    const slot = expectedSlots[index]!;
    const localVariable = maker.cacheAt(slot);
    assert.ok(localVariable !== null);
    assert.equal(localVariable.getName(), expectedNames[index]);
    assert.equal(localVariable.isDeclared(), true);
    assert.equal(maker.rootAt(slot), localVariable);
    assert.equal(formalParameter(maker, index).getLocalVariable(), localVariable);
  }
  assert.equal(maker.cacheAt(3), null);
  assert.equal(maker.cacheLength(), 10);
  assert.equal(maker.pendingIsEmpty(), true);

  assert.deepEqual(
    annotationTypeNames(formalParameter(maker, 0).getAnnotationReferences()),
    ["p/Visible", "p/Invisible"],
  );
  assert.deepEqual(
    annotationTypeNames(formalParameter(maker, 1).getAnnotationReferences()),
    [],
  );
  assert.equal(formalParameter(maker, 4).isVarargs(), true);
  assert.equal(formalParameter(maker, 3).isVarargs(), false);
  assert.equal(maker.getFormalParameters(), maker.getFormalParameters());
});

test("loads local-variable tables in order, adjusts receiver offset, and applies generic signatures before cache initialization", () => {
  const typeMaker = new TrackingTypeMaker();
  const localVariableTable = new AttributeLocalVariableTable([
    new LocalVariable(7, 10, "selfFromTable", "Lp/Owner;", 0),
    new LocalVariable(4, 5, "late", "I", 1),
    new LocalVariable(0, 8, "ints", "[I", 2),
    new LocalVariable(0, 8, "items", "Ljava/util/List;", 3),
  ]);
  const localVariableTypeTable = new AttributeLocalVariableTypeTable([
    new LocalVariableType(
      0,
      8,
      "items",
      "Ljava/util/List<Ljava/lang/String;>;",
      3,
    ),
  ]);
  const code = new AttributeCode(
    1,
    4,
    new Uint8Array(),
    [],
    attributeMap([
      ["LocalVariableTable", localVariableTable],
      ["LocalVariableTypeTable", localVariableTypeTable],
    ]),
  );
  const method = new Method(0, "work", "()V", attributeMap([["Code", code]]), null);
  const classFile = new ClassFile(
    52,
    0,
    0,
    "p/Owner",
    "java/lang/Object",
    null,
    null,
    [method],
    null,
  );

  const maker = new InspectableLocalVariableMaker(
    typeMaker,
    createDeclaration(classFile, method, null),
    false,
  );

  const receiver = maker.cacheAt(0);
  assert.ok(receiver !== null);
  assert.equal(receiver.getName(), "selfFromTable");
  assert.equal(receiver.getFromOffset(), 0);
  assert.equal(maker.rootAt(0), receiver);

  const late = maker.pendingAt(1, 4);
  assert.ok(late !== null);
  assert.equal(late.getName(), "late");
  assert.equal(late.getFromOffset(), 4);
  assert.equal(maker.cacheAt(1), null);

  const ints = maker.cacheAt(2);
  assert.ok(ints !== null);
  assert.equal(ints.getType().getDescriptor(), "[I");
  assert.equal(ints.getType().getDimension(), 1);

  const items = maker.cacheAt(3);
  assert.ok(items !== null);
  const itemsType = items.getType() as ObjectType;
  assert.equal(itemsType.getInternalName(), "java/util/List");
  assert.notEqual(itemsType.getTypeArguments(), null);
  assert.equal(String(itemsType.getTypeArguments()), "ObjectType{java/lang/String}");

  assert.deepEqual(maker.namesSnapshot(), [
    "selfFromTable",
    "late",
    "ints",
    "items",
  ]);
  assert.equal(maker.pendingIsEmpty(), false);
  assert.equal(maker.getFormalParameters(), null);
});

test("synthesizes receiver, enum, and enclosing-instance constructor slots without replacing existing roots", () => {
  const enumTypeMaker = new TrackingTypeMaker();
  const enumParameters = new Types(
    ObjectType.TYPE_STRING,
    PrimitiveType.TYPE_INT,
  );
  const enumMethod = new Method(0, "<init>", "()V", null, null);
  const enumClass = new ClassFile(
    52,
    0,
    Constants.ACC_ENUM,
    "p/Choice",
    "java/lang/Enum",
    null,
    null,
    [enumMethod],
    null,
  );
  const enumMaker = new InspectableLocalVariableMaker(
    enumTypeMaker,
    createDeclaration(enumClass, enumMethod, enumParameters),
    true,
  );

  assert.equal(enumMaker.cacheAt(0)!.getName(), "this");
  assert.equal(enumMaker.cacheAt(1)!.getName(), "this$enum$name");
  assert.equal(enumMaker.cacheAt(2)!.getName(), "this$enum$index");
  assert.equal(formalParameter(enumMaker, 0).getLocalVariable(), enumMaker.cacheAt(1));
  assert.equal(formalParameter(enumMaker, 1).getLocalVariable(), enumMaker.cacheAt(2));

  const outerTypeMaker = new TrackingTypeMaker();
  const outerClass = new ClassFile(
    52,
    0,
    0,
    "p/Outer",
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
  const innerClass = new ClassFile(
    52,
    0,
    0,
    "p/Outer$Inner",
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
  innerClass.setOuterClassFile(outerClass);
  const outerParameters = new Types();
  outerParameters.add(outerTypeMaker.makeFromInternalTypeName("p/Outer"));
  const outerMethod = new Method(0, "<init>", "()V", null, null);
  const outerMaker = new InspectableLocalVariableMaker(
    outerTypeMaker,
    createDeclaration(innerClass, outerMethod, outerParameters),
    true,
  );

  assert.equal(outerMaker.cacheAt(0)!.getName(), "this");
  assert.equal(outerMaker.cacheAt(1)!.getName(), "this$0");
  assert.equal(formalParameter(outerMaker, 0).getLocalVariable(), outerMaker.cacheAt(1));
});
