import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopReferenceVisitor } from "../../src/org/jd/core/v1/model/javasyntax/reference/AbstractNopReferenceVisitor.ts";
import { InnerObjectReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/InnerObjectReference.ts";
import { ObjectReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/ObjectReference.ts";
import type { Reference } from "../../src/org/jd/core/v1/model/javasyntax/reference/Reference.ts";
import { AbstractNopTypeArgumentVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/AbstractNopTypeArgumentVisitor.ts";
import { AbstractNopTypeVisitor } from "../../src/org/jd/core/v1/model/javasyntax/type/AbstractNopTypeVisitor.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";

class TrackingReferenceVisitor extends AbstractNopReferenceVisitor {
  public readonly calls: string[] = [];

  public override visitObjectReference(_reference: Reference): void {
    this.calls.push("objectReference");
  }

  public override visitInnerObjectReference(_reference: Reference): void {
    this.calls.push("innerObjectReference");
  }
}

class TrackingTypeVisitor extends AbstractNopTypeVisitor {
  public readonly calls: string[] = [];

  public override visitObjectType(_type: Type): void {
    this.calls.push("objectType");
  }

  public override visitInnerObjectType(_type: Type): void {
    this.calls.push("innerObjectType");
  }
}

class TrackingTypeArgumentVisitor extends AbstractNopTypeArgumentVisitor {
  public readonly calls: string[] = [];

  public override visitObjectType(_type: Type): void {
    this.calls.push("objectTypeArgument");
  }

  public override visitInnerObjectType(_type: Type): void {
    this.calls.push("innerObjectTypeArgument");
  }
}

test("ObjectReference preserves every ObjectType constructor and distinct reference dispatch", () => {
  const typeArgument = ObjectType.TYPE_STRING;
  const plain = new ObjectReference("pkg/Thing", "pkg.Thing", "Thing");
  const dimension = new ObjectReference(
    "pkg/Thing",
    "pkg.Thing",
    "Thing",
    0x1_0000_0001,
  );
  const parameterized = new ObjectReference(
    "pkg/Thing",
    "pkg.Thing",
    "Thing",
    typeArgument,
  );
  const parameterizedArray = new ObjectReference(
    "pkg/Thing",
    "pkg.Thing",
    "Thing",
    typeArgument,
    2,
  );

  assert.ok(plain instanceof ObjectType);
  assert.equal(plain.getInternalName(), "pkg/Thing");
  assert.equal(plain.getQualifiedName(), "pkg.Thing");
  assert.equal(plain.getName(), "Thing");
  assert.equal(plain.getTypeArguments(), null);
  assert.equal(plain.getDimension(), 0);
  assert.equal(plain.getDescriptor(), "Lpkg/Thing;");
  assert.equal(plain.isObjectType(), true);
  assert.equal(plain.isObjectTypeArgument(), true);
  assert.equal(plain.toString(), "ObjectType{pkg/Thing}");

  assert.equal(dimension.getDimension(), 1);
  assert.equal(dimension.getDescriptor(), "[Lpkg/Thing;");
  assert.equal(parameterized.getTypeArguments(), typeArgument);
  assert.equal(parameterizedArray.getTypeArguments(), typeArgument);
  assert.equal(parameterizedArray.getDescriptor(), "[[Lpkg/Thing;");

  assert.equal(plain.createType(0), plain);
  const changedDimension = plain.createType(1);
  assert.ok(changedDimension instanceof ObjectType);
  assert.equal(changedDimension instanceof ObjectReference, false);
  assert.equal(changedDimension.getDescriptor(), "[Lpkg/Thing;");
  assert.equal(parameterized.createType(typeArgument), parameterized);

  assert.equal(
    plain.equals(new ObjectReference("pkg/Thing", "other", "Other")),
    true,
  );
  assert.equal(
    plain.equals(new ObjectType("pkg/Thing", "pkg.Thing", "Thing")),
    false,
  );

  const referenceVisitor = new TrackingReferenceVisitor();
  const typeVisitor = new TrackingTypeVisitor();
  const typeArgumentVisitor = new TrackingTypeArgumentVisitor();
  plain.accept(referenceVisitor);
  plain.acceptTypeVisitor(typeVisitor);
  plain.acceptTypeArgumentVisitor(typeArgumentVisitor);
  assert.deepEqual(referenceVisitor.calls, ["objectReference"]);
  assert.deepEqual(typeVisitor.calls, ["objectType"]);
  assert.deepEqual(typeArgumentVisitor.calls, ["objectTypeArgument"]);
});

test("InnerObjectReference preserves every InnerObjectType constructor, copy behavior, and dispatch", () => {
  const outerType = new ObjectType("pkg/Outer", "pkg.Outer", "Outer");
  const typeArgument = ObjectType.TYPE_STRING;
  const plain = new InnerObjectReference(
    "pkg/Outer$Inner",
    "pkg.Outer.Inner",
    "Inner",
    outerType,
  );
  const dimension = new InnerObjectReference(
    "pkg/Outer$Inner",
    "pkg.Outer.Inner",
    "Inner",
    0x1_0000_0001,
    outerType,
  );
  const parameterized = new InnerObjectReference(
    "pkg/Outer$Inner",
    "pkg.Outer.Inner",
    "Inner",
    typeArgument,
    outerType,
  );
  const parameterizedArray = new InnerObjectReference(
    "pkg/Outer$Inner",
    "pkg.Outer.Inner",
    "Inner",
    typeArgument,
    2,
    outerType,
  );
  const source = new InnerObjectType(
    "pkg/Outer$Copied",
    "pkg.Outer.Copied",
    "Copied",
    typeArgument,
    1,
    outerType,
  );
  const copy = new InnerObjectReference(source);

  assert.ok(plain instanceof InnerObjectType);
  assert.equal(plain.getOuterType(), outerType);
  assert.equal(plain.getTypeArguments(), null);
  assert.equal(plain.getDescriptor(), "Lpkg/Outer$Inner;");
  assert.equal(
    plain.toString(),
    "InnerObjectType{ObjectType{pkg/Outer}.Lpkg/Outer$Inner;}",
  );
  assert.equal(dimension.getDimension(), 1);
  assert.equal(dimension.getDescriptor(), "[Lpkg/Outer$Inner;");
  assert.equal(parameterized.getTypeArguments(), typeArgument);
  assert.equal(parameterizedArray.getTypeArguments(), typeArgument);
  assert.equal(parameterizedArray.getDimension(), 2);

  assert.equal(copy.getInternalName(), source.getInternalName());
  assert.equal(copy.getQualifiedName(), source.getQualifiedName());
  assert.equal(copy.getName(), source.getName());
  assert.equal(copy.getTypeArguments(), source.getTypeArguments());
  assert.equal(copy.getDimension(), source.getDimension());
  assert.equal(copy.getDescriptor(), source.getDescriptor());
  assert.equal(copy.getOuterType(), source.getOuterType());
  assert.equal(copy.equals(source), false);
  assert.equal(new InnerObjectReference(copy).equals(copy), true);

  const changedDimension = plain.createType(1);
  assert.ok(changedDimension instanceof InnerObjectType);
  assert.equal(changedDimension instanceof InnerObjectReference, false);
  assert.equal(changedDimension.getOuterType(), outerType);

  const referenceVisitor = new TrackingReferenceVisitor();
  const typeVisitor = new TrackingTypeVisitor();
  const typeArgumentVisitor = new TrackingTypeArgumentVisitor();
  plain.accept(referenceVisitor);
  plain.acceptTypeVisitor(typeVisitor);
  plain.acceptTypeArgumentVisitor(typeArgumentVisitor);
  assert.deepEqual(referenceVisitor.calls, ["innerObjectReference"]);
  assert.deepEqual(typeVisitor.calls, ["innerObjectType"]);
  assert.deepEqual(typeArgumentVisitor.calls, ["innerObjectTypeArgument"]);
});
