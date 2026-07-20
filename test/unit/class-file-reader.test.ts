import assert from "node:assert/strict";
import test from "node:test";

import { ClassFileReader } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileReader.ts";

class ExposedClassFileReader extends ClassFileReader {
  public offsetValue(): number {
    return this.offset;
  }

  public sharesDataWith(data: Uint8Array): boolean {
    return this.data === data;
  }
}

function assertJavaArrayBoundsError(
  action: () => unknown,
  expectedIndex: number,
  expectedLength: number,
): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, "ArrayIndexOutOfBoundsException");
    assert.equal(
      error.message,
      `Index ${expectedIndex} out of bounds for length ${expectedLength}`,
    );
    return true;
  });
}

test("ClassFileReader retains the supplied byte array and starts at offset zero", () => {
  const data = new Uint8Array([0]);
  const reader = new ExposedClassFileReader(data);

  assert.equal(reader.offsetValue(), 0);
  assert.equal(reader.sharesDataWith(data), true);

  data[0] = 0xff;
  assert.equal(reader.readByte(), -1);
  assert.equal(reader.offsetValue(), 1);
});

test("ClassFileReader readByte returns signed Java byte values in order", () => {
  const reader = new ExposedClassFileReader(
    new Uint8Array([0x00, 0x7f, 0x80, 0xff]),
  );

  assert.equal(reader.readByte(), 0);
  assert.equal(reader.readByte(), 127);
  assert.equal(reader.readByte(), -128);
  assert.equal(reader.readByte(), -1);
  assert.equal(reader.offsetValue(), 4);
});

test("ClassFileReader readUnsignedByte returns zero-extended values in order", () => {
  const reader = new ExposedClassFileReader(
    new Uint8Array([0x00, 0x7f, 0x80, 0xff]),
  );

  assert.equal(reader.readUnsignedByte(), 0);
  assert.equal(reader.readUnsignedByte(), 127);
  assert.equal(reader.readUnsignedByte(), 128);
  assert.equal(reader.readUnsignedByte(), 255);
  assert.equal(reader.offsetValue(), 4);
});

test("ClassFileReader skip changes only the cursor and defers bounds failures", () => {
  const reader = new ExposedClassFileReader(new Uint8Array([10, 20, 30, 40]));

  reader.skip(2);
  assert.equal(reader.readUnsignedByte(), 30);
  reader.skip(-2);
  assert.equal(reader.readUnsignedByte(), 20);
  assert.equal(reader.offsetValue(), 2);

  const exactEnd = new ExposedClassFileReader(new Uint8Array([1, 2]));
  exactEnd.skip(2);
  assertJavaArrayBoundsError(() => exactEnd.readByte(), 2, 2);
  assert.equal(exactEnd.offsetValue(), 3);

  const beyondEnd = new ExposedClassFileReader(new Uint8Array([1, 2]));
  beyondEnd.skip(4);
  assertJavaArrayBoundsError(() => beyondEnd.readUnsignedByte(), 4, 2);
  assert.equal(beyondEnd.offsetValue(), 5);

  const beforeStart = new ExposedClassFileReader(new Uint8Array([1, 2]));
  beforeStart.skip(-1);
  assertJavaArrayBoundsError(() => beforeStart.readByte(), -1, 2);
  assert.equal(beforeStart.offsetValue(), 0);
});

test("ClassFileReader readUnsignedShort uses big-endian order and advances twice", () => {
  const reader = new ExposedClassFileReader(
    new Uint8Array([0x00, 0x01, 0x12, 0x34, 0xff, 0xff]),
  );

  assert.equal(reader.readUnsignedShort(), 1);
  assert.equal(reader.readUnsignedShort(), 0x1234);
  assert.equal(reader.readUnsignedShort(), 0xffff);
  assert.equal(reader.offsetValue(), 6);
});

test("ClassFileReader readInt preserves Java signed 32-bit bit patterns", () => {
  const reader = new ExposedClassFileReader(
    new Uint8Array([
      0x00, 0x00, 0x00, 0x00,
      0x7f, 0xff, 0xff, 0xff,
      0x80, 0x00, 0x00, 0x00,
      0xff, 0xff, 0xff, 0xff,
      0xca, 0xfe, 0xba, 0xbe,
    ]),
  );

  assert.equal(reader.readInt(), 0);
  assert.equal(reader.readInt(), 2_147_483_647);
  assert.equal(reader.readInt(), -2_147_483_648);
  assert.equal(reader.readInt(), -1);
  assert.equal(reader.readInt(), -889_275_714);
  assert.equal(reader.offsetValue(), 20);
});

