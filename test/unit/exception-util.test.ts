import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import test from "node:test";

import { ExceptionUtil } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ExceptionUtil.ts";

const projectRoot = fileURLToPath(new URL("../..", import.meta.url));

function runChild(source: string): unknown {
  const result = spawnSync(
    process.execPath,
    [
      "--experimental-strip-types",
      "--input-type=module",
      "--eval",
      source,
    ],
    {
      cwd: projectRoot,
      encoding: "utf8",
    },
  );

  assert.equal(result.status, 0, `${result.stdout}${result.stderr}`);
  return JSON.parse(result.stdout) as unknown;
}

test("ExceptionUtil emits the supplied Node Error stack before returning true", () => {
  const events = runChild(`
    import { ExceptionUtil } from "./src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ExceptionUtil.ts";
    const events = [];
    process.stderr.write = function (chunk) {
      events.push("write:" + String(chunk));
      return true;
    };
    const error = new Error("ignored");
    error.stack = "java.lang.IllegalStateException: boom\\n\\tat Example.run(Example.java:12)";
    const result = ExceptionUtil.printStackTrace(error);
    events.push("return:" + String(result));
    process.stdout.write(JSON.stringify(events));
  `);

  assert.deepEqual(events, [
    "write:java.lang.IllegalStateException: boom\n\tat Example.run(Example.java:12)\n",
    "return:true",
  ]);
});

test("ExceptionUtil fails before emission for null and malformed values", () => {
  const events = runChild(`
    import { ExceptionUtil } from "./src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ExceptionUtil.ts";
    const events = [];
    process.stderr.write = function (chunk) {
      events.push("write:" + String(chunk));
      return true;
    };
    for (const [name, value] of [["null", null], ["malformed", { stack: "not an Error" }]]) {
      try {
        ExceptionUtil.printStackTrace(value);
        events.push(name + ":returned");
      } catch (error) {
        events.push(name + ":" + error.name + ":" + error.message);
      }
    }
    process.stdout.write(JSON.stringify(events));
  `);

  assert.deepEqual(events, [
    'null:NullPointerException:Cannot invoke "java.lang.Throwable.printStackTrace()" because "<parameter1>" is null',
    "malformed:TypeError:ExceptionUtil.printStackTrace requires an Error",
  ]);
});

void ExceptionUtil;
