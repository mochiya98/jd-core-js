import assert from "node:assert/strict";
import test from "node:test";

import type { ElementValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValue.ts";
import { ElementValueClassInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueClassInfo.ts";
import { ElementValueEnumConstValue } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueEnumConstValue.ts";
import { ElementValuePrimitiveType } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValuePrimitiveType.ts";
import type { ElementValueVisitor } from "../../src/org/jd/core/v1/model/classfile/attribute/ElementValueVisitor.ts";
import { ConstantInteger } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantInteger.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import type { ConstantValue } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantValue.ts";

class TestElementValuePrimitiveType extends ElementValuePrimitiveType {
  public getProtectedType(): number {
    return this.type;
  }

  public getProtectedConstValue(): ConstantValue | null {
    return this.constValue;
  }

  public replace(type: number, constValue: ConstantValue | null): void {
    this.type = type;
    this.constValue = constValue;
  }
}

class TestElementValueEnumConstValue extends ElementValueEnumConstValue {
  public getProtectedDescriptor(): string | null {
    return this.descriptor;
  }

  public getProtectedConstName(): string | null {
    return this.constName;
  }

  public replace(descriptor: string | null, constName: string | null): void {
    this.descriptor = descriptor;
    this.constName = constName;
  }
}

class TestElementValueClassInfo extends ElementValueClassInfo {
  public getProtectedClassInfo(): string | null {
    return this.classInfo;
  }

  public replace(classInfo: string | null): void {
    this.classInfo = classInfo;
  }
}

class RecordingVisitor implements ElementValueVisitor {
  public readonly events: Array<{ kind: string; value: ElementValue }> = [];

  public visitElementValuePrimitiveType(elementValue: ElementValue): void {
    this.events.push({ kind: "primitive", value: elementValue });
  }

  public visitElementValueClassInfo(elementValue: ElementValue): void {
    this.events.push({ kind: "class-info", value: elementValue });
  }

  public visitElementValueAnnotationValue(elementValue: ElementValue): void {
    this.events.push({ kind: "annotation", value: elementValue });
  }

  public visitElementValueEnumConstValue(elementValue: ElementValue): void {
    this.events.push({ kind: "enum", value: elementValue });
  }

  public visitElementValueArrayValue(elementValue: ElementValue): void {
    this.events.push({ kind: "array", value: elementValue });
  }
}

test("scalar element values preserve payloads, int width, and exact visitor dispatch", () => {
  const integer = new ConstantInteger(7);
  const replacement = new ConstantUtf8("replacement");
  const primitive = new TestElementValuePrimitiveType("s".charCodeAt(0), integer);
  const widePrimitive = new ElementValuePrimitiveType(0x1_0000_0042, integer);
  const nullPrimitive = new ElementValuePrimitiveType("I".charCodeAt(0), null);

  assert.equal(primitive.getType(), 115);
  assert.equal(primitive.getProtectedType(), 115);
  assert.equal(widePrimitive.getType(), 66);
  assert.equal(primitive.getConstValue(), integer);
  assert.equal(primitive.getConstValue<ConstantInteger>(), integer);
  assert.equal(primitive.getProtectedConstValue(), integer);
  assert.equal(nullPrimitive.getConstValue(), null);

  primitive.replace("C".charCodeAt(0), replacement);
  assert.equal(primitive.getType(), 67);
  assert.equal(primitive.getConstValue<ConstantUtf8>(), replacement);

  const enumValue = new TestElementValueEnumConstValue(
    "Lexample/Level;",
    "HIGH",
  );
  const nullEnumValue = new ElementValueEnumConstValue(null, null);

  assert.equal(enumValue.getDescriptor(), "Lexample/Level;");
  assert.equal(enumValue.getConstName(), "HIGH");
  assert.equal(enumValue.getProtectedDescriptor(), "Lexample/Level;");
  assert.equal(enumValue.getProtectedConstName(), "HIGH");
  assert.equal(nullEnumValue.getDescriptor(), null);
  assert.equal(nullEnumValue.getConstName(), null);

  enumValue.replace("Lexample/Other;", "LOW");
  assert.equal(enumValue.getDescriptor(), "Lexample/Other;");
  assert.equal(enumValue.getConstName(), "LOW");

  const classInfo = new TestElementValueClassInfo("Ljava/lang/String;");
  const nullClassInfo = new ElementValueClassInfo(null);

  assert.equal(classInfo.getClassInfo(), "Ljava/lang/String;");
  assert.equal(classInfo.getProtectedClassInfo(), "Ljava/lang/String;");
  assert.equal(nullClassInfo.getClassInfo(), null);

  classInfo.replace("I");
  assert.equal(classInfo.getClassInfo(), "I");

  const visitor = new RecordingVisitor();
  primitive.accept(visitor);
  enumValue.accept(visitor);
  classInfo.accept(visitor);

  assert.deepEqual(
    visitor.events.map(({ kind }) => kind),
    ["primitive", "enum", "class-info"],
  );
  assert.equal(visitor.events[0]?.value, primitive);
  assert.equal(visitor.events[1]?.value, enumValue);
  assert.equal(visitor.events[2]?.value, classInfo);
});
