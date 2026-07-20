import assert from "node:assert/strict";
import test from "node:test";

import { TypeArgumentToTypeVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/TypeArgumentToTypeVisitor.ts";

test("TypeArgumentToTypeVisitor exposes only the Java-declared method surface", () => {
  assert.deepEqual(
    Object.getOwnPropertyNames(TypeArgumentToTypeVisitor.prototype)
      .filter((name) => name !== "constructor")
      .sort(),
    [
      "getType",
      "init",
      "visitDiamondTypeArgument",
      "visitGenericType",
      "visitInnerObjectType",
      "visitObjectType",
      "visitPrimitiveType",
      "visitTypeArguments",
      "visitWildcardExtendsTypeArgument",
      "visitWildcardSuperTypeArgument",
      "visitWildcardTypeArgument",
    ].sort(),
  );
});
