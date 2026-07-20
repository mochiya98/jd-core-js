import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { CreateInstructionsVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/CreateInstructionsVisitor.ts";
import { InitInnerClassVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitInnerClassVisitor.ts";
import { UpdateJavaSyntaxTreeStep1Visitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateJavaSyntaxTreeStep1Visitor.ts";

function body(internalName: string): ClassFileBodyDeclaration {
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
    null,
  );
}

function classDeclaration(
  internalName: string,
  declarationBody: ClassFileBodyDeclaration,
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

class NullInnerBody extends ClassFileBodyDeclaration {
  public constructor() {
    super(
      new ClassFile(
        52,
        0,
        0,
        "sample/NullInner",
        "java/lang/Object",
        null,
        null,
        null,
        null,
      ),
      null,
      null,
      null,
    );
  }

  public override getInnerTypeDeclarations(): DefaultList<ClassFileTypeDeclaration | null> {
    return new DefaultList<ClassFileTypeDeclaration | null>([null]);
  }
}

class RecordingCreateInstructionsVisitor extends CreateInstructionsVisitor {
  private readonly events: string[];
  private readonly failureName: string | null;
  private readonly failure: Error | null;
  private readonly declarations: BodyDeclaration[] | null;

  public constructor(
    events: string[],
    failureName: string | null = null,
    failure: Error | null = null,
    declarations: BodyDeclaration[] | null = null,
  ) {
    super(null as never);
    this.events = events;
    this.failureName = failureName;
    this.failure = failure;
    this.declarations = declarations;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.declarations?.push(declaration);
    const internalName = declaration.getInternalTypeName();
    this.events.push(`create:${internalName}`);

    if (internalName === this.failureName && this.failure !== null) {
      throw this.failure;
    }
  }
}

class RecordingInitInnerClassVisitor extends InitInnerClassVisitor {
  private readonly events: string[];
  private readonly declarations: BodyDeclaration[] | null;

  public constructor(
    events: string[],
    declarations: BodyDeclaration[] | null = null,
  ) {
    super();
    this.events = events;
    this.declarations = declarations;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.declarations?.push(declaration);
    this.events.push(`init:${declaration.getInternalTypeName()}`);
  }
}

class ExposedStep1Visitor extends UpdateJavaSyntaxTreeStep1Visitor {
  public constructor() {
    super(null as never);
  }

  public getCreateVisitor(): CreateInstructionsVisitor {
    return this.createInstructionsVisitor;
  }

  public getInitVisitor(): InitInnerClassVisitor {
    return this.initInnerClassStep1Visitor;
  }

  public replaceVisitors(
    createVisitor: CreateInstructionsVisitor,
    initVisitor: InitInnerClassVisitor,
  ): void {
    this.createInstructionsVisitor = createVisitor;
    this.initInnerClassStep1Visitor = initVisitor;
  }
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("UpdateJavaSyntaxTreeStep1Visitor processes inner bodies first in create-then-init order", () => {
  const nestedBody = body("sample/Outer$Inner$Nested");
  const innerBody = body("sample/Outer$Inner");
  innerBody.setInnerTypeDeclarations(
    new DefaultList<ClassFileTypeDeclaration | null>([
      classDeclaration("sample/Outer$Inner$Nested", nestedBody),
    ]),
  );
  const outerBody = body("sample/Outer");
  outerBody.setInnerTypeDeclarations(
    new DefaultList<ClassFileTypeDeclaration | null>([
      classDeclaration("sample/Outer$Inner", innerBody),
    ]),
  );

  const events: string[] = [];
  const declarations: BodyDeclaration[] = [];
  const visitor = new ExposedStep1Visitor();
  visitor.replaceVisitors(
    new RecordingCreateInstructionsVisitor(events, null, null, declarations),
    new RecordingInitInnerClassVisitor(events, declarations),
  );

  visitor.visitBodyDeclaration(outerBody);

  assert.deepEqual(events, [
    "create:sample/Outer$Inner$Nested",
    "init:sample/Outer$Inner$Nested",
    "create:sample/Outer$Inner",
    "init:sample/Outer$Inner",
    "create:sample/Outer",
    "init:sample/Outer",
  ]);
  assert.deepEqual(declarations, [
    nestedBody,
    nestedBody,
    innerBody,
    innerBody,
    outerBody,
    outerBody,
  ]);
});

test("UpdateJavaSyntaxTreeStep1Visitor constructs and reuses one collaborator pair", () => {
  const visitor = new ExposedStep1Visitor();
  const createVisitor = visitor.getCreateVisitor();
  const initVisitor = visitor.getInitVisitor();

  assert.equal(createVisitor.constructor, CreateInstructionsVisitor);
  assert.equal(initVisitor.constructor, InitInnerClassVisitor);
  assert.notEqual(createVisitor, initVisitor);

  visitor.visitBodyDeclaration(body("sample/Reusable"));

  assert.equal(visitor.getCreateVisitor(), createVisitor);
  assert.equal(visitor.getInitVisitor(), initVisitor);
});

test("UpdateJavaSyntaxTreeStep1Visitor stops before later work when inner creation fails", () => {
  const innerBody = body("sample/Outer$Inner");
  const outerBody = body("sample/Outer");
  outerBody.setInnerTypeDeclarations(
    new DefaultList<ClassFileTypeDeclaration | null>([
      classDeclaration("sample/Outer$Inner", innerBody),
    ]),
  );
  const events: string[] = [];
  const failure = new Error("create failure");
  const visitor = new ExposedStep1Visitor();
  visitor.replaceVisitors(
    new RecordingCreateInstructionsVisitor(
      events,
      "sample/Outer$Inner",
      failure,
    ),
    new RecordingInitInnerClassVisitor(events),
  );

  assert.throws(() => visitor.visitBodyDeclaration(outerBody), failure);
  assert.deepEqual(events, ["create:sample/Outer$Inner"]);
});

test("UpdateJavaSyntaxTreeStep1Visitor preserves body cast, null, and null-inner timing", () => {
  const visitor = new ExposedStep1Visitor();

  assertJavaError(
    () =>
      visitor.visitBodyDeclaration(
        new BodyDeclaration("sample/Plain", null as never),
      ),
    "ClassCastException",
  );
  assertJavaError(
    () => visitor.visitBodyDeclaration(null as never),
    "NullPointerException",
  );

  assertJavaError(
    () => visitor.visitBodyDeclaration(new NullInnerBody()),
    "NullPointerException",
  );
});
