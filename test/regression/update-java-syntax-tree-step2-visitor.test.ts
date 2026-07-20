import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import type { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { AddCastExpressionVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/AddCastExpressionVisitor.ts";
import { AggregateFieldsVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/AggregateFieldsVisitor.ts";
import { AutoboxingVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/AutoboxingVisitor.ts";
import { InitEnumVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitEnumVisitor.ts";
import { UpdateNewExpressionVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitInnerClassVisitor.ts";
import { InitInstanceFieldVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitInstanceFieldVisitor.ts";
import { InitStaticFieldVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/InitStaticFieldVisitor.ts";
import { RemoveDefaultConstructorVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/RemoveDefaultConstructorVisitor.ts";
import { SortMembersVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/SortMembersVisitor.ts";
import { UpdateBridgeMethodVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateBridgeMethodVisitor.ts";
import { UpdateJavaSyntaxTreeStep2Visitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateJavaSyntaxTreeStep2Visitor.ts";

class SequencedInnerBody extends ClassFileBodyDeclaration {
  public getterCalls = 0;
  private readonly emptyInnerTypes =
    new DefaultList<ClassFileTypeDeclaration | null>();

  public constructor() {
    super(
      new ClassFile(
        48,
        0,
        0,
        "sample/Changing",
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

  public override getInnerTypeDeclarations(): DefaultList<ClassFileTypeDeclaration | null> | null {
    this.getterCalls += 1;
    return this.getterCalls < 3 ? this.emptyInnerTypes : null;
  }
}

class InertInitStatic extends InitStaticFieldVisitor {
  public override visitBodyDeclaration(_declaration: BodyDeclaration): void {}
}

class InertInitInstance extends InitInstanceFieldVisitor {
  public override visitBodyDeclaration(_declaration: BodyDeclaration): void {}
}

class InertRemoveDefault extends RemoveDefaultConstructorVisitor {
  public override visitBodyDeclaration(_declaration: BodyDeclaration): void {}
}

class InertNew extends UpdateNewExpressionVisitor {
  public constructor() {
    super(null as never);
  }

  public override visitBodyDeclaration(_declaration: BodyDeclaration): void {}
}

class InertCast extends AddCastExpressionVisitor {
  public constructor() {
    super(null as never);
  }

  public override visitBodyDeclaration(_declaration: BodyDeclaration): void {}
}

class RecordingBridge extends UpdateBridgeMethodVisitor {
  public initCalls = 0;

  public constructor() {
    super(null as never);
  }

  public override init(_declaration: ClassFileBodyDeclaration): boolean {
    this.initCalls += 1;
    return false;
  }
}

class InertAggregate extends AggregateFieldsVisitor {
  public override visitBodyDeclaration(_declaration: BodyDeclaration): void {}
}

class InertSort extends SortMembersVisitor {
  public override visitBodyDeclaration(_declaration: BodyDeclaration): void {}
}

class InertAutoboxing extends AutoboxingVisitor {
  public override visitBodyDeclaration(_declaration: BodyDeclaration): void {}
}

interface SharedVisitors {
  AGGREGATE_FIELDS_VISITOR: AggregateFieldsVisitor;
  SORT_MEMBERS_VISITOR: SortMembersVisitor;
  AUTOBOXING_VISITOR: AutoboxingVisitor;
}

class ExposedStep2Visitor extends UpdateJavaSyntaxTreeStep2Visitor {
  public readonly bridge = new RecordingBridge();

  public constructor() {
    super(null as never);
    this.initStaticFieldVisitor = new InertInitStatic();
    this.initInstanceFieldVisitor = new InertInitInstance();
    this.initEnumVisitor = new InitEnumVisitor();
    this.removeDefaultConstructorVisitor = new InertRemoveDefault();
    this.replaceBridgeMethodVisitor = this.bridge;
    this.initInnerClassStep2Visitor = new InertNew();
    this.addCastExpressionVisitor = new InertCast();
  }
}

test("UpdateJavaSyntaxTreeStep2Visitor re-evaluates the inner-type getter at each Java source access", () => {
  const shared = UpdateJavaSyntaxTreeStep2Visitor as unknown as SharedVisitors;
  const previousAggregate = shared.AGGREGATE_FIELDS_VISITOR;
  const previousSort = shared.SORT_MEMBERS_VISITOR;
  const previousAutoboxing = shared.AUTOBOXING_VISITOR;
  shared.AGGREGATE_FIELDS_VISITOR = new InertAggregate();
  shared.SORT_MEMBERS_VISITOR = new InertSort();
  shared.AUTOBOXING_VISITOR = new InertAutoboxing();

  try {
    const declarationBody = new SequencedInnerBody();
    const declaration = new ClassFileClassDeclaration(
      null,
      0,
      "sample/Changing",
      "Changing",
      null,
      null,
      null,
      declarationBody,
    );
    const visitor = new ExposedStep2Visitor();

    visitor.visitClassDeclaration(declaration);

    assert.equal(declarationBody.getterCalls, 3);
    assert.equal(visitor.bridge.initCalls, 0);
  } finally {
    shared.AGGREGATE_FIELDS_VISITOR = previousAggregate;
    shared.SORT_MEMBERS_VISITOR = previousSort;
    shared.AUTOBOXING_VISITOR = previousAutoboxing;
  }
});
