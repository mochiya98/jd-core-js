/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { ConstantPool } from "../../../../model/classfile/ConstantPool.ts";
import { Method } from "../../../../model/classfile/Method.ts";
import { AttributeCode } from "../../../../model/classfile/attribute/AttributeCode.ts";
import { AttributeLineNumberTable } from "../../../../model/classfile/attribute/AttributeLineNumberTable.ts";
import { AttributeLocalVariableTable } from "../../../../model/classfile/attribute/AttributeLocalVariableTable.ts";
import { AttributeLocalVariableTypeTable } from "../../../../model/classfile/attribute/AttributeLocalVariableTypeTable.ts";
import type { CodeException } from "../../../../model/classfile/attribute/CodeException.ts";
import type { LineNumber } from "../../../../model/classfile/attribute/LineNumber.ts";
import type { LocalVariable } from "../../../../model/classfile/attribute/LocalVariable.ts";
import type { LocalVariableType } from "../../../../model/classfile/attribute/LocalVariableType.ts";
import { Constant } from "../../../../model/classfile/constant/Constant.ts";
import { ConstantClass } from "../../../../model/classfile/constant/ConstantClass.ts";
import { ConstantDouble } from "../../../../model/classfile/constant/ConstantDouble.ts";
import { ConstantFloat } from "../../../../model/classfile/constant/ConstantFloat.ts";
import { ConstantInteger } from "../../../../model/classfile/constant/ConstantInteger.ts";
import { ConstantLong } from "../../../../model/classfile/constant/ConstantLong.ts";
import { ConstantMemberRef } from "../../../../model/classfile/constant/ConstantMemberRef.ts";
import { ConstantNameAndType } from "../../../../model/classfile/constant/ConstantNameAndType.ts";
import { ConstantString } from "../../../../model/classfile/constant/ConstantString.ts";
import { ConstantUtf8 } from "../../../../model/classfile/constant/ConstantUtf8.ts";
import {
  formatJavaDouble,
  formatJavaFloat,
} from "../../../../model/javasyntax/expression/FloatingPointText.ts";

const constantPackage = "org.jd.core.v1.model.classfile.constant";

function javaError(name: string, message = ""): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function requireNonNull<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }
  return value;
}

function byteAt(code: Uint8Array | null, index: number): number {
  if (code === null) {
    throw javaError(
      "NullPointerException",
      'Cannot load from byte/boolean array because "<parameter4>" is null',
    );
  }
  if (!Number.isInteger(index) || index < 0 || index >= code.length) {
    throw javaError(
      "ArrayIndexOutOfBoundsException",
      `Index ${index} out of bounds for length ${code.length}`,
    );
  }
  return code[index] as number;
}

function readInt(code: Uint8Array | null, index: number): number {
  return (
    (byteAt(code, index) << 24) |
    (byteAt(code, (index + 1) | 0) << 16) |
    (byteAt(code, (index + 2) | 0) << 8) |
    byteAt(code, (index + 3) | 0)
  );
}

function signedByte(value: number): number {
  return (value << 24) >> 24;
}

function signedShort(value: number): number {
  return (value << 16) >> 16;
}

function classCastException(constant: Constant, targetName: string): Error {
  const sourceClassName = `${constantPackage}.${constant.constructor.name}`;
  const targetClassName = `${constantPackage}.${targetName}`;
  return javaError(
    "ClassCastException",
    `class ${sourceClassName} cannot be cast to class ${targetClassName} (${sourceClassName} and ${targetClassName} are in unnamed module of loader 'app')`,
  );
}

function castConstant<T extends Constant>(
  constant: Constant | null,
  constructor: abstract new (...arguments_: never[]) => T,
  targetName: string,
): T | null {
  if (constant !== null && !(constant instanceof constructor)) {
    throw classCastException(constant, targetName);
  }
  return constant;
}