test("ClassFileReader multi-byte reads fail at the first missing byte after advancing", () => {
  for (const length of [0, 1]) {
    const reader = new ExposedClassFileReader(new Uint8Array(length));
    assertJavaArrayBoundsError(() => reader.readUnsignedShort(), length, length);
    assert.equal(reader.offsetValue(), length + 1);
  }

  for (const length of [0, 1, 2, 3]) {
    const reader = new ExposedClassFileReader(new Uint8Array(length));
    assertJavaArrayBoundsError(() => reader.readInt(), length, length);
    assert.equal(reader.offsetValue(), length + 1);
  }
});

test("ClassFileReader readFully copies into the supplied target and advances", () => {
  const reader = new ExposedClassFileReader(
    new Uint8Array([0x10, 0x20, 0x30, 0x40]),
  );
  const target = new Uint8Array(2);

  reader.skip(1);
  reader.readFully(target);

  assert.deepEqual([...target], [0x20, 0x30]);
  assert.equal(reader.offsetValue(), 3);
});

function assertJavaArraycopyBoundsError(
  action: () => unknown,
  expectedMessage: string,
): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, "ArrayIndexOutOfBoundsException");
    assert.equal(error.message, expectedMessage);
    return true;
  });
}

test("ClassFileReader readFully preserves exact, zero-length, and target-identity behavior", () => {
  const exactEnd = new ExposedClassFileReader(
    new Uint8Array([0x10, 0x20, 0x30, 0x40]),
  );
  const exactTarget = new Uint8Array([0xff, 0xff]);
  exactEnd.skip(2);
  exactEnd.readFully(exactTarget);
  assert.deepEqual([...exactTarget], [0x30, 0x40]);
  assert.equal(exactEnd.offsetValue(), 4);

  const zeroAtStart = new ExposedClassFileReader(new Uint8Array([1, 2]));
  const emptyTarget = new Uint8Array(0);
  zeroAtStart.readFully(emptyTarget);
  assert.equal(zeroAtStart.offsetValue(), 0);
  assert.equal(emptyTarget.length, 0);

  const zeroAtEnd = new ExposedClassFileReader(new Uint8Array([1, 2]));
  zeroAtEnd.skip(2);
  zeroAtEnd.readFully(new Uint8Array(0));
  assert.equal(zeroAtEnd.offsetValue(), 2);

  const sameData = new Uint8Array([1, 2, 3]);
  const sameReader = new ExposedClassFileReader(sameData);
  sameReader.readFully(sameData);
  assert.equal(sameReader.sharesDataWith(sameData), true);
  assert.deepEqual([...sameData], [1, 2, 3]);
  assert.equal(sameReader.offsetValue(), 3);
});

test("ClassFileReader readFully copies overlapping typed-array views safely", () => {
  const buffer = new ArrayBuffer(5);
  const source = new Uint8Array(buffer);
  source.set([1, 2, 3, 4, 5]);
  const target = new Uint8Array(buffer, 1, 3);
  const reader = new ExposedClassFileReader(source);

  reader.readFully(target);

  assert.deepEqual([...source], [1, 1, 2, 3, 5]);
  assert.deepEqual([...target], [1, 2, 3]);
  assert.equal(reader.offsetValue(), 3);
});

test("ClassFileReader readFully validates before mutation and does not advance on failure", () => {
  const insufficient = new ExposedClassFileReader(new Uint8Array([1, 2, 3]));
  const target = new Uint8Array([9, 9]);
  insufficient.skip(2);

  assertJavaArraycopyBoundsError(
    () => insufficient.readFully(target),
    "arraycopy: last source index 4 out of bounds for byte[3]",
  );
  assert.deepEqual([...target], [9, 9]);
  assert.equal(insufficient.offsetValue(), 2);

  const beyondEnd = new ExposedClassFileReader(new Uint8Array([1, 2]));
  beyondEnd.skip(3);
  assertJavaArraycopyBoundsError(
    () => beyondEnd.readFully(new Uint8Array(0)),
    "arraycopy: last source index 3 out of bounds for byte[2]",
  );
  assert.equal(beyondEnd.offsetValue(), 3);

  const beforeStart = new ExposedClassFileReader(new Uint8Array([1, 2]));
  beforeStart.skip(-1);
  assertJavaArraycopyBoundsError(
    () => beforeStart.readFully(new Uint8Array(0)),
    "arraycopy: source index -1 out of bounds for byte[2]",
  );
  assert.equal(beforeStart.offsetValue(), -1);
});

