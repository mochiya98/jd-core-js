import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { AttributeLineNumberTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLineNumberTable.ts";
import { AttributeLocalVariableTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLocalVariableTable.ts";
import { AttributeLocalVariableTypeTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLocalVariableTypeTable.ts";
import { CodeException } from "../../src/org/jd/core/v1/model/classfile/attribute/CodeException.ts";
import { LineNumber } from "../../src/org/jd/core/v1/model/classfile/attribute/LineNumber.ts";
import { LocalVariable } from "../../src/org/jd/core/v1/model/classfile/attribute/LocalVariable.ts";
import { LocalVariableType } from "../../src/org/jd/core/v1/model/classfile/attribute/LocalVariableType.ts";
import type { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantDouble } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantDouble.ts";
import { ConstantFloat } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantFloat.ts";
import { ConstantInteger } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantInteger.ts";
import { ConstantLong } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantLong.ts";
import { ConstantMemberRef } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMemberRef.ts";
import { ConstantNameAndType } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantNameAndType.ts";
import { ConstantString } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantString.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";

export function byteCodeWriterConstants(): ConstantPool {
  const constants: Array<Constant | null> = [
    null,
    new ConstantInteger(-7),
    new ConstantFloat(0.1),
    new ConstantClass(4),
    new ConstantUtf8("pkg/Type"),
    new ConstantLong(-1234567890123456789n),
    null,
    new ConstantDouble(1.0e7),
    null,
    new ConstantString(10),
    new ConstantUtf8("a\b\f\n\r\t'\\z"),
    new ConstantMemberRef(3, 12),
    new ConstantNameAndType(13, 14),
    new ConstantUtf8("member"),
    new ConstantUtf8("(I)V"),
    new ConstantClass(16),
    new ConstantUtf8("java/lang/Exception"),
  ];
  return new ConstantPool(constants);
}

export function byteCodeWriterMainCode(): Uint8Array {
  return Uint8Array.from([
    0,
    16, 255,
    17, 255, 254,
    18, 1,
    19, 0, 2,
    18, 3,
    20, 0, 5,
    20, 0, 7,
    18, 9,
    21, 255,
    132, 255, 128,
    167, 255, 253,
    178, 0, 11,
    182, 0, 11,
    185, 0, 11, 1, 0,
    186, 0, 11, 0, 0,
    187, 0, 3,
    188, 10,
    196, 132, 1, 2, 255, 254,
    197, 0, 3, 2,
    198, 0, 3,
    200, 255, 255, 255, 251,
    254,
    255,
  ]);
}

export function byteCodeWriterMethod(
  constants: ConstantPool | null,
  code: Uint8Array | null,
  exceptionTable: (CodeException | null)[] | null = null,
  codeAttributes: Map<string | null, Attribute | null> | null = null,
): Method {
  const attributes = new Map<string | null, Attribute | null>([
    ["Code", new AttributeCode(8, 4, code, exceptionTable, codeAttributes)],
  ]);
  return new Method(0, "m", "()V", attributes, constants);
}

export function byteCodeWriterFullMethod(): Method {
  const codeAttributes = new Map<string | null, Attribute | null>([
    [
      "LineNumberTable",
      new AttributeLineNumberTable([
        new LineNumber(21, 100),
        new LineNumber(0, 50),
      ]),
    ],
    [
      "LocalVariableTable",
      new AttributeLocalVariableTable([
        new LocalVariable(0, 65, null, "I", 0),
        new LocalVariable(21, 8, "x", null, 255),
      ]),
    ],
    [
      "LocalVariableTypeTable",
      new AttributeLocalVariableTypeTable([
        new LocalVariableType(
          0,
          65,
          "items",
          "Ljava/util/List<Ljava/lang/String;>;",
          1,
        ),
      ]),
    ],
  ]);
  return byteCodeWriterMethod(
    byteCodeWriterConstants(),
    byteCodeWriterMainCode(),
    [
      new CodeException(0, 0, 20, 29, 15),
      new CodeException(1, 20, 40, 58, 0),
    ],
    codeAttributes,
  );
}

function putInt(code: Uint8Array, index: number, value: number): void {
  code[index] = value >>> 24;
  code[index + 1] = value >>> 16;
  code[index + 2] = value >>> 8;
  code[index + 3] = value;
}

export function tableSwitchCode(): Uint8Array {
  const code = new Uint8Array(28);
  code[1] = 170;
  putInt(code, 4, 10);
  putInt(code, 8, -1);
  putInt(code, 12, 1);
  putInt(code, 16, -5);
  putInt(code, 20, 0);
  putInt(code, 24, 7);
  return code;
}

export function lookupSwitchCode(): Uint8Array {
  const code = new Uint8Array(28);
  code[2] = 171;
  putInt(code, 4, -2);
  putInt(code, 8, 2);
  putInt(code, 12, -3);
  putInt(code, 16, 9);
  putInt(code, 20, 100);
  putInt(code, 24, -7);
  return code;
}

export function parseHex(hex: string): Uint8Array {
  const code = new Uint8Array(hex.length / 2);
  for (let index = 0; index < code.length; index++) {
    code[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return code;
}
