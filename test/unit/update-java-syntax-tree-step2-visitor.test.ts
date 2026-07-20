import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { EnumDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/EnumDeclaration.ts";
import type { TypeDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/TypeDeclaration.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import {
  ClassFileEnumDeclaration,
  ClassFileEnumDeclarationClassFileConstant,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileEnumDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { AddCastExpressionVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/AddCastExpressionVisitor.ts";
import { AggregateFieldsVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/AggregateFieldsVisitor.ts";
import { AutoboxingVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/AutoboxingVisitor.ts";
import { InitEnumVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitEnumVisitor.ts";
import {
  UpdateNewExpressionVisitor,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitInnerClassVisitor.ts";
import { InitInstanceFieldVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitInstanceFieldVisitor.ts";
import { InitStaticFieldVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitStaticFieldVisitor.ts";
import { RemoveDefaultConstructorVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/RemoveDefaultConstructorVisitor.ts";
import { SortMembersVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/SortMembersVisitor.ts";
import { UpdateBridgeMethodVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateBridgeMethodVisitor.ts";
import { UpdateJavaSyntaxTreeStep2Visitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateJavaSyntaxTreeStep2Visitor.ts";

function body(
  internalName: string,
  outerBodyDeclaration: ClassFileBodyDeclaration | null = null,
): ClassFileBodyDeclaration {
  return new ClassFileBodyDeclaration(
    new ClassFile(
      52,
      0,
      0,
      internalName,
      "java/lang/Object",
      null,
      null,
      null,
      null,
    ),
    null,
    null,
    outerBodyDeclaration,
  );
}

function classDeclaration(
  internalName: string,
  declarationBody: ClassFileBodyDeclaration | null,
): ClassFileClassDeclaration {
  return new ClassFileClassDeclaration(
    null,
    0,
    internalName,
    internalName.slice(internalName.lastIndexOf("$") + 1),
    null,
    null,
    null,
    declarationBody,
  );
}

function javaError(name: string): Error {
  return Object.assign(new Error(name), { name });
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class RecordingInitStaticFieldVisitor extends InitStaticFieldVisitor {
  private readonly events: string[];

  public constructor(events: string[]) {
    super();
    this.events = events;
  }

  public override setInternalTypeName(internalTypeName: string | null): void {
    this.events.push(`owner:${String(internalTypeName)}`);
    super.setInternalTypeName(internalTypeName);
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.events.push(`static:${declaration.getInternalTypeName()}`);
  }
}

class RecordingInitInstanceFieldVisitor extends InitInstanceFieldVisitor {
  private readonly events: string[];

  public constructor(events: string[]) {
    super();
    this.events = events;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.events.push(`instance:${declaration.getInternalTypeName()}`);
  }
}

class RecordingInitEnumVisitor extends InitEnumVisitor {
  private readonly events: string[];
  private readonly returnedConstants: DefaultList<ClassFileEnumDeclarationClassFileConstant>;

  public constructor(
    events: string[],
    returnedConstants =
      new DefaultList<ClassFileEnumDeclarationClassFileConstant>(),
  ) {
    super();
    this.events = events;
    this.returnedConstants = returnedConstants;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.events.push(`enum:${declaration.getInternalTypeName()}`);
  }

  public override getConstants(): DefaultList<ClassFileEnumDeclarationClassFileConstant> {
    this.events.push("enum-constants");
    return this.returnedConstants;
  }
}

class RecordingRemoveDefaultConstructorVisitor extends RemoveDefaultConstructorVisitor {
  private readonly events: string[];

  public constructor(events: string[]) {
    super();
    this.events = events;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.events.push(`remove:${declaration.getInternalTypeName()}`);
  }
}

class RecordingAggregateFieldsVisitor extends AggregateFieldsVisitor {
  private readonly events: string[];

  public constructor(events: string[]) {
    super();
    this.events = events;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.events.push(`aggregate:${declaration.getInternalTypeName()}`);
  }
}

class RecordingSortMembersVisitor extends SortMembersVisitor {
  private readonly events: string[];

  public constructor(events: string[]) {
    super();
    this.events = events;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.events.push(`sort:${declaration.getInternalTypeName()}`);
  }
}

class RecordingAutoboxingVisitor extends AutoboxingVisitor {
  private readonly events: string[];

  public constructor(events: string[]) {
    super();
    this.events = events;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.events.push(`auto:${declaration.getInternalTypeName()}`);
  }
}

class RecordingUpdateBridgeMethodVisitor extends UpdateBridgeMethodVisitor {
  private readonly events: string[];
  private readonly initialized: boolean;

  public constructor(events: string[], initialized: boolean) {
    super(null as never);
    this.events = events;
    this.initialized = initialized;
  }

  public override init(declaration: ClassFileBodyDeclaration): boolean {
    this.events.push(`bridge-init:${declaration.getInternalTypeName()}`);
    return this.initialized;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.events.push(`bridge:${declaration.getInternalTypeName()}`);
  }
}

class RecordingUpdateNewExpressionVisitor extends UpdateNewExpressionVisitor {
  private readonly events: string[];

  public constructor(events: string[]) {
    super(null as never);
    this.events = events;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.events.push(`new:${declaration.getInternalTypeName()}`);
  }
}

class RecordingAddCastExpressionVisitor extends AddCastExpressionVisitor {
  private readonly events: string[];

  public constructor(events: string[]) {
    super(null as never);
    this.events = events;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.events.push(`cast:${declaration.getInternalTypeName()}`);
  }
}

class FailingNewExpressionVisitor extends UpdateNewExpressionVisitor {
  private readonly events: string[];
  private readonly failedInternalName: string;

  public constructor(events: string[], failedInternalName: string) {
    super(null as never);
    this.events = events;
    this.failedInternalName = failedInternalName;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    const internalName = declaration.getInternalTypeName();
    this.events.push(`new:${internalName}`);
    if (internalName === this.failedInternalName) {
      throw javaError("RuntimeException");
    }
  }
}

interface SharedVisitors {
  AGGREGATE_FIELDS_VISITOR: AggregateFieldsVisitor;
  SORT_MEMBERS_VISITOR: SortMembersVisitor;
  AUTOBOXING_VISITOR: AutoboxingVisitor;
}

function sharedVisitors(): SharedVisitors {
  return UpdateJavaSyntaxTreeStep2Visitor as unknown as SharedVisitors;
}

function withSharedVisitors(
  aggregate: AggregateFieldsVisitor,
  sort: SortMembersVisitor,
  autoboxing: AutoboxingVisitor,
  action: () => void,
): void {
  const shared = sharedVisitors();
  const previousAggregate = shared.AGGREGATE_FIELDS_VISITOR;
  const previousSort = shared.SORT_MEMBERS_VISITOR;
  const previousAutoboxing = shared.AUTOBOXING_VISITOR;

  shared.AGGREGATE_FIELDS_VISITOR = aggregate;
  shared.SORT_MEMBERS_VISITOR = sort;
  shared.AUTOBOXING_VISITOR = autoboxing;

  try {
    action();
  } finally {
    shared.AGGREGATE_FIELDS_VISITOR = previousAggregate;
    shared.SORT_MEMBERS_VISITOR = previousSort;
    shared.AUTOBOXING_VISITOR = previousAutoboxing;
  }
}

class ExposedStep2Visitor extends UpdateJavaSyntaxTreeStep2Visitor {
  public constructor() {
    super(null as never);
  }

  public replaceInstanceVisitors(
    initStatic: InitStaticFieldVisitor,
    initInstance: InitInstanceFieldVisitor,
    initEnum: InitEnumVisitor,
    removeDefault: RemoveDefaultConstructorVisitor,
    bridge: UpdateBridgeMethodVisitor,
    initNew: UpdateNewExpressionVisitor,
    addCast: AddCastExpressionVisitor,
  ): void {
    this.initStaticFieldVisitor = initStatic;
    this.initInstanceFieldVisitor = initInstance;
    this.initEnumVisitor = initEnum;
    this.removeDefaultConstructorVisitor = removeDefault;
    this.replaceBridgeMethodVisitor = bridge;
    this.initInnerClassStep2Visitor = initNew;
    this.addCastExpressionVisitor = addCast;
  }

  public getInstanceVisitors(): readonly object[] {
    return [
      this.initStaticFieldVisitor,
      this.initInstanceFieldVisitor,
      this.initEnumVisitor,
      this.removeDefaultConstructorVisitor,
      this.replaceBridgeMethodVisitor,
      this.initInnerClassStep2Visitor,
      this.addCastExpressionVisitor,
    ];
  }

  public getTypeDeclaration(): TypeDeclaration | null {
    return this.typeDeclaration;
  }
}

function installRecordingVisitors(
  visitor: ExposedStep2Visitor,
  events: string[],
  bridgeInitialized = true,
  initEnum = new RecordingInitEnumVisitor(events),
): void {
  visitor.replaceInstanceVisitors(
    new RecordingInitStaticFieldVisitor(events),
    new RecordingInitInstanceFieldVisitor(events),
    initEnum,
    new RecordingRemoveDefaultConstructorVisitor(events),
    new RecordingUpdateBridgeMethodVisitor(events, bridgeInitialized),
    new RecordingUpdateNewExpressionVisitor(events),
    new RecordingAddCastExpressionVisitor(events),
  );
}

test("UpdateJavaSyntaxTreeStep2Visitor uses shared static and per-instance collaborators", () => {
  const first = new ExposedStep2Visitor();
  const second = new ExposedStep2Visitor();

  const firstVisitors = first.getInstanceVisitors();
  const secondVisitors = second.getInstanceVisitors();

  assert.equal(firstVisitors.length, 7);
  for (let index = 0; index < firstVisitors.length; index++) {
    assert.notEqual(firstVisitors[index], secondVisitors[index]);
  }

  const shared = sharedVisitors();
  assert.equal(shared.AGGREGATE_FIELDS_VISITOR.constructor, AggregateFieldsVisitor);
  assert.equal(shared.SORT_MEMBERS_VISITOR.constructor, SortMembersVisitor);
  assert.equal(shared.AUTOBOXING_VISITOR.constructor, AutoboxingVisitor);
});

test("UpdateJavaSyntaxTreeStep2Visitor processes inner bodies first and limits final passes to the main body", () => {
  const events: string[] = [];
  const outerBody = body("sample/Outer");
  const innerBody = body("sample/Outer$Inner", outerBody);
  outerBody.setInnerTypeDeclarations(
    new DefaultList<ClassFileTypeDeclaration | null>([
      classDeclaration("sample/Outer$Inner", innerBody),
    ]),
  );
  const outerDeclaration = classDeclaration("sample/Outer", outerBody);
  const visitor = new ExposedStep2Visitor();
  installRecordingVisitors(visitor, events);

  withSharedVisitors(
    new RecordingAggregateFieldsVisitor(events),
    new RecordingSortMembersVisitor(events),
    new RecordingAutoboxingVisitor(events),
    () => visitor.visitClassDeclaration(outerDeclaration),
  );

  assert.deepEqual(events, [
    "owner:sample/Outer$Inner",
    "new:sample/Outer$Inner",
    "static:sample/Outer$Inner",
    "instance:sample/Outer$Inner",
    "remove:sample/Outer$Inner",
    "aggregate:sample/Outer$Inner",
    "sort:sample/Outer$Inner",
    "owner:sample/Outer",
    "new:sample/Outer",
    "static:sample/Outer",
    "instance:sample/Outer",
    "remove:sample/Outer",
    "aggregate:sample/Outer",
    "sort:sample/Outer",
    "bridge-init:sample/Outer",
    "bridge:sample/Outer",
    "cast:sample/Outer",
    "auto:sample/Outer",
  ]);
  assert.equal(visitor.getTypeDeclaration(), outerDeclaration);
});

test("UpdateJavaSyntaxTreeStep2Visitor skips bridge discovery without inner declarations and still runs cast/autoboxing", () => {
  const events: string[] = [];
  const declarationBody = body("sample/Solo");
  const visitor = new ExposedStep2Visitor();
  installRecordingVisitors(visitor, events, false);

  withSharedVisitors(
    new RecordingAggregateFieldsVisitor(events),
    new RecordingSortMembersVisitor(events),
    new RecordingAutoboxingVisitor(events),
    () => visitor.visitClassDeclaration(classDeclaration("sample/Solo", declarationBody)),
  );

  assert.deepEqual(events, [
    "owner:sample/Solo",
    "new:sample/Solo",
    "static:sample/Solo",
    "instance:sample/Solo",
    "remove:sample/Solo",
    "aggregate:sample/Solo",
    "sort:sample/Solo",
    "cast:sample/Solo",
    "auto:sample/Solo",
  ]);
});

test("UpdateJavaSyntaxTreeStep2Visitor strips enum flags and retains the InitEnumVisitor list identity", () => {
  const events: string[] = [];
  const declarationBody = body("sample/Choice");
  const constant = new ClassFileEnumDeclarationClassFileConstant(
    7,
    "ONE",
    0,
    null,
    null,
  );
  const constants = new DefaultList<ClassFileEnumDeclarationClassFileConstant>([
    constant,
  ]);
  const initEnum = new RecordingInitEnumVisitor(events, constants);
  const visitor = new ExposedStep2Visitor();
  installRecordingVisitors(visitor, events, true, initEnum);
  const enumDeclaration = new ClassFileEnumDeclaration(
    null,
    DeclarationFlag.PUBLIC |
      DeclarationFlag.STATIC |
      DeclarationFlag.FINAL |
      DeclarationFlag.ABSTRACT,
    "sample/Choice",
    "Choice",
    null,
    declarationBody,
  );

  withSharedVisitors(
    new RecordingAggregateFieldsVisitor(events),
    new RecordingSortMembersVisitor(events),
    new RecordingAutoboxingVisitor(events),
    () => visitor.visitEnumDeclaration(enumDeclaration),
  );

  assert.equal(enumDeclaration.getFlags(), DeclarationFlag.PUBLIC);
  assert.equal(enumDeclaration.getConstants() as unknown, constants);
  assert.equal(
    (enumDeclaration.getConstants() as unknown as DefaultList<ClassFileEnumDeclarationClassFileConstant>).get(0),
    constant,
  );
  assert.deepEqual(events, [
    "owner:sample/Choice",
    "new:sample/Choice",
    "static:sample/Choice",
    "instance:sample/Choice",
    "remove:sample/Choice",
    "aggregate:sample/Choice",
    "sort:sample/Choice",
    "cast:sample/Choice",
    "auto:sample/Choice",
    "enum:sample/Choice",
    "enum-constants",
  ]);
});

test("UpdateJavaSyntaxTreeStep2Visitor preserves cast, null, and failure-visible state timing", () => {
  const visitor = new ExposedStep2Visitor();
  assertJavaError(
    () => visitor.visitBodyDeclaration(new BodyDeclaration("sample/Plain", null as never)),
    "ClassCastException",
  );
  assertJavaError(
    () => visitor.visitBodyDeclaration(body("sample/NoType")),
    "NullPointerException",
  );

  const nullBodyClass = classDeclaration("sample/NullBody", null);
  visitor.visitClassDeclaration(nullBodyClass);
  assert.equal(visitor.getTypeDeclaration(), nullBodyClass);

  const nullBodyEnum = new ClassFileEnumDeclaration(
    null,
    DeclarationFlag.STATIC | DeclarationFlag.FINAL | DeclarationFlag.ABSTRACT,
    "sample/NullEnum",
    "NullEnum",
    null,
    null,
  );
  assertJavaError(
    () => visitor.visitEnumDeclaration(nullBodyEnum),
    "NullPointerException",
  );
  assert.equal(nullBodyEnum.getFlags(), 0);

  const plainEnum = new EnumDeclaration(
    0,
    "sample/PlainEnum",
    "PlainEnum",
    null,
    null,
  );
  assertJavaError(
    () => visitor.visitEnumDeclaration(plainEnum),
    "ClassCastException",
  );

  const events: string[] = [];
  const outerBody = body("sample/Failure");
  const innerBody = body("sample/Failure$Inner", outerBody);
  const innerDeclaration = classDeclaration("sample/Failure$Inner", innerBody);
  outerBody.setInnerTypeDeclarations(
    new DefaultList<ClassFileTypeDeclaration | null>([innerDeclaration]),
  );
  visitor.replaceInstanceVisitors(
    new RecordingInitStaticFieldVisitor(events),
    new RecordingInitInstanceFieldVisitor(events),
    new RecordingInitEnumVisitor(events),
    new RecordingRemoveDefaultConstructorVisitor(events),
    new RecordingUpdateBridgeMethodVisitor(events, true),
    new FailingNewExpressionVisitor(events, "sample/Failure$Inner"),
    new RecordingAddCastExpressionVisitor(events),
  );

  withSharedVisitors(
    new RecordingAggregateFieldsVisitor(events),
    new RecordingSortMembersVisitor(events),
    new RecordingAutoboxingVisitor(events),
    () => {
      assertJavaError(
        () => visitor.visitClassDeclaration(classDeclaration("sample/Failure", outerBody)),
        "RuntimeException",
      );
    },
  );

  assert.deepEqual(events, [
    "owner:sample/Failure$Inner",
    "new:sample/Failure$Inner",
  ]);
  assert.equal(visitor.getTypeDeclaration(), innerDeclaration);
});
