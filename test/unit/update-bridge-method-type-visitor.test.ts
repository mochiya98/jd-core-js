import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { AttributeSynthetic } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeSynthetic.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantMemberRef } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMemberRef.ts";
import { ConstantNameAndType } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantNameAndType.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { MethodDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MethodDeclaration.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import { ClassFileInterfaceDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileInterfaceDeclaration.ts";
import { ClassFileMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import {
  MethodTypes,
  TypeMaker,
  TypeTypes,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { UpdateBridgeMethodTypeVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateBridgeMethodTypeVisitor.ts";

const emptyLoader: Loader = {
  canLoad: () => false,
  load: () => null,
};

interface UpdateRecord {
  owner: string;
  name: string;
  descriptor: string;
  type: Type | null;
}

class RecordingTypeMaker extends TypeMaker {
  public typeTypesResult: TypeTypes | null = genericTypeTypes();
  public fieldTypeResult: Type = new ObjectType(
    "java/util/List",
    "java.util.List",
    "List",
  );
  public methodTypesResult: MethodTypes = methodTypes(this.fieldTypeResult);
  public readonly events: string[] = [];
  public readonly updates: UpdateRecord[] = [];

  public constructor() {
    super(emptyLoader);
  }

  public override makeTypeTypes(internalTypeName: string): TypeTypes | null {
    this.events.push(`types:${internalTypeName}`);
    return this.typeTypesResult;
  }

  public override makeFieldType(
    internalTypeName: string,
    fieldName: string,
    descriptor: string,
  ): Type {
    this.events.push(`field:${internalTypeName}.${fieldName}:${descriptor}`);
    return this.fieldTypeResult;
  }

  public override makeMethodTypes(descriptor: string): MethodTypes;
  public override makeMethodTypes(
    internalTypeName: string,
    methodName: string,
    descriptor: string,
  ): MethodTypes;
  public override makeMethodTypes(
    descriptorOrInternalTypeName: string,
    methodName?: string,
    descriptor?: string,
  ): MethodTypes {
    if (methodName === undefined || descriptor === undefined) {
      return super.makeMethodTypes(descriptorOrInternalTypeName);
    }

    this.events.push(
      `method:${descriptorOrInternalTypeName}.${methodName}${descriptor}`,
    );
    return this.methodTypesResult;
  }

  public override setMethodReturnedType(
    internalTypeName: string,
    methodName: string,
    descriptor: string,
    type: Type,
  ): void {
    this.events.push(`update:${internalTypeName}.${methodName}${descriptor}`);
    this.updates.push({
      owner: internalTypeName,
      name: methodName,
      descriptor,
      type,
    });
  }
}

interface MethodFixtureOptions {
  attributes?: Map<string | null, Attribute | null> | null;
  code?: Uint8Array | null;
  constants?: ConstantPool | null;
  flags?: number;
  name?: string | null;
  returnedType?: Type | null;
  descriptor?: string | null;
  memberName?: string;
  memberDescriptor?: string;
  memberOwner?: string;
}

function genericTypeTypes(): TypeTypes {
  const result = new TypeTypes();
  result.typeParameters = new TypeParameter("T");
  return result;
}

function methodTypes(returnedType: Type | null): MethodTypes {
  const result = new MethodTypes();
  result.returnedType = returnedType;
  return result;
}

function constants(
  memberOwner = "sample/Target",
  memberName = "value",
  memberDescriptor = "Ljava/util/List;",
): ConstantPool {
  return new ConstantPool([
    null,
    new ConstantMemberRef(2, 3),
    new ConstantClass(4),
    new ConstantNameAndType(5, 6),
    new ConstantUtf8(memberOwner),
    new ConstantUtf8(memberName),
    new ConstantUtf8(memberDescriptor),
  ]);
}

function classFile(internalName: string): ClassFile {
  return new ClassFile(
    52,
    0,
    0,
    internalName,
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
}

function bridgeMethod(
  options: MethodFixtureOptions = {},
): ClassFileMethodDeclaration {
  const ownerClassFile = classFile("sample/Bridge");
  const body = new ClassFileBodyDeclaration(ownerClassFile, null, null, null);
  const code =
    options.code === undefined
      ? Uint8Array.from([42, 89, 178, 0, 1, 176])
      : options.code;
  const attributes =
    options.attributes === undefined
      ? new Map<string | null, Attribute | null>([
          ["Code", new AttributeCode(2, 1, code, null, null)],
        ])
      : options.attributes;
  const name = options.name === undefined ? "access$000" : options.name;
  const descriptor =
    options.descriptor === undefined
      ? "()Ljava/lang/Object;"
      : options.descriptor;
  const method = new Method(
    options.flags ?? Constants.ACC_STATIC,
    name,
    descriptor,
    attributes,
    options.constants === undefined
      ? constants(
          options.memberOwner,
          options.memberName,
          options.memberDescriptor,
        )
      : options.constants,
  );

  return new ClassFileMethodDeclaration(
    body,
    ownerClassFile,
    method,
    name,
    options.returnedType === undefined
      ? new ObjectType(
          "sample/GenericOwner",
          "sample.GenericOwner",
          "GenericOwner",
        )
      : options.returnedType,
    null,
    null,
    null,
  );
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("UpdateBridgeMethodTypeVisitor decodes field accessors after load and stack prefixes", () => {
  for (const opcode of [178, 179, 180, 181]) {
    const typeMaker = new RecordingTypeMaker();
    const declaration = bridgeMethod({
      code: Uint8Array.from([42, 89, opcode, 0, 1]),
    });

    declaration.accept(new UpdateBridgeMethodTypeVisitor(typeMaker));

    assert.deepEqual(typeMaker.events, [
      "types:sample/GenericOwner",
      "field:sample/Target.value:Ljava/util/List;",
      "update:sample/Target.access$000()Ljava/lang/Object;",
    ]);
    assert.deepEqual(typeMaker.updates, [
      {
        owner: "sample/Target",
        name: "access$000",
        descriptor: "()Ljava/lang/Object;",
        type: typeMaker.fieldTypeResult,
      },
    ]);
  }
});

test("UpdateBridgeMethodTypeVisitor decodes invocation accessors and reuses returned type identity", () => {
  for (const opcode of [182, 183, 184, 185]) {
    const typeMaker = new RecordingTypeMaker();
    const returnedType = new ObjectType(
      "java/util/Collection",
      "java.util.Collection",
      "Collection",
    );
    typeMaker.methodTypesResult = methodTypes(returnedType);
    const declaration = bridgeMethod({
      code: Uint8Array.from([43, 95, opcode, 0, 1]),
      memberName: "read",
      memberDescriptor: "()Ljava/util/Collection;",
    });

    declaration.accept(new UpdateBridgeMethodTypeVisitor(typeMaker));

    assert.deepEqual(typeMaker.events, [
      "types:sample/GenericOwner",
      "method:sample/Target.read()Ljava/util/Collection;",
      "update:sample/Target.access$000()Ljava/lang/Object;",
    ]);
    assert.equal(typeMaker.updates[0]!.type, returnedType);
  }
});

test("UpdateBridgeMethodTypeVisitor preserves source gates and unsupported-opcode no-op behavior", () => {
  const fixtures: ClassFileMethodDeclaration[] = [
    bridgeMethod({ flags: 0 }),
    bridgeMethod({ flags: 0, returnedType: null }),
    bridgeMethod({ returnedType: PrimitiveType.TYPE_INT }),
    bridgeMethod({ name: "ordinary" }),
  ];

  for (const declaration of fixtures) {
    const typeMaker = new RecordingTypeMaker();
    declaration.accept(new UpdateBridgeMethodTypeVisitor(typeMaker));
    assert.deepEqual(typeMaker.events, []);
  }

  const nullTypes = new RecordingTypeMaker();
  nullTypes.typeTypesResult = null;
  bridgeMethod().accept(new UpdateBridgeMethodTypeVisitor(nullTypes));
  assert.deepEqual(nullTypes.events, ["types:sample/GenericOwner"]);

  const rawTypes = new RecordingTypeMaker();
  rawTypes.typeTypesResult = new TypeTypes();
  bridgeMethod().accept(new UpdateBridgeMethodTypeVisitor(rawTypes));
  assert.deepEqual(rawTypes.events, ["types:sample/GenericOwner"]);

  const unsupported = new RecordingTypeMaker();
  bridgeMethod({ code: Uint8Array.from([42, 96]) }).accept(
    new UpdateBridgeMethodTypeVisitor(unsupported),
  );
  assert.deepEqual(unsupported.events, ["types:sample/GenericOwner"]);
  assert.deepEqual(unsupported.updates, []);
});

test("UpdateBridgeMethodTypeVisitor preserves repeated return-type reads and null-maker argument evaluation", () => {
  const typeMaker = new RecordingTypeMaker();
  const declaration = bridgeMethod();
  const getReturnedType = declaration.getReturnedType.bind(declaration);
  let returnedTypeReads = 0;
  declaration.getReturnedType = () => {
    returnedTypeReads++;
    return getReturnedType();
  };

  declaration.accept(new UpdateBridgeMethodTypeVisitor(typeMaker));

  assert.equal(returnedTypeReads, 2);

  class ObservableObjectType extends ObjectType {
    public internalNameReads = 0;

    public override getInternalName(): string {
      this.internalNameReads++;
      return super.getInternalName();
    }
  }

  const observableType = new ObservableObjectType(
    "sample/GenericOwner",
    "sample.GenericOwner",
    "GenericOwner",
  );
  const nullMakerDeclaration = bridgeMethod({ returnedType: observableType });

  assertJavaError(
    () =>
      nullMakerDeclaration.accept(
        new UpdateBridgeMethodTypeVisitor(null as never),
      ),
    "NullPointerException",
  );
  assert.equal(observableType.internalNameReads, 1);
});

test("UpdateBridgeMethodTypeVisitor visits body methods before nested class and interface bodies", () => {
  const typeMaker = new RecordingTypeMaker();
  const outerClassFile = classFile("sample/Outer");
  const outerBody = new ClassFileBodyDeclaration(
    outerClassFile,
    null,
    null,
    null,
  );
  const outerMethod = bridgeMethod({ name: "access$outer" });
  outerBody.setMethodDeclarations(new DefaultList([outerMethod]));

  const classBody = new ClassFileBodyDeclaration(
    classFile("sample/Outer$Nested"),
    null,
    null,
    outerBody,
  );
  classBody.setMethodDeclarations(
    new DefaultList([
      bridgeMethod({
        name: "access$class",
        code: Uint8Array.from([184, 0, 1]),
        memberName: "classCall",
        memberDescriptor: "()Ljava/util/List;",
      }),
    ]),
  );
  const interfaceBody = new ClassFileBodyDeclaration(
    classFile("sample/Outer$NestedInterface"),
    null,
    null,
    outerBody,
  );
  interfaceBody.setMethodDeclarations(
    new DefaultList([
      bridgeMethod({
        name: "access$interface",
        memberName: "interfaceValue",
      }),
    ]),
  );
  outerBody.setInnerTypeDeclarations(
    new DefaultList([
      new ClassFileClassDeclaration(
        null,
        0,
        "sample/Outer$Nested",
        "Nested",
        null,
        null,
        null,
        classBody,
      ),
      new ClassFileInterfaceDeclaration(
        null,
        0,
        "sample/Outer$NestedInterface",
        "NestedInterface",
        null,
        null,
        interfaceBody,
      ),
    ]),
  );

  outerBody.accept(new UpdateBridgeMethodTypeVisitor(typeMaker));

  assert.deepEqual(
    typeMaker.updates.map((update) => update.name),
    ["access$outer", "access$class", "access$interface"],
  );
});

test("UpdateBridgeMethodTypeVisitor preserves Java cast, null, and byte-array failure timing", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new UpdateBridgeMethodTypeVisitor(typeMaker);

  assertJavaError(
    () => new BodyDeclaration("sample/Plain", null as never).accept(visitor),
    "ClassCastException",
  );

  const plainMethod = new MethodDeclaration(
    Constants.ACC_STATIC,
    "access$plain",
    new ObjectType(
      "sample/GenericOwner",
      "sample.GenericOwner",
      "GenericOwner",
    ),
    "()Ljava/lang/Object;",
  );
  assertJavaError(() => plainMethod.accept(visitor), "ClassCastException");
  assert.deepEqual(typeMaker.events, ["types:sample/GenericOwner"]);

  assertJavaError(
    () => bridgeMethod({ returnedType: null }).accept(visitor),
    "NullPointerException",
  );
  assertJavaError(
    () => bridgeMethod({ name: null }).accept(visitor),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      bridgeMethod({
        attributes: null,
      }).accept(visitor),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      bridgeMethod({
        attributes: new Map([["Code", new AttributeSynthetic()]]),
      }).accept(visitor),
    "ClassCastException",
  );
  assertJavaError(
    () => bridgeMethod({ code: null }).accept(visitor),
    "NullPointerException",
  );
  assertJavaError(
    () => bridgeMethod({ code: new Uint8Array() }).accept(visitor),
    "ArrayIndexOutOfBoundsException",
  );
  assertJavaError(
    () => bridgeMethod({ code: Uint8Array.from([42, 178, 0]) }).accept(visitor),
    "ArrayIndexOutOfBoundsException",
  );
  assertJavaError(
    () =>
      bridgeMethod({
        constants: new ConstantPool([
          null,
          new ConstantNameAndType(2, 3),
          new ConstantUtf8("value"),
          new ConstantUtf8("Ljava/lang/Object;"),
        ]),
        code: Uint8Array.from([178, 0, 1]),
      }).accept(visitor),
    "ClassCastException",
  );
});
