import type { ElementValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValue.ts";
import type { ElementValueVisitor } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueVisitor.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;

type Expect<Value extends true> = Value;

type PrimitiveValue = ElementValue & { readonly kind: "primitive" };
type ClassInfoValue = ElementValue & { readonly kind: "class-info" };
type AnnotationValue = ElementValue & { readonly kind: "annotation" };
type EnumValue = ElementValue & { readonly kind: "enum" };
type ArrayValue = ElementValue & { readonly kind: "array" };

type Visitor = ElementValueVisitor<
  PrimitiveValue,
  ClassInfoValue,
  AnnotationValue,
  EnumValue,
  ArrayValue
>;

type ExpectedVisitorMethods =
  | "visitElementValuePrimitiveType"
  | "visitElementValueClassInfo"
  | "visitElementValueAnnotationValue"
  | "visitElementValueEnumConstValue"
  | "visitElementValueArrayValue";

type VisitorIsExhaustiveAndHasNoFallback = Expect<
  Equal<keyof Visitor, ExpectedVisitorMethods>
>;

const completeVisitor: Visitor = {
  visitElementValuePrimitiveType(elementValue) {
    const kind: "primitive" = elementValue.kind;
    void kind;
  },
  visitElementValueClassInfo(elementValue) {
    const kind: "class-info" = elementValue.kind;
    void kind;
  },
  visitElementValueAnnotationValue(elementValue) {
    const kind: "annotation" = elementValue.kind;
    void kind;
  },
  visitElementValueEnumConstValue(elementValue) {
    const kind: "enum" = elementValue.kind;
    void kind;
  },
  visitElementValueArrayValue(elementValue) {
    const kind: "array" = elementValue.kind;
    void kind;
  },
};

// @ts-expect-error Every Java visitor overload must remain mandatory.
const incompleteVisitor: Visitor = {
  visitElementValuePrimitiveType() {},
  visitElementValueClassInfo() {},
  visitElementValueAnnotationValue() {},
  visitElementValueEnumConstValue() {},
};

function dispatch(elementValue: ElementValue, visitor: Visitor): void {
  elementValue.accept(visitor);
}

void completeVisitor;
void incompleteVisitor;
void dispatch;
void (0 as unknown as VisitorIsExhaustiveAndHasNoFallback);
