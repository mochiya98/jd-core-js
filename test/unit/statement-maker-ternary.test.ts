import assert from "node:assert/strict";
import test from "node:test";

import type { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import type { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import type { MethodDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MethodDeclaration.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import { NullExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NullExpression.ts";
import { StringConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/StringConstantExpression.ts";
import { TernaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/TernaryOperatorExpression.ts";
import { TypeReferenceDotClassExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/TypeReferenceDotClassExpression.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import type { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import type { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import type { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { StatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/StatementMaker.ts";
import type { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

type AssignmentRule = (left: ObjectType, right: ObjectType) => boolean;

interface RecordingTypeMaker extends TypeMaker {
  readonly requestedInternalNames: string[];
}

interface MutableFlags {
  flags: number;
}

class TestPrimitiveType extends PrimitiveType {
  public constructor(name: string, flags: number) {
    super(name, flags, flags, flags);
  }
}

class PredicateMethodExpression extends IntegerConstantExpression {
  public constructor() {
    super(12, ObjectType.TYPE_CLASS, 1);
  }

  public override isMethodInvocationExpression(): boolean {
    return true;
  }
}


class CountingNullTypeExpression extends IntegerConstantExpression {
  public getTypeCalls = 0;

  public constructor() {
    super(12, ObjectType.TYPE_CLASS, 1);
  }

  public override getType(): Type {
    this.getTypeCalls++;
    return null as unknown as Type;
  }
}

class CountingTypeExpression extends IntegerConstantExpression {
  public getTypeCalls = 0;

  public constructor(type: Type) {
    super(12, type, 1);
  }

  public override getType(): Type {
    this.getTypeCalls++;
    return super.getType();
  }
}

class InspectableStatementMaker extends StatementMaker {
  public runNewTernary(
    lineNumber: number,
    condition: Expression,
    expressionTrue: Expression,
    expressionFalse: Expression,
  ): TernaryOperatorExpression {
    return this.newTernaryOperatorExpression(
      lineNumber,
      condition,
      expressionTrue,
      expressionFalse,
    );
  }

  public runParseTernary(
    lineNumber: number,
    condition: Expression,
    expressionTrue: Expression,
    expressionFalse: Expression,
  ): Expression {
    return this.parseTernaryOperator(
      lineNumber,
      condition,
      expressionTrue,
      expressionFalse,
    );
  }

  public constructorState(): readonly unknown[] {
    return [
      this.typeMaker,
      this.typeBounds,
      this.localVariableMaker,
      this.majorVersion,
      this.internalTypeName,
      this.bodyDeclaration,
      this.stack.size(),
      this.removeFinallyStatementsFlag,
      this.mergeTryWithResourcesStatementFlag,
    ];
  }
}

function typeMaker(
  resolvedType: ObjectType = ObjectType.TYPE_STRING,
  rule: AssignmentRule = () => false,
): RecordingTypeMaker {
  const requestedInternalNames: string[] = [];
  return {
    requestedInternalNames,
    isAssignable(
      _typeBounds: Map<string, BaseType>,
      left: ObjectType,
      right: ObjectType,
    ): boolean {
      return rule(left, right);
    },
    makeFromInternalTypeName(internalTypeName: string): ObjectType {
      requestedInternalNames.push(internalTypeName);
      return resolvedType;
    },
  } as unknown as RecordingTypeMaker;
}

function declarationBody(
  fieldName = "class$java$lang$String",
  methodName = "class$",
): {
  body: ClassFileBodyDeclaration;
  field: MutableFlags;
  method: MutableFlags;
} {
  const field: MutableFlags = { flags: 0x20 };
  const method: MutableFlags = { flags: 0x40 };

  const declarator = {
    getName(): string {
      return fieldName;
    },
    accept(visitor: { visitFieldDeclarator(value: FieldDeclarator): void }): void {
      visitor.visitFieldDeclarator(this as unknown as FieldDeclarator);
    },
  };

  const fieldDeclaration = {
    getFieldDeclarators(): typeof declarator {
      return declarator;
    },
    getFlags(): number {
      return field.flags;
    },
    setFlags(flags: number): void {
      field.flags = flags | 0;
    },
  } as unknown as ClassFileFieldDeclaration;

  const methodDeclaration = {
    getName(): string {
      return methodName;
    },
    getFlags(): number {
      return method.flags;
    },
    setFlags(flags: number): void {
      method.flags = flags | 0;
    },
    accept(visitor: { visitMethodDeclaration(value: MethodDeclaration): void }): void {
      visitor.visitMethodDeclaration(this as unknown as MethodDeclaration);
    },
  } as unknown as ClassFileConstructorOrMethodDeclaration;

  const body = {
    getFieldDeclarations(): DefaultList<ClassFileFieldDeclaration> {
      return new DefaultList<ClassFileFieldDeclaration>(fieldDeclaration);
    },
    getMethodDeclarations(): DefaultList<ClassFileConstructorOrMethodDeclaration> {
      return new DefaultList<ClassFileConstructorOrMethodDeclaration>(methodDeclaration);
    },
  } as unknown as ClassFileBodyDeclaration;

  return { body, field, method };
}

function maker(
  tm: TypeMaker = typeMaker(),
  body: ClassFileBodyDeclaration = declarationBody().body,
): InspectableStatementMaker {
  const classFile = {
    getMajorVersion(): number {
      return 48;
    },
    getInternalTypeName(): string {
      return "sample/Owner";
    },
    getAttribute(): null {
      return null;
    },
  } as unknown as ClassFile;

  const typeBounds = new Map<string, BaseType>();
  const comd = {
    getClassFile(): ClassFile {
      return classFile;
    },
    getTypeBounds(): Map<string, BaseType> {
      return typeBounds;
    },
    getBodyDeclaration(): ClassFileBodyDeclaration {
      return body;
    },
    getReturnedType(): Type {
      return PrimitiveType.TYPE_VOID;
    },
  } as unknown as ClassFileConstructorOrMethodDeclaration;

  const localVariableMaker = {} as LocalVariableMaker;
  const result = new InspectableStatementMaker(tm, localVariableMaker, comd);
  assert.deepEqual(result.constructorState(), [
    tm,
    typeBounds,
    localVariableMaker,
    48,
    "sample/Owner",
    body,
    0,
    false,
    false,
  ]);
  return result;
}

function integer(type: Type): IntegerConstantExpression {
  return new IntegerConstantExpression(11, type, 1);
}

function condition(): IntegerConstantExpression {
  return integer(PrimitiveType.TYPE_BOOLEAN);
}

function errorName(action: () => unknown): string {
  try {
    action();
    return "none";
  } catch (error: unknown) {
    return error instanceof Error ? error.name : typeof error;
  }
}

function fieldReference(name = "class$java$lang$String"): FieldReferenceExpression {
  return new FieldReferenceExpression(
    12,
    ObjectType.TYPE_CLASS,
    NoExpression.NO_EXPRESSION,
    "sample/Owner",
    name,
    "Ljava/lang/Class;",
  );
}

function classMethodInvocation(parameters: Expression | null): MethodInvocationExpression {
  return new MethodInvocationExpression(
    12,
    ObjectType.TYPE_CLASS,
    NoExpression.NO_EXPRESSION,
    "sample/Owner",
    "class$",
    "(Ljava/lang/String;)Ljava/lang/Class;",
    parameters,
  );
}

function legacyPattern(
  operator: "==" | "!=",
  parameter: Expression | null = new StringConstantExpression("java.lang.String"),
): readonly [Expression, Expression, Expression] {
  const conditionField = fieldReference();
  const conditionExpression = new BinaryOperatorExpression(
    12,
    PrimitiveType.TYPE_BOOLEAN,
    conditionField,
    operator,
    new NullExpression(ObjectType.TYPE_CLASS),
    9,
  );
  const assignment = new BinaryOperatorExpression(
    12,
    ObjectType.TYPE_CLASS,
    fieldReference(),
    "=",
    classMethodInvocation(parameter),
    16,
  );
  const stableField = fieldReference();

  return operator === "=="
    ? [conditionExpression, assignment, stableField]
    : [conditionExpression, stableField, assignment];
}

test("constructor retains the Java-owned collaborators and initializes empty state", () => {
  maker();
});

test("ternary type selection preserves null and exact-equality identity", () => {
  const instance = maker();
  const objectType = new ObjectType("sample/A", "sample.A", "A");
  const objectExpression = integer(objectType);
  const nullExpression = new NullExpression(ObjectType.TYPE_OBJECT);

  assert.equal(
    instance.runNewTernary(7, condition(), nullExpression, objectExpression).getType(),
    objectType,
  );
  assert.equal(
    instance.runNewTernary(7, condition(), objectExpression, nullExpression).getType(),
    objectType,
  );
  assert.equal(
    instance.runNewTernary(7, condition(), objectExpression, integer(objectType)).getType(),
    objectType,
  );
});

test("primitive ternary promotion follows Java flag union and intersection order", () => {
  const instance = maker();
  const cases: readonly [Type, Type, Type][] = [
    [PrimitiveType.TYPE_DOUBLE, PrimitiveType.TYPE_INT, PrimitiveType.TYPE_DOUBLE],
    [PrimitiveType.TYPE_FLOAT, PrimitiveType.TYPE_INT, PrimitiveType.TYPE_FLOAT],
    [PrimitiveType.TYPE_LONG, PrimitiveType.TYPE_INT, PrimitiveType.TYPE_LONG],
    [new TestPrimitiveType("test_int", PrimitiveType.FLAG_INT), PrimitiveType.TYPE_INT, PrimitiveType.TYPE_INT],
    [new TestPrimitiveType("test_short", PrimitiveType.FLAG_SHORT), PrimitiveType.TYPE_SHORT, PrimitiveType.TYPE_SHORT],
    [new TestPrimitiveType("test_char", PrimitiveType.FLAG_CHAR), PrimitiveType.TYPE_CHAR, PrimitiveType.TYPE_CHAR],
    [new TestPrimitiveType("test_byte", PrimitiveType.FLAG_BYTE), PrimitiveType.TYPE_BYTE, PrimitiveType.TYPE_BYTE],
    [PrimitiveType.TYPE_BOOLEAN, PrimitiveType.TYPE_BYTE, PrimitiveType.MAYBE_BOOLEAN_TYPE],
  ];

  for (const [left, right, expected] of cases) {
    assert.equal(
      instance.runNewTernary(7, condition(), integer(left), integer(right)).getType(),
      expected,
    );
  }
});

test("object ternaries preserve source assignability direction and generic projection", () => {
  const typeArgument = ObjectType.TYPE_STRING;
  const left = new ObjectType("sample/Box", "sample.Box", "Box", typeArgument);
  const rightRaw = new ObjectType("sample/Box", "sample.Box", "Box");
  const unrelated = new ObjectType("sample/Other", "sample.Other", "Other");

  const leftAssignable = maker(typeMaker(ObjectType.TYPE_STRING, (l, r) => l === left && r === rightRaw));
  const rawResult = leftAssignable.runNewTernary(
    7,
    condition(),
    integer(left),
    integer(rightRaw),
  ).getType();
  assert.ok(rawResult instanceof ObjectType);
  assert.equal(rawResult.getInternalName(), "sample/Box");
  assert.equal(rawResult.getTypeArguments(), null);

  const rightAssignable = maker(typeMaker(ObjectType.TYPE_STRING, (l, r) => l === rightRaw && r === left));
  assert.equal(
    rightAssignable.runNewTernary(7, condition(), integer(left), integer(rightRaw)).getType(),
    rightRaw,
  );

  const neither = maker(typeMaker(ObjectType.TYPE_STRING, () => false));
  assert.equal(
    neither.runNewTernary(7, condition(), integer(left), integer(unrelated)).getType(),
    ObjectType.TYPE_UNDEFINED_OBJECT,
  );
});

test("mixed primitive/object ternaries use the shared undefined object sentinel", () => {
  const instance = maker();
  assert.equal(
    instance.runNewTernary(
      7,
      condition(),
      integer(PrimitiveType.TYPE_INT),
      integer(ObjectType.TYPE_STRING),
    ).getType(),
    ObjectType.TYPE_UNDEFINED_OBJECT,
  );
});

test("JDK 1.4.2 class-literal ternaries mark synthetic members before returning dot-class", () => {
  const declarations = declarationBody();
  const tm = typeMaker(ObjectType.TYPE_STRING);
  const instance = maker(tm, declarations.body);
  const [cond, expressionTrue, expressionFalse] = legacyPattern("==");

  const result = instance.runParseTernary(23, cond, expressionTrue, expressionFalse);

  assert.ok(result instanceof TypeReferenceDotClassExpression);
  assert.equal(result.getLineNumber(), 23);
  assert.equal(result.getTypeDotClass(), ObjectType.TYPE_STRING);
  assert.deepEqual(tm.requestedInternalNames, ["java/lang/String"]);
  assert.equal(declarations.field.flags, 0x20 | Constants.ACC_SYNTHETIC);
  assert.equal(declarations.method.flags, 0x40 | Constants.ACC_SYNTHETIC);
});

test("JDK 1.1.8 class-literal ternaries recognize the reversed branch shape", () => {
  const declarations = declarationBody();
  const tm = typeMaker(ObjectType.TYPE_STRING);
  const instance = maker(tm, declarations.body);
  const [cond, expressionTrue, expressionFalse] = legacyPattern("!=");

  const result = instance.runParseTernary(24, cond, expressionTrue, expressionFalse);

  assert.ok(result instanceof TypeReferenceDotClassExpression);
  assert.deepEqual(tm.requestedInternalNames, ["java/lang/String"]);
  assert.equal(declarations.field.flags, 0x20 | Constants.ACC_SYNTHETIC);
  assert.equal(declarations.method.flags, 0x40 | Constants.ACC_SYNTHETIC);
});

test("unmatched class-literal shapes fall back to a typed ternary without mutation", () => {
  const declarations = declarationBody();
  const tm = typeMaker(ObjectType.TYPE_STRING);
  const instance = maker(tm, declarations.body);
  const [cond, expressionTrue, expressionFalse] = legacyPattern("==");
  (cond as BinaryOperatorExpression).setOperator("!=");

  const result = instance.runParseTernary(25, cond, expressionTrue, expressionFalse);

  assert.ok(result instanceof TernaryOperatorExpression);
  assert.equal(result.getCondition(), cond);
  assert.equal(result.getTrueExpression(), expressionTrue);
  assert.equal(result.getFalseExpression(), expressionFalse);
  assert.deepEqual(tm.requestedInternalNames, []);
  assert.equal(declarations.field.flags, 0x20);
  assert.equal(declarations.method.flags, 0x40);
});

test("legacy pattern casts and post-flag null failures retain Java exception names and mutation", () => {
  const declarations = declarationBody();
  const instance = maker(typeMaker(), declarations.body);
  const [cond, expressionTrue, expressionFalse] = legacyPattern(
    "==",
    new StringConstantExpression(null as unknown as string),
  );

  assert.equal(
    errorName(() => instance.runParseTernary(26, cond, expressionTrue, expressionFalse)),
    "NullPointerException",
  );
  assert.equal(declarations.field.flags, 0x20 | Constants.ACC_SYNTHETIC);
  assert.equal(declarations.method.flags, 0x40 | Constants.ACC_SYNTHETIC);

  const malformedAssignment = new BinaryOperatorExpression(
    12,
    ObjectType.TYPE_CLASS,
    fieldReference(),
    "=",
    new PredicateMethodExpression(),
    16,
  );
  assert.equal(
    errorName(() => instance.runParseTernary(27, cond, malformedAssignment, expressionFalse)),
    "ClassCastException",
  );
});

test("constructor preserves Java call order and permits nullable stored collaborators", () => {
  const calls: string[] = [];
  const classFile = {
    getMajorVersion(): number {
      return 48;
    },
    getInternalTypeName(): string {
      return "sample/Owner";
    },
    getAttribute(): null {
      return null;
    },
  } as unknown as ClassFile;
  const declaration = {
    getClassFile(): ClassFile {
      calls.push("getClassFile");
      return classFile;
    },
    getTypeBounds(): null {
      calls.push("getTypeBounds");
      return null;
    },
    getBodyDeclaration(): null {
      calls.push("getBodyDeclaration");
      return null;
    },
    getReturnedType(): null {
      calls.push("getReturnedType");
      return null;
    },
  } as unknown as ClassFileConstructorOrMethodDeclaration;

  assert.doesNotThrow(() =>
    new InspectableStatementMaker(
      typeMaker(),
      {} as LocalVariableMaker,
      declaration,
    ),
  );
  assert.deepEqual(calls, [
    "getClassFile",
    "getTypeBounds",
    "getBodyDeclaration",
    "getReturnedType",
    "getTypeBounds",
    "getReturnedType",
  ]);

  calls.length = 0;
  const nullClassFileDeclaration = {
    getClassFile(): null {
      calls.push("getClassFile");
      return null;
    },
    getTypeBounds(): null {
      calls.push("getTypeBounds");
      return null;
    },
  } as unknown as ClassFileConstructorOrMethodDeclaration;

  assert.equal(
    errorName(() =>
      new InspectableStatementMaker(
        typeMaker(),
        {} as LocalVariableMaker,
        nullClassFileDeclaration,
      ),
    ),
    "NullPointerException",
  );
  assert.deepEqual(calls, ["getClassFile", "getTypeBounds"]);
});

test("class-type probe and fallback retain Java getType evaluation order", () => {
  const instance = maker();
  const expressionTrue = new CountingNullTypeExpression();
  const expressionFalse = new CountingTypeExpression(ObjectType.TYPE_CLASS);

  assert.equal(
    errorName(() =>
      instance.runParseTernary(
        28,
        condition(),
        expressionTrue,
        expressionFalse,
      ),
    ),
    "NullPointerException",
  );
  assert.equal(expressionTrue.getTypeCalls, 2);
  assert.equal(expressionFalse.getTypeCalls, 1);
});

test("member matching evaluates every declarator before synthetic mutation", () => {
  const field: MutableFlags = { flags: 0x20 };
  const method: MutableFlags = { flags: 0x40 };
  const matching = {
    getName(): string {
      return "class$java$lang$String";
    },
  } as unknown as FieldDeclarator;
  const nullNamed = {
    getName(): string {
      return null as unknown as string;
    },
  } as unknown as FieldDeclarator;
  const declarators = {
    accept(visitor: { visitFieldDeclarator(value: FieldDeclarator): void }): void {
      visitor.visitFieldDeclarator(matching);
      visitor.visitFieldDeclarator(nullNamed);
    },
  };
  const fieldDeclaration = {
    getFieldDeclarators(): typeof declarators {
      return declarators;
    },
    getFlags(): number {
      return field.flags;
    },
    setFlags(flags: number): void {
      field.flags = flags | 0;
    },
  } as unknown as ClassFileFieldDeclaration;
  const methodDeclaration = {
    getName(): string {
      return "class$";
    },
    getFlags(): number {
      return method.flags;
    },
    setFlags(flags: number): void {
      method.flags = flags | 0;
    },
    accept(visitor: { visitMethodDeclaration(value: MethodDeclaration): void }): void {
      visitor.visitMethodDeclaration(this as unknown as MethodDeclaration);
    },
  } as unknown as ClassFileConstructorOrMethodDeclaration;
  const body = {
    getFieldDeclarations(): DefaultList<ClassFileFieldDeclaration> {
      return new DefaultList<ClassFileFieldDeclaration>(fieldDeclaration);
    },
    getMethodDeclarations(): DefaultList<ClassFileConstructorOrMethodDeclaration> {
      return new DefaultList<ClassFileConstructorOrMethodDeclaration>(
        methodDeclaration,
      );
    },
  } as unknown as ClassFileBodyDeclaration;
  const instance = maker(typeMaker(), body);
  const [cond, expressionTrue, expressionFalse] = legacyPattern("==");

  assert.equal(
    errorName(() =>
      instance.runParseTernary(29, cond, expressionTrue, expressionFalse),
    ),
    "NullPointerException",
  );
  assert.equal(field.flags, 0x20);
  assert.equal(method.flags, 0x40);
});


test("member matching captures the prior found flag before getter side effects", () => {
  const field: MutableFlags = { flags: 0x20 };
  const method: MutableFlags = { flags: 0x40 };
  const declarators = {
    accept(visitor: { visitFieldDeclarator(value: FieldDeclarator): void }): void {
      visitor.visitFieldDeclarator({
        getName(): string {
          return "class$java$lang$String";
        },
      } as unknown as FieldDeclarator);
      visitor.visitFieldDeclarator({
        getName(): string {
          (visitor as unknown as { isFound: boolean }).isFound = false;
          return "other";
        },
      } as unknown as FieldDeclarator);
    },
  };
  const fieldDeclaration = {
    getFieldDeclarators(): typeof declarators {
      return declarators;
    },
    getFlags(): number {
      return field.flags;
    },
    setFlags(flags: number): void {
      field.flags = flags | 0;
    },
  } as unknown as ClassFileFieldDeclaration;
  const methodDeclaration = {
    getName(): string {
      return "class$";
    },
    getFlags(): number {
      return method.flags;
    },
    setFlags(flags: number): void {
      method.flags = flags | 0;
    },
    accept(visitor: { visitMethodDeclaration(value: MethodDeclaration): void }): void {
      visitor.visitMethodDeclaration(this as unknown as MethodDeclaration);
    },
  } as unknown as ClassFileConstructorOrMethodDeclaration;
  const body = {
    getFieldDeclarations(): DefaultList<ClassFileFieldDeclaration> {
      return new DefaultList<ClassFileFieldDeclaration>(fieldDeclaration);
    },
    getMethodDeclarations(): DefaultList<ClassFileConstructorOrMethodDeclaration> {
      return new DefaultList<ClassFileConstructorOrMethodDeclaration>(
        methodDeclaration,
      );
    },
  } as unknown as ClassFileBodyDeclaration;
  const instance = maker(typeMaker(), body);
  const [cond, expressionTrue, expressionFalse] = legacyPattern("==");

  assert.ok(
    instance.runParseTernary(30, cond, expressionTrue, expressionFalse) instanceof
      TypeReferenceDotClassExpression,
  );
  assert.equal(field.flags, 0x20 | Constants.ACC_SYNTHETIC);
  assert.equal(method.flags, 0x40 | Constants.ACC_SYNTHETIC);
});
