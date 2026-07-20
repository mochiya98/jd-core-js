import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeModule } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeModule.ts";
import { ConvertClassFileProcessor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/processor/ConvertClassFileProcessor.ts";

class ExposedProcessor extends ConvertClassFileProcessor {
  public convertModule(classFile: ClassFile) {
    return this.convertModuleDeclaration(classFile);
  }
}

test("ConvertClassFileProcessor preserves DefaultList array-constructor normalization for null module uses", () => {
  const attributes = new Map<string | null, Attribute | null>([
    [
      "Module",
      new AttributeModule("example.module", 0, null, null, null, null, null, null),
    ],
  ]);
  const classFile = new ClassFile(
    53,
    0,
    Constants.ACC_MODULE,
    "module-info",
    null,
    null,
    null,
    null,
    attributes,
  );

  const declaration = new ExposedProcessor().convertModule(classFile);

  assert.equal(declaration.getUses()?.size(), 0);
});
