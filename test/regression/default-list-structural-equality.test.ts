import assert from "node:assert/strict";
import test from "node:test";

import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";

function bstNodeBound(): ObjectType {
  return new ObjectType(
    "com/google/common/collect/BstNode",
    "com.google.common.collect.BstNode",
    "BstNode",
    new TypeArguments([new GenericType("K"), new GenericType("N")]),
  );
}

test("independently parsed recursive generic bounds use Java list equality", () => {
  const contextualBound = bstNodeBound();
  const constructorBound = bstNodeBound();

  assert.notEqual(contextualBound.getTypeArguments(), constructorBound.getTypeArguments());
  assert.equal(contextualBound.equals(constructorBound), true);
});
