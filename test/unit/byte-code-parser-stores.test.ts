import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { ArrayExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ArrayExpression.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { NewArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewArray.ts";
import { NewInitializedArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewInitializedArray.ts";
import { ExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import type { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileLocalVariableReferenceExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileLocalVariableReferenceExpression.ts";
import type { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import type { AbstractTypeParametersToTypeArgumentsBinder } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/AbstractTypeParametersToTypeArgumentsBinder.ts";
import { ByteCodeParser } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ByteCodeParser.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { DefaultStack } from "../../src/org/jd/core/v1/util/DefaultStack.ts";
import { MemoryLoader } from "../support/MemoryLoader.ts";

class RecordingLocalVariableMaker {
  public readonly calls: string[] = [];
  public readonly variable = new PrimitiveLocalVariable(
    3,
    0,
    PrimitiveType.TYPE_INT,
    "value",
  );

  public getLocalVariableInAssignment(
    _typeBounds: Map<string, BaseType>,
    index: number,
    offset: number,
    value: Type | AbstractLocalVariable,
  ): AbstractLocalVariable {
    const descriptor = typeof (value as Type).getDescriptor === "function"
      ? (value as Type).getDescriptor()
      : (value as AbstractLocalVariable).getType().getDescriptor();
    this.calls.push(`assignment:${String(index)}@${String(offset)}:${descriptor}`);
    return this.variable;
  }

  public getLocalVariableInNullAssignment(): AbstractLocalVariable {
    throw new Error("unexpected null assignment");
  }
}

function executableStub(): ClassFileConstructorOrMethodDeclaration {
  return {
    getFlags: () => 0,
    getReturnedType: () => null,
    getBindings: () => null,
    getTypeBounds: () => new Map<string, BaseType>(),
  } as unknown as ClassFileConstructorOrMethodDeclaration;
}

test("ByteCodeParser emits the explicit ISTORE assignment at the Java offsets", () => {
  const typeMaker = new TypeMaker(new MemoryLoader());
  const maker = new RecordingLocalVariableMaker();
  const code = [54, 3];
  const classFile = new ClassFile(
    48,
    0,
    0,
    "sample/Owner",
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
  const method = new Method(
    0,
    "sample",
    "()V",
    new Map([
      ["Code", new AttributeCode(8, 8, Uint8Array.from(code), null, null)],
    ]),
    new ConstantPool([null]),
  );
  const cfg = new ControlFlowGraph(method);
  cfg.setOffsetToLineNumbers([40, 41]);
  const basicBlock = cfg.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 0, code.length);
  const statements = new Statements();
  const stack = new DefaultStack<Expression>();
  const value = new IntegerConstantExpression(12, PrimitiveType.TYPE_INT, 7);
  stack.push(value);

  new ByteCodeParser(
    typeMaker,
    maker as unknown as LocalVariableMaker,
    classFile,
    null as unknown as ClassFileBodyDeclaration,
    executableStub(),
  ).parse(basicBlock, statements, stack);

  assert.deepEqual(maker.calls, ["assignment:3@3:I"]);
  assert.equal(stack.size(), 0);
  assert.equal(statements.size(), 1);
  const assignment = statements.getFirst().getExpression();
  assert.ok(assignment instanceof BinaryOperatorExpression);
  assert.equal(assignment.getLineNumber(), 40);
  assert.equal(assignment.getOperator(), "=");
  assert.equal(assignment.getPriority(), 16);
  assert.equal(assignment.getRightExpression(), value);
  assert.equal(assignment.getType(), maker.variable.getType());
});


class TrackingObjectLocalVariable extends ObjectLocalVariable {
  private readonly events: string[];

  public constructor(
    typeMaker: TypeMaker,
    events: string[],
  ) {
    super(
      typeMaker,
      0,
      0,
      PrimitiveType.TYPE_INT.createType(1),
      "array",
    );
    this.events = events;
  }

  public override typeOnRight(
    typeBounds: Map<string, BaseType>,
    type: Type,
  ): void {
    this.events.push(`typeOnRight:${type.getDescriptor()}`);
    super.typeOnRight(typeBounds, type);
  }
}

test("ByteCodeParser ASTORE binds and refines before normalizing duplicated new arrays", () => {
  const events: string[] = [];
  const typeMaker = new TypeMaker(new MemoryLoader());
  const variable = new TrackingObjectLocalVariable(typeMaker, events);
  const maker = {
    getLocalVariableInAssignment(
      _typeBounds: Map<string | null, BaseType | null>,
      _index: number,
      _offset: number,
      valueType: Type,
    ): AbstractLocalVariable {
      events.push(`maker:${valueType.getDescriptor()}`);
      return variable;
    },
    getLocalVariableInNullAssignment(): AbstractLocalVariable {
      throw new Error("unexpected null assignment");
    },
  };
  const code = [75];
  const classFile = new ClassFile(
    48,
    0,
    0,
    "sample/Owner",
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
  const method = new Method(
    0,
    "sample",
    "()V",
    new Map([
      ["Code", new AttributeCode(8, 8, Uint8Array.from(code), null, null)],
    ]),
    new ConstantPool([null]),
  );
  const cfg = new ControlFlowGraph(method);
  cfg.setOffsetToLineNumbers([51]);
  const statements = new Statements();
  const stack = new DefaultStack<Expression>();
  const arrayType = PrimitiveType.TYPE_INT.createType(1);
  const newArray = new NewArray(
    50,
    arrayType,
    new IntegerConstantExpression(50, PrimitiveType.TYPE_INT, 1),
  );
  const arrayElement = new ArrayExpression(
    50,
    newArray,
    new IntegerConstantExpression(50, PrimitiveType.TYPE_INT, 0),
  );
  statements.add(
    new ExpressionStatement(
      new BinaryOperatorExpression(
        50,
        PrimitiveType.TYPE_INT,
        arrayElement,
        "=",
        new IntegerConstantExpression(50, PrimitiveType.TYPE_INT, 7),
        16,
      ),
    ),
  );
  stack.push(newArray);
  stack.push(newArray);

  const parser = new ByteCodeParser(
    typeMaker,
    maker as unknown as LocalVariableMaker,
    classFile,
    null as unknown as ClassFileBodyDeclaration,
    executableStub(),
  );
  const binder = {
    bindParameterTypesWithArgumentTypes(type: Type, value: Expression): void {
      events.push(`bind:${type.getDescriptor()}:${String(value === newArray)}`);
    },
  } as unknown as AbstractTypeParametersToTypeArgumentsBinder;
  Reflect.set(parser, "typeParametersToTypeArgumentsBinder", binder);

  parser.parse(
    cfg.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 0, code.length),
    statements,
    stack,
  );

  assert.deepEqual(events, ["maker:[I", "bind:[I:true", "typeOnRight:[I"]);
  assert.equal(statements.size(), 0);
  assert.equal(stack.size(), 1);
  const assignment = stack.pop();
  assert.ok(assignment instanceof BinaryOperatorExpression);
  assert.equal(assignment.getOperator(), "=");
  assert.equal(assignment.getLineNumber(), 51);
  assert.ok(assignment.getRightExpression() instanceof NewInitializedArray);
  assert.notEqual(assignment.getRightExpression(), newArray);
  assert.equal(assignment.getLeftExpression().getType(), variable.getType());
});


class TrackingPrimitiveLocalVariable extends PrimitiveLocalVariable {
  public constructor(privateEvents: string[]) {
    super(4, 0, PrimitiveType.TYPE_INT, "source");
    this.privateEvents = privateEvents;
  }

  private readonly privateEvents: string[];

  public override variableOnLeft(
    typeBounds: Map<string, BaseType>,
    variable: AbstractLocalVariable,
  ): void {
    this.privateEvents.push(`left:${String(variable.getIndex())}`);
    super.variableOnLeft(typeBounds, variable);
  }
}

test("ByteCodeParser links a stored local value to the selected destination", () => {
  const events: string[] = [];
  const source = new TrackingPrimitiveLocalVariable(events);
  const destination = new PrimitiveLocalVariable(
    0,
    0,
    PrimitiveType.TYPE_INT,
    "destination",
  );
  const maker = {
    getLocalVariableInAssignment(
      _typeBounds: Map<string, BaseType>,
      index: number,
      offset: number,
      value: AbstractLocalVariable,
    ): AbstractLocalVariable {
      events.push(
        `maker:${String(index)}@${String(offset)}:${String(value === source)}`,
      );
      return destination;
    },
    getLocalVariableInNullAssignment(): AbstractLocalVariable {
      throw new Error("unexpected null assignment");
    },
  };
  const code = [59];
  const classFile = new ClassFile(
    48,
    0,
    0,
    "sample/Owner",
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
  const method = new Method(
    0,
    "sample",
    "()V",
    new Map([
      ["Code", new AttributeCode(8, 8, Uint8Array.from(code), null, null)],
    ]),
    new ConstantPool([null]),
  );
  const cfg = new ControlFlowGraph(method);
  cfg.setOffsetToLineNumbers([61]);
  const statements = new Statements();
  const stack = new DefaultStack<Expression>();
  const value = new ClassFileLocalVariableReferenceExpression(60, 9, source);
  stack.push(value);

  new ByteCodeParser(
    new TypeMaker(new MemoryLoader()),
    maker as unknown as LocalVariableMaker,
    classFile,
    null as unknown as ClassFileBodyDeclaration,
    executableStub(),
  ).parse(
    cfg.newBasicBlock(BasicBlock.TYPE_STATEMENTS, 0, code.length),
    statements,
    stack,
  );

  assert.deepEqual(events, ["maker:0@1:true", "left:0"]);
  assert.equal(statements.size(), 1);
  const assignment = statements.getFirst().getExpression();
  assert.ok(assignment instanceof BinaryOperatorExpression);
  assert.equal(assignment.getRightExpression(), value);
  assert.equal(
    (assignment.getLeftExpression() as ClassFileLocalVariableReferenceExpression)
      .getLocalVariable(),
    destination,
  );
});