const OPCODE_NAMES_VALUE: string[] = [
  "nop", "aconst_null", "iconst_m1", "iconst_0", "iconst_1",
  "iconst_2", "iconst_3", "iconst_4", "iconst_5", "lconst_0",
  "lconst_1", "fconst_0", "fconst_1", "fconst_2", "dconst_0",
  "dconst_1", "bipush", "sipush", "ldc", "ldc_w", "ldc2_w", "iload",
  "lload", "fload", "dload", "aload", "iload_0", "iload_1", "iload_2",
  "iload_3", "lload_0", "lload_1", "lload_2", "lload_3", "fload_0",
  "fload_1", "fload_2", "fload_3", "dload_0", "dload_1", "dload_2",
  "dload_3", "aload_0", "aload_1", "aload_2", "aload_3", "iaload",
  "laload", "faload", "daload", "aaload", "baload", "caload", "saload",
  "istore", "lstore", "fstore", "dstore", "astore", "istore_0",
  "istore_1", "istore_2", "istore_3", "lstore_0", "lstore_1",
  "lstore_2", "lstore_3", "fstore_0", "fstore_1", "fstore_2",
  "fstore_3", "dstore_0", "dstore_1", "dstore_2", "dstore_3",
  "astore_0", "astore_1", "astore_2", "astore_3", "iastore", "lastore",
  "fastore", "dastore", "aastore", "bastore", "castore", "sastore",
  "pop", "pop2", "dup", "dup_x1", "dup_x2", "dup2", "dup2_x1",
  "dup2_x2", "swap", "iadd", "ladd", "fadd", "dadd", "isub", "lsub",
  "fsub", "dsub", "imul", "lmul", "fmul", "dmul", "idiv", "ldiv",
  "fdiv", "ddiv", "irem", "lrem", "frem", "drem", "ineg", "lneg",
  "fneg", "dneg", "ishl", "lshl", "ishr", "lshr", "iushr", "lushr",
  "iand", "land", "ior", "lor", "ixor", "lxor", "iinc", "i2l", "i2f",
  "i2d", "l2i", "l2f", "l2d", "f2i", "f2l", "f2d", "d2i", "d2l", "d2f",
  "i2b", "i2c", "i2s", "lcmp", "fcmpl", "fcmpg",
  "dcmpl", "dcmpg", "ifeq", "ifne", "iflt", "ifge", "ifgt", "ifle",
  "if_icmpeq", "if_icmpne", "if_icmplt", "if_icmpge", "if_icmpgt",
  "if_icmple", "if_acmpeq", "if_acmpne", "goto", "jsr", "ret",
  "tableswitch", "lookupswitch", "ireturn", "lreturn", "freturn",
  "dreturn", "areturn", "return", "getstatic", "putstatic", "getfield",
  "putfield", "invokevirtual", "invokespecial", "invokestatic",
  "invokeinterface", "<illegal opcode>", "new", "newarray", "anewarray",
  "arraylength", "athrow", "checkcast", "instanceof", "monitorenter",
  "monitorexit", "wide", "multianewarray", "ifnull", "ifnonnull",
  "goto_w", "jsr_w", "breakpoint", "<illegal opcode>", "<illegal opcode>",
  "<illegal opcode>", "<illegal opcode>", "<illegal opcode>", "<illegal opcode>",
  "<illegal opcode>", "<illegal opcode>", "<illegal opcode>", "<illegal opcode>",
  "<illegal opcode>", "<illegal opcode>", "<illegal opcode>", "<illegal opcode>",
  "<illegal opcode>", "<illegal opcode>", "<illegal opcode>", "<illegal opcode>",
  "<illegal opcode>", "<illegal opcode>", "<illegal opcode>", "<illegal opcode>",
  "<illegal opcode>", "<illegal opcode>", "<illegal opcode>", "<illegal opcode>",
  "<illegal opcode>", "<illegal opcode>", "<illegal opcode>", "<illegal opcode>",
  "<illegal opcode>", "<illegal opcode>", "<illegal opcode>", "<illegal opcode>",
  "<illegal opcode>", "<illegal opcode>", "<illegal opcode>", "<illegal opcode>",
  "<illegal opcode>", "<illegal opcode>", "<illegal opcode>", "<illegal opcode>",
  "<illegal opcode>", "<illegal opcode>", "<illegal opcode>", "<illegal opcode>",
  "<illegal opcode>", "<illegal opcode>", "<illegal opcode>", "<illegal opcode>",
  "<illegal opcode>", "impdep1", "impdep2",
];


/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.util.ByteCodeWriter. */
export class ByteCodeWriter {
  protected static readonly OPCODE_NAMES: string[] = OPCODE_NAMES_VALUE;

