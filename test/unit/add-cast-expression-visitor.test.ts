import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { ArrayVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ArrayVariableInitializer.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { ConstructorDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ConstructorDeclaration.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { FieldDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclaration.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { LocalVariableDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/LocalVariableDeclarator.ts";
import { MemberDeclarations } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclarations.ts";
import { MethodDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MethodDeclaration.ts";
import { StaticInitializerDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import { BinaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BinaryOperatorExpression.ts";
import { CastExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/CastExpression.ts";
import { ConstructorInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ConstructorInvocationExpression.ts";
import type { BaseExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import { FieldReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FieldReferenceExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LocalVariableReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LocalVariableReferenceExpression.ts";
import { MethodInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/MethodInvocationExpression.ts";
import { NewExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewExpression.ts";
import { NewInitializedArray } from "../../src/org/jd/core/v1/model/javasyntax/expression/NewInitializedArray.ts";
import { NullExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NullExpression.ts";
import { ObjectTypeReferenceExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ObjectTypeReferenceExpression.ts";
import { SuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/SuperConstructorInvocationExpression.ts";
import { TernaryOperatorExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/TernaryOperatorExpression.ts";
import { LocalVariableDeclarationStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/LocalVariableDeclarationStatement.ts";
import { ReturnExpressionStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ReturnExpressionStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { ThrowStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ThrowStatement.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import { ClassFileMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { ClassFileStaticInitializerDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileStaticInitializerDeclaration.ts";
import { ClassFileConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileConstructorInvocationExpression.ts";
import { ClassFileMethodInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileMethodInvocationExpression.ts";
import { ClassFileNewExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileNewExpression.ts";
import { ClassFileSuperConstructorInvocationExpression } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/expression/ClassFileSuperConstructorInvocationExpression.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { AddCastExpressionVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/AddCastExpressionVisitor.ts";

const emptyLoader: Loader = {
  canLoad: () => false,
  load: () => null,
};

type Assignability = (left: ObjectType, right: ObjectType) => boolean;

class RecordingTypeMaker extends TypeMaker {
  public countResult = 1;
  public expressionCountResult = 1;
  public assignability: Assignability = () => false;
  public readonly matchCalls: string[] = [];
  public readonly assignCalls: string[] = [];
  public readonly madeNames: string[] = [];
  public readonly madeTypes = new Map<string, ObjectType>();

  public constructor() {
    super(emptyLoader);
  }

  public override matchCount(
    internalTypeName: string,
    name: string,
    parameterCount: number,
    constructor: boolean,
  ): number;
  public override matchCount(
    typeBounds: Map<string, BaseType>,
    internalTypeName: string,
    name: string,
    parameters: BaseExpression,
    constructor: boolean,
  ): number;
  public override matchCount(
    internalTypeNameOrTypeBounds: string | Map<string, BaseType>,
    nameOrInternalTypeName: string,
    parameterCountOrName: number | string,
    constructorOrParameters: boolean | BaseExpression,
    constructor?: boolean,
  ): number {
    if (arguments.length === 4) {
      this.matchCalls.push(
        `count:${String(internalTypeNameOrTypeBounds)}:${nameOrInternalTypeName}:${String(parameterCountOrName)}:${String(constructorOrParameters)}`,
      );
      return this.countResult;
    }

    this.matchCalls.push(
      `expressions:${nameOrInternalTypeName}:${String(parameterCountOrName)}:${String(constructor)}:${(constructorOrParameters as BaseExpression).size()}`,
    );
    return this.expressionCountResult;
  }

  public override isAssignable(
    _typeBounds: Map<string, BaseType>,
    left: ObjectType,
    right: ObjectType,
  ): boolean {
    this.assignCalls.push(`${left.getName()}<-${right.getName()}`);
    return this.assignability(left, right);
  }

  public override makeFromInternalTypeName(internalTypeName: string): ObjectType {
    this.madeNames.push(internalTypeName);
    return this.madeTypes.get(internalTypeName) ?? super.makeFromInternalTypeName(internalTypeName);
  }
}

class ExposedAddCastExpressionVisitor extends AddCastExpressionVisitor {
  public setExpectedType(type: Type | null): void {
    this.type = type;
  }

  public setReturnedType(type: Type | null): void {
    this.returnedType = type;
  }

  public setExceptionTypes(types: BaseType | null): void {
    this.exceptionTypes = types;
  }

  public setTypeBounds(typeBounds: Map<string | null, BaseType | null> | null): void {
    this.typeBounds = typeBounds;
  }

  public getTypeBounds(): Map<string | null, BaseType | null> | null {
    return this.typeBounds;
  }

  public rewriteParameters(
    types: BaseType | null,
    expressions: BaseExpression | null,
    forceCast: boolean,
    unique: boolean,
  ): BaseExpression | null {
    return this.updateParameters(types, expressions, forceCast, unique);
  }
}

function objectType(name: string, typeArguments: TypeArguments | null = null): ObjectType {
  return new ObjectType(`sample/${name}`, `sample.${name}`, name, typeArguments);
}

function local(lineNumber: number, type: Type, name = "value"): LocalVariableReferenceExpression {
  return new LocalVariableReferenceExpression(lineNumber, type, name);
}

function classFile(internalName: string): ClassFile {
  return new ClassFile(52, 0, 0, internalName, "java/lang/Object", null, null, null, null);
}

function body(
  internalName: string,
  typeBounds: Map<string | null, BaseType | null> | null = new Map(),
): ClassFileBodyDeclaration {
  return new ClassFileBodyDeclaration(classFile(internalName), null, typeBounds, null);
}

function classFileMethod(
  owner: ClassFileBodyDeclaration,
  flags: number,
  returnedType: Type | null,
  statements: Statements | ReturnExpressionStatement | ThrowStatement | LocalVariableDeclarationStatement,
  exceptionTypes: BaseType | null = null,
  typeBounds: Map<string | null, BaseType | null> | null = new Map(),
): ClassFileMethodDeclaration {
  const method = new Method(flags, "m", "()V", null, null);
  const declaration = exceptionTypes === null
    ? new ClassFileMethodDeclaration(
        owner,
        owner.getClassFile(),
        method,
        "m",
        returnedType,
        null,
        new Map(),
        typeBounds,
      )
    : new ClassFileMethodDeclaration(
        owner,
        owner.getClassFile(),
        method,
        null,
        "m",
        null,
        returnedType,
        null,
        exceptionTypes,
        null,
        new Map(),
        typeBounds,
        0,
      );
  declaration.setStatements(statements);
  return declaration;
}

function asCast(expression: Expression): CastExpression {
  assert.ok(expression instanceof CastExpression);
  return expression;
}

function errorName(action: () => void): string {
  try {
    action();
    return "none";
  } catch (error) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("AddCastExpressionVisitor propagates field, local, return, throw, array, and body type context", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  const source = objectType("Source");
  const target = objectType("Target");
  const owner = body("sample/Owner", new Map([["T", target]]));

  const fieldInitializer = new ExpressionVariableInitializer(local(11, source, "field"));
  const field = new FieldDeclaration(0, target, new FieldDeclarator("field", fieldInitializer));

  const arrayInitializer = new ArrayVariableInitializer(target.createType(1) as Type);
  const arrayElementInitializer = new ExpressionVariableInitializer(local(12, source, "arrayElement"));
  arrayInitializer.add(arrayElementInitializer);
  const arrayLocal = new LocalVariableDeclarationStatement(
    target.createType(1) as Type,
    new LocalVariableDeclarator("array", arrayInitializer),
  );

  const localInitializer = new ExpressionVariableInitializer(local(13, source, "local"));
  const localStatement = new LocalVariableDeclarationStatement(
    target,
    new LocalVariableDeclarator("local", localInitializer),
  );

  const returnStatement = new ReturnExpressionStatement(local(14, source, "returned"));
  const genericException = new GenericType("E");
  const throwStatement = new ThrowStatement(local(15, source, "thrown"));
  const method = classFileMethod(
    owner,
    0,
    target,
    new Statements(arrayLocal, localStatement, returnStatement, throwStatement),
    genericException,
  );

  const syntheticInitializer = new ExpressionVariableInitializer(local(16, source, "synthetic"));
  const syntheticField = new FieldDeclaration(
    DeclarationFlag.SYNTHETIC,
    target,
    new FieldDeclarator("synthetic", syntheticInitializer),
  );

  owner.setMemberDeclarations(new MemberDeclarations(field, syntheticField, method));
  owner.accept(visitor);

  assert.equal(asCast(fieldInitializer.getExpression()).getType(), target);
  assert.equal(
    (asCast(arrayElementInitializer.getExpression()).getType() as ObjectType).equals(target),
    true,
  );
  assert.equal(asCast(localInitializer.getExpression()).getType(), target);
  assert.equal(asCast(returnStatement.getExpression()).getType(), target);
  assert.equal(asCast(throwStatement.getExpression()).getType(), genericException);
  assert.equal(syntheticInitializer.getExpression().isCastExpression(), false);
  assert.equal(visitor.getTypeBounds(), null);
});

test("AddCastExpressionVisitor uses allocation-owned array types and field dimensions", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  const source = objectType("Source");
  const element = objectType("Element");

  const fieldInitializer = new ExpressionVariableInitializer(local(20, source));
  const field = new FieldDeclaration(
    0,
    element,
    new FieldDeclarator("values", 1, fieldInitializer),
  );
  field.accept(visitor);
  assert.equal(asCast(fieldInitializer.getExpression()).getType().getDimension(), 1);

  const nestedInitializer = new ArrayVariableInitializer(element.createType(1) as Type);
  const nestedElement = new ExpressionVariableInitializer(local(21, source));
  nestedInitializer.add(nestedElement);
  const initializedArray = new NewInitializedArray(22, element.createType(1) as Type, nestedInitializer);
  const wrapper = new ExpressionVariableInitializer(initializedArray);
  visitor.setExpectedType(objectType("Ignored"));
  wrapper.accept(visitor);

  assert.equal(
    (asCast(nestedElement.getExpression()).getType() as ObjectType).equals(element),
    true,
  );
  assert.equal(wrapper.getExpression(), initializedArray);
});

test("AddCastExpressionVisitor derives unique and forceCast flags and mutates parameter lists in reverse", () => {
  const typeMaker = new RecordingTypeMaker();
  typeMaker.countResult = 2;
  typeMaker.expressionCountResult = 2;
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  visitor.setTypeBounds(new Map());

  const firstExpected = objectType("FirstExpected");
  const secondExpected = objectType("SecondExpected");
  const firstSource = objectType("FirstSource");
  const secondSource = objectType("SecondSource");
  const parameters = new Expressions(
    local(31, firstSource, "first"),
    local(32, secondSource, "second"),
  );
  const parameterTypes = new Types(firstExpected, secondExpected);
  const ownerType = objectType("Owner");
  const invocation = new ClassFileMethodInvocationExpression(
    30,
    null,
    PrimitiveType.TYPE_VOID,
    new ObjectTypeReferenceExpression(ownerType),
    ownerType.getInternalName(),
    "overloaded",
    "(Ljava/lang/Object;Ljava/lang/Object;)V",
    parameterTypes,
    parameters,
  );

  invocation.accept(visitor);

  assert.equal(invocation.getParameters(), parameters);
  assert.equal(asCast(parameters.get(0)).getType(), firstExpected);
  assert.equal(asCast(parameters.get(1)).getType(), secondExpected);
  assert.deepEqual(typeMaker.assignCalls, []);
  assert.deepEqual(typeMaker.matchCalls, [
    "count:sample/Owner:overloaded:2:false",
    "expressions:sample/Owner:overloaded:false:2",
  ]);
});

test("AddCastExpressionVisitor casts overloaded nulls and byte literals with source line selection", () => {
  const typeMaker = new RecordingTypeMaker();
  typeMaker.countResult = 2;
  typeMaker.expressionCountResult = 2;
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  visitor.setTypeBounds(new Map());
  const target = objectType("Target");

  const nullExpression = new NullExpression(41, ObjectType.TYPE_OBJECT);
  const nullResult = visitor.rewriteParameters(target, nullExpression, true, false);
  const nullCast = asCast(nullResult!.getFirst());
  assert.equal(nullCast.getLineNumber(), 41);
  assert.equal(nullCast.getType(), target);
  assert.equal(nullCast.getExpression(), nullExpression);

  const integer = new IntegerConstantExpression(42, PrimitiveType.TYPE_INT, 1);
  const byteResult = visitor.rewriteParameters(PrimitiveType.TYPE_BYTE, integer, false, true);
  const byteCast = asCast(byteResult!.getFirst());
  assert.equal(byteCast.getType(), PrimitiveType.TYPE_BYTE);
  assert.equal(byteCast.getExpression(), integer);

  const ternary = new TernaryOperatorExpression(
    43,
    PrimitiveType.TYPE_INT,
    new IntegerConstantExpression(43, PrimitiveType.TYPE_BOOLEAN, 1),
    new IntegerConstantExpression(43, PrimitiveType.TYPE_INT, 2),
    local(43, PrimitiveType.TYPE_INT),
  );
  const ternaryResult = visitor.rewriteParameters(PrimitiveType.TYPE_BYTE, ternary, false, true);
  assert.equal(asCast(ternaryResult!.getFirst()).getExpression(), ternary);
});

test("AddCastExpressionVisitor erases new-expression type arguments before a forced overload cast", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  const expected = objectType("Expected");
  const allocatedArguments = new TypeArguments([ObjectType.TYPE_STRING]);
  const allocatedType = objectType("Allocated", allocatedArguments);
  const allocation = new ClassFileNewExpression(50, allocatedType);
  allocation.set("()V", null, null);

  const result = visitor.rewriteParameters(expected, allocation, true, false);
  const cast = asCast(result!.getFirst());

  assert.equal(cast.getType(), expected);
  assert.equal(cast.getExpression(), allocation);
  assert.equal(allocation.getObjectType().getTypeArguments(), null);
});

test("AddCastExpressionVisitor inserts raw casts for incompatible parameterized types", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  visitor.setExpectedType(objectType("Ignored"));
  visitor.setTypeBounds(new Map());

  const expected = objectType("List", new TypeArguments([ObjectType.TYPE_STRING]));
  const source = objectType("List", new TypeArguments([ObjectType.TYPE_INTEGER]));
  const initializer = new ExpressionVariableInitializer(local(60, source));
  visitor.setExpectedType(expected);
  initializer.accept(visitor);

  const cast = asCast(initializer.getExpression());
  const castType = cast.getType() as ObjectType;
  assert.equal(castType.getTypeArguments(), null);
  assert.equal(castType.getInternalName(), expected.getInternalName());
});

test("AddCastExpressionVisitor handles generic/object boundaries and leaves Object assignments uncast", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  visitor.setTypeBounds(new Map());
  const source = objectType("Source");

  const genericInitializer = new ExpressionVariableInitializer(local(70, source));
  visitor.setExpectedType(new GenericType("T"));
  genericInitializer.accept(visitor);
  assert.equal(asCast(genericInitializer.getExpression()).getType().isGenericType(), true);

  const objectFromGeneric = new ExpressionVariableInitializer(local(71, new GenericType("T")));
  visitor.setExpectedType(objectType("Target"));
  objectFromGeneric.accept(visitor);
  assert.equal(asCast(objectFromGeneric.getExpression()).getType().getName(), "Target");

  const objectInitializer = new ExpressionVariableInitializer(local(72, source));
  visitor.setExpectedType(ObjectType.TYPE_OBJECT);
  objectInitializer.accept(visitor);
  assert.equal(objectInitializer.getExpression().isCastExpression(), false);
});

test("AddCastExpressionVisitor removes, retargets, or retains existing casts minimally", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  visitor.setTypeBounds(new Map());
  const target = objectType("Target");
  const source = objectType("Source");
  const other = objectType("Other");

  const removableInner = local(80, target, "same");
  const removable = new ExpressionVariableInitializer(new CastExpression(other, removableInner));
  visitor.setExpectedType(target);
  removable.accept(visitor);
  assert.equal(removable.getExpression(), removableInner);

  const retargetedCast = new CastExpression(other, local(81, source, "source"));
  const retargeted = new ExpressionVariableInitializer(retargetedCast);
  visitor.setExpectedType(target);
  retargeted.accept(visitor);
  assert.equal(retargeted.getExpression(), retargetedCast);
  assert.equal(retargetedCast.getType(), target);

  typeMaker.assignability = () => true;
  const assignableInner = local(82, source, "assignable");
  const assignableCast = new CastExpression(target, assignableInner);
  const uniqueResult = visitor.rewriteParameters(target, assignableCast, false, true);
  assert.equal(uniqueResult!.getFirst(), assignableInner);

  const retainedCast = new CastExpression(target, local(83, source, "retained"));
  const ambiguousResult = visitor.rewriteParameters(target, retainedCast, false, false);
  assert.equal(ambiguousResult!.getFirst(), retainedCast);
});

test("AddCastExpressionVisitor updates field owners, assignments, and ternary branches", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  visitor.setTypeBounds(new Map());
  const source = objectType("Source");
  const owner = objectType("Owner");
  const target = objectType("Target");
  typeMaker.madeTypes.set("sample/Owner", owner);

  const fieldOwner = local(90, source, "owner");
  const fieldReference = new FieldReferenceExpression(
    91,
    PrimitiveType.TYPE_INT,
    fieldOwner,
    "sample/Owner",
    "value",
    "I",
  );
  fieldReference.accept(visitor);
  const ownerCast = asCast(fieldReference.getExpression());
  assert.equal(ownerCast.getType(), owner);
  assert.equal(ownerCast.getLineNumber(), 90);

  const staticOwner = new ObjectTypeReferenceExpression(owner);
  const staticField = new FieldReferenceExpression(
    PrimitiveType.TYPE_INT,
    staticOwner,
    "sample/Owner",
    "value",
    "I",
  );
  staticField.accept(visitor);
  assert.equal(staticField.getExpression(), staticOwner);
  assert.deepEqual(typeMaker.madeNames, ["sample/Owner"]);

  const left = local(92, target, "left");
  const right = local(93, source, "right");
  const assignment = new BinaryOperatorExpression(
    92,
    target,
    left,
    "=",
    right,
    16,
  );
  assignment.accept(visitor);
  assert.equal(asCast(assignment.getRightExpression()).getType(), target);

  const ternary = new TernaryOperatorExpression(
    94,
    target,
    new IntegerConstantExpression(94, PrimitiveType.TYPE_BOOLEAN, 1),
    local(95, source, "yes"),
    local(96, source, "no"),
  );
  ternary.accept(visitor);
  assert.equal(asCast(ternary.getTrueExpression()).getType(), target);
  assert.equal(asCast(ternary.getFalseExpression()).getType(), target);
});

test("AddCastExpressionVisitor preserves generic method assignment results", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  visitor.setTypeBounds(new Map());
  const source = objectType("Source");
  const target = objectType("Target");
  const owner = objectType("Owner");
  const method = new ClassFileMethodInvocationExpression(
    100,
    new TypeParameter("T"),
    source,
    new ObjectTypeReferenceExpression(owner),
    owner.getInternalName(),
    "generic",
    "()Ljava/lang/Object;",
    null,
    null,
  );
  const assignment = new BinaryOperatorExpression(
    100,
    target,
    local(100, target, "left"),
    "=",
    method,
    16,
  );

  assignment.accept(visitor);

  assert.equal(assignment.getRightExpression(), method);
});

test("AddCastExpressionVisitor covers constructor, super, method, and allocation parameter paths", () => {
  const typeMaker = new RecordingTypeMaker();
  typeMaker.countResult = 2;
  typeMaker.expressionCountResult = 2;
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  visitor.setTypeBounds(new Map());
  const owner = objectType("Owner");
  const expected = objectType("Expected");
  const source = objectType("Source");

  const constructor = new ClassFileConstructorInvocationExpression(
    110,
    owner,
    "(Ljava/lang/Object;)V",
    expected,
    local(111, source),
  );
  constructor.accept(visitor);
  assert.equal(asCast(constructor.getParameters().getFirst()).getType(), expected);

  const superConstructor = new ClassFileSuperConstructorInvocationExpression(
    112,
    owner,
    "(Ljava/lang/Object;)V",
    expected,
    local(113, source),
  );
  superConstructor.accept(visitor);
  assert.equal(asCast(superConstructor.getParameters().getFirst()).getType(), expected);

  const allocation = new ClassFileNewExpression(114, owner);
  allocation.set("(Ljava/lang/Object;)V", expected, local(115, source));
  allocation.accept(visitor);
  assert.equal(asCast(allocation.getParameters().getFirst()).getType(), expected);

  const zeroParameters = new ClassFileNewExpression(116, owner);
  zeroParameters.set("()V", new Types(), new Expressions());
  zeroParameters.accept(visitor);
  assert.equal(zeroParameters.getParameters().size(), 0);
});

test("AddCastExpressionVisitor chooses the first nested expression line for inserted casts", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  const expected = objectType("Expected");
  const source = objectType("Source");
  const owner = objectType("Owner");
  const invocation = new MethodInvocationExpression(
    120,
    source,
    local(121, owner, "receiver"),
    owner.getInternalName(),
    "call",
    "()Ljava/lang/Object;",
    null,
  );
  const initializer = new ExpressionVariableInitializer(invocation);
  visitor.setExpectedType(expected);

  initializer.accept(visitor);

  assert.equal(asCast(initializer.getExpression()).getLineNumber(), 121);
});

test("AddCastExpressionVisitor preserves source cast gates and failure timing", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  const owner = objectType("Owner");
  const parameter = local(130, objectType("Source"));

  const plainBody = new BodyDeclaration("sample/Plain", new MemberDeclarations());
  assert.equal(errorName(() => plainBody.accept(visitor)), "ClassCastException");

  const plainStatic = new StaticInitializerDeclaration("()V", new Statements());
  assert.equal(errorName(() => plainStatic.accept(visitor)), "ClassCastException");

  const plainConstructor = new ConstructorDeclaration(0, null, "()V", new Statements());
  assert.equal(errorName(() => plainConstructor.accept(visitor)), "ClassCastException");

  const plainMethod = new MethodDeclaration(0, "m", PrimitiveType.TYPE_VOID, "()V", new Statements());
  assert.equal(errorName(() => plainMethod.accept(visitor)), "ClassCastException");

  const plainInvocation = new MethodInvocationExpression(
    PrimitiveType.TYPE_VOID,
    new ObjectTypeReferenceExpression(owner),
    owner.getInternalName(),
    "m",
    "(Ljava/lang/Object;)V",
    parameter,
  );
  assert.equal(errorName(() => plainInvocation.accept(visitor)), "ClassCastException");

  const plainConstructorInvocation = new ConstructorInvocationExpression(
    131,
    owner,
    "(Ljava/lang/Object;)V",
    parameter,
  );
  assert.equal(
    errorName(() => plainConstructorInvocation.accept(visitor)),
    "ClassCastException",
  );

  const plainSuper = new SuperConstructorInvocationExpression(
    132,
    owner,
    "(Ljava/lang/Object;)V",
    parameter,
  );
  assert.equal(errorName(() => plainSuper.accept(visitor)), "ClassCastException");

  const plainNew = new NewExpression(133, owner, "(Ljava/lang/Object;)V", null);
  plainNew.setParameters(parameter);
  assert.equal(errorName(() => plainNew.accept(visitor)), "ClassCastException");

  const syntheticMethod = new MethodDeclaration(
    DeclarationFlag.SYNTHETIC,
    "m",
    PrimitiveType.TYPE_VOID,
    "()V",
    new Statements(),
  );
  assert.equal(errorName(() => syntheticMethod.accept(visitor)), "none");
});

test("AddCastExpressionVisitor retains body context after a source-ordered failure", () => {
  const typeMaker = new RecordingTypeMaker();
  const visitor = new ExposedAddCastExpressionVisitor(typeMaker);
  const bodyBounds = new Map<string | null, BaseType | null>();
  const owner = body("sample/Owner", bodyBounds);
  owner.setMemberDeclarations(
    new MemberDeclarations(
      new MethodDeclaration(0, "m", PrimitiveType.TYPE_VOID, "()V", new Statements()),
    ),
  );

  assert.equal(errorName(() => owner.accept(visitor)), "ClassCastException");
  assert.equal(visitor.getTypeBounds(), bodyBounds);
});
