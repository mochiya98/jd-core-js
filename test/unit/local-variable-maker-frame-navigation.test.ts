import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { BaseFormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseFormalParameter.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import type { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { Frame } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/Frame.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { ChangeFrameOfLocalVariablesVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/ChangeFrameOfLocalVariablesVisitor.ts";

const bounds = new Map<string, BaseType>();

interface FrameState {
  children: Iterable<Frame> | null;
  localVariableArray: Array<AbstractLocalVariable | null>;
  newExpressions: Map<NewExpression, AbstractLocalVariable> | null;
  statements: Statements | null;
}

class InspectableLocalVariableMaker extends LocalVariableMaker {
  public current(): Frame | null {
    return this.currentFrame;
  }

  public setCurrent(frame: Frame | null): void {
    this.currentFrame = frame;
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

function createMaker(): {
  maker: InspectableLocalVariableMaker;
  typeMaker: TypeMaker;
} {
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

function state(frame: Frame): FrameState {
  return frame as unknown as FrameState;
}

test("pushes child frames and closes them before restoring the parent", () => {
  const { maker, typeMaker } = createMaker();
  const root = maker.current()!;
  const statements = new Statements();

  maker.pushFrame(statements);
  const child = maker.current()!;
  assert.notEqual(child, root);
  assert.equal(child.getParent(), root);
  assert.equal(state(child).statements, statements);
  assert.deepEqual(Array.from(state(root).children ?? []), [child]);

  const rawBox = new ObjectType("p/Box", "p.Box", "Box");
  const expression = new NewExpression(1, rawBox, "()V");
  const variable = new ObjectLocalVariable(
    typeMaker,
    1,
    0,
    rawBox.createType(ObjectType.TYPE_STRING),
    "box",
  );
  state(child).newExpressions = new Map([[expression, variable]]);

  maker.popFrame();
  assert.equal(maker.current(), root);
  assert.equal(expression.getObjectType().getTypeArguments(), ObjectType.TYPE_STRING);
});

test("moves variables to the common ancestor and preserves disjoint-tree failure timing", () => {
  const { maker, typeMaker } = createMaker();
  const root = maker.current()!;
  const left = new Frame(root, null);
  const leaf = new Frame(left, null);
  const right = new Frame(root, null);
  root.addChild(left);
  left.addChild(leaf);
  root.addChild(right);

  const variable = new ObjectLocalVariable(
    typeMaker,
    2,
    0,
    ObjectType.TYPE_STRING,
    "value",
  );
  leaf.addLocalVariable(variable);
  maker.setCurrent(right);

  maker.changeFrame(variable);
  assert.equal(variable.getFrame(), root);
  assert.equal(state(leaf).localVariableArray[2], null);
  assert.equal(state(root).localVariableArray[2], variable);

  const otherRoot = new Frame(null, null);
  const orphan = new ObjectLocalVariable(
    typeMaker,
    3,
    0,
    ObjectType.TYPE_STRING,
    "orphan",
  );
  otherRoot.addLocalVariable(orphan);
  maker.setCurrent(root);

  assert.throws(
    () => maker.changeFrame(orphan),
    (error: unknown) =>
      error instanceof Error && error.name === "NullPointerException",
  );
  assert.equal(state(otherRoot).localVariableArray[3], null);
  assert.equal(orphan.getFrame(), otherRoot);
});


test("changes frames through aggregate expression dispatch and preserves the Java cast boundary", () => {
  const { maker, typeMaker } = createMaker();
  const variable = new ObjectLocalVariable(
    typeMaker,
    4,
    0,
    ObjectType.TYPE_STRING,
    "value",
  );
  const changed: AbstractLocalVariable[] = [];
  maker.changeFrame = (localVariable: AbstractLocalVariable): void => {
    changed.push(localVariable);
  };

  const visitor = new ChangeFrameOfLocalVariablesVisitor(maker);
  const expressions = new Expressions(
    new ClassFileLocalVariableReferenceExpression(1, 10, variable),
  );
  expressions.accept(visitor);
  assert.deepEqual(changed, [variable]);

  assert.throws(
    () =>
      new LocalVariableReferenceExpression(ObjectType.TYPE_STRING, "plain").accept(
        visitor,
      ),
    (error: unknown) =>
      error instanceof Error && error.name === "ClassCastException",
  );

  assert.deepEqual(
    Object.getOwnPropertyNames(ChangeFrameOfLocalVariablesVisitor.prototype).sort(),
    [
      "constructor",
      "visitBreakStatement",
      "visitByteCodeStatement",
      "visitConstructorReferenceExpression",
      "visitContinueStatement",
      "visitDoubleConstantExpression",
      "visitEnumConstantReferenceExpression",
      "visitFloatConstantExpression",
      "visitInnerObjectReference",
      "visitInnerObjectType",
      "visitIntegerConstantExpression",
      "visitLocalVariableReferenceExpression",
      "visitLongConstantExpression",
      "visitNullExpression",
      "visitObjectReference",
      "visitObjectType",
      "visitObjectTypeReferenceExpression",
      "visitSuperExpression",
      "visitThisExpression",
      "visitTypeArguments",
      "visitTypeParameterWithTypeBounds",
      "visitTypeReferenceDotClassExpression",
      "visitTypes",
      "visitWildcardExtendsTypeArgument",
      "visitWildcardSuperTypeArgument",
    ].sort(),
  );
});
