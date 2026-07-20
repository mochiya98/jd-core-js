import assert from "node:assert/strict";
import test from "node:test";

import { ConvertClassFileException } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/processor/ConvertClassFileException.ts";

test("ConvertClassFileException preserves both Java constructors and throwable identity", () => {
  const empty = new ConvertClassFileException();
  const explicitNull = new ConvertClassFileException(null);
  const message = new ConvertClassFileException("Invalid attributes");

  assert.ok(empty instanceof ConvertClassFileException);
  assert.ok(empty instanceof Error);
  assert.equal(empty.name, "ConvertClassFileException");
  assert.equal(empty.message, "");
  assert.equal(empty.cause, undefined);

  assert.equal(explicitNull.name, "ConvertClassFileException");
  assert.equal(explicitNull.message, "");
  assert.equal(explicitNull.cause, undefined);

  assert.equal(message.name, "ConvertClassFileException");
  assert.equal(message.message, "Invalid attributes");
  assert.equal(message.cause, undefined);

  assert.throws(
    () => {
      throw message;
    },
    (actual: unknown) => actual === message,
  );
});
