import assert from "node:assert/strict";
import test from "node:test";

import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeConstantValue } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeConstantValue.ts";
import { AttributeSignature } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeSignature.ts";
import { AttributeSourceFile } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeSourceFile.ts";
import { ConstantInteger } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantInteger.ts";
import type { ConstantValue } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantValue.ts";

class TestAttributeSignature extends AttributeSignature {
  public getProtectedSignature(): string | null {
    return this.signature;
  }
}

class TestAttributeSourceFile extends AttributeSourceFile {
  public getProtectedSourceFile(): string | null {
    return this.sourceFile;
  }
}

class TestAttributeConstantValue extends AttributeConstantValue {
  public getProtectedConstantValue(): ConstantValue | null {
    return this.constantValue;
  }
}

function acceptAttribute(attribute: Attribute): Attribute {
  return attribute;
}

test("scalar payload attributes preserve Java payloads and text", () => {
  const signature = new TestAttributeSignature("Ljava/lang/String;");
  const nullSignature = new AttributeSignature(null);
  const sourceFile = new TestAttributeSourceFile("Example.java");
  const nullSourceFile = new AttributeSourceFile(null);
  const constant = new ConstantInteger(7);
  const constantValue = new TestAttributeConstantValue(constant);
  const nullConstantValue = new AttributeConstantValue(null);

  assert.equal(acceptAttribute(signature), signature);
  assert.equal(acceptAttribute(sourceFile), sourceFile);
  assert.equal(acceptAttribute(constantValue), constantValue);

  assert.equal(signature.getSignature(), "Ljava/lang/String;");
  assert.equal(signature.getProtectedSignature(), "Ljava/lang/String;");
  assert.equal(signature.toString(), "AttributeSignature{signature=Ljava/lang/String;}");
  assert.equal(nullSignature.getSignature(), null);
  assert.equal(nullSignature.toString(), "AttributeSignature{signature=null}");

  assert.equal(sourceFile.getSourceFile(), "Example.java");
  assert.equal(sourceFile.getProtectedSourceFile(), "Example.java");
  assert.equal(nullSourceFile.getSourceFile(), null);

  assert.equal(constantValue.getConstantValue(), constant);
  assert.equal(constantValue.getProtectedConstantValue(), constant);
  assert.equal(nullConstantValue.getConstantValue(), null);
});
