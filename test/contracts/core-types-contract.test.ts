import assert from "node:assert/strict";
import test from "node:test";

import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { WildcardTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardTypeArgument.ts";

function verifyConstructorAccess(): void {
  // @ts-expect-error Java exposes PrimitiveType construction only to subclasses.
  new PrimitiveType(PrimitiveType.TYPE_INT);

  // @ts-expect-error Java exposes only the WildcardTypeArgument singleton.
  new WildcardTypeArgument();
}

void verifyConstructorAccess;

test("core singleton constructors remain inaccessible to typed consumers", () => {
  assert.equal(typeof PrimitiveType.TYPE_INT, "object");
  assert.equal(
    typeof WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
    "object",
  );
});
