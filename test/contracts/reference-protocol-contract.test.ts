import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopReferenceVisitor } from "../../src/org/jd/core/v1/model/javasyntax/reference/AbstractNopReferenceVisitor.ts";
import type { Reference } from "../../src/org/jd/core/v1/model/javasyntax/reference/Reference.ts";
import type { ReferenceVisitor } from "../../src/org/jd/core/v1/model/javasyntax/reference/ReferenceVisitor.ts";

const methodNames = [
  "visitAnnotationElementValue",
  "visitAnnotationReference",
  "visitAnnotationReferences",
  "visitElementValueArrayInitializerElementValue",
  "visitElementValues",
  "visitElementValuePair",
  "visitElementValuePairs",
  "visitExpressionElementValue",
  "visitInnerObjectReference",
  "visitObjectReference",
] as const;

class NopVisitor extends AbstractNopReferenceVisitor {}

test("reference protocol exposes all Java visitor slots and inert no-op methods", () => {
  const visitor: ReferenceVisitor = new NopVisitor();
  const reference: Reference = { accept(value) { value.visitObjectReference(this); } };

  for (const methodName of methodNames) {
    assert.equal(typeof visitor[methodName], "function");
    assert.equal(visitor[methodName](reference), undefined);
  }
  assert.equal(reference.accept(visitor), undefined);
});