test("ClassFileReader readFloat reinterprets big-endian IEEE-754 bit patterns", () => {
  const reader = new ExposedClassFileReader(
    new Uint8Array([
      0x3f, 0xc0, 0x00, 0x00,
      0xc0, 0x10, 0x00, 0x00,
      0x7f, 0x80, 0x00, 0x00,
      0xff, 0x80, 0x00, 0x00,
      0x7f, 0x80, 0x00, 0x01,
      0xff, 0xc0, 0x12, 0x34,
      0x80, 0x00, 0x00, 0x00,
    ]),
  );

  assert.equal(reader.readFloat(), 1.5);
  assert.equal(reader.readFloat(), -2.25);
  assert.equal(reader.readFloat(), Number.POSITIVE_INFINITY);
  assert.equal(reader.readFloat(), Number.NEGATIVE_INFINITY);
  assert.equal(Number.isNaN(reader.readFloat()), true);
  assert.equal(Number.isNaN(reader.readFloat()), true);
  assert.equal(Object.is(reader.readFloat(), -0), true);
  assert.equal(reader.offsetValue(), 28);
});

test("ClassFileReader readFloat preserves readInt truncation timing", () => {
  for (const length of [0, 1, 2, 3]) {
    const reader = new ExposedClassFileReader(new Uint8Array(length));
    assertJavaArrayBoundsError(() => reader.readFloat(), length, length);
    assert.equal(reader.offsetValue(), length + 1);
  }
});

test("ClassFileReader readLong preserves exact signed 64-bit bit patterns", () => {
  const reader = new ExposedClassFileReader(
    new Uint8Array([
      0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x7f, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
      0x80, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
      0x01, 0x23, 0x45, 0x67, 0x89, 0xab, 0xcd, 0xef,
    ]),
  );

  assert.equal(reader.readLong(), 0n);
  assert.equal(reader.readLong(), 9_223_372_036_854_775_807n);
  assert.equal(reader.readLong(), -9_223_372_036_854_775_808n);
  assert.equal(reader.readLong(), -1n);
  assert.equal(reader.readLong(), 81_985_529_216_486_895n);
  assert.equal(reader.offsetValue(), 40);
});

test("ClassFileReader readDouble reinterprets big-endian IEEE-754 bit patterns", () => {
  const reader = new ExposedClassFileReader(
    new Uint8Array([
      0x3f, 0xf8, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0xc0, 0x02, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x7f, 0xef, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff,
      0x7f, 0xf0, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0xff, 0xf0, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
      0x7f, 0xf0, 0x00, 0x00, 0x00, 0x00, 0x00, 0x01,
      0xff, 0xf8, 0x00, 0x00, 0x00, 0x00, 0x12, 0x34,
      0x80, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00,
    ]),
  );

  assert.equal(reader.readDouble(), 1.5);
  assert.equal(reader.readDouble(), -2.25);
  assert.equal(reader.readDouble(), Number.MAX_VALUE);
  assert.equal(reader.readDouble(), Number.POSITIVE_INFINITY);
  assert.equal(reader.readDouble(), Number.NEGATIVE_INFINITY);
  assert.equal(Number.isNaN(reader.readDouble()), true);
  assert.equal(Number.isNaN(reader.readDouble()), true);
  assert.equal(Object.is(reader.readDouble(), -0), true);
  assert.equal(reader.offsetValue(), 64);
});

test("ClassFileReader 64-bit reads fail at the first missing byte after advancing", () => {
  for (const length of [0, 1, 2, 3, 4, 5, 6, 7]) {
    const longReader = new ExposedClassFileReader(new Uint8Array(length));
    assertJavaArrayBoundsError(() => longReader.readLong(), length, length);
    assert.equal(longReader.offsetValue(), length + 1);

    const doubleReader = new ExposedClassFileReader(new Uint8Array(length));
    assertJavaArrayBoundsError(() => doubleReader.readDouble(), length, length);
    assert.equal(doubleReader.offsetValue(), length + 1);
  }
});

function assertUtfDataFormatError(
  action: () => unknown,
  expectedMessage: string,
): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, "UTFDataFormatException");
    assert.equal(error.message, expectedMessage);
    return true;
  });
}

