import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import type { BaseFormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseFormalParameter.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import type { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { Frame } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/Frame.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { PrimitiveTypeUtil } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/PrimitiveTypeUtil.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

const bounds = new Map<string, BaseType>();

class InspectableFrame extends Frame {
  public slot(index: number): AbstractLocalVariable | null {
    return this.localVariableArray[index] ?? null;
  }

  public rememberNewExpression(
    expression: NewExpression,
    localVariable: AbstractLocalVariable,
  ): void {
    this.newExpressions ??= new Map<NewExpression, AbstractLocalVariable>();
    this.newExpressions.set(expression, localVariable);
  }
}

class InspectableLocalVariableMaker extends LocalVariableMaker {
  public cacheAt(index: number): AbstractLocalVariable | null {
    return this.localVariableCache[index] ?? null;
  }

  public cacheLength(): number {
    return this.localVariableCache.length;
  }

  public rootFrame(): Frame {
    return this.currentFrame!;
  }

  public setCurrentFrame(frame: Frame): void {
    this.currentFrame = frame;
  }

  public setCache(index: number, localVariable: AbstractLocalVariable | null): void {
    this.localVariableCache[index] = localVariable;
  }

  public addPending(index: number, localVariable: AbstractLocalVariable): void {
    this.localVariableSet.add(index, localVariable);
  }
}

function declaration(
  classFile: ClassFile,
  method: Method,
): ClassFileConstructorOrMethodDeclaration {
  let statements: BaseStatement | null = null;
  return {
    accept(_visitor: DeclarationVisitor): void {},
    getFirstLineNumber: () => 0,
    getFlags: () => 0,
    setFlags: (_value: number) => {},
    getClassFile: () => classFile,
    getMethod: () => method,
    getTypeParameters: () => null as BaseTypeParameter | null,
    getParameterTypes: () => null,
    getReturnedType: () => null,
    getBodyDeclaration: () => null as ClassFileBodyDeclaration | null,
    getBindings: () => null as Map<string | null, TypeArgument | null> | null,
    getTypeBounds: () => bounds,
    setFormalParameters: (_value: BaseFormalParameter | null) => {},
    getStatements: () => statements,
    setStatements: (value: BaseStatement | null) => {
      statements = value;
    },
    isClassDeclaration: () => false,
  } as unknown as ClassFileConstructorOrMethodDeclaration;
}

function createMaker(): { maker: InspectableLocalVariableMaker; typeMaker: TypeMaker } {
  const typeMaker = new TypeMaker({ canLoad: () => false, load: () => null });
  const method = new Method(Constants.ACC_STATIC, "m", "()V", null, null);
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
  return {
    maker: new InspectableLocalVariableMaker(
      typeMaker,
      declaration(classFile, method),
      false,
    ),
    typeMaker,
  };
}

test("resolves pending assignments, replaces incompatible slots, and grows the cache", () => {
  const { maker, typeMaker } = createMaker();
  const pending = new PrimitiveLocalVariable(
    1,
    5,
    PrimitiveType.TYPE_INT,
    "value",
  );
  maker.addPending(1, pending);

  const resolved = maker.getLocalVariableInAssignment(
    bounds,
    1,
    5,
    PrimitiveType.TYPE_INT,
  );
  assert.equal(resolved, pending);
  assert.equal(maker.cacheAt(1), pending);
  assert.equal(pending.getFrame(), maker.rootFrame());

  const replacement = maker.getLocalVariableInAssignment(
    bounds,
    1,
    8,
    ObjectType.TYPE_STRING,
  );
  assert.ok(replacement instanceof ObjectLocalVariable);
  assert.notEqual(replacement, pending);
  assert.equal(replacement.getNext(), pending);
  assert.equal(maker.cacheAt(1), replacement);

  const high = maker.getLocalVariableInAssignment(
    bounds,
    12,
    9,
    typeMaker.makeFromInternalTypeName("p/High"),
  );
  assert.equal(maker.cacheAt(12), high);
  assert.equal(maker.cacheLength(), 24);
});

test("preserves null and local-variable assignment distinctions", () => {
  const { maker } = createMaker();
  const scalar = maker.getLocalVariableInAssignment(
    bounds,
    2,
    1,
    PrimitiveType.TYPE_INT,
  );
  const nullTarget = maker.getLocalVariableInNullAssignment(
    2,
    2,
    ObjectType.TYPE_UNDEFINED_OBJECT,
  );
  assert.notEqual(nullTarget, scalar);
  assert.ok(nullTarget instanceof ObjectLocalVariable);

  const source = new PrimitiveLocalVariable(
    3,
    3,
    PrimitiveType.TYPE_BYTE,
    "source",
  );
  source.setType(
    PrimitiveTypeUtil.getPrimitiveTypeFromFlags(
      PrimitiveType.FLAG_BYTE | PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT,
    )!,
  );
  const destination = maker.getLocalVariableInAssignment(bounds, 4, 4, source);
  assert.ok(destination instanceof PrimitiveLocalVariable);
  assert.notEqual(destination, source);
  assert.equal(
    destination.getType().getFlags(),
    PrimitiveType.FLAG_BYTE | PrimitiveType.FLAG_SHORT | PrimitiveType.FLAG_INT,
  );

  source.typeOnRight(bounds, PrimitiveType.TYPE_INT);
  assert.equal(destination.getType(), PrimitiveType.TYPE_INT);
});

test("creates synthetic reads and relocates cached variables to their common parent", () => {
  const { maker } = createMaker();
  const synthetic = maker.getLocalVariable(7, 20);
  assert.equal(synthetic.getName(), "SYNTHETIC_LOCAL_VARIABLE_7");
  assert.equal(synthetic.isDeclared(), true);
  assert.equal(synthetic.getFrame(), null);
  assert.equal(synthetic.getToOffset(), 20);

  const root = maker.rootFrame();
  const left = new Frame(root, null);
  const right = new Frame(root, null);
  root.addChild(left);
  root.addChild(right);

  const rootVariable = new PrimitiveLocalVariable(
    3,
    1,
    PrimitiveType.TYPE_BYTE,
    "shared",
  );
  const cached = new PrimitiveLocalVariable(
    3,
    10,
    PrimitiveType.TYPE_INT,
    "shared",
  );
  const reference = new ClassFileLocalVariableReferenceExpression(1, 1, rootVariable);
  root.addLocalVariable(rootVariable);
  left.addLocalVariable(cached);
  maker.setCache(3, cached);
  maker.setCurrentFrame(right);

  const resolved = maker.getLocalVariable(3, 30);
  assert.equal(resolved, cached);
  assert.equal(cached.getFrame(), root);
  assert.equal(cached.getFromOffset(), 1);
  assert.equal(cached.getToOffset(), 30);
  assert.equal(reference.getLocalVariable(), cached);
  assert.equal(root.getLocalVariable(3), cached);
  assert.equal(left.getLocalVariable(3), cached);
});

test("handles exception locals, removal, compatibility, frame removal, and close enrichment", () => {
  const { maker, typeMaker } = createMaker();
  const pendingException = new ObjectLocalVariable(
    typeMaker,
    5,
    4,
    ObjectType.TYPE_THROWABLE,
    "problem",
  );
  maker.addPending(5, pendingException);

  const exception = maker.getExceptionLocalVariable(
    5,
    4,
    ObjectType.TYPE_THROWABLE,
  );
  assert.equal(exception, pendingException);
  assert.equal(exception.isDeclared(), true);
  assert.equal(exception.getFrame(), maker.rootFrame());

  maker.removeLocalVariable(exception);
  assert.equal(maker.cacheAt(5), null);
  assert.equal(maker.rootFrame().getLocalVariable(5), null);

  assert.equal(
    maker.isCompatible(
      new GenericLocalVariable(0, 0, new GenericType("T")),
      ObjectType.TYPE_OBJECT,
    ),
    true,
  );
  assert.equal(
    maker.isCompatible(
      new ObjectLocalVariable(typeMaker, 0, 0, ObjectType.TYPE_STRING, null),
      ObjectType.TYPE_UNDEFINED_OBJECT,
    ),
    true,
  );

  const frame = new InspectableFrame(null, null);
  const rawBox = new ObjectType("p/Box", "p.Box", "Box");
  const parameterizedBox = rawBox.createType(ObjectType.TYPE_STRING);
  const boxLocal = new ObjectLocalVariable(
    typeMaker,
    6,
    0,
    parameterizedBox,
    "box",
  );
  const expression = new NewExpression(1, rawBox, "()V");
  frame.rememberNewExpression(expression, boxLocal);
  frame.close();
  assert.equal(expression.getObjectType().getTypeArguments(), ObjectType.TYPE_STRING);

  frame.addLocalVariable(boxLocal);
  frame.removeLocalVariable(boxLocal);
  assert.equal(frame.slot(6), null);
  assert.equal(boxLocal.getNext(), null);
});
