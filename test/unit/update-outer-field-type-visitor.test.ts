import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantMemberRef } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMemberRef.ts";
import { ConstantNameAndType } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantNameAndType.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { ConstructorDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ConstructorDeclaration.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { FieldDeclarators } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarators.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { TypeParameters } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameters.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import {
  TypeMaker,
  TypeTypes,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { UpdateOuterFieldTypeVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateOuterFieldTypeVisitor.ts";

const emptyLoader: Loader = {
  canLoad: () => false,
  load: () => null,
};

class RecordingTypeMaker extends TypeMaker {
  private readonly result: TypeTypes | null;
  public readonly requestedNames: string[] = [];
  public readonly fieldUpdates: Array<{
    owner: string;
    name: string;
    type: Type;
  }> = [];

  public constructor(result: TypeTypes | null) {
    super(emptyLoader);
    this.result = result;
  }

  public override makeTypeTypes(internalTypeName: string): TypeTypes | null {
    this.requestedNames.push(internalTypeName);
    return this.result;
  }

  public override setFieldType(
    internalTypeName: string,
    fieldName: string,
    type: Type,
  ): void {
    this.fieldUpdates.push({ owner: internalTypeName, name: fieldName, type });
  }
}

interface ConstructorFixtureOptions {
  accessFlags?: number;
  code?: Uint8Array | null;
  fieldName?: string;
  fieldDeclarations?: DefaultList<ClassFileFieldDeclaration | null> | null;
  hasCodeAttribute?: boolean;
  hasOuterClass?: boolean;
  ownerName?: string;
}

function defaultConstants(fieldName: string, ownerName: string): ConstantPool {
  return new ConstantPool([
    null,
    new ConstantMemberRef(2, 3),
    new ConstantClass(4),
    new ConstantNameAndType(5, 6),
    new ConstantUtf8(ownerName),
    new ConstantUtf8(fieldName),
    new ConstantUtf8("Lsample/Outer;"),
  ]);
}

function constructorFixture(
  options: ConstructorFixtureOptions = {},
): ClassFileConstructorDeclaration {
  const fieldName = options.fieldName ?? "this$0";
  const ownerName = options.ownerName ?? "sample/Outer$Inner";
  const outerClassFile = new ClassFile(
    52,
    0,
    0,
    "sample/Outer",
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
  const innerClassFile = new ClassFile(
    52,
    0,
    0,
    ownerName,
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );

  if (options.hasOuterClass !== false) {
    innerClassFile.setOuterClassFile(outerClassFile);
  }

  const attributes =
    options.hasCodeAttribute === false
      ? null
      : new Map([
          [
            "Code",
            new AttributeCode(
              2,
              2,
              options.code === undefined
                ? Uint8Array.from([42, 43, 181, 0, 1, 177])
                : options.code,
              null,
              null,
            ),
          ],
        ]);
  const method = new Method(
    options.accessFlags ?? 0,
    "<init>",
    "(Lsample/Outer;)V",
    attributes,
    defaultConstants(fieldName, ownerName),
  );
  const body = new ClassFileBodyDeclaration(innerClassFile, null, null, null);
  const fieldDeclarations =
    options.fieldDeclarations === undefined
      ? new DefaultList([
          new ClassFileFieldDeclaration(
            0,
            PrimitiveType.TYPE_INT,
            new FieldDeclarator(fieldName),
          ),
        ])
      : options.fieldDeclarations;

  if (fieldDeclarations !== null) {
    body.setFieldDeclarations(fieldDeclarations);
  }

  return new ClassFileConstructorDeclaration(
    body,
    innerClassFile,
    method,
    null,
    null,
    null,
    null,
    null,
    null,
    0,
  );
}

function typeTypes(...identifiers: string[]): TypeTypes {
  const result = new TypeTypes();
  result.thisType = new ObjectType(
    "sample/Outer",
    "sample.Outer",
    "Outer",
  );
  if (identifiers.length === 1) {
    result.typeParameters = new TypeParameter(identifiers[0]!);
  } else {
    const parameters = new TypeParameters(identifiers.length);

    for (const identifier of identifiers) {
      parameters.add(new TypeParameter(identifier));
    }

    result.typeParameters = parameters;
  }
  return result;
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("UpdateOuterFieldTypeVisitor updates a matched field with one generic argument", () => {
  const typeMaker = new RecordingTypeMaker(typeTypes("T"));
  const visitor = new UpdateOuterFieldTypeVisitor(typeMaker);

  constructorFixture().accept(visitor);

  assert.deepEqual(typeMaker.requestedNames, ["sample/Outer"]);
  assert.equal(typeMaker.fieldUpdates.length, 1);
  const update = typeMaker.fieldUpdates[0]!;
  assert.equal(update.owner, "sample/Outer$Inner");
  assert.equal(update.name, "this$0");
  assert.ok(update.type instanceof ObjectType);
  assert.equal(update.type.getInternalName(), "sample/Outer");
  const typeArgument = update.type.getTypeArguments();
  assert.ok(typeArgument instanceof GenericType);
  assert.equal(typeArgument.getName(), "T");
});

test("UpdateOuterFieldTypeVisitor preserves field order and allocates ordered TypeArguments", () => {
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([
    new ClassFileFieldDeclaration(
      0,
      PrimitiveType.TYPE_INT,
      new FieldDeclarator("other"),
    ),
    new ClassFileFieldDeclaration(
      0,
      PrimitiveType.TYPE_INT,
      new FieldDeclarators(
        new FieldDeclarator("before"),
        new FieldDeclarator("this$0"),
      ),
    ),
  ]);
  const typeMaker = new RecordingTypeMaker(typeTypes("K", "V"));

  constructorFixture({ fieldDeclarations: fields }).accept(
    new UpdateOuterFieldTypeVisitor(typeMaker),
  );

  assert.equal(typeMaker.fieldUpdates.length, 1);
  const updatedType = typeMaker.fieldUpdates[0]!.type;
  assert.ok(updatedType instanceof ObjectType);
  const argumentsList = updatedType.getTypeArguments();
  assert.ok(argumentsList instanceof TypeArguments);
  assert.deepEqual(
    Array.from(argumentsList, (argument) => {
      assert.ok(argument instanceof GenericType);
      return argument.getName();
    }),
    ["K", "V"],
  );
});

test("UpdateOuterFieldTypeVisitor applies bytecode, outer-class, static, and type gates", () => {
  for (const fixture of [
    constructorFixture({ code: Uint8Array.from([41, 43, 181, 0, 1]) }),
    constructorFixture({ code: Uint8Array.from([42, 44, 181, 0, 1]) }),
    constructorFixture({ code: Uint8Array.from([42, 43, 180, 0, 1]) }),
    constructorFixture({ hasOuterClass: false }),
    constructorFixture({ accessFlags: Constants.ACC_STATIC }),
  ]) {
    const typeMaker = new RecordingTypeMaker(typeTypes("T"));
    fixture.accept(new UpdateOuterFieldTypeVisitor(typeMaker));
    assert.deepEqual(typeMaker.requestedNames, []);
    assert.deepEqual(typeMaker.fieldUpdates, []);
  }

  const nullTypes = new RecordingTypeMaker(null);
  constructorFixture().accept(new UpdateOuterFieldTypeVisitor(nullTypes));
  assert.deepEqual(nullTypes.requestedNames, ["sample/Outer"]);
  assert.deepEqual(nullTypes.fieldUpdates, []);

  const rawTypes = typeTypes("T");
  rawTypes.typeParameters = null;
  const noParameters = new RecordingTypeMaker(rawTypes);
  constructorFixture().accept(new UpdateOuterFieldTypeVisitor(noParameters));
  assert.deepEqual(noParameters.fieldUpdates, []);
});

test("UpdateOuterFieldTypeVisitor eagerly evaluates declarator names after a match", () => {
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([
    new ClassFileFieldDeclaration(
      0,
      PrimitiveType.TYPE_INT,
      new FieldDeclarators(
        new FieldDeclarator("this$0"),
        new FieldDeclarator(null),
      ),
    ),
  ]);
  const typeMaker = new RecordingTypeMaker(typeTypes("T"));

  assertJavaError(
    () =>
      constructorFixture({ fieldDeclarations: fields }).accept(
        new UpdateOuterFieldTypeVisitor(typeMaker),
      ),
    "NullPointerException",
  );
  assert.deepEqual(typeMaker.requestedNames, ["sample/Outer"]);
  assert.deepEqual(typeMaker.fieldUpdates, []);
});

test("UpdateOuterFieldTypeVisitor skips static body methods but still traverses nested classes", () => {
  const ignoredConstructor = constructorFixture({
    fieldName: "ignored$0",
    ownerName: "sample/StaticContainer$Ignored",
  });
  const nestedConstructor = constructorFixture({
    ownerName: "sample/StaticContainer$Nested",
  });
  const nestedBody = nestedConstructor.getBodyDeclaration()!;
  nestedBody.setMethodDeclarations(new DefaultList([nestedConstructor]));
  const nestedDeclaration = new ClassFileClassDeclaration(
    null,
    0,
    "sample/StaticContainer$Nested",
    "Nested",
    null,
    null,
    null,
    nestedBody,
  );
  const staticClassFile = new ClassFile(
    52,
    0,
    Constants.ACC_STATIC,
    "sample/StaticContainer",
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
  const staticBody = new ClassFileBodyDeclaration(
    staticClassFile,
    null,
    null,
    null,
  );
  staticBody.setMethodDeclarations(new DefaultList([ignoredConstructor]));
  staticBody.setInnerTypeDeclarations(new DefaultList([nestedDeclaration]));
  const typeMaker = new RecordingTypeMaker(typeTypes("T"));

  new ClassFileClassDeclaration(
    null,
    0,
    "sample/StaticContainer",
    "StaticContainer",
    null,
    null,
    null,
    staticBody,
  ).accept(new UpdateOuterFieldTypeVisitor(typeMaker));

  assert.deepEqual(
    typeMaker.fieldUpdates.map((update) => update.owner),
    ["sample/StaticContainer$Nested"],
  );
});

test("UpdateOuterFieldTypeVisitor preserves Java cast and bounds failures", () => {
  const visitor = new UpdateOuterFieldTypeVisitor(
    new RecordingTypeMaker(typeTypes("T")),
  );

  assertJavaError(
    () => visitor.visitBodyDeclaration(new BodyDeclaration("sample/Plain", null as never)),
    "ClassCastException",
  );
  assertJavaError(
    () => new ConstructorDeclaration(0, null, "()V", null).accept(visitor),
    "ClassCastException",
  );
  new ConstructorDeclaration(Constants.ACC_STATIC, null, "()V", null).accept(
    visitor,
  );
  assertJavaError(
    () => constructorFixture({ hasCodeAttribute: false }).accept(visitor),
    "NullPointerException",
  );
  assertJavaError(
    () => constructorFixture({ code: Uint8Array.from([42]) }).accept(visitor),
    "ArrayIndexOutOfBoundsException",
  );
  assertJavaError(
    () => constructorFixture({ code: null }).accept(visitor),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitClassDeclaration(null as never),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitInterfaceDeclaration(null as never),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      constructorFixture().accept(
        new UpdateOuterFieldTypeVisitor(null as never),
      ),
    "NullPointerException",
  );
});