  public static write(linePrefix: string | null, method: Method): string | null;
  public static write(
    linePrefix: string | null,
    method: Method,
    fromOffset: number,
    toOffset: number,
  ): string | null;
  public static write(
    linePrefix: string | null,
    method: Method,
    fromOffset?: number,
    toOffset?: number,
  ): string | null {
    const attributeCode = requireNonNull(method).getAttribute<AttributeCode>("Code");

    if (attributeCode === null) {
      return null;
    }

    const constants = method.getConstants();
    const output: string[] = [];

    if (fromOffset === undefined) {
      ByteCodeWriter.writeByteCodeAttribute(
        linePrefix,
        output,
        constants,
        attributeCode,
      );
      ByteCodeWriter.writeLineNumberTable(linePrefix, output, attributeCode);
      ByteCodeWriter.writeLocalVariableTable(linePrefix, output, attributeCode);
      ByteCodeWriter.writeExceptionTable(
        linePrefix,
        output,
        constants,
        attributeCode,
      );
    } else {
      const code = attributeCode.getCode();
      ByteCodeWriter.writeByteCode(
        linePrefix,
        output,
        constants,
        code,
        fromOffset | 0,
        requireNonNull(toOffset) | 0,
      );
    }

    return output.join("");
  }

  private static writeByteCodeAttribute(
    linePrefix: string | null,
    output: string[],
    constants: ConstantPool | null,
    attributeCode: AttributeCode,
  ): void {
    const code = attributeCode.getCode();
    if (code === null) {
      throw javaError(
        "NullPointerException",
        'Cannot read the array length because "<local4>" is null',
      );
    }

    output.push(String(linePrefix), "Byte code:\n");
    ByteCodeWriter.writeByteCode(
      linePrefix,
      output,
      constants,
      code,
      0,
      code.length,
    );
  }

