import assert from "node:assert/strict";
import test from "node:test";

import { LocalVariableType } from "../../src/org/jd/core/v1/model/classfile/attribute/LocalVariableType.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import { LocalVariableSet } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableSet.ts";
import { ObjectLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/ObjectLocalVariable.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { UpdateTypeVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/UpdateTypeVisitor.ts";

const loader = {
  canLoad: () => false,
  load: () => null,
};

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class CountingLocalVariableType extends LocalVariableType {
  public indexReads = 0;
  public startReads = 0;

  public override getIndex(): number {
    this.indexReads++;
    return super.getIndex();
  }

  public override getStartPc(): number {
    this.startReads++;
    return super.getStartPc();
  }
}

class CountingObjectType extends ObjectType {
  public typeArgumentReads = 0;

  public override getTypeArguments() {
    this.typeArgumentReads++;
    return super.getTypeArguments();
  }
}

function objectVariable(
  set: LocalVariableSet,
  index: number,
  offset: number,
  type: ObjectType,
  name: string,
): ObjectLocalVariable {
  const variable = new ObjectLocalVariable(
    new TypeMaker(loader),
    index,
    offset,
    type,
    name,
  );
  set.add(index, variable);
  return variable;
}

test("UpdateTypeVisitor rewrites object and inner generic signatures at the selected slot and offset", () => {
  const set = new LocalVariableSet();
  const originalType = new ObjectType("example/Original", "example.Original", "Original");
  const variable = objectVariable(set, 3, 12, originalType, "value");
  const visitor = new UpdateTypeVisitor(set);
  const tableEntry = new LocalVariableType(12, 5, "value", "signature", 3);
  visitor.setLocalVariableType(tableEntry);

  const rawReplacement = new ObjectType("example/Raw", "example.Raw", "Raw");
  rawReplacement.acceptTypeArgumentVisitor(visitor);
  assert.equal(variable.getType(), rawReplacement);

  const classArguments = new TypeArguments([ObjectType.TYPE_CLASS]);
  const parameterized = new ObjectType(
    "example/Holder",
    "example.Holder",
    "Holder",
    classArguments,
    2,
  );
  parameterized.acceptTypeArgumentVisitor(visitor);

  const rewritten = variable.getType();
  assert.ok(rewritten instanceof ObjectType);
  assert.notEqual(rewritten, parameterized);
  assert.equal(rewritten.getInternalName(), parameterized.getInternalName());
  assert.equal(rewritten.getDimension(), 2);
  const rewrittenArguments = rewritten.getTypeArguments();
  assert.ok(rewrittenArguments instanceof TypeArguments);
  assert.notEqual(rewrittenArguments, classArguments);
  assert.equal(rewrittenArguments.get(0), ObjectType.TYPE_CLASS_WILDCARD);
  assert.equal(classArguments.get(0), ObjectType.TYPE_CLASS);

  const innerArguments = new TypeArguments([ObjectType.TYPE_CLASS]);
  const outer = new ObjectType("example/Outer", "example.Outer", "Outer");
  const inner = new InnerObjectType(
    "example/Outer$Inner",
    "example.Outer.Inner",
    "Inner",
    innerArguments,
    4,
    outer,
  );
  inner.acceptTypeArgumentVisitor(visitor);

  const rewrittenInner = variable.getType();
  assert.ok(rewrittenInner instanceof InnerObjectType);
  assert.notEqual(rewrittenInner, inner);
  assert.equal(rewrittenInner.getOuterType(), outer);
  assert.equal(rewrittenInner.getDimension(), 4);
  const rewrittenInnerArguments = rewrittenInner.getTypeArguments();
  assert.ok(rewrittenInnerArguments instanceof TypeArguments);
  assert.equal(
    rewrittenInnerArguments.get(0),
    ObjectType.TYPE_CLASS_WILDCARD,
  );
});

test("UpdateTypeVisitor removes an empty type-argument list and replaces object locals for generic signatures", () => {
  const set = new LocalVariableSet();
  const variable = objectVariable(
    set,
    1,
    0,
    new ObjectType("example/Original", "example.Original", "Original"),
    "entry",
  );
  const visitor = new UpdateTypeVisitor(set);
  visitor.setLocalVariableType(
    new LocalVariableType(0, 1, "entry", "signature", 1),
  );

  const emptyArguments = new TypeArguments();
  const emptyParameterized = new ObjectType(
    "example/Empty",
    "example.Empty",
    "Empty",
    emptyArguments,
    3,
  );
  emptyParameterized.acceptTypeArgumentVisitor(visitor);

  const rawResult = variable.getType();
  assert.ok(rawResult instanceof ObjectType);
  assert.notEqual(rawResult, emptyParameterized);
  assert.equal(rawResult.getTypeArguments(), null);
  assert.equal(rawResult.getDimension(), 3);

  const generic = new GenericType("T", 2);
  generic.acceptTypeArgumentVisitor(visitor);
  const replacement = set.get(1, 0);
  assert.ok(replacement instanceof GenericLocalVariable);
  assert.notEqual(replacement, variable);
  assert.equal(replacement.getType(), generic);
  assert.equal(replacement.getName(), "entry");
});

test("UpdateTypeVisitor retains caller-owned table-entry state and leaves unmatched or primitive visits unchanged", () => {
  const set = new LocalVariableSet();
  const first = objectVariable(
    set,
    2,
    5,
    new ObjectType("example/First", "example.First", "First"),
    "first",
  );
  const second = objectVariable(
    set,
    4,
    9,
    new ObjectType("example/Second", "example.Second", "Second"),
    "second",
  );
  const visitor = new UpdateTypeVisitor(set);
  const firstEntry = new LocalVariableType(5, 1, "first", "A", 2);
  const secondEntry = new LocalVariableType(9, 1, "second", "B", 4);
  const firstReplacement = new ObjectType("example/A", "example.A", "A");
  const secondReplacement = new ObjectType("example/B", "example.B", "B");

  visitor.setLocalVariableType(firstEntry);
  firstReplacement.acceptTypeArgumentVisitor(visitor);
  assert.equal(first.getType(), firstReplacement);
  assert.notEqual(second.getType(), firstReplacement);

  visitor.setLocalVariableType(secondEntry);
  secondReplacement.acceptTypeArgumentVisitor(visitor);
  assert.equal(second.getType(), secondReplacement);

  const beforePrimitive = second.getType();
  PrimitiveType.TYPE_INT.acceptTypeArgumentVisitor(visitor);
  assert.equal(second.getType(), beforePrimitive);

  visitor.setLocalVariableType(
    new LocalVariableType(100, 1, "missing", "C", 4),
  );
  new ObjectType("example/Missing", "example.Missing", "Missing")
    .acceptTypeArgumentVisitor(visitor);
  assert.equal(second.getType(), beforePrimitive);
});

test("UpdateTypeVisitor preserves Java null failure ordering", () => {
  const sourceType = new CountingObjectType(
    "example/Counted",
    "example.Counted",
    "Counted",
  );
  const missingEntryVisitor = new UpdateTypeVisitor(new LocalVariableSet());

  assertJavaError(
    () => missingEntryVisitor.visitObjectType(sourceType),
    "NullPointerException",
  );
  assert.equal(sourceType.typeArgumentReads, 0);

  const tableEntry = new CountingLocalVariableType(7, 1, "value", "S", 2);
  const missingSetVisitor = new UpdateTypeVisitor(
    null as unknown as LocalVariableSet,
  );
  missingSetVisitor.setLocalVariableType(tableEntry);

  assertJavaError(
    () => missingSetVisitor.visitObjectType(sourceType),
    "NullPointerException",
  );
  assert.equal(tableEntry.indexReads, 1);
  assert.equal(tableEntry.startReads, 1);
  assert.equal(sourceType.typeArgumentReads, 1);

  const validVisitor = new UpdateTypeVisitor(new LocalVariableSet());
  const nullTypeEntry = new CountingLocalVariableType(1, 1, "value", "S", 0);
  validVisitor.setLocalVariableType(nullTypeEntry);
  assertJavaError(
    () => validVisitor.visitObjectType(null as unknown as ObjectType),
    "NullPointerException",
  );
  assert.equal(nullTypeEntry.indexReads, 1);
  assert.equal(nullTypeEntry.startReads, 1);

  const genericSet = new LocalVariableSet();
  objectVariable(
    genericSet,
    5,
    6,
    new ObjectType("example/Generic", "example.Generic", "Generic"),
    "generic",
  );
  const nullGenericVisitor = new UpdateTypeVisitor(genericSet);
  nullGenericVisitor.setLocalVariableType(
    new LocalVariableType(6, 1, "generic", "T", 5),
  );
  nullGenericVisitor.visitGenericType(null as unknown as GenericType);
  const nullGeneric = genericSet.get(5, 6);
  assert.ok(nullGeneric instanceof GenericLocalVariable);
  assert.equal(nullGeneric.getType(), null);
});
