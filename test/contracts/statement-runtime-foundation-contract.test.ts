import assert from "node:assert/strict";
import test from "node:test";

import {
  NoStatement as ClusterNoStatement,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/NoStatement.ts";

function verifyConstructorAccess(): void {
  // @ts-expect-error Java exposes NoStatement construction only to the class itself and subclasses.
  new NoStatement();

  // @ts-expect-error The Java singleton field is immutable to typed consumers.
  NoStatement.NO_STATEMENT = NoStatement.NO_STATEMENT;
}

void verifyConstructorAccess;

test("statement runtime public paths retain singleton constructor identity", () => {
  assert.equal(NoStatement, ClusterNoStatement);
  assert.equal(NoStatement.NO_STATEMENT, ClusterNoStatement.NO_STATEMENT);
});
