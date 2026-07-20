import type { LocalVariableReference } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableReference.ts";
import type { LocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableVisitor.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;

type Expect<Value extends true> = Value;
type Parameter<Method> = Method extends (value: infer Value) => void
  ? Value
  : never;

type AbstractLocalVariableValue = {
  readonly abstractLocalVariable: true;
};
type GenericLocalVariableValue = AbstractLocalVariableValue & {
  readonly kind: "generic";
};
type ObjectLocalVariableValue = AbstractLocalVariableValue & {
  readonly kind: "object";
};
type PrimitiveLocalVariableValue = AbstractLocalVariableValue & {
  readonly kind: "primitive";
};

type ConcreteReference = LocalVariableReference<AbstractLocalVariableValue>;
type ReferenceHasExactMethods = Expect<
  Equal<keyof ConcreteReference, "getLocalVariable" | "setLocalVariable">
>;
type ReferenceGetter = Expect<
  Equal<
    ConcreteReference["getLocalVariable"],
    () => AbstractLocalVariableValue
  >
>;
type ReferenceSetter = Expect<
  Equal<
    ConcreteReference["setLocalVariable"],
    (localVariable: AbstractLocalVariableValue) => void
  >
>;

type ConcreteVisitor = LocalVariableVisitor<
  GenericLocalVariableValue,
  ObjectLocalVariableValue,
  PrimitiveLocalVariableValue
>;
type VisitorHasExactMethods = Expect<
  Equal<
    keyof ConcreteVisitor,
    | "visitGenericLocalVariable"
    | "visitObjectLocalVariable"
    | "visitPrimitiveLocalVariable"
  >
>;
type GenericVisitorParameter = Expect<
  Equal<
    Parameter<ConcreteVisitor["visitGenericLocalVariable"]>,
    GenericLocalVariableValue
  >
>;
type ObjectVisitorParameter = Expect<
  Equal<
    Parameter<ConcreteVisitor["visitObjectLocalVariable"]>,
    ObjectLocalVariableValue
  >
>;
type PrimitiveVisitorParameter = Expect<
  Equal<
    Parameter<ConcreteVisitor["visitPrimitiveLocalVariable"]>,
    PrimitiveLocalVariableValue
  >
>;

const completeVisitor: ConcreteVisitor = {
  visitGenericLocalVariable() {},
  visitObjectLocalVariable() {},
  visitPrimitiveLocalVariable() {},
};

const { visitPrimitiveLocalVariable: omittedPrimitiveVisit, ...incomplete } =
  completeVisitor;
// @ts-expect-error Every Java LocalVariableVisitor overload must remain mandatory.
const incompleteVisitor: ConcreteVisitor = incomplete;

const reference: ConcreteReference = {
  getLocalVariable: () => ({ abstractLocalVariable: true }),
  setLocalVariable() {},
};

void completeVisitor;
void omittedPrimitiveVisit;
void incompleteVisitor;
void reference;
void (0 as unknown as ReferenceHasExactMethods);
void (0 as unknown as ReferenceGetter);
void (0 as unknown as ReferenceSetter);
void (0 as unknown as VisitorHasExactMethods);
void (0 as unknown as GenericVisitorParameter);
void (0 as unknown as ObjectVisitorParameter);
void (0 as unknown as PrimitiveVisitorParameter);
