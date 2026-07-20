import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { MethodDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MethodDeclaration.ts";
import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { ObjectTypeReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { AutoboxingVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/AutoboxingVisitor.ts";

class ExposedAutoboxingVisitor extends AutoboxingVisitor {
  public rewrite(expression: Expression): Expression {
    return this.updateExpression(expression);
  }
}

interface WrapperCase {
  readonly internalName: string;
  readonly objectType: ObjectType;
  readonly primitiveType: Type;
  readonly valueOfDescriptor: string;
  readonly valueMethodName: string;
  readonly valueDescriptor: string;
}

const wrapperCases: readonly WrapperCase[] = [
  {
    internalName: "java/lang/Byte",
    objectType: ObjectType.TYPE_BYTE,
    primitiveType: PrimitiveType.TYPE_BYTE,
    valueOfDescriptor: "(B)Ljava/lang/Byte;",
    valueMethodName: "byteValue",
    valueDescriptor: "()B",
  },
  {
    internalName: "java/lang/Character",
    objectType: ObjectType.TYPE_CHARACTER,
    primitiveType: PrimitiveType.TYPE_CHAR,
    valueOfDescriptor: "(C)Ljava/lang/Character;",
    valueMethodName: "charValue",
    valueDescriptor: "()C",
  },
  {
    internalName: "java/lang/Float",
    objectType: ObjectType.TYPE_FLOAT,
    primitiveType: PrimitiveType.TYPE_FLOAT,
    valueOfDescriptor: "(F)Ljava/lang/Float;",
    valueMethodName: "floatValue",
    valueDescriptor: "()F",
  },
  {
    internalName: "java/lang/Integer",
    objectType: ObjectType.TYPE_INTEGER,
    primitiveType: PrimitiveType.TYPE_INT,
    valueOfDescriptor: "(I)Ljava/lang/Integer;",
    valueMethodName: "intValue",
    valueDescriptor: "()I",
  },
  {
    internalName: "java/lang/Long",
    objectType: ObjectType.TYPE_LONG,
    primitiveType: PrimitiveType.TYPE_LONG,
    valueOfDescriptor: "(J)Ljava/lang/Long;",
    valueMethodName: "longValue",
    valueDescriptor: "()J",
  },
  {
    internalName: "java/lang/Short",
    objectType: ObjectType.TYPE_SHORT,
    primitiveType: PrimitiveType.TYPE_SHORT,
    valueOfDescriptor: "(S)Ljava/lang/Short;",
    valueMethodName: "shortValue",
    valueDescriptor: "()S",
  },
  {
    internalName: "java/lang/Double",
    objectType: ObjectType.TYPE_DOUBLE,
    primitiveType: PrimitiveType.TYPE_DOUBLE,
    valueOfDescriptor: "(D)Ljava/lang/Double;",
    valueMethodName: "doubleValue",
    valueDescriptor: "()D",
  },
  {
    internalName: "java/lang/Boolean",
    objectType: ObjectType.TYPE_BOOLEAN,
    primitiveType: PrimitiveType.TYPE_BOOLEAN,
    valueOfDescriptor: "(Z)Ljava/lang/Boolean;",
    valueMethodName: "booleanValue",
    valueDescriptor: "()Z",
  },
];

function scalar(): Expression {
  return new IntegerConstantExpression(PrimitiveType.TYPE_INT, 10);
}

function invocation(
  type: Type,
  receiver: Expression,
  internalName: string,
  name: string,
  descriptor: string,
  parameters: BaseExpression | null,
): MethodInvocationExpression {
  return new MethodInvocationExpression(
    type,
    receiver,
    internalName,
    name,
    descriptor,
    parameters,
  );
}

function body(
  majorVersion: number,
  expression: Expression,
): {
  readonly declaration: ClassFileBodyDeclaration;
  readonly statement: ReturnExpressionStatement;
} {
  const declaration = new ClassFileBodyDeclaration(
    new ClassFile(
      majorVersion,
      0,
      0,
      "sample/Owner",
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
  const statement = new ReturnExpressionStatement(expression);
  declaration.setMemberDeclarations(
    new MethodDeclaration(0, "test", expression.getType(), "()V", statement),
  );
  return { declaration, statement };
}

test("AutoboxingVisitor replaces all exact wrapper valueOf calls with the original parameter", () => {
  const visitor = new ExposedAutoboxingVisitor();

  for (const wrapper of wrapperCases) {
    const parameter = scalar();
    const call = invocation(
      wrapper.objectType,
      new ObjectTypeReferenceExpression(wrapper.objectType),
      wrapper.internalName,
      "valueOf",
      wrapper.valueOfDescriptor,
      parameter,
    );

    assert.strictEqual(visitor.rewrite(call), parameter, wrapper.internalName);
  }
});

test("AutoboxingVisitor replaces all exact primitive value calls with the original receiver", () => {
  const visitor = new ExposedAutoboxingVisitor();

  for (const wrapper of wrapperCases) {
    const receiver = new LocalVariableReferenceExpression(
      wrapper.objectType,
      "value",
    );
    const callWithNullParameters = invocation(
      wrapper.primitiveType,
      receiver,
      wrapper.internalName,
      wrapper.valueMethodName,
      wrapper.valueDescriptor,
      null,
    );
    const callWithEmptyParameters = invocation(
      wrapper.primitiveType,
      receiver,
      wrapper.internalName,
      wrapper.valueMethodName,
      wrapper.valueDescriptor,
      new Expressions(),
    );

    assert.strictEqual(
      visitor.rewrite(callWithNullParameters),
      receiver,
      `${wrapper.internalName} null parameters`,
    );
    assert.strictEqual(
      visitor.rewrite(callWithEmptyParameters),
      receiver,
      `${wrapper.internalName} empty parameters`,
    );
  }
});

test("AutoboxingVisitor retains calls outside the exact owner, receiver, arity, name, and descriptor gates", () => {
  const visitor = new ExposedAutoboxingVisitor();
  const parameter = scalar();
  const wrapperReceiver = new ObjectTypeReferenceExpression(ObjectType.TYPE_INTEGER);
  const instanceReceiver = new LocalVariableReferenceExpression(
    ObjectType.TYPE_INTEGER,
    "value",
  );
  const cases = [
    invocation(
      ObjectType.TYPE_INTEGER,
      wrapperReceiver,
      "sample/Integer",
      "valueOf",
      "(I)Ljava/lang/Integer;",
      parameter,
    ),
    invocation(
      ObjectType.TYPE_INTEGER,
      wrapperReceiver,
      "java/lang/String",
      "valueOf",
      "(I)Ljava/lang/Integer;",
      parameter,
    ),
    invocation(
      ObjectType.TYPE_INTEGER,
      instanceReceiver,
      "java/lang/Integer",
      "valueOf",
      "(I)Ljava/lang/Integer;",
      parameter,
    ),
    invocation(
      ObjectType.TYPE_INTEGER,
      wrapperReceiver,
      "java/lang/Integer",
      "of",
      "(I)Ljava/lang/Integer;",
      parameter,
    ),
    invocation(
      ObjectType.TYPE_INTEGER,
      wrapperReceiver,
      "java/lang/Integer",
      "valueOf",
      "(J)Ljava/lang/Integer;",
      parameter,
    ),
    invocation(
      ObjectType.TYPE_INTEGER,
      wrapperReceiver,
      "java/lang/Integer",
      "valueOf",
      "(I)Ljava/lang/Integer;",
      new Expressions(parameter, scalar()),
    ),
    invocation(
      PrimitiveType.TYPE_INT,
      new ObjectTypeReferenceExpression(ObjectType.TYPE_INTEGER),
      "java/lang/Integer",
      "intValue",
      "()I",
      null,
    ),
    invocation(
      PrimitiveType.TYPE_INT,
      instanceReceiver,
      "java/lang/Integer",
      "integerValue",
      "()I",
      null,
    ),
    invocation(
      PrimitiveType.TYPE_INT,
      instanceReceiver,
      "java/lang/Integer",
      "intValue",
      "()J",
      null,
    ),
    invocation(
      PrimitiveType.TYPE_INT,
      instanceReceiver,
      "java/lang/Integer",
      "intValue",
      "()I",
      parameter,
    ),
  ];

  for (const call of cases) {
    assert.strictEqual(visitor.rewrite(call), call);
  }
});

test("AutoboxingVisitor gates complete body traversal at Java 5 and preserves replacement identity", () => {
  const oldParameter = scalar();
  const oldInvocation = invocation(
    ObjectType.TYPE_INTEGER,
    new ObjectTypeReferenceExpression(ObjectType.TYPE_INTEGER),
    "java/lang/Integer",
    "valueOf",
    "(I)Ljava/lang/Integer;",
    oldParameter,
  );
  const oldBody = body(48, oldInvocation);
  const java5Parameter = scalar();
  const java5Invocation = invocation(
    ObjectType.TYPE_INTEGER,
    new ObjectTypeReferenceExpression(ObjectType.TYPE_INTEGER),
    "java/lang/Integer",
    "valueOf",
    "(I)Ljava/lang/Integer;",
    java5Parameter,
  );
  const java5Body = body(49, java5Invocation);
  const visitor = new AutoboxingVisitor();

  visitor.visitBodyDeclaration(oldBody.declaration);
  visitor.visitBodyDeclaration(java5Body.declaration);

  assert.strictEqual(oldBody.statement.getExpression(), oldInvocation);
  assert.strictEqual(java5Body.statement.getExpression(), java5Parameter);
});

test("AutoboxingVisitor uses the inherited replacement-before-recursion traversal", () => {
  const innerParameter = scalar();
  const inner = invocation(
    ObjectType.TYPE_INTEGER,
    new ObjectTypeReferenceExpression(ObjectType.TYPE_INTEGER),
    "java/lang/Integer",
    "valueOf",
    "(I)Ljava/lang/Integer;",
    innerParameter,
  );
  const receiver = new LocalVariableReferenceExpression(
    ObjectType.TYPE_INTEGER,
    "value",
  );
  const outer = invocation(
    PrimitiveType.TYPE_INT,
    receiver,
    "sample/Owner",
    "consume",
    "(Ljava/lang/Integer;)I",
    inner,
  );
  const model = body(49, outer);

  new AutoboxingVisitor().visitBodyDeclaration(model.declaration);

  assert.strictEqual(model.statement.getExpression(), outer);
  assert.strictEqual(outer.getParameters(), innerParameter);
});

test("AutoboxingVisitor preserves Java cast and null failure boundaries", () => {
  const visitor = new ExposedAutoboxingVisitor();
  const method = new MethodDeclaration(
    0,
    "test",
    PrimitiveType.TYPE_VOID,
    "()V",
  );

  assert.throws(
    () =>
      visitor.visitBodyDeclaration(
        new BodyDeclaration("sample/Owner", method),
      ),
    { name: "ClassCastException" },
  );
  assert.throws(
    () => visitor.rewrite(null as unknown as Expression),
    { name: "NullPointerException" },
  );

  const nullInternalName = invocation(
    ObjectType.TYPE_INTEGER,
    new ObjectTypeReferenceExpression(ObjectType.TYPE_INTEGER),
    null as unknown as string,
    "valueOf",
    "(I)Ljava/lang/Integer;",
    scalar(),
  );
  assert.throws(() => visitor.rewrite(nullInternalName), {
    name: "NullPointerException",
  });

  const nullReceiver = invocation(
    ObjectType.TYPE_INTEGER,
    null as unknown as Expression,
    "java/lang/Integer",
    "valueOf",
    "(I)Ljava/lang/Integer;",
    scalar(),
  );
  assert.throws(() => visitor.rewrite(nullReceiver), {
    name: "NullPointerException",
  });

  const nullName = invocation(
    ObjectType.TYPE_INTEGER,
    new ObjectTypeReferenceExpression(ObjectType.TYPE_INTEGER),
    "java/lang/Integer",
    null as unknown as string,
    "(I)Ljava/lang/Integer;",
    scalar(),
  );
  assert.throws(() => visitor.rewrite(nullName), {
    name: "NullPointerException",
  });

  const nullDescriptor = invocation(
    ObjectType.TYPE_INTEGER,
    new ObjectTypeReferenceExpression(ObjectType.TYPE_INTEGER),
    "java/lang/Integer",
    "valueOf",
    null as unknown as string,
    scalar(),
  );
  assert.throws(() => visitor.rewrite(nullDescriptor), {
    name: "NullPointerException",
  });
});

test("AutoboxingVisitor preserves Java short-circuit timing before nullable name and descriptor dereferences", () => {
  const visitor = new ExposedAutoboxingVisitor();
  const outsideJavaLang = invocation(
    ObjectType.TYPE_INTEGER,
    null as unknown as Expression,
    "sample/Integer",
    null as unknown as string,
    null as unknown as string,
    scalar(),
  );
  const wrongArity = invocation(
    ObjectType.TYPE_INTEGER,
    new ObjectTypeReferenceExpression(ObjectType.TYPE_INTEGER),
    "java/lang/Integer",
    null as unknown as string,
    null as unknown as string,
    new Expressions(scalar(), scalar()),
  );
  const wrongName = invocation(
    ObjectType.TYPE_INTEGER,
    new ObjectTypeReferenceExpression(ObjectType.TYPE_INTEGER),
    "java/lang/Integer",
    "other",
    null as unknown as string,
    scalar(),
  );

  assert.strictEqual(visitor.rewrite(outsideJavaLang), outsideJavaLang);
  assert.strictEqual(visitor.rewrite(wrongArity), wrongArity);
  assert.strictEqual(visitor.rewrite(wrongName), wrongName);
});
