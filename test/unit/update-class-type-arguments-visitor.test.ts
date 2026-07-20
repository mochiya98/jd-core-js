import assert from "node:assert/strict";
import test from "node:test";

import type { BaseTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeArgument.ts";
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
import { UpdateClassTypeArgumentsVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateClassTypeArgumentsVisitor.ts";

const rawObject = new ObjectType("example/Value", "example.Value", "Value");
const generic = new GenericType("T");

function update(
  visitor: UpdateClassTypeArgumentsVisitor,
  argument: BaseTypeArgument,
): BaseTypeArgument | null {
  visitor.init();
  argument.acceptTypeArgumentVisitor(visitor);
  return visitor.getTypeArgument();
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class NonTypeResultVisitor extends UpdateClassTypeArgumentsVisitor {
  public override visitObjectType(_type: ObjectType): void {
    this.result = new TypeArguments();
  }
}

class NonObjectResultVisitor extends UpdateClassTypeArgumentsVisitor {
  public override visitObjectType(_type: ObjectType): void {
    this.result = PrimitiveType.TYPE_INT;
  }
}

class NullResultVisitor extends UpdateClassTypeArgumentsVisitor {
  public override visitObjectType(_type: ObjectType): void {
    this.result = null;
  }
}

class SuffixResultVisitor extends UpdateClassTypeArgumentsVisitor {
  private visits = 0;
  private readonly suffix: BaseTypeArgument | null;

  public constructor(suffix: BaseTypeArgument | null) {
    super();
    this.suffix = suffix;
  }

  public override visitObjectType(type: ObjectType): void {
    this.visits++;
    if (this.visits === 1) {
      super.visitObjectType(type);
    } else {
      this.result = this.suffix;
    }
  }
}

class CountingInnerObjectType extends InnerObjectType {
  public outerReads = 0;

  public override getOuterType(): ObjectType {
    this.outerReads++;
    return super.getOuterType();
  }
}

test("UpdateClassTypeArgumentsVisitor retains reusable leaf state and rewrites raw Class", () => {
  const visitor = new UpdateClassTypeArgumentsVisitor();

  assert.equal(visitor.getTypeArgument(), null);
  assert.equal(update(visitor, PrimitiveType.TYPE_LONG), PrimitiveType.TYPE_LONG);
  assert.equal(update(visitor, generic), generic);
  assert.equal(update(visitor, DiamondTypeArgument.DIAMOND), DiamondTypeArgument.DIAMOND);
  assert.equal(
    update(visitor, WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT),
    WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
  );
  assert.equal(update(visitor, rawObject), rawObject);
  assert.equal(update(visitor, ObjectType.TYPE_CLASS), ObjectType.TYPE_CLASS_WILDCARD);

  const classArray = ObjectType.TYPE_CLASS.createType(3) as ObjectType;
  assert.equal(update(visitor, classArray), ObjectType.TYPE_CLASS_WILDCARD);
  assert.equal(
    (visitor.getTypeArgument() as ObjectType).getDimension(),
    0,
  );

  visitor.visitPrimitiveType(null as unknown as PrimitiveType);
  assert.equal(visitor.getTypeArgument(), null);
  visitor.visitGenericType(null as unknown as GenericType);
  assert.equal(visitor.getTypeArgument(), null);
  visitor.init();
  assert.equal(visitor.getTypeArgument(), null);
});

test("UpdateClassTypeArgumentsVisitor recreates bounded wildcards only after nested change", () => {
  const visitor = new UpdateClassTypeArgumentsVisitor();
  const unchangedExtends = new WildcardExtendsTypeArgument(PrimitiveType.TYPE_INT);
  const unchangedSuper = new WildcardSuperTypeArgument(rawObject);

  assert.equal(update(visitor, unchangedExtends), unchangedExtends);
  assert.equal(update(visitor, unchangedSuper), unchangedSuper);

  const changedExtends = new WildcardExtendsTypeArgument(ObjectType.TYPE_CLASS);
  const changedExtendsResult = update(visitor, changedExtends);
  assert.ok(changedExtendsResult instanceof WildcardExtendsTypeArgument);
  assert.notEqual(changedExtendsResult, changedExtends);
  assert.equal(changedExtendsResult.getType(), ObjectType.TYPE_CLASS_WILDCARD);

  const changedSuper = new WildcardSuperTypeArgument(ObjectType.TYPE_CLASS);
  const changedSuperResult = update(visitor, changedSuper);
  assert.ok(changedSuperResult instanceof WildcardSuperTypeArgument);
  assert.notEqual(changedSuperResult, changedSuper);
  assert.equal(changedSuperResult.getType(), ObjectType.TYPE_CLASS_WILDCARD);

  const nullResult = update(
    new NullResultVisitor(),
    new WildcardExtendsTypeArgument(rawObject),
  );
  assert.ok(nullResult instanceof WildcardExtendsTypeArgument);
  assert.equal(nullResult.getType(), null);

  assertJavaError(
    () =>
      new WildcardExtendsTypeArgument(rawObject).acceptTypeArgumentVisitor(
        new NonTypeResultVisitor(),
      ),
    "ClassCastException",
  );
});

test("UpdateClassTypeArgumentsVisitor preserves the parameterized-object source identity behavior", () => {
  const visitor = new UpdateClassTypeArgumentsVisitor();
  const argumentsList = new TypeArguments([ObjectType.TYPE_CLASS]);
  const parameterized = new ObjectType(
    "example/Holder",
    "example.Holder",
    "Holder",
    argumentsList,
    2,
  );

  const result = update(visitor, parameterized);
  assert.equal(result, parameterized);
  assert.equal(parameterized.getTypeArguments(), argumentsList);
  assert.equal(argumentsList.get(0), ObjectType.TYPE_CLASS);
  assert.equal(parameterized.getDimension(), 2);
});

test("UpdateClassTypeArgumentsVisitor rebuilds inner types outer-first and preserves dimensions", () => {
  const visitor = new UpdateClassTypeArgumentsVisitor();
  const rawInner = new InnerObjectType(
    "example/Value$Nested",
    "example.Value.Nested",
    "Nested",
    4,
    rawObject,
  );
  assert.equal(update(visitor, rawInner), rawInner);

  const changedOuter = new CountingInnerObjectType(
    "java/lang/Class$Nested",
    "java.lang.Class.Nested",
    "Nested",
    3,
    ObjectType.TYPE_CLASS,
  );
  const changedOuterResult = update(visitor, changedOuter);
  assert.ok(changedOuterResult instanceof InnerObjectType);
  assert.notEqual(changedOuterResult, changedOuter);
  assert.equal(changedOuter.outerReads, 2);
  assert.equal(changedOuterResult.getOuterType(), ObjectType.TYPE_CLASS_WILDCARD);
  assert.equal(changedOuterResult.getDimension(), 3);
  assert.equal(changedOuterResult.getTypeArguments(), null);

  const argumentsList = new TypeArguments([ObjectType.TYPE_CLASS]);
  const changedArguments = new InnerObjectType(
    "example/Value$Nested",
    "example.Value.Nested",
    "Nested",
    argumentsList,
    5,
    rawObject,
  );
  const changedArgumentsResult = update(visitor, changedArguments);
  assert.ok(changedArgumentsResult instanceof InnerObjectType);
  assert.notEqual(changedArgumentsResult, changedArguments);
  assert.equal(changedArgumentsResult.getOuterType(), rawObject);
  assert.equal(changedArgumentsResult.getDimension(), 5);
  const resultArguments = changedArgumentsResult.getTypeArguments();
  assert.ok(resultArguments instanceof TypeArguments);
  assert.notEqual(resultArguments, argumentsList);
  assert.equal(resultArguments.get(0), ObjectType.TYPE_CLASS_WILDCARD);

  assertJavaError(
    () => rawInner.acceptTypeArgumentVisitor(new NonObjectResultVisitor()),
    "ClassCastException",
  );
  const nullOuter = update(new NullResultVisitor(), rawInner);
  assert.ok(nullOuter instanceof InnerObjectType);
  assert.equal(nullOuter.getOuterType(), null);
});

test("UpdateClassTypeArgumentsVisitor copies TypeArguments at the first identity change", () => {
  const visitor = new UpdateClassTypeArgumentsVisitor();
  const empty = new TypeArguments();

  visitor.init();
  empty.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getTypeArgument(), null);

  visitor.visitPrimitiveType(PrimitiveType.TYPE_INT);
  empty.acceptTypeArgumentVisitor(visitor);
  assert.equal(visitor.getTypeArgument(), empty);

  const unchanged = new TypeArguments([PrimitiveType.TYPE_INT, rawObject, generic]);
  assert.equal(update(visitor, unchanged), unchanged);

  const source = new TypeArguments([
    PrimitiveType.TYPE_INT,
    ObjectType.TYPE_CLASS,
    rawObject,
    generic,
  ]);
  const result = update(visitor, source);
  assert.ok(result instanceof TypeArguments);
  assert.notEqual(result, source);
  assert.equal(result.size(), 4);
  assert.equal(result.get(0), PrimitiveType.TYPE_INT);
  assert.equal(result.get(1), ObjectType.TYPE_CLASS_WILDCARD);
  assert.equal(result.get(2), rawObject);
  assert.equal(result.get(3), generic);

  const nullSuffix = new SuffixResultVisitor(null);
  const nullSuffixResult = update(
    nullSuffix,
    new TypeArguments([ObjectType.TYPE_CLASS, rawObject]),
  );
  assert.ok(nullSuffixResult instanceof TypeArguments);
  assert.equal(nullSuffixResult.get(0), ObjectType.TYPE_CLASS_WILDCARD);
  assert.equal(nullSuffixResult.get(1), null);

  assertJavaError(
    () =>
      new TypeArguments([ObjectType.TYPE_CLASS, rawObject]).acceptTypeArgumentVisitor(
        new SuffixResultVisitor(new TypeArguments()),
      ),
    "ClassCastException",
  );
});

test("UpdateClassTypeArgumentsVisitor preserves Java dereference and cast timing", () => {
  const visitor = new UpdateClassTypeArgumentsVisitor();

  assertJavaError(
    () => visitor.visitWildcardExtendsTypeArgument(null as unknown as WildcardExtendsTypeArgument),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      new WildcardExtendsTypeArgument(null).acceptTypeArgumentVisitor(visitor),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitObjectType(null as unknown as ObjectType),
    "NullPointerException",
  );
  assertJavaError(
    () =>
      new ObjectType(null as unknown as string, null, "Broken").acceptTypeArgumentVisitor(
        visitor,
      ),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitInnerObjectType(null as unknown as InnerObjectType),
    "NullPointerException",
  );
  assertJavaError(
    () => visitor.visitTypeArguments(null as unknown as TypeArguments),
    "NullPointerException",
  );

  const nullElement = new TypeArguments([null as unknown as TypeArgument]);
  visitor.init();
  assertJavaError(
    () => nullElement.acceptTypeArgumentVisitor(visitor),
    "NullPointerException",
  );
  assert.equal(visitor.getTypeArgument(), null);

  const listCastVisitor = new NonTypeResultVisitor();
  assertJavaError(
    () => new TypeArguments([rawObject]).acceptTypeArgumentVisitor(listCastVisitor),
    "ClassCastException",
  );

  const nullFirstResult = update(
    new NullResultVisitor(),
    new TypeArguments([rawObject, ObjectType.TYPE_CLASS]),
  );
  assert.equal(nullFirstResult, null);

  const nullOuterInner = new InnerObjectType(
    "example/Value$Nested",
    "example.Value.Nested",
    "Nested",
    null as unknown as ObjectType,
  );
  assertJavaError(
    () => nullOuterInner.acceptTypeArgumentVisitor(visitor),
    "NullPointerException",
  );
});