  private static writeByteCode(
    linePrefix: string | null,
    output: string[],
    constants: ConstantPool | null,
    code: Uint8Array | null,
    fromOffset: number,
    toOffset: number,
  ): void {
    for (let offset = fromOffset | 0; offset < toOffset; offset = (offset + 1) | 0) {
      let opcode = byteAt(code, offset);
      output.push(
        String(linePrefix),
        "  ",
        String(offset),
        ": ",
        ByteCodeWriter.OPCODE_NAMES[opcode] as string,
      );

      switch (opcode) {
        case 16:
          offset = (offset + 1) | 0;
          output.push(" #", String(signedByte(byteAt(code, offset))));
          break;
        case 17: {
          offset = (offset + 1) | 0;
          const high = byteAt(code, offset);
          offset = (offset + 1) | 0;
          output.push(
            " #",
            String(signedShort((high << 8) | byteAt(code, offset))),
          );
          break;
        }
        case 18:
          offset = (offset + 1) | 0;
          ByteCodeWriter.writeLDC(
            output,
            requireNonNull(constants),
            requireNonNull(constants).getConstant(byteAt(code, offset)),
          );
          break;
        case 19:
        case 20: {
          offset = (offset + 1) | 0;
          const high = byteAt(code, offset);
          offset = (offset + 1) | 0;
          const pool = requireNonNull(constants);
          ByteCodeWriter.writeLDC(
            output,
            pool,
            pool.getConstant((high << 8) | byteAt(code, offset)),
          );
          break;
        }
        case 21:
        case 22:
        case 23:
        case 24:
        case 25:
        case 54:
        case 55:
        case 56:
        case 57:
        case 58:
        case 169:
          offset = (offset + 1) | 0;
          output.push(" #", String(byteAt(code, offset)));
          break;
        case 132:
          offset = (offset + 1) | 0;
          output.push(" #", String(byteAt(code, offset)), ", ");
          offset = (offset + 1) | 0;
          output.push(String(signedByte(byteAt(code, offset))));
          break;
        case 153:
        case 154:
        case 155:
        case 156:
        case 157:
        case 158:
        case 159:
        case 160:
        case 161:
        case 162:
        case 163:
        case 164:
        case 165:
        case 166:
        case 167:
        case 168:
        case 198:
        case 199: {
          const instructionOffset = offset;
          offset = (offset + 1) | 0;
          const high = byteAt(code, offset);
          offset = (offset + 1) | 0;
          const delta = signedShort((high << 8) | byteAt(code, offset));
          output.push(" -> ", String((instructionOffset + delta) | 0));
          break;
        }
        case 170: {
          const instructionOffset = offset;
          let index = ((offset + 4) | 0) & 0xfffc;
          output.push(
            " default -> ",
            String((instructionOffset + readInt(code, index)) | 0),
          );
          index = (index + 4) | 0;
          const low = readInt(code, index);
          index = (index + 4) | 0;
          const high = readInt(code, index);
          index = (index + 4) | 0;

          for (let value = low; value <= high; value = (value + 1) | 0) {
            output.push(
              ", ",
              String(value),
              " -> ",
              String((instructionOffset + readInt(code, index)) | 0),
            );
            index = (index + 4) | 0;
          }
          offset = (index - 1) | 0;
          break;
        }
        case 171: {
          const instructionOffset = offset;
          let index = ((offset + 4) | 0) & 0xfffc;
          output.push(
            " default -> ",
            String((instructionOffset + readInt(code, index)) | 0),
          );
          index = (index + 4) | 0;
          const pairCount = readInt(code, index);
          index = (index + 4) | 0;

          for (let pair = 0; pair < pairCount; pair = (pair + 1) | 0) {
            output.push(", ", String(readInt(code, index)), " -> ");
            index = (index + 4) | 0;
            output.push(
              String((instructionOffset + readInt(code, index)) | 0),
            );
            index = (index + 4) | 0;
          }
          offset = (index - 1) | 0;
          break;
        }
        case 178:
        case 179: {
          const [pool, memberRef] = ByteCodeWriter.readMemberRef(
            constants,
            code,
            offset,
          );
          const typeName = pool.getConstantTypeName(memberRef.getClassIndex());
          const nameAndType = ByteCodeWriter.readNameAndType(pool, memberRef);
          offset = (offset + 2) | 0;
          output.push(
            " ",
            String(typeName),
            ".",
            String(pool.getConstantUtf8(nameAndType.getNameIndex())),
            " : ",
            String(pool.getConstantUtf8(nameAndType.getDescriptorIndex())),
          );
          break;
        }
        case 180:
        case 181:
        case 182:
        case 183:
        case 184:
        case 185:
        case 186: {
          const [pool, memberRef] = ByteCodeWriter.readMemberRef(
            constants,
            code,
            offset,
          );
          const nameAndType = ByteCodeWriter.readNameAndType(pool, memberRef);
          offset = (offset + 2) | 0;
          output.push(
            " ",
            String(pool.getConstantUtf8(nameAndType.getNameIndex())),
            " : ",
            String(pool.getConstantUtf8(nameAndType.getDescriptorIndex())),
          );
          if (opcode === 185 || opcode === 186) {
            offset = (offset + 2) | 0;
          }
          break;
        }
        case 187:
        case 189:
        case 192:
        case 193: {
          offset = (offset + 1) | 0;
          const high = byteAt(code, offset);
          offset = (offset + 1) | 0;
          output.push(
            " ",
            String(
              requireNonNull(constants).getConstantTypeName(
                (high << 8) | byteAt(code, offset),
              ),
            ),
          );
          break;
        }
        case 188:
          offset = (offset + 1) | 0;
          switch (byteAt(code, offset)) {
            case 4:
              output.push(" boolean");
              break;
            case 5:
              output.push(" char");
              break;
            case 6:
              output.push(" float");
              break;
            case 7:
              output.push(" double");
              break;
            case 8:
              output.push(" byte");
              break;
            case 9:
              output.push(" short");
              break;
            case 10:
              output.push(" int");
              break;
            case 11:
              output.push(" long");
              break;
          }
          break;
        case 196: {
          offset = (offset + 1) | 0;
          opcode = byteAt(code, offset);
          offset = (offset + 1) | 0;
          const high = byteAt(code, offset);
          offset = (offset + 1) | 0;
          const index = (high << 8) | byteAt(code, offset);

          if (opcode === 132) {
            offset = (offset + 1) | 0;
            const constantHigh = byteAt(code, offset);
            offset = (offset + 1) | 0;
            output.push(
              " iinc #",
              String(index),
              " ",
              String(
                signedShort(
                  (constantHigh << 8) | byteAt(code, offset),
                ),
              ),
            );
          } else {
            const wideNames: Readonly<Record<number, string>> = {
              21: "iload",
              22: "lload",
              23: "fload",
              24: "dload",
              25: "aload",
              54: "istore",
              55: "lstore",
              56: "fstore",
              57: "dstore",
              58: "astore",
              169: "ret",
            };
            const name = wideNames[opcode];
            if (name !== undefined) {
              output.push(" ", name, " #", String(index));
            }
          }
          break;
        }
        case 197: {
          offset = (offset + 1) | 0;
          const high = byteAt(code, offset);
          offset = (offset + 1) | 0;
          const typeName = requireNonNull(constants).getConstantTypeName(
            (high << 8) | byteAt(code, offset),
          );
          offset = (offset + 1) | 0;
          output.push(String(typeName), " ", String(byteAt(code, offset)));
          break;
        }
        case 200:
        case 201: {
          const instructionOffset = offset;
          offset = (offset + 1) | 0;
          const delta = readInt(code, offset);
          offset = (offset + 3) | 0;
          output.push(" -> ", String((instructionOffset + delta) | 0));
          break;
        }
      }

      output.push("\n");
    }
  }

