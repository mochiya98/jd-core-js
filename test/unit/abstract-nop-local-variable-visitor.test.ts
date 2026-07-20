import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopLocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractNopLocalVariableVisitor.ts";
import type { LocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableVisitor.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;

type Expect<Value extends true> = Value;
type MethodsAreExact = Expect<
  Equal<keyof AbstractNopLocalVariableVisitor, keyof LocalVariableVisitor>
>;
type BaseIsAbstract = Expect<
  Equal<
    typeof AbstractNopLocalVariableVisitor extends new () => object
      ? false
      : true,
    true
  >
>;

class NopLocalVariableVisitor extends AbstractNopLocalVariableVisitor<unknown, unknown, unknown> {}

function createUnreadableValue(): {
  readonly value: unknown;
  readonly accessCount: () => number;
} {
  let count = 0;
  const value = new Proxy(
    {},
    {
      get() {
        count++;
        throw new Error("visitor read its argument");
      },
      set() {
        count++;
        throw new Error("visitor mutated its argument");
      },
      defineProperty() {
        count++;
        throw new Error("visitor defined a property on its argument");
      },
      deleteProperty() {
        count++;
        throw new Error("visitor deleted a property from its argument");
      },
    },
  );

  return { value, accessCount: () => count };
}

type GenericLocalVariableValue = { readonly kind: "generic" };
type ObjectLocalVariableValue = { readonly kind: "object" };
type PrimitiveLocalVariableValue = { readonly kind: "primitive" };
type LocalVariableValue =
  | GenericLocalVariableValue
  | ObjectLocalVariableValue
  | PrimitiveLocalVariableValue;

class TrackingLocalVariableVisitor extends AbstractNopLocalVariableVisitor<
  GenericLocalVariableValue,
  ObjectLocalVariableValue,
  PrimitiveLocalVariableValue
> {
  public readonly events: Array<{
    readonly kind: LocalVariableValue["kind"];
    readonly value: LocalVariableValue;
  }> = [];

  public override visitGenericLocalVariable(
    localVariable: GenericLocalVariableValue,
  ): void {
    this.events.push({ kind: "generic", value: localVariable });
  }

  public override visitObjectLocalVariable(
    localVariable: ObjectLocalVariableValue,
  ): void {
    this.events.push({ kind: "object", value: localVariable });
  }

  public override visitPrimitiveLocalVariable(
    localVariable: PrimitiveLocalVariableValue,
  ): void {
    this.events.push({ kind: "primitive", value: localVariable });
  }
}

test("AbstractNopLocalVariableVisitor exposes all three visits as inert defaults", () => {
  const visitor = new NopLocalVariableVisitor();
  const localVariable = createUnreadableValue();

  assert.equal(
    visitor.visitGenericLocalVariable(localVariable.value),
    undefined,
  );
  assert.equal(visitor.visitObjectLocalVariable(localVariable.value), undefined);
  assert.equal(
    visitor.visitPrimitiveLocalVariable(localVariable.value),
    undefined,
  );
  assert.equal(localVariable.accessCount(), 0);
  assert.deepEqual(Object.keys(visitor), []);
  assert.deepEqual(
    Object.getOwnPropertyNames(AbstractNopLocalVariableVisitor.prototype).sort(),
    [
      "constructor",
      "visitGenericLocalVariable",
      "visitObjectLocalVariable",
      "visitPrimitiveLocalVariable",
    ].sort(),
  );
});

test("local-variable visitor methods preserve distinct dispatch and argument identity", () => {
  const visitor = new TrackingLocalVariableVisitor();
  const generic = { kind: "generic" } as const;
  const object = { kind: "object" } as const;
  const primitive = { kind: "primitive" } as const;

  visitor.visitGenericLocalVariable(generic);
  visitor.visitObjectLocalVariable(object);
  visitor.visitPrimitiveLocalVariable(primitive);

  assert.deepEqual(
    visitor.events.map((event) => event.kind),
    ["generic", "object", "primitive"],
  );
  assert.strictEqual(visitor.events[0]?.value, generic);
  assert.strictEqual(visitor.events[1]?.value, object);
  assert.strictEqual(visitor.events[2]?.value, primitive);
});

void (0 as unknown as MethodsAreExact);
void (0 as unknown as BaseIsAbstract);
