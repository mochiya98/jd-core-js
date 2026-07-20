import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeModule } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeModule.ts";
import { AttributeModuleMainClass } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeModuleMainClass.ts";
import { AttributeModulePackages } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeModulePackages.ts";
import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { ClassFileDeserializer } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileDeserializer.ts";
import { ClassFileReader } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileReader.ts";

class InspectableClassFileDeserializer extends ClassFileDeserializer {
  public readAttributes(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): Map<string | null, Attribute | null> | null {
    return this.loadAttributes(reader, constants);
  }
}

function u2(value: number): number[] {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function i4(value: number): number[] {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}

function entry(nameIndex: number, length: number, payload: number[]): number[] {
  return [...u2(nameIndex), ...i4(length), ...payload];
}

function attributeBytes(entries: number[][], trailing = 0x7f): Uint8Array {
  return Uint8Array.from([...u2(entries.length), ...entries.flat(), trailing]);
}

function constants(): Array<Constant | null> {
  return [
    null,
    new ConstantUtf8("Module"),
    new ConstantUtf8("ModulePackages"),
    new ConstantUtf8("ModuleMainClass"),
    new ConstantClass(5),
    new ConstantUtf8("sample.module"),
    new ConstantUtf8("9"),
    new ConstantClass(8),
    new ConstantUtf8("java.base"),
    new ConstantUtf8("17"),
    new ConstantClass(11),
    new ConstantUtf8("sample/api"),
    new ConstantClass(13),
    new ConstantUtf8("consumer.one"),
    new ConstantClass(15),
    new ConstantUtf8("consumer.two"),
    new ConstantClass(17),
    new ConstantUtf8("sample/internal"),
    new ConstantClass(19),
    new ConstantUtf8("sample/Service"),
    new ConstantClass(21),
    new ConstantUtf8("sample/OtherService"),
    new ConstantClass(23),
    new ConstantUtf8("sample/ServiceImpl"),
    new ConstantClass(25),
    new ConstantUtf8("sample/OtherImpl"),
    new ConstantClass(27),
    new ConstantUtf8("sample/extra"),
    new ConstantClass(29),
    new ConstantUtf8("sample/Main"),
    new ConstantUtf8("not-a-class"),
  ];
}

function fullModulePayload(): number[] {
  return [
    ...u2(4),
    ...u2(0x8001),
    ...u2(6),
    ...u2(2),
    ...u2(7),
    ...u2(0x20),
    ...u2(9),
    ...u2(12),
    ...u2(0xffff),
    ...u2(0),
    ...u2(1),
    ...u2(10),
    ...u2(0x1000),
    ...u2(2),
    ...u2(12),
    ...u2(14),
    ...u2(2),
    ...u2(16),
    ...u2(0),
    ...u2(0),
    ...u2(10),
    ...u2(0x8000),
    ...u2(1),
    ...u2(14),
    ...u2(2),
    ...u2(18),
    ...u2(20),
    ...u2(1),
    ...u2(18),
    ...u2(2),
    ...u2(22),
    ...u2(24),
  ];
}

const deserializer = new InspectableClassFileDeserializer();
const constantValues = constants();
const pool = new ConstantPool(constantValues);

test("loadAttributes parses ordered Module tables and ignores the declared length", () => {
  const reader = new ClassFileReader(
    attributeBytes([entry(1, 0, fullModulePayload())]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);
  const attribute = attributes.get("Module");
  assert.ok(attribute instanceof AttributeModule);
  assert.equal(attribute.getName(), "sample.module");
  assert.equal(attribute.getFlags(), 0x8001);
  assert.equal(attribute.getVersion(), "9");
  assert.deepEqual(
    attribute.getRequires()?.map((moduleInfo) => ({
      name: moduleInfo?.getName(),
      flags: moduleInfo?.getFlags(),
      version: moduleInfo?.getVersion(),
    })),
    [
      { name: "java.base", flags: 0x20, version: "17" },
      { name: "consumer.one", flags: 0xffff, version: null },
    ],
  );
  assert.deepEqual(
    attribute.getExports()?.map((packageInfo) => ({
      name: packageInfo?.getInternalName(),
      flags: packageInfo?.getFlags(),
      targets: packageInfo?.getModuleInfoNames(),
    })),
    [
      {
        name: "sample/api",
        flags: 0x1000,
        targets: ["consumer.one", "consumer.two"],
      },
    ],
  );
  assert.deepEqual(
    attribute.getOpens()?.map((packageInfo) => ({
      name: packageInfo?.getInternalName(),
      flags: packageInfo?.getFlags(),
      targets: packageInfo?.getModuleInfoNames(),
    })),
    [
      { name: "sample/internal", flags: 0, targets: null },
      { name: "sample/api", flags: 0x8000, targets: ["consumer.two"] },
    ],
  );
  assert.deepEqual(attribute.getUses(), [
    "sample/Service",
    "sample/OtherService",
  ]);
  assert.deepEqual(
    attribute.getProvides()?.map((serviceInfo) => ({
      service: serviceInfo?.getInterfaceTypeName(),
      implementations: serviceInfo?.getImplementationTypeNames(),
    })),
    [
      {
        service: "sample/Service",
        implementations: ["sample/ServiceImpl", "sample/OtherImpl"],
      },
    ],
  );
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadAttributes retains null Module tables for zero counts", () => {
  const payload = [
    ...u2(4),
    ...u2(0x8001),
    ...u2(6),
    ...u2(0),
    ...u2(0),
    ...u2(0),
    ...u2(0),
    ...u2(0),
  ];
  const reader = new ClassFileReader(
    attributeBytes([entry(1, payload.length, payload)]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);
  const attribute = attributes.get("Module");
  assert.ok(attribute instanceof AttributeModule);
  assert.equal(attribute.getRequires(), null);
  assert.equal(attribute.getExports(), null);
  assert.equal(attribute.getOpens(), null);
  assert.equal(attribute.getUses(), null);
  assert.equal(attribute.getProvides(), null);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadAttributes parses ModulePackages and preserves raw ModuleMainClass identity", () => {
  const mainClass = constantValues[28];
  assert.ok(mainClass instanceof ConstantClass);
  const reader = new ClassFileReader(
    attributeBytes([
      entry(2, 0, [...u2(2), ...u2(10), ...u2(26)]),
      entry(3, 0, u2(28)),
    ]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);
  const packages = attributes.get("ModulePackages");
  const main = attributes.get("ModuleMainClass");
  assert.ok(packages instanceof AttributeModulePackages);
  assert.ok(main instanceof AttributeModuleMainClass);
  assert.deepEqual(packages.getPackageNames(), ["sample/api", "sample/extra"]);
  assert.strictEqual(main.getMainClass(), mainClass);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadAttributes retains a ModulePackages wrapper with a null zero-count payload", () => {
  const reader = new ClassFileReader(
    attributeBytes([entry(2, 0, u2(0))]),
  );

  const attributes = deserializer.readAttributes(reader, pool);
  assert.ok(attributes !== null);
  const packages = attributes.get("ModulePackages");
  assert.ok(packages instanceof AttributeModulePackages);
  assert.equal(packages.getPackageNames(), null);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("loadAttributes performs the unguarded top-level module-version lookup", () => {
  const reader = new ClassFileReader(
    attributeBytes([
      entry(1, 0, [...u2(4), ...u2(0), ...u2(0), ...u2(0x1234)]),
    ]),
  );

  assert.throws(
    () => deserializer.readAttributes(reader, pool),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(error.name, "NullPointerException");
      return true;
    },
  );
  assert.equal(reader.readUnsignedShort(), 0x1234);
});

test("loadAttributes reproduces the ModuleMainClass ConstantClass checkcast", () => {
  const reader = new ClassFileReader(
    attributeBytes([entry(3, 2, u2(30))]),
  );

  assert.throws(
    () => deserializer.readAttributes(reader, pool),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(error.name, "ClassCastException");
      return true;
    },
  );
  assert.equal(reader.readUnsignedByte(), 0x7f);
});
