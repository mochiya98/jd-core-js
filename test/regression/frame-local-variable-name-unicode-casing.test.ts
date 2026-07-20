import assert from "node:assert/strict";
import test from "node:test";

import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { Frame } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/Frame.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";

test("Frame.createNames uses Java char casing when ECMAScript expands", () => {
  const frame = new Frame(null, null);
  const dottedCapitalI = new GenericLocalVariable(
    0,
    0,
    new GenericType("İtem"),
  );
  const sharpSArray = new GenericLocalVariable(
    1,
    0,
    new GenericType("ßeta", 1),
  );

  frame.addLocalVariable(dottedCapitalI);
  frame.addLocalVariable(sharpSArray);
  frame.createNames(new Set());

  assert.equal(dottedCapitalI.getName(), "item");
  assert.equal(sharpSArray.getName(), "arrayOfßeta");
});