  private static readMemberRef(
    constants: ConstantPool | null,
    code: Uint8Array | null,
    offset: number,
  ): readonly [ConstantPool, ConstantMemberRef] {
    const pool = requireNonNull(constants);
    const high = byteAt(code, (offset + 1) | 0);
    const memberRef = requireNonNull(
      castConstant(
        pool.getConstant((high << 8) | byteAt(code, (offset + 2) | 0)),
        ConstantMemberRef,
        "ConstantMemberRef",
      ),
    );
    return [pool, memberRef];
  }

  private static readNameAndType(
    constants: ConstantPool,
    memberRef: ConstantMemberRef,
  ): ConstantNameAndType {
    return requireNonNull(
      castConstant(
        constants.getConstant(memberRef.getNameAndTypeIndex()),
        ConstantNameAndType,
        "ConstantNameAndType",
      ),
    );
  }

  private static writeLDC(
    output: string[],
    constants: ConstantPool,
    constantValue: Constant | null,
  ): void {
    if (constantValue === null) {
      throw javaError(
        "NullPointerException",
        'Cannot invoke "org.jd.core.v1.model.classfile.constant.Constant.getTag()" because "<parameter3>" is null',
      );
    }
    const constant = constantValue;

    switch (constant.getTag()) {
      case Constant.CONSTANT_Integer:
        output.push(
          " ",
          String(
            requireNonNull(
              castConstant(constant, ConstantInteger, "ConstantInteger"),
            ).getValue(),
          ),
        );
        break;
      case Constant.CONSTANT_Float:
        output.push(
          " ",
          formatJavaFloat(
            requireNonNull(
              castConstant(constant, ConstantFloat, "ConstantFloat"),
            ).getValue(),
          ),
        );
        break;
      case Constant.CONSTANT_Class: {
        const constantClass = requireNonNull(
          castConstant(constant, ConstantClass, "ConstantClass"),
        );
        const utf8 = requireNonNull(
          castConstant(
            constants.getConstant(constantClass.getNameIndex()),
            ConstantUtf8,
            "ConstantUtf8",
          ),
        );
        output.push(" ", String(utf8.getValue()));
        break;
      }
      case Constant.CONSTANT_Long:
        output.push(
          " ",
          requireNonNull(
            castConstant(constant, ConstantLong, "ConstantLong"),
          )
            .getValue()
            .toString(),
        );
        break;
      case Constant.CONSTANT_Double:
        output.push(
          " ",
          formatJavaDouble(
            requireNonNull(
              castConstant(constant, ConstantDouble, "ConstantDouble"),
            ).getValue(),
          ),
        );
        break;
      case Constant.CONSTANT_String: {
        output.push(" '");
        const constantString = requireNonNull(
          castConstant(constant, ConstantString, "ConstantString"),
        );
        const value = constants.getConstantUtf8(constantString.getStringIndex());
        if (value === null) {
          throw javaError("NullPointerException");
        }

        for (let index = 0; index < value.length; index++) {
          const character = value[index] as string;
          switch (character) {
            case "\b":
              output.push("\\\\b");
              break;
            case "\f":
              output.push("\\\\f");
              break;
            case "\n":
              output.push("\\\\n");
              break;
            case "\r":
              output.push("\\\\r");
              break;
            case "\t":
              output.push("\\\\t");
              break;
            default:
              output.push(character);
              break;
          }
        }
        output.push("'");
        break;
      }
    }
  }

