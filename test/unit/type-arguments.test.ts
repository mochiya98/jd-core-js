import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeArgument.ts";
import { DiamondTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/DiamondTypeArgument.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import type { TypeArgumentVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgumentVisitor.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { WildcardTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardTypeArgument.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class ProbeType extends ObjectType {
  public readonly label: string;
  private readonly result: boolean;
  private readonly calls: string[];
  private readonly action: (() => void) | null;

  public constructor(
    label: string,
    result: boolean,
    calls: string[],
    action: (() => void) | null = null,
  ) {
    super(`probe/${label}`, `probe.${label}`, label);
    this.label = label;
    this.result = result;
    this.calls = calls;
    this.action = action;
  }

  public override isTypeArgumentAssignableFrom(
    _typeBounds: Map<string, BaseType>,
    typeArgument: BaseTypeArgument,
  ): boolean {
    const candidate =
      typeArgument === null
        ? "null"
        : typeArgument instanceof ProbeType
          ? typeArgument.label
          : typeArgument.constructor.name;
    this.calls.push(`${this.label}:${candidate}`);
    this.action?.();
    return this.result;
  }

  public override toString(): string {
    return this.label;
  }
}

class DerivedTypeArguments extends TypeArguments {}

test("TypeArguments constructors copy collection values and retain DefaultList behavior", () => {
  const calls: string[] = [];
  const first = new ProbeType("first", true, calls);
  const second = new ProbeType("second", true, calls);
  const source: TypeArgument[] = [first, second];
  const empty = new TypeArguments();
  const withCapacity = new TypeArguments(4);
  const fromCollection = new TypeArguments(source);

  source[0] = second;

  assert.equal(empty.size(), 0);
  assert.equal(withCapacity.size(), 0);
  assert.deepEqual(fromCollection.toArray(), [first, second]);
  assert.equal(fromCollection.isList(), true);
  assert.equal(fromCollection.set(1, first), second);
  assert.equal(fromCollection.add(second), true);
  assert.equal(fromCollection.remove(0), first);
  assert.deepEqual(fromCollection.toArray(), [first, second]);
  assert.equal(fromCollection.getList(), fromCollection);
  assert.equal(String(fromCollection), "[first, second]");

  assertJavaError(
    () => new TypeArguments(-1),
    "IllegalArgumentException",
  );
  assertJavaError(
    () => new TypeArguments(null as unknown as Iterable<TypeArgument>),
    "NullPointerException",
  );
});

test("TypeArguments exposes Java list-type defaults, identity, and visitor dispatch", () => {
  const calls: string[] = [];
  const type = new ProbeType("value", true, calls);
  const argumentsList = new TypeArguments([type]);
  const visitorCalls: BaseTypeArgument[] = [];
  const visitor: TypeArgumentVisitor = {
    visitTypeArguments: (value) => visitorCalls.push(value),
    visitDiamondTypeArgument: () => assert.fail("unexpected diamond dispatch"),
    visitWildcardExtendsTypeArgument: () =>
      assert.fail("unexpected wildcard-extends dispatch"),
    visitWildcardSuperTypeArgument: () =>
      assert.fail("unexpected wildcard-super dispatch"),
    visitWildcardTypeArgument: () => assert.fail("unexpected wildcard dispatch"),
    visitPrimitiveType: () => assert.fail("unexpected primitive dispatch"),
    visitObjectType: () => assert.fail("unexpected object dispatch"),
    visitInnerObjectType: () => assert.fail("unexpected inner dispatch"),
    visitGenericType: () => assert.fail("unexpected generic dispatch"),
  };

  assert.equal(argumentsList.isTypeArgumentList(), true);
  assert.equal(argumentsList.getTypeArgumentFirst(), type);
  assert.equal(argumentsList.getTypeArgumentList(), argumentsList);
  assert.equal(argumentsList.typeArgumentSize(), 1);
  assert.equal(argumentsList.isGenericTypeArgument(), false);
  assert.equal(argumentsList.isInnerObjectTypeArgument(), false);
  assert.equal(argumentsList.isObjectTypeArgument(), false);
  assert.equal(argumentsList.isPrimitiveTypeArgument(), false);
  assert.equal(argumentsList.isWildcardExtendsTypeArgument(), false);
  assert.equal(argumentsList.isWildcardSuperTypeArgument(), false);
  assert.equal(argumentsList.isWildcardTypeArgument(), false);
  assert.equal(argumentsList.getType(), ObjectType.TYPE_UNDEFINED_OBJECT);

  argumentsList.acceptTypeArgumentVisitor(visitor);
  assert.deepEqual(visitorCalls, [argumentsList]);

  assertJavaError(
    () => new TypeArguments().getTypeArgumentFirst(),
    "IndexOutOfBoundsException",
  );
});

test("TypeArguments assignability uses exact list class, paired order, and short-circuiting", () => {
  const typeBounds = new Map<string, BaseType>();
  const calls: string[] = [];
  const receiver = new TypeArguments([
    new ProbeType("left1", true, calls),
    new ProbeType("left2", true, calls),
  ]);
  const candidate = new TypeArguments([
    new ProbeType("right1", true, calls),
    new ProbeType("right2", true, calls),
  ]);

  assert.equal(
    receiver.isTypeArgumentAssignableFrom(typeBounds, candidate),
    true,
  );
  assert.deepEqual(calls, ["left1:right1", "left2:right2"]);

  calls.length = 0;
  const shortCircuit = new TypeArguments([
    new ProbeType("stop", false, calls),
    new ProbeType("unreached", true, calls),
  ]);
  assert.equal(
    shortCircuit.isTypeArgumentAssignableFrom(typeBounds, candidate),
    false,
  );
  assert.deepEqual(calls, ["stop:right1"]);

  calls.length = 0;
  assert.equal(
    receiver.isTypeArgumentAssignableFrom(
      typeBounds,
      new TypeArguments([new ProbeType("only", true, calls)]),
    ),
    false,
  );
  assert.deepEqual(calls, []);

  assert.equal(
    receiver.isTypeArgumentAssignableFrom(typeBounds, ObjectType.TYPE_STRING),
    false,
  );
  assert.equal(
    receiver.isTypeArgumentAssignableFrom(
      typeBounds,
      new DerivedTypeArguments(candidate),
    ),
    false,
  );
  assert.equal(
    new DerivedTypeArguments(receiver).isTypeArgumentAssignableFrom(
      typeBounds,
      candidate,
    ),
    true,
  );
  assertJavaError(
    () =>
      receiver.isTypeArgumentAssignableFrom(
        typeBounds,
        null as unknown as BaseTypeArgument,
      ),
    "NullPointerException",
  );
});

test("TypeArguments preserves element null and fail-fast iterator timing", () => {
  const typeBounds = new Map<string, BaseType>();
  const calls: string[] = [];
  const nullReceiverElement = new TypeArguments([
    null as unknown as TypeArgument,
  ]);
  const oneCandidate = new TypeArguments([
    new ProbeType("candidate", true, calls),
  ]);

  assertJavaError(
    () =>
      nullReceiverElement.isTypeArgumentAssignableFrom(typeBounds, oneCandidate),
    "NullPointerException",
  );

  const nullCandidateElement = new TypeArguments([
    null as unknown as TypeArgument,
  ]);
  const nullAwareReceiver = new TypeArguments([
    new ProbeType("receiver", true, calls),
  ]);
  assert.equal(
    nullAwareReceiver.isTypeArgumentAssignableFrom(
      typeBounds,
      nullCandidateElement,
    ),
    true,
  );
  assert.equal(calls.at(-1), "receiver:null");

  const receiverMutationCalls: string[] = [];
  const receiverMutation = new TypeArguments();
  const receiverMutationCandidate = new TypeArguments([
    new ProbeType("right1", true, receiverMutationCalls),
    new ProbeType("right2", true, receiverMutationCalls),
  ]);
  receiverMutation.add(
    new ProbeType("left1", true, receiverMutationCalls, () => {
      receiverMutation.add(
        new ProbeType("added", true, receiverMutationCalls),
      );
    }),
  );
  receiverMutation.add(new ProbeType("left2", true, receiverMutationCalls));

  assertJavaError(
    () =>
      receiverMutation.isTypeArgumentAssignableFrom(
        typeBounds,
        receiverMutationCandidate,
      ),
    "ConcurrentModificationException",
  );
  assert.deepEqual(receiverMutationCalls, ["left1:right1"]);

  const candidateMutationCalls: string[] = [];
  const candidateMutation = new TypeArguments([
    new ProbeType("right1", true, candidateMutationCalls),
    new ProbeType("right2", true, candidateMutationCalls),
  ]);
  const candidateMutationReceiver = new TypeArguments([
    new ProbeType("left1", true, candidateMutationCalls, () => {
      candidateMutation.add(
        new ProbeType("added", true, candidateMutationCalls),
      );
    }),
    new ProbeType("left2", true, candidateMutationCalls),
  ]);

  assertJavaError(
    () =>
      candidateMutationReceiver.isTypeArgumentAssignableFrom(
        typeBounds,
        candidateMutation,
      ),
    "ConcurrentModificationException",
  );
  assert.deepEqual(candidateMutationCalls, ["left1:right1"]);
});

test("TypeArguments reproduces the applicable upstream TypeTest rendering", () => {
  let source = "";
  const printDimension = (dimension: number): void => {
    source += "[]".repeat(dimension);
  };
  const visitor: TypeArgumentVisitor = {
    visitTypeArguments: (value) => {
      const argumentsList = value as TypeArguments;
      for (let index = 0; index < argumentsList.size(); index++) {
        if (index > 0) {
          source += ", ";
        }
        argumentsList.get(index).acceptTypeArgumentVisitor(visitor);
      }
    },
    visitDiamondTypeArgument: () => {},
    visitWildcardExtendsTypeArgument: (value) => {
      source += "? extends ";
      (value as WildcardExtendsTypeArgument)
        .getType()
        .acceptTypeArgumentVisitor(visitor);
    },
    visitWildcardSuperTypeArgument: (value) => {
      source += "? super ";
      (value as WildcardSuperTypeArgument)
        .getType()
        .acceptTypeArgumentVisitor(visitor);
    },
    visitWildcardTypeArgument: () => {
      source += "?";
    },
    visitPrimitiveType: (value) => {
      source += value.getName();
      printDimension(value.getDimension());
    },
    visitObjectType: (value) => {
      const objectType = value as ObjectType;
      source += objectType.getQualifiedName();
      const typeArguments = objectType.getTypeArguments();
      if (typeArguments !== null) {
        source += "<";
        typeArguments.acceptTypeArgumentVisitor(visitor);
        source += ">";
      }
      printDimension(objectType.getDimension());
    },
    visitInnerObjectType: (value) => {
      const innerObjectType = value as InnerObjectType;
      innerObjectType.getOuterType().acceptTypeArgumentVisitor(visitor);
      source += `.${innerObjectType.getName()}`;
      const typeArguments = innerObjectType.getTypeArguments();
      if (typeArguments !== null) {
        source += "<";
        typeArguments.acceptTypeArgumentVisitor(visitor);
        source += ">";
      }
      printDimension(innerObjectType.getDimension());
    },
    visitGenericType: (value) => {
      const genericType = value as GenericType;
      source += genericType.getName();
      printDimension(genericType.getDimension());
    },
  };

  const testType = new ObjectType(
    "org/project/Test",
    "org.project.Test",
    "Test",
  );
  const otherType: Type = new ObjectType(
    "org/project/OtherTest",
    "org.project.OtherTest",
    "OtherTest",
    new TypeArguments([
      testType,
      WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
      new WildcardSuperTypeArgument(testType),
      new WildcardExtendsTypeArgument(testType),
    ]),
  );

  otherType.acceptTypeArgumentVisitor(visitor);

  assert.equal(
    source,
    "org.project.OtherTest<org.project.Test, ?, ? super org.project.Test, ? extends org.project.Test>",
  );
  assert.equal(DiamondTypeArgument.DIAMOND.typeArgumentSize(), 1);
});
