import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { ConstantInteger } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantInteger.ts";
import { ConstantMemberRef } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMemberRef.ts";
import { ByteCodeWriter } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ByteCodeWriter.ts";
import {
  byteCodeWriterFullMethod,
  byteCodeWriterMethod,
  lookupSwitchCode,
  tableSwitchCode,
} from "../support/ByteCodeWriterFixtures.ts";

class ExposedByteCodeWriter extends ByteCodeWriter {
  public static opcodeNames(): readonly string[] {
    return this.OPCODE_NAMES;
  }
}

test("ByteCodeWriter returns null when the method has no Code attribute", () => {
  const method = new Method(0, "m", "()V", null, null);

  assert.equal(ByteCodeWriter.write("// ", method), null);
  assert.equal(ByteCodeWriter.write("// ", method, 0, 1), null);
});

test("ByteCodeWriter preserves Java operand widths, constants, tables, and ordering", () => {
  const output = ByteCodeWriter.write("// ", byteCodeWriterFullMethod());
  assert.ok(output !== null);

  assert.match(output, /^\/\/ Byte code:\n\/\/   0: nop\n/);
  assert.match(output, /\/\/   1: bipush #-1\n/);
  assert.match(output, /\/\/   3: sipush #-2\n/);
  assert.match(output, /\/\/   8: ldc_w 0\.1\n/);
  assert.match(output, /\/\/   13: ldc2_w -1234567890123456789\n/);
  assert.match(output, /\/\/   16: ldc2_w 1\.0E7\n/);
  assert.match(output, /\/\/   19: ldc 'a\\\\b\\\\f\\\\n\\\\r\\\\t'\\z'\n/);
  assert.match(output, /\/\/   26: goto -> 23\n/);
  assert.match(output, /\/\/   29: getstatic pkg\/Type\.member : \(I\)V\n/);
  assert.match(output, /\/\/   40: <illegal opcode> member : \(I\)V\n/);
  assert.match(output, /\/\/   50: wide iinc #258 -2\n/);
  assert.match(output, /\/\/   56: multianewarraypkg\/Type 2\n/);
  assert.match(output, /\/\/   63: goto_w -> 58\n/);

  const lineIndex = output.indexOf("// Line number table:\n");
  const localIndex = output.indexOf("// Local variable table:\n");
  const localTypeIndex = output.indexOf("// Local variable type table:\n");
  const exceptionIndex = output.indexOf("// Exception table:\n");
  assert.ok(lineIndex > 0 && lineIndex < localIndex);
  assert.ok(localIndex < localTypeIndex);
  assert.ok(localTypeIndex < exceptionIndex);
  assert.match(output, /\/\/   #100\t-> 21\n\/\/   #50\t-> 0\n/);
  assert.match(output, /\/\/   0\t65\t0\tnull\tI\n/);
  assert.match(output, /\/\/   20\t40\t58\tfinally\n$/);
});

test("ByteCodeWriter bounded output omits headers and metadata", () => {
  assert.equal(
    ByteCodeWriter.write("  ", byteCodeWriterFullMethod(), 21, 29),
    "    21: iload #255\n" +
      "    23: iinc #255, -128\n" +
      "    26: goto -> 23\n",
  );
  assert.equal(
    ByteCodeWriter.write(null, byteCodeWriterFullMethod(), 0, 1),
    "null  0: nop\n",
  );
});

test("ByteCodeWriter preserves switch alignment and signed targets", () => {
  assert.equal(
    ByteCodeWriter.write("", byteCodeWriterMethod(null, tableSwitchCode()), 1, 28),
    "  1: tableswitch default -> 11, -1 -> -4, 0 -> 1, 1 -> 8\n",
  );
  assert.equal(
    ByteCodeWriter.write("", byteCodeWriterMethod(null, lookupSwitchCode()), 2, 28),
    "  2: lookupswitch default -> 0, -3 -> 11, 100 -> -5\n",
  );
});

test("ByteCodeWriter retains the complete 256-entry opcode table", () => {
  const names = ExposedByteCodeWriter.opcodeNames();
  assert.equal(names.length, 256);
  assert.deepEqual(names.slice(0, 5), [
    "nop",
    "aconst_null",
    "iconst_m1",
    "iconst_0",
    "iconst_1",
  ]);
  assert.equal(names[186], "<illegal opcode>");
  assert.equal(names[202], "breakpoint");
  assert.equal(names[253], "<illegal opcode>");
  assert.equal(names[254], "impdep1");
  assert.equal(names[255], "impdep2");
});

test("ByteCodeWriter fails at Java-equivalent malformed accesses and casts", () => {
  assert.throws(
    () => ByteCodeWriter.write("", byteCodeWriterMethod(null, null)),
    { name: "NullPointerException" },
  );
  assert.throws(
    () => ByteCodeWriter.write("", byteCodeWriterMethod(null, null), 0, 1),
    { name: "NullPointerException" },
  );
  assert.throws(
    () =>
      ByteCodeWriter.write(
        "",
        byteCodeWriterMethod(null, Uint8Array.from([16])),
        0,
        1,
      ),
    {
      name: "ArrayIndexOutOfBoundsException",
      message: "Index 1 out of bounds for length 1",
    },
  );
  assert.throws(
    () =>
      ByteCodeWriter.write(
        "",
        byteCodeWriterMethod(
          new ConstantPool([new ConstantInteger(1)]),
          Uint8Array.from([180, 0, 0]),
        ),
        0,
        1,
      ),
    { name: "ClassCastException" },
  );
  assert.throws(
    () =>
      ByteCodeWriter.write(
        "",
        byteCodeWriterMethod(
          new ConstantPool([
            new ConstantMemberRef(1, 2),
            new ConstantInteger(1),
            new ConstantInteger(2),
          ]),
          Uint8Array.from([178, 0, 0]),
        ),
        0,
        1,
      ),
    {
      name: "ClassCastException",
      message: /ConstantClass/,
    },
  );
  assert.throws(
    () =>
      ByteCodeWriter.write(
        "",
        byteCodeWriterMethod(
          new ConstantPool([null]),
          Uint8Array.from([18, 0]),
        ),
        0,
        1,
      ),
    { name: "NullPointerException" },
  );
  assert.throws(
    () =>
      ByteCodeWriter.write(
        "",
        byteCodeWriterMethod(null, Uint8Array.from([0])),
        -1,
        0,
      ),
    { name: "ArrayIndexOutOfBoundsException" },
  );
});
