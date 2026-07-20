import assert from "node:assert/strict";
import test from "node:test";

import { AbstractTypeArgumentVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/AbstractTypeArgumentVisitor.ts";
import { DiamondTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/DiamondTypeArgument.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { WildcardTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardTypeArgument.ts";

class RecordingVisitor extends AbstractTypeArgumentVisitor {
  public readonly events: string[] = [];

  public override visitTypeArguments(argumentsList: TypeArguments): void {
    this.events.push("arguments");
    super.visitTypeArguments(argumentsList);
  }

  public override visitDiamondTypeArgument(
    argument: DiamondTypeArgument,
  ): void {
    this.events.push("diamond");
    super.visitDiamondTypeArgument(argument);
  }

  public override visitWildcardExtendsTypeArgument(
    argument: WildcardExtendsTypeArgument,
  ): void {
    this.events.push("extends");
    super.visitWildcardExtendsTypeArgument(argument);
  }

  public override visitWildcardSuperTypeArgument(
    argument: WildcardSuperTypeArgument,
  ): void {
    this.events.push("super");
    super.visitWildcardSuperTypeArgument(argument);
  }

  public override visitWildcardTypeArgument(
    argument: WildcardTypeArgument,
  ): void {
    this.events.push("wildcard");
    super.visitWildcardTypeArgument(argument);
  }

  public override visitPrimitiveType(type: PrimitiveType): void {
    this.events.push(`primitive:${type.getName()}`);
    super.visitPrimitiveType(type);
  }

  public override visitObjectType(type: ObjectType): void {
    this.events.push(`object:${type.getName()}`);
    super.visitObjectType(type);
  }

  public override visitInnerObjectType(type: InnerObjectType): void {
    this.events.push(`inner:${type.getName()}`);
    super.visitInnerObjectType(type);
  }

  public override visitGenericType(type: GenericType): void {
    this.events.push(`generic:${type.getName()}`);
    super.visitGenericType(type);
  }
}

test("AbstractTypeArgumentVisitor traverses recursively in Java order", () => {
  const outer = new ObjectType(
    "sample/Outer",
    "sample.Outer",
    "Outer",
    new TypeArguments([PrimitiveType.TYPE_INT]),
  );
  const inner = new InnerObjectType(
    "sample/Outer$Inner",
    "sample.Outer.Inner",
    "Inner",
    new TypeArguments([
      new WildcardExtendsTypeArgument(new GenericType("T")),
      DiamondTypeArgument.DIAMOND,
      WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
    ]),
    outer,
  );
  const visitor = new RecordingVisitor();
  const root = new TypeArguments([
    inner,
    new WildcardSuperTypeArgument(
      new ObjectType("sample/Leaf", "sample.Leaf", "Leaf"),
    ),
    new ObjectType("sample/Plain", "sample.Plain", "Plain"),
  ]);

  root.acceptTypeArgumentVisitor(visitor);

  assert.deepEqual(visitor.events, [
    "arguments",
    "inner:Inner",
    "object:Outer",
    "arguments",
    "primitive:int",
    "arguments",
    "extends",
    "generic:T",
    "diamond",
    "wildcard",
    "super",
    "object:Leaf",
    "object:Plain",
  ]);
});

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

test("AbstractTypeArgumentVisitor skips nullable type arguments and preserves required null failures", () => {
  const plainVisitor = new RecordingVisitor();
  new ObjectType(
    "sample/Plain",
    "sample.Plain",
    "Plain",
  ).acceptTypeArgumentVisitor(plainVisitor);
  assert.deepEqual(plainVisitor.events, ["object:Plain"]);

  const nullElementVisitor = new RecordingVisitor();
  const nullElementArguments = new TypeArguments([
    null as unknown as TypeArgument,
  ]);
  assertJavaError(
    () => nullElementArguments.acceptTypeArgumentVisitor(nullElementVisitor),
    "NullPointerException",
  );
  assert.deepEqual(nullElementVisitor.events, ["arguments"]);

  const nullExtendsVisitor = new RecordingVisitor();
  assertJavaError(
    () =>
      new WildcardExtendsTypeArgument(
        null,
      ).acceptTypeArgumentVisitor(nullExtendsVisitor),
    "NullPointerException",
  );
  assert.deepEqual(nullExtendsVisitor.events, ["extends"]);

  const nullSuperVisitor = new RecordingVisitor();
  assertJavaError(
    () =>
      new WildcardSuperTypeArgument(
        null,
      ).acceptTypeArgumentVisitor(nullSuperVisitor),
    "NullPointerException",
  );
  assert.deepEqual(nullSuperVisitor.events, ["super"]);

  const nullOuterVisitor = new RecordingVisitor();
  const nullOuter = new InnerObjectType(
    "sample/Broken",
    "sample.Broken",
    "Broken",
    null as unknown as ObjectType,
  );
  assertJavaError(
    () => nullOuter.acceptTypeArgumentVisitor(nullOuterVisitor),
    "NullPointerException",
  );
  assert.deepEqual(nullOuterVisitor.events, ["inner:Broken"]);
});
