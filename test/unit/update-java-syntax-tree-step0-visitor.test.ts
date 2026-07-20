import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { AnnotationDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AnnotationDeclaration.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { ClassDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ClassDeclaration.ts";
import type { Declaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { EnumDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/EnumDeclaration.ts";
import { InterfaceDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/InterfaceDeclaration.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { UpdateBridgeMethodTypeVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateBridgeMethodTypeVisitor.ts";
import { UpdateJavaSyntaxTreeStep0Visitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateJavaSyntaxTreeStep0Visitor.ts";
import { UpdateOuterFieldTypeVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateOuterFieldTypeVisitor.ts";

function classFile(majorVersion: number, internalName: string): ClassFile {
  return new ClassFile(
    majorVersion,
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

function body(majorVersion: number, internalName: string): ClassFileBodyDeclaration {
  return new ClassFileBodyDeclaration(
    classFile(majorVersion, internalName),
    null,
    null,
    null,
  );
}

class ExposedStep0Visitor extends UpdateJavaSyntaxTreeStep0Visitor {
  public getOuterVisitor(): UpdateOuterFieldTypeVisitor {
    return this.updateOuterFieldTypeVisitor;
  }

  public getBridgeVisitor(): UpdateBridgeMethodTypeVisitor {
    return this.updateBridgeMethodTypeVisitor;
  }

  public replaceVisitors(
    outerVisitor: UpdateOuterFieldTypeVisitor,
    bridgeVisitor: UpdateBridgeMethodTypeVisitor,
  ): void {
    this.updateOuterFieldTypeVisitor = outerVisitor;
    this.updateBridgeMethodTypeVisitor = bridgeVisitor;
  }
}

class RecordingOuterVisitor extends UpdateOuterFieldTypeVisitor {
  private readonly events: string[];
  private readonly expectedInnerTypes: Iterable<Declaration | null> | null;
  private readonly failure: Error | null;

  public constructor(
    events: string[],
    expectedInnerTypes: Iterable<Declaration | null> | null,
    failure: Error | null = null,
  ) {
    super(null as never);
    this.events = events;
    this.expectedInnerTypes = expectedInnerTypes;
    this.failure = failure;
  }

  public override safeAcceptListDeclaration(
    list: Iterable<Declaration | null> | null,
  ): void {
    this.events.push(
      list === this.expectedInnerTypes
        ? "outer:expected"
        : list === null
          ? "outer:null"
          : "outer:other",
    );

    if (this.failure !== null) {
      throw this.failure;
    }
  }
}

class RecordingBridgeVisitor extends UpdateBridgeMethodTypeVisitor {
  private readonly events: string[];
  private readonly expectedBody: BodyDeclaration;

  public constructor(events: string[], expectedBody: BodyDeclaration) {
    super(null as never);
    this.events = events;
    this.expectedBody = expectedBody;
  }

  public override visitBodyDeclaration(declaration: BodyDeclaration): void {
    this.events.push(
      declaration === this.expectedBody ? "bridge:expected" : "bridge:other",
    );
  }
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("UpdateJavaSyntaxTreeStep0Visitor gates Java 5 work and preserves visitor order", () => {
  const innerBody = body(52, "sample/Outer$Inner");
  const innerDeclaration = new ClassFileClassDeclaration(
    null,
    0,
    "sample/Outer$Inner",
    "Inner",
    null,
    null,
    null,
    innerBody,
  );
  const innerTypes = new DefaultList<ClassFileTypeDeclaration | null>([
    innerDeclaration,
  ]);
  const supportedBody = body(49, "sample/Outer");
  supportedBody.setInnerTypeDeclarations(innerTypes);
  const events: string[] = [];
  const visitor = new ExposedStep0Visitor(null as never);
  visitor.replaceVisitors(
    new RecordingOuterVisitor(events, innerTypes),
    new RecordingBridgeVisitor(events, supportedBody),
  );

  visitor.visitBodyDeclaration(body(48, "sample/Legacy"));
  assert.deepEqual(events, []);

  visitor.visitBodyDeclaration(supportedBody);
  assert.deepEqual(events, ["outer:expected", "bridge:expected"]);
});

test("UpdateJavaSyntaxTreeStep0Visitor constructs and reuses one collaborator pair", () => {
  const visitor = new ExposedStep0Visitor(null as never);
  const outerVisitor = visitor.getOuterVisitor();
  const bridgeVisitor = visitor.getBridgeVisitor();

  assert.ok(outerVisitor instanceof UpdateOuterFieldTypeVisitor);
  assert.ok(bridgeVisitor instanceof UpdateBridgeMethodTypeVisitor);
  assert.notEqual(outerVisitor, bridgeVisitor);

  visitor.visitBodyDeclaration(body(49, "sample/Reusable"));

  assert.equal(visitor.getOuterVisitor(), outerVisitor);
  assert.equal(visitor.getBridgeVisitor(), bridgeVisitor);
});

test("UpdateJavaSyntaxTreeStep0Visitor traverses class and interface bodies only", () => {
  const classBody = body(49, "sample/Class");
  const interfaceBody = body(49, "sample/Interface");
  const ignoredBody = body(49, "sample/Ignored");
  const events: string[] = [];
  const visitor = new ExposedStep0Visitor(null as never);
  visitor.replaceVisitors(
    new RecordingOuterVisitor(events, null),
    new RecordingBridgeVisitor(events, classBody),
  );

  new ClassDeclaration(0, "sample/Class", "Class", classBody).accept(visitor);

  visitor.replaceVisitors(
    new RecordingOuterVisitor(events, null),
    new RecordingBridgeVisitor(events, interfaceBody),
  );
  new InterfaceDeclaration(
    null,
    0,
    "sample/Interface",
    "Interface",
    null,
    null,
    interfaceBody,
  ).accept(visitor);

  new AnnotationDeclaration(
    null,
    0,
    "sample/Annotation",
    "Annotation",
    null,
    ignoredBody,
  ).accept(visitor);
  new EnumDeclaration(
    0,
    "sample/Enum",
    "Enum",
    null,
    ignoredBody,
  ).accept(visitor);

  assert.deepEqual(events, [
    "outer:expected",
    "bridge:expected",
    "outer:expected",
    "bridge:expected",
  ]);
});

test("UpdateJavaSyntaxTreeStep0Visitor stops before bridge work when outer work fails", () => {
  const supportedBody = body(49, "sample/Failure");
  const events: string[] = [];
  const failure = new Error("outer failure");
  const visitor = new ExposedStep0Visitor(null as never);
  visitor.replaceVisitors(
    new RecordingOuterVisitor(events, null, failure),
    new RecordingBridgeVisitor(events, supportedBody),
  );

  assert.throws(() => visitor.visitBodyDeclaration(supportedBody), failure);
  assert.deepEqual(events, ["outer:expected"]);
});

test("UpdateJavaSyntaxTreeStep0Visitor preserves Java body cast and null timing", () => {
  const visitor = new ExposedStep0Visitor(null as never);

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
});