  private static writeLineNumberTable(
    linePrefix: string | null,
    output: string[],
    attributeCode: AttributeCode,
  ): void {
    const table = attributeCode.getAttribute<AttributeLineNumberTable>(
      "LineNumberTable",
    );
    if (table === null) {
      return;
    }

    output.push(String(linePrefix), "Line number table:\n");
    output.push(
      String(linePrefix),
      "  Java source line number -> byte code offset\n",
    );
    for (const nullableLineNumber of requireNonNull(table.getLineNumberTable())) {
      const lineNumber: LineNumber = requireNonNull(nullableLineNumber);
      output.push(
        String(linePrefix),
        "  #",
        String(lineNumber.getLineNumber()),
        "\t-> ",
        String(lineNumber.getStartPc()),
        "\n",
      );
    }
  }

  private static writeLocalVariableTable(
    linePrefix: string | null,
    output: string[],
    attributeCode: AttributeCode,
  ): void {
    const localVariableTable =
      attributeCode.getAttribute<AttributeLocalVariableTable>(
        "LocalVariableTable",
      );
    if (localVariableTable !== null) {
      output.push(String(linePrefix), "Local variable table:\n");
      output.push(
        String(linePrefix),
        "  start\tlength\tslot\tname\tdescriptor\n",
      );
      for (const nullableLocalVariable of requireNonNull(
        localVariableTable.getLocalVariableTable(),
      )) {
        const localVariable: LocalVariable = requireNonNull(
          nullableLocalVariable,
        );
        output.push(
          String(linePrefix),
          "  ",
          String(localVariable.getStartPc()),
          "\t",
          String(localVariable.getLength()),
          "\t",
          String(localVariable.getIndex()),
          "\t",
          String(localVariable.getName()),
          "\t",
          String(localVariable.getDescriptor()),
          "\n",
        );
      }
    }

    const localVariableTypeTable =
      attributeCode.getAttribute<AttributeLocalVariableTypeTable>(
        "LocalVariableTypeTable",
      );
    if (localVariableTypeTable !== null) {
      output.push(String(linePrefix), "Local variable type table:\n");
      output.push(
        String(linePrefix),
        "  start\tlength\tslot\tname\tsignature\n",
      );
      for (const nullableLocalVariable of requireNonNull(
        localVariableTypeTable.getLocalVariableTypeTable(),
      )) {
        const localVariable: LocalVariableType = requireNonNull(
          nullableLocalVariable,
        );
        output.push(
          String(linePrefix),
          "  ",
          String(localVariable.getStartPc()),
          "\t",
          String(localVariable.getLength()),
          "\t",
          String(localVariable.getIndex()),
          "\t",
          String(localVariable.getName()),
          "\t",
          String(localVariable.getSignature()),
          "\n",
        );
      }
    }
  }

  private static writeExceptionTable(
    linePrefix: string | null,
    output: string[],
    constants: ConstantPool | null,
    attributeCode: AttributeCode,
  ): void {
    const exceptionTable = attributeCode.getExceptionTable();
    if (exceptionTable === null) {
      return;
    }

    output.push(String(linePrefix), "Exception table:\n");
    output.push(String(linePrefix), "  from\tto\ttarget\ttype\n");
    for (const nullableCodeException of exceptionTable) {
      const codeException: CodeException = requireNonNull(nullableCodeException);
      output.push(
        String(linePrefix),
        "  ",
        String(codeException.getStartPc()),
        "\t",
        String(codeException.getEndPc()),
        "\t",
        String(codeException.getHandlerPc()),
        "\t",
      );
      if (codeException.getCatchType() === 0) {
        output.push("finally");
      } else {
        output.push(
          String(
            requireNonNull(constants).getConstantTypeName(
              codeException.getCatchType(),
            ),
          ),
        );
      }
      output.push("\n");
    }
  }
}
