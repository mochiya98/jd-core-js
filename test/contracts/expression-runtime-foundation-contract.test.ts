import assert from "node:assert/strict";
import test from "node:test";

import {
  AbstractLineNumberExpression as ClusterLineExpression,
  AbstractLineNumberTypeExpression as ClusterLineTypeExpression,
  NoExpression as ClusterNoExpression,
} from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import { AbstractLineNumberExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractLineNumberExpression.ts";
import { AbstractLineNumberTypeExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/AbstractLineNumberTypeExpression.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";

function verifyConstructorAccess(): void {
  // @ts-expect-error Java exposes NoExpression construction only to the class itself.
  new NoExpression();

  // @ts-expect-error The Java singleton field is immutable to typed consumers.
  NoExpression.NO_EXPRESSION = NoExpression.NO_EXPRESSION;
}

void verifyConstructorAccess;

test("expression runtime public paths retain cluster constructor and singleton identity", () => {
  assert.equal(AbstractLineNumberExpression, ClusterLineExpression);
  assert.equal(AbstractLineNumberTypeExpression, ClusterLineTypeExpression);
  assert.equal(NoExpression, ClusterNoExpression);
  assert.equal(
    NoExpression.NO_EXPRESSION,
    ClusterNoExpression.NO_EXPRESSION,
  );
});