test("ClassFileReader readUTF8 decodes modified UTF-8 as UTF-16 code units", () => {
  const empty = new ExposedClassFileReader(new Uint8Array([0x00, 0x00, 0x55]));
  assert.equal(empty.readUTF8(), "");
  assert.equal(empty.offsetValue(), 2);
  assert.equal(empty.readUnsignedByte(), 0x55);

  const rawAndEncodedNul = new ExposedClassFileReader(
    new Uint8Array([0x00, 0x05, 0x00, 0x41, 0xc0, 0x80, 0x7f]),
  );
  assert.equal(rawAndEncodedNul.readUTF8(), "\u0000A\u0000\u007f");
  assert.equal(rawAndEncodedNul.offsetValue(), 7);

  const standardAndOverlong = new ExposedClassFileReader(
    new Uint8Array([
      0x00, 0x0a,
      0xc2, 0xa2,
      0xe2, 0x82, 0xac,
      0xc1, 0xbf,
      0xe0, 0x81, 0x81,
    ]),
  );
  assert.equal(standardAndOverlong.readUTF8(), "¢€\u007fA");
  assert.equal(standardAndOverlong.offsetValue(), 12);

  const surrogateCodeUnits = new ExposedClassFileReader(
    new Uint8Array([
      0x00, 0x09,
      0xed, 0xa0, 0xbd,
      0xed, 0xb8, 0x80,
      0xed, 0xa0, 0x80,
    ]),
  );
  const value = surrogateCodeUnits.readUTF8();
  assert.equal(value.length, 3);
  assert.deepEqual(
    [value.charCodeAt(0), value.charCodeAt(1), value.charCodeAt(2)],
    [0xd83d, 0xde00, 0xd800],
  );
  assert.equal(surrogateCodeUnits.offsetValue(), 11);
});

test("ClassFileReader readUTF8 reports partial characters without consuming continuation bytes", () => {
  const twoByte = new ExposedClassFileReader(
    new Uint8Array([0x00, 0x01, 0xc2, 0x55]),
  );
  assertUtfDataFormatError(
    () => twoByte.readUTF8(),
    "malformed input: partial character at end",
  );
  assert.equal(twoByte.offsetValue(), 3);
  assert.equal(twoByte.readUnsignedByte(), 0x55);

  const threeByte = new ExposedClassFileReader(
    new Uint8Array([0x00, 0x02, 0xe1, 0x80, 0x55]),
  );
  assertUtfDataFormatError(
    () => threeByte.readUTF8(),
    "malformed input: partial character at end",
  );
  assert.equal(threeByte.offsetValue(), 3);
  assert.equal(threeByte.readUnsignedByte(), 0x80);
});

test("ClassFileReader readUTF8 preserves malformed-sequence messages and cursor timing", () => {
  const cases = [
    {
      data: [0x00, 0x02, 0xc2, 0x41, 0x55],
      message: "malformed input around byte 4",
      offset: 4,
      next: 0x55,
    },
    {
      data: [0x00, 0x03, 0xe1, 0x41, 0x80, 0x55],
      message: "malformed input around byte 4",
      offset: 5,
      next: 0x55,
    },
    {
      data: [0x00, 0x03, 0xe1, 0x80, 0x41, 0x55],
      message: "malformed input around byte 4",
      offset: 5,
      next: 0x55,
    },
    {
      data: [0x00, 0x01, 0x80, 0x55],
      message: "malformed input around byte 3",
      offset: 3,
      next: 0x55,
    },
    {
      data: [0x00, 0x01, 0xf0, 0x55],
      message: "malformed input around byte 3",
      offset: 3,
      next: 0x55,
    },
  ] as const;

  for (const current of cases) {
    const reader = new ExposedClassFileReader(new Uint8Array(current.data));
    assertUtfDataFormatError(() => reader.readUTF8(), current.message);
    assert.equal(reader.offsetValue(), current.offset);
    assert.equal(reader.readUnsignedByte(), current.next);
  }
});

test("ClassFileReader readUTF8 preserves physical byte-array truncation", () => {
  const noContent = new ExposedClassFileReader(new Uint8Array([0x00, 0x01]));
  assertJavaArrayBoundsError(() => noContent.readUTF8(), 2, 2);
  assert.equal(noContent.offsetValue(), 3);

  const missingContinuation = new ExposedClassFileReader(
    new Uint8Array([0x00, 0x02, 0xc2]),
  );
  assertJavaArrayBoundsError(() => missingContinuation.readUTF8(), 3, 3);
  assert.equal(missingContinuation.offsetValue(), 4);
});
