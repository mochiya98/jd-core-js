import assert from "node:assert/strict";
import test from "node:test";

import type { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { AttributeSourceFile } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeSourceFile.ts";
import { AttributeSynthetic } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeSynthetic.ts";
import { ClassFileDeserializer } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileDeserializer.ts";
import { ClassFileReader } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileReader.ts";

class InspectableClassFileDeserializer extends ClassFileDeserializer {
  public readClassFile(reader: ClassFileReader): ClassFile {
    return this.loadClassFileFromReader(reader);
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

function utf8Constant(value: string): number[] {
  const bytes = Array.from(new TextEncoder().encode(value));
  return [1, ...u2(bytes.length), ...bytes];
}

function classConstant(nameIndex: number): number[] {
  return [7, ...u2(nameIndex)];
}

function constantPoolBytes(): number[] {
  return [
    ...u2(14),
    ...utf8Constant("pkg/Main"),
    ...classConstant(1),
    ...utf8Constant("java/lang/Object"),
    ...classConstant(3),
    ...utf8Constant("pkg/Face"),
    ...classConstant(5),
    ...utf8Constant("field"),
    ...utf8Constant("I"),
    ...utf8Constant("method"),
    ...utf8Constant("()V"),
    ...utf8Constant("Synthetic"),
    ...utf8Constant("SourceFile"),
    ...utf8Constant("Main.java"),
  ];
}

interface ClassBytesOptions {
  magic?: number;
  thisClassIndex?: number;
  superClassIndex?: number;
  body?: number[];
  trailing?: number;
}

function classBytes(options: ClassBytesOptions = {}): Uint8Array {
  const body = options.body ?? [
    ...u2(1),
    ...u2(6),
    ...u2(1),
    ...u2(0x0001),
    ...u2(7),
    ...u2(8),
    ...u2(0),
    ...u2(1),
    ...u2(0x0009),
    ...u2(9),
    ...u2(10),
    ...u2(1),
    ...u2(11),
    ...i4(0),
    ...u2(1),
    ...u2(12),
    ...i4(2),
    ...u2(13),
  ];

  return Uint8Array.from([
    ...i4(options.magic ?? 0xcafebabe),
    ...u2(0x1234),
    ...u2(0x5678),
    ...constantPoolBytes(),
    ...u2(0xa1b2),
    ...u2(options.thisClassIndex ?? 2),
    ...u2(options.superClassIndex ?? 4),
    ...body,
    options.trailing ?? 0x7f,
  ]);
}

function captureError(operation: () => unknown): Error {
  try {
    operation();
    assert.fail("Expected operation to throw");
  } catch (error: unknown) {
    assert.ok(error instanceof Error);
    return error;
  }
}

const deserializer = new InspectableClassFileDeserializer();

test("reader-level class parsing composes the complete class body and leaves trailing data unread", () => {
  assert.equal(ClassFileReader.JAVA_MAGIC_NUMBER, -889275714);

  const reader = new ClassFileReader(classBytes());
  const classFile = deserializer.readClassFile(reader);

  assert.equal(classFile.getMinorVersion(), 0x1234);
  assert.equal(classFile.getMajorVersion(), 0x5678);
  assert.equal(classFile.getAccessFlags(), 0xa1b2);
  assert.equal(classFile.getInternalTypeName(), "pkg/Main");
  assert.equal(classFile.getSuperTypeName(), "java/lang/Object");
  assert.deepEqual(classFile.getInterfaceTypeNames(), ["pkg/Face"]);

  const fields = classFile.getFields();
  assert.ok(fields !== null);
  assert.deepEqual(
    fields.map((field) => [
      field?.getAccessFlags(),
      field?.getName(),
      field?.getDescriptor(),
    ]),
    [[0x0001, "field", "I"]],
  );

  const methods = classFile.getMethods();
  assert.ok(methods !== null);
  assert.deepEqual(
    methods.map((method) => [
      method?.getAccessFlags(),
      method?.getName(),
      method?.getDescriptor(),
    ]),
    [[0x0009, "method", "()V"]],
  );
  assert.ok(methods[0]?.getAttribute("Synthetic") instanceof AttributeSynthetic);

  const sourceFile = classFile.getAttribute<AttributeSourceFile>("SourceFile");
  assert.ok(sourceFile instanceof AttributeSourceFile);
  assert.equal(sourceFile.getSourceFile(), "Main.java");
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("reader-level class parsing accepts a zero super-class index without a constant lookup", () => {
  const reader = new ClassFileReader(classBytes({ superClassIndex: 0 }));
  const classFile = deserializer.readClassFile(reader);

  assert.equal(classFile.getSuperTypeName(), null);
  assert.equal(reader.readUnsignedByte(), 0x7f);
});

test("reader-level class parsing preserves magic and class-index failure timing", () => {
  const invalidMagicReader = new ClassFileReader(
    Uint8Array.from([...i4(0x01020304), 0x7f]),
  );
  const invalidMagic = captureError(() =>
    deserializer.readClassFile(invalidMagicReader),
  );

  assert.equal(invalidMagic.name, "ClassFileFormatException");
  assert.equal(invalidMagic.message, "Invalid CLASS file");
  assert.equal(invalidMagicReader.readUnsignedByte(), 0x7f);

  for (const options of [
    { thisClassIndex: 1, superClassIndex: 4 },
    { thisClassIndex: 2, superClassIndex: 1 },
  ]) {
    const reader = new ClassFileReader(classBytes({ ...options, body: [] }));
    const error = captureError(() => deserializer.readClassFile(reader));

    assert.equal(error.name, "ClassCastException");
    assert.equal(reader.readUnsignedByte(), 0x7f);
  }
});
