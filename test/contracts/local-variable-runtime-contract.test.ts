import type { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { AbstractNopLocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractNopLocalVariableVisitor.ts";
import { Frame } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/Frame.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import type { LocalVariableReference } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableReference.ts";
import { LocalVariableSet } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableSet.ts";
import type { LocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableVisitor.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import { PrimitiveLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/PrimitiveLocalVariable.ts";
import { RootFrame } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/RootFrame.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;
type Expect<Value extends true> = Value;
type Return<Method> = Method extends (...args: never[]) => infer Value
  ? Value
  : never;
type Parameter<Method> = Method extends (value: infer Value) => void
  ? Value
  : never;

type DefaultReferenceValue = Expect<
  Equal<Return<LocalVariableReference["getLocalVariable"]>, AbstractLocalVariable>
>;
type DefaultGenericVisitorValue = Expect<
  Equal<
    Parameter<LocalVariableVisitor["visitGenericLocalVariable"]>,
    GenericLocalVariable
  >
>;
type DefaultObjectVisitorValue = Expect<
  Equal<
    Parameter<LocalVariableVisitor["visitObjectLocalVariable"]>,
    ObjectLocalVariable
  >
>;
type DefaultNopObjectVisitorValue = Expect<
  Equal<
    Parameter<AbstractNopLocalVariableVisitor["visitObjectLocalVariable"]>,
    ObjectLocalVariable
  >
>;
type DefaultPrimitiveVisitorValue = Expect<
  Equal<
    Parameter<LocalVariableVisitor["visitPrimitiveLocalVariable"]>,
    PrimitiveLocalVariable
  >
>;
type AbstractType = Expect<
  Equal<Return<AbstractLocalVariable["getType"]>["getDimension"], () => number>
>;
type GenericTypeResult = Expect<
  Equal<Return<GenericLocalVariable["getType"]>, GenericType>
>;
type FrameParent = Expect<
  Equal<Return<Frame["getParent"]>, Frame | null>
>;
type FrameExceptionLocalVariable = Expect<
  Equal<
    Parameter<Frame["setExceptionLocalVariable"]>,
    AbstractLocalVariable
  >
>;
type FrameParentNames = Expect<
  Equal<Parameter<Frame["createNames"]>, Set<string>>
>;
type RootLookup = Expect<
  Equal<Return<RootFrame["getLocalVariable"]>, AbstractLocalVariable | null>
>;
type LocalVariableSetLookup = Expect<
  Equal<Return<LocalVariableSet["get"]>, AbstractLocalVariable | null>
>;
type LocalVariableSetInitialization = Expect<
  Equal<
    Return<LocalVariableSet["initialize"]>,
    Array<AbstractLocalVariable | null>
  >
>;

declare const genericType: GenericType;
declare const statements: Statements;

function compileTimeOnly(): void {
  // @ts-expect-error AbstractLocalVariable remains abstract.
  new AbstractLocalVariable(0, 0, null);
  new GenericLocalVariable(0, 0, genericType);
  new GenericLocalVariable(0, 0, genericType, null);
  const typeMaker = new TypeMaker({ canLoad: () => false, load: () => null });
  const object = new ObjectLocalVariable(
    typeMaker,
    0,
    0,
    ObjectType.TYPE_OBJECT,
    null,
  );
  new ObjectLocalVariable(typeMaker, 1, 1, ObjectType.TYPE_STRING, "value", true);
  new ObjectLocalVariable(typeMaker, 2, 2, object);
  const primitive = new PrimitiveLocalVariable(0, 0, PrimitiveType.TYPE_INT, null);
  new PrimitiveLocalVariable(1, 1, primitive);
  // @ts-expect-error The primitive-type constructor requires the Java name argument.
  new PrimitiveLocalVariable(0, 0, PrimitiveType.TYPE_INT);
  new Frame(null, statements);
  const rootFrame = new RootFrame();
  const localVariableSet = new LocalVariableSet();
  localVariableSet.add(0, object);
  localVariableSet.root(0);
  localVariableSet.get(0, 0);
  localVariableSet.remove(0, 0);
  localVariableSet.update(0, 0, ObjectType.TYPE_OBJECT);
  localVariableSet.update(0, 0, genericType);
  localVariableSet.initialize(rootFrame);
  localVariableSet.isEmpty();
}

void compileTimeOnly;
void (0 as unknown as DefaultReferenceValue);
void (0 as unknown as DefaultGenericVisitorValue);
void (0 as unknown as DefaultObjectVisitorValue);
void (0 as unknown as DefaultNopObjectVisitorValue);
void (0 as unknown as DefaultPrimitiveVisitorValue);
void (0 as unknown as AbstractType);
void (0 as unknown as GenericTypeResult);
void (0 as unknown as FrameParent);
void (0 as unknown as FrameExceptionLocalVariable);
void (0 as unknown as FrameParentNames);
void (0 as unknown as RootLookup);
void (0 as unknown as LocalVariableSetLookup);
void (0 as unknown as LocalVariableSetInitialization);
