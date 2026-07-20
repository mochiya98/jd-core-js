import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class RejectingLoader implements Loader {
  public calls = 0;

  public canLoad(_internalName: string): boolean {
    this.calls++;
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    this.calls++;
    return null;
  }
}

test("TypeMaker returns the Java primitive singletons from signatures", () => {
  const loader = new RejectingLoader();
  const typeMaker = new TypeMaker(loader);
  const cases = [
    ["B", PrimitiveType.TYPE_BYTE],
    ["C", PrimitiveType.TYPE_CHAR],
    ["D", PrimitiveType.TYPE_DOUBLE],
    ["F", PrimitiveType.TYPE_FLOAT],
    ["I", PrimitiveType.TYPE_INT],
    ["J", PrimitiveType.TYPE_LONG],
    ["S", PrimitiveType.TYPE_SHORT],
    ["V", PrimitiveType.TYPE_VOID],
    ["Z", PrimitiveType.TYPE_BOOLEAN],
  ] as const;

  for (const [signature, expected] of cases) {
    assert.equal(typeMaker.makeFromSignature(signature), expected);
    assert.equal(typeMaker.makeFromSignature(signature), expected);
  }

  assert.equal(loader.calls, 0);
});
