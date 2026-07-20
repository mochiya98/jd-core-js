/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { ConstantPool } from "../../../../model/classfile/ConstantPool.ts";
import { AttributeCode } from "../../../../model/classfile/attribute/AttributeCode.ts";
import { ConstantMemberRef } from "../../../../model/classfile/constant/ConstantMemberRef.ts";
import { ConstantNameAndType } from "../../../../model/classfile/constant/ConstantNameAndType.ts";
import { BasicBlock } from "../model/cfg/BasicBlock.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function byteAt(code: Uint8Array, offset: number): number {
  if (code === null) {
    throw javaError("NullPointerException");
  }
  if (offset < 0 || offset >= code.length) {
    throw javaError(
      "ArrayIndexOutOfBoundsException",
      `Index ${offset} out of bounds for length ${code.length}`,
    );
  }
  return code[offset] as number;
}

function readInt(code: Uint8Array, offset: number): number {
  return (
    (byteAt(code, offset) << 24) |
    (byteAt(code, (offset + 1) | 0) << 16) |
    (byteAt(code, (offset + 2) | 0) << 8) |
    byteAt(code, (offset + 3) | 0)
  );
}

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.util.ByteCodeUtil. */
export class ByteCodeUtil {
  public static searchNextOpcode(
    basicBlock: BasicBlock,
    maxOffset: number,
  ): number {
    const code = ByteCodeUtil.getCode(basicBlock);
    let offset = basicBlock.getFromOffset();
    let toOffset = basicBlock.getToOffset();
    maxOffset |= 0;

    if (toOffset > maxOffset) {
      toOffset = maxOffset;
    }

    for (; offset < toOffset; offset = (offset + 1) | 0) {
      const opcode = byteAt(code, offset);
      offset = ByteCodeUtil.skipOperands(code, offset, opcode);
    }

    if (offset <= maxOffset) {
      return byteAt(code, offset);
    }
    return 0;
  }

  public static getLastOpcode(basicBlock: BasicBlock): number {
    const code = ByteCodeUtil.getCode(basicBlock);
    let offset = basicBlock.getFromOffset();
    const toOffset = basicBlock.getToOffset();

    if (offset >= toOffset) {
      return 0;
    }

    let lastOffset = offset;

    for (; offset < toOffset; offset = (offset + 1) | 0) {
      const opcode = byteAt(code, offset);
      lastOffset = offset;
      offset = ByteCodeUtil.skipOperands(code, offset, opcode);
    }

    return byteAt(code, lastOffset);
  }

  public static evalStackDepth(basicBlock: BasicBlock): number;
  public static evalStackDepth(
    constants: ConstantPool | null,
    code: Uint8Array,
    basicBlock: BasicBlock,
  ): number;
  public static evalStackDepth(
    basicBlockOrConstants: BasicBlock | ConstantPool | null,
    code?: Uint8Array,
    basicBlock?: BasicBlock,
  ): number {
    if (arguments.length === 1) {
      const selectedBasicBlock = basicBlockOrConstants as BasicBlock;
      const [constants, selectedCode] =
        ByteCodeUtil.getStackAnalysisInputs(selectedBasicBlock);
      return ByteCodeUtil.evalStackDepthInternal(
        constants,
        selectedCode,
        selectedBasicBlock,
      );
    }

    return ByteCodeUtil.evalStackDepthInternal(
      basicBlockOrConstants as ConstantPool | null,
      code as Uint8Array,
      basicBlock as BasicBlock,
    );
  }

  public static getMinDepth(basicBlock: BasicBlock): number {
    const [constants, code] = ByteCodeUtil.getStackAnalysisInputs(basicBlock);
    return ByteCodeUtil.getMinDepthInternal(constants, code, basicBlock);
  }

  private static evalStackDepthInternal(
    constants: ConstantPool | null,
    code: Uint8Array,
    basicBlock: BasicBlock,
  ): number {
    if (basicBlock === null) {
      throw javaError("NullPointerException");
    }
    let depth = 0;
    let offset = basicBlock.getFromOffset();
    const toOffset = basicBlock.getToOffset();

    for (; offset < toOffset; offset = (offset + 1) | 0) {
      let opcode = byteAt(code, offset);

      switch (opcode) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
        case 6:
        case 7:
        case 8:
        case 9:
        case 10:
        case 11:
        case 12:
        case 13:
        case 14:
        case 15:
        case 26:
        case 27:
        case 28:
        case 29:
        case 30:
        case 31:
        case 32:
        case 33:
        case 34:
        case 35:
        case 36:
        case 37:
        case 38:
        case 39:
        case 40:
        case 41:
        case 42:
        case 43:
        case 44:
        case 45:
        case 89:
        case 90:
        case 91:
          depth = (depth + 1) | 0;
          break;
        case 16:
        case 18:
        case 21:
        case 22:
        case 23:
        case 24:
        case 25:
          offset = (offset + 1) | 0;
          depth = (depth + 1) | 0;
          break;
        case 17:
        case 19:
        case 20:
        case 168:
        case 178:
        case 187:
          offset = (offset + 2) | 0;
          depth = (depth + 1) | 0;
          break;
        case 46:
        case 47:
        case 48:
        case 49:
        case 50:
        case 51:
        case 52:
        case 53:
        case 59:
        case 60:
        case 61:
        case 62:
        case 63:
        case 64:
        case 65:
        case 66:
        case 67:
        case 68:
        case 69:
        case 70:
        case 71:
        case 72:
        case 73:
        case 74:
        case 75:
        case 76:
        case 77:
        case 78:
        case 87:
        case 96:
        case 97:
        case 98:
        case 99:
        case 100:
        case 101:
        case 102:
        case 103:
        case 104:
        case 105:
        case 106:
        case 107:
        case 108:
        case 109:
        case 110:
        case 111:
        case 112:
        case 113:
        case 114:
        case 115:
        case 120:
        case 121:
        case 122:
        case 123:
        case 124:
        case 125:
        case 126:
        case 127:
        case 128:
        case 129:
        case 130:
        case 131:
        case 148:
        case 149:
        case 150:
        case 151:
        case 152:
        case 172:
        case 173:
        case 174:
        case 175:
        case 176:
        case 194:
        case 195:
          depth = (depth - 1) | 0;
          break;
        case 153:
        case 154:
        case 155:
        case 156:
        case 157:
        case 158:
        case 179:
        case 198:
        case 199:
          offset = (offset + 2) | 0;
          depth = (depth - 1) | 0;
          break;
        case 54:
        case 55:
        case 56:
        case 57:
        case 58:
          offset = (offset + 1) | 0;
          depth = (depth - 1) | 0;
          break;
        case 79:
        case 80:
        case 81:
        case 82:
        case 83:
        case 84:
        case 85:
        case 86:
          depth = (depth - 3) | 0;
          break;
        case 92:
        case 93:
        case 94:
          depth = (depth + 2) | 0;
          break;
        case 132:
        case 167:
        case 180:
        case 189:
        case 192:
        case 193:
          offset = (offset + 2) | 0;
          break;
        case 159:
        case 160:
        case 161:
        case 162:
        case 163:
        case 164:
        case 165:
        case 166:
        case 181:
          offset = (offset + 2) | 0;
          depth = (depth - 2) | 0;
          break;
        case 88:
          depth = (depth - 2) | 0;
          break;
        case 169:
        case 188:
          offset = (offset + 1) | 0;
          break;
        case 170: {
          offset = ((offset + 4) | 0) & 0xfffc;
          offset = (offset + 4) | 0;
          const low = readInt(code, offset);
          offset = (offset + 4) | 0;
          const high = readInt(code, offset);
          offset = (offset + 4) | 0;
          offset =
            (offset + Math.imul(4, (high - low + 1) | 0) - 1) | 0;
          depth = (depth - 1) | 0;
          break;
        }
        case 171: {
          offset = ((offset + 4) | 0) & 0xfffc;
          offset = (offset + 4) | 0;
          const count = readInt(code, offset);
          offset = (offset + 4) | 0;
          offset = (offset + Math.imul(8, count) - 1) | 0;
          depth = (depth - 1) | 0;
          break;
        }
        case 182:
        case 183: {
          offset = (offset + 1) | 0;
          const index = (byteAt(code, offset) << 8) | byteAt(code, (offset + 1) | 0);
          offset = (offset + 1) | 0;
          const descriptor = ByteCodeUtil.getInvocationDescriptor(constants, index);
          depth = (depth - 1 - ByteCodeUtil.countMethodParameters(descriptor)) | 0;
          if (ByteCodeUtil.charAt(descriptor, (descriptor.length - 1) | 0) !== "V") {
            depth = (depth + 1) | 0;
          }
          break;
        }
        case 184: {
          offset = (offset + 1) | 0;
          const index = (byteAt(code, offset) << 8) | byteAt(code, (offset + 1) | 0);
          offset = (offset + 1) | 0;
          const descriptor = ByteCodeUtil.getInvocationDescriptor(constants, index);
          depth = (depth - ByteCodeUtil.countMethodParameters(descriptor)) | 0;
          if (ByteCodeUtil.charAt(descriptor, (descriptor.length - 1) | 0) !== "V") {
            depth = (depth + 1) | 0;
          }
          break;
        }
        case 185: {
          offset = (offset + 1) | 0;
          const index = (byteAt(code, offset) << 8) | byteAt(code, (offset + 1) | 0);
          offset = (offset + 1) | 0;
          const descriptor = ByteCodeUtil.getInvocationDescriptor(constants, index);
          depth = (depth - 1 - ByteCodeUtil.countMethodParameters(descriptor)) | 0;
          offset = (offset + 2) | 0;
          if (ByteCodeUtil.charAt(descriptor, (descriptor.length - 1) | 0) !== "V") {
            depth = (depth + 1) | 0;
          }
          break;
        }
        case 186: {
          offset = (offset + 1) | 0;
          const index = (byteAt(code, offset) << 8) | byteAt(code, (offset + 1) | 0);
          offset = (offset + 1) | 0;
          const descriptor = ByteCodeUtil.getInvocationDescriptor(constants, index);
          depth = (depth - ByteCodeUtil.countMethodParameters(descriptor)) | 0;
          offset = (offset + 2) | 0;
          if (ByteCodeUtil.charAt(descriptor, (descriptor.length - 1) | 0) !== "V") {
            depth = (depth + 1) | 0;
          }
          break;
        }
        case 196:
          offset = (offset + 1) | 0;
          opcode = byteAt(code, offset);
          if (opcode === 132) {
            offset = (offset + 4) | 0;
          } else {
            offset = (offset + 2) | 0;
            switch (opcode) {
              case 21:
              case 22:
              case 23:
              case 24:
              case 25:
                depth = (depth + 1) | 0;
                break;
              case 54:
              case 55:
              case 56:
              case 57:
              case 58:
                depth = (depth - 1) | 0;
                break;
              case 169:
                break;
            }
          }
          break;
        case 197:
          offset = (offset + 3) | 0;
          depth = (depth + 1 - byteAt(code, offset)) | 0;
          break;
        case 201:
          offset = (offset + 8) | 0;
          depth = (depth + 1) | 0;
          break;
        case 200:
          offset = (offset + 4) | 0;
          break;
      }
    }

    return depth;
  }

  private static getMinDepthInternal(
    constants: ConstantPool | null,
    code: Uint8Array,
    basicBlock: BasicBlock,
  ): number {
    if (basicBlock === null) {
      throw javaError("NullPointerException");
    }
    let depth = 0;
    let minDepth = 0;
    let offset = basicBlock.getFromOffset();
    const toOffset = basicBlock.getToOffset();

    const consume = (count: number): void => {
      depth = (depth - count) | 0;
      if (minDepth > depth) {
        minDepth = depth;
      }
    };

    for (; offset < toOffset; offset = (offset + 1) | 0) {
      let opcode = byteAt(code, offset);

      switch (opcode) {
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
        case 6:
        case 7:
        case 8:
        case 9:
        case 10:
        case 11:
        case 12:
        case 13:
        case 14:
        case 15:
        case 26:
        case 27:
        case 28:
        case 29:
        case 30:
        case 31:
        case 32:
        case 33:
        case 34:
        case 35:
        case 36:
        case 37:
        case 38:
        case 39:
        case 40:
        case 41:
        case 42:
        case 43:
        case 44:
        case 45:
          depth = (depth + 1) | 0;
          break;
        case 89:
          consume(1);
          depth = (depth + 2) | 0;
          break;
        case 90:
          consume(2);
          depth = (depth + 3) | 0;
          break;
        case 91:
          consume(3);
          depth = (depth + 4) | 0;
          break;
        case 16:
        case 18:
        case 21:
        case 22:
        case 23:
        case 24:
        case 25:
          offset = (offset + 1) | 0;
          depth = (depth + 1) | 0;
          break;
        case 17:
        case 19:
        case 20:
        case 168:
        case 178:
        case 187:
          offset = (offset + 2) | 0;
          depth = (depth + 1) | 0;
          break;
        case 46:
        case 47:
        case 48:
        case 49:
        case 50:
        case 51:
        case 52:
        case 53:
        case 96:
        case 97:
        case 98:
        case 99:
        case 100:
        case 101:
        case 102:
        case 103:
        case 104:
        case 105:
        case 106:
        case 107:
        case 108:
        case 109:
        case 110:
        case 111:
        case 112:
        case 113:
        case 114:
        case 115:
        case 120:
        case 121:
        case 122:
        case 123:
        case 124:
        case 125:
        case 126:
        case 127:
        case 128:
        case 129:
        case 130:
        case 131:
        case 148:
        case 149:
        case 150:
        case 151:
        case 152:
          consume(2);
          depth = (depth + 1) | 0;
          break;
        case 59:
        case 60:
        case 61:
        case 62:
        case 63:
        case 64:
        case 65:
        case 66:
        case 67:
        case 68:
        case 69:
        case 70:
        case 71:
        case 72:
        case 73:
        case 74:
        case 75:
        case 76:
        case 77:
        case 78:
        case 87:
        case 172:
        case 173:
        case 174:
        case 175:
        case 176:
        case 194:
        case 195:
          consume(1);
          break;
        case 153:
        case 154:
        case 155:
        case 156:
        case 157:
        case 158:
        case 179:
        case 198:
        case 199:
          offset = (offset + 2) | 0;
          consume(1);
          break;
        case 54:
        case 55:
        case 56:
        case 57:
        case 58:
          offset = (offset + 1) | 0;
          consume(1);
          break;
        case 79:
        case 80:
        case 81:
        case 82:
        case 83:
        case 84:
        case 85:
        case 86:
          consume(3);
          break;
        case 92:
          consume(2);
          depth = (depth + 4) | 0;
          break;
        case 93:
          consume(3);
          depth = (depth + 5) | 0;
          break;
        case 94:
          consume(4);
          depth = (depth + 6) | 0;
          break;
        case 132:
        case 167:
          offset = (offset + 2) | 0;
          break;
        case 180:
        case 189:
        case 192:
        case 193:
          offset = (offset + 2) | 0;
          consume(1);
          depth = (depth + 1) | 0;
          break;
        case 159:
        case 160:
        case 161:
        case 162:
        case 163:
        case 164:
        case 165:
        case 166:
        case 181:
          offset = (offset + 2) | 0;
          consume(2);
          break;
        case 88:
          consume(2);
          break;
        case 169:
          offset = (offset + 1) | 0;
          break;
        case 188:
          offset = (offset + 1) | 0;
          consume(1);
          depth = (depth + 1) | 0;
          break;
        case 170: {
          offset = ((offset + 4) | 0) & 0xfffc;
          offset = (offset + 4) | 0;
          const low = readInt(code, offset);
          offset = (offset + 4) | 0;
          const high = readInt(code, offset);
          offset = (offset + 4) | 0;
          offset =
            (offset + Math.imul(4, (high - low + 1) | 0) - 1) | 0;
          consume(1);
          break;
        }
        case 171: {
          offset = ((offset + 4) | 0) & 0xfffc;
          offset = (offset + 4) | 0;
          const count = readInt(code, offset);
          offset = (offset + 4) | 0;
          offset = (offset + Math.imul(8, count) - 1) | 0;
          consume(1);
          break;
        }
        case 182:
        case 183: {
          offset = (offset + 1) | 0;
          const index = (byteAt(code, offset) << 8) | byteAt(code, (offset + 1) | 0);
          offset = (offset + 1) | 0;
          const descriptor = ByteCodeUtil.getInvocationDescriptor(constants, index);
          consume((1 + ByteCodeUtil.countMethodParameters(descriptor)) | 0);
          if (ByteCodeUtil.charAt(descriptor, (descriptor.length - 1) | 0) !== "V") {
            depth = (depth + 1) | 0;
          }
          break;
        }
        case 184: {
          offset = (offset + 1) | 0;
          const index = (byteAt(code, offset) << 8) | byteAt(code, (offset + 1) | 0);
          offset = (offset + 1) | 0;
          const descriptor = ByteCodeUtil.getInvocationDescriptor(constants, index);
          consume(ByteCodeUtil.countMethodParameters(descriptor));
          if (ByteCodeUtil.charAt(descriptor, (descriptor.length - 1) | 0) !== "V") {
            depth = (depth + 1) | 0;
          }
          break;
        }
        case 185: {
          offset = (offset + 1) | 0;
          const index = (byteAt(code, offset) << 8) | byteAt(code, (offset + 1) | 0);
          offset = (offset + 1) | 0;
          const descriptor = ByteCodeUtil.getInvocationDescriptor(constants, index);
          consume((1 + ByteCodeUtil.countMethodParameters(descriptor)) | 0);
          offset = (offset + 2) | 0;
          if (ByteCodeUtil.charAt(descriptor, (descriptor.length - 1) | 0) !== "V") {
            depth = (depth + 1) | 0;
          }
          break;
        }
        case 186: {
          offset = (offset + 1) | 0;
          const index = (byteAt(code, offset) << 8) | byteAt(code, (offset + 1) | 0);
          offset = (offset + 1) | 0;
          const descriptor = ByteCodeUtil.getInvocationDescriptor(constants, index);
          consume(ByteCodeUtil.countMethodParameters(descriptor));
          offset = (offset + 2) | 0;
          if (ByteCodeUtil.charAt(descriptor, (descriptor.length - 1) | 0) !== "V") {
            depth = (depth + 1) | 0;
          }
          break;
        }
        case 196:
          offset = (offset + 1) | 0;
          opcode = byteAt(code, offset);
          if (opcode === 132) {
            offset = (offset + 4) | 0;
          } else {
            offset = (offset + 2) | 0;
            switch (opcode) {
              case 21:
              case 22:
              case 23:
              case 24:
              case 25:
                depth = (depth + 1) | 0;
                break;
              case 54:
              case 55:
              case 56:
              case 57:
              case 58:
                consume(1);
                break;
              case 169:
                break;
            }
          }
          break;
        case 197:
          offset = (offset + 3) | 0;
          consume(byteAt(code, offset));
          depth = (depth + 1) | 0;
          break;
        case 201:
          offset = (offset + 8) | 0;
          depth = (depth + 1) | 0;
          break;
        case 200:
          offset = (offset + 4) | 0;
          break;
      }
    }

    return minDepth;
  }

  private static getStackAnalysisInputs(
    basicBlock: BasicBlock,
  ): readonly [ConstantPool | null, Uint8Array] {
    if (basicBlock === null) {
      throw javaError("NullPointerException");
    }
    const controlFlowGraph = basicBlock.getControlFlowGraph();
    if (controlFlowGraph === null) {
      throw javaError("NullPointerException");
    }
    const method = controlFlowGraph.getMethod();
    if (method === null) {
      throw javaError("NullPointerException");
    }
    const constants = method.getConstants();
    const attributeCode = method.getAttribute<AttributeCode>("Code");
    if (attributeCode === null) {
      throw javaError("NullPointerException");
    }
    const code = attributeCode.getCode();
    if (code === null) {
      throw javaError("NullPointerException");
    }
    return [constants, code];
  }

  private static getInvocationDescriptor(
    constants: ConstantPool | null,
    index: number,
  ): string {
    if (constants === null) {
      throw javaError("NullPointerException");
    }
    const memberRef = constants.getConstant<ConstantMemberRef>(index);
    if (memberRef !== null && !(memberRef instanceof ConstantMemberRef)) {
      throw javaError("ClassCastException");
    }
    if (memberRef === null) {
      throw javaError("NullPointerException");
    }
    const nameAndType = constants.getConstant<ConstantNameAndType>(
      memberRef.getNameAndTypeIndex(),
    );
    if (nameAndType !== null && !(nameAndType instanceof ConstantNameAndType)) {
      throw javaError("ClassCastException");
    }
    if (nameAndType === null) {
      throw javaError("NullPointerException");
    }
    const descriptor = constants.getConstantUtf8(
      nameAndType.getDescriptorIndex(),
    );
    if (descriptor === null) {
      throw javaError("NullPointerException");
    }
    return descriptor;
  }

  private static countMethodParameters(descriptor: string): number {
    let count = 0;
    let index = 2;
    let character = ByteCodeUtil.charAt(descriptor, 1);

    while (character !== ")") {
      while (character === "[") {
        character = ByteCodeUtil.charAt(descriptor, index);
        index = (index + 1) | 0;
      }
      if (character === "L") {
        do {
          character = ByteCodeUtil.charAt(descriptor, index);
          index = (index + 1) | 0;
        } while (character !== ";");
      }
      character = ByteCodeUtil.charAt(descriptor, index);
      index = (index + 1) | 0;
      count = (count + 1) | 0;
    }

    return count;
  }

  private static charAt(value: string, index: number): string {
    if (value === null) {
      throw javaError("NullPointerException");
    }
    if (index < 0 || index >= value.length) {
      throw javaError(
        "StringIndexOutOfBoundsException",
        `Index ${index} out of bounds for length ${value.length}`,
      );
    }
    return value[index] as string;
  }

  private static getCode(basicBlock: BasicBlock): Uint8Array {
    if (basicBlock === null) {
      throw javaError("NullPointerException");
    }
    const controlFlowGraph = basicBlock.getControlFlowGraph();
    if (controlFlowGraph === null) {
      throw javaError("NullPointerException");
    }
    const method = controlFlowGraph.getMethod();
    if (method === null) {
      throw javaError("NullPointerException");
    }
    const attributeCode = method.getAttribute<AttributeCode>("Code");
    if (attributeCode === null) {
      throw javaError("NullPointerException");
    }
    const code = attributeCode.getCode();
    if (code === null) {
      throw javaError("NullPointerException");
    }
    return code;
  }

  private static skipOperands(
    code: Uint8Array,
    initialOffset: number,
    initialOpcode: number,
  ): number {
    let offset = initialOffset;
    let opcode = initialOpcode;

    switch (opcode) {
      case 16:
      case 18:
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
      case 188:
        offset = (offset + 1) | 0;
        break;
      case 17:
      case 19:
      case 20:
      case 132:
      case 178:
      case 179:
      case 187:
      case 180:
      case 181:
      case 182:
      case 183:
      case 184:
      case 189:
      case 192:
      case 193:
        offset = (offset + 2) | 0;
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
      case 198:
      case 199: {
        offset = (offset + 1) | 0;
        const high = byteAt(code, offset);
        offset = (offset + 1) | 0;
        const low = byteAt(code, offset);
        const deltaOffset = (((high << 8) | low) << 16) >> 16;

        if (deltaOffset > 0) {
          offset = (offset + deltaOffset - 3) | 0;
        }
        break;
      }
      case 200: {
        offset = (offset + 1) | 0;
        const deltaOffset = readInt(code, offset);
        offset = (offset + 3) | 0;

        if (deltaOffset > 0) {
          offset = (offset + deltaOffset - 5) | 0;
        }
        break;
      }
      case 168:
        offset = (offset + 2) | 0;
        break;
      case 197:
        offset = (offset + 3) | 0;
        break;
      case 185:
      case 186:
        offset = (offset + 4) | 0;
        break;
      case 201:
        offset = (offset + 4) | 0;
        break;
      case 170: {
        offset = ((offset + 4) | 0) & 0xfffc;
        offset = (offset + 4) | 0;
        const low = readInt(code, offset);
        offset = (offset + 4) | 0;
        const high = readInt(code, offset);
        offset = (offset + 4) | 0;
        const count = (high - low + 1) | 0;
        offset = (offset + Math.imul(4, count) - 1) | 0;
        break;
      }
      case 171: {
        offset = ((offset + 4) | 0) & 0xfffc;
        offset = (offset + 4) | 0;
        const count = readInt(code, offset);
        offset = (offset + 4) | 0;
        offset = (offset + Math.imul(8, count) - 1) | 0;
        break;
      }
      case 196:
        offset = (offset + 1) | 0;
        opcode = byteAt(code, offset);
        if (opcode === 132) {
          offset = (offset + 4) | 0;
        } else {
          offset = (offset + 2) | 0;
        }
        break;
    }

    return offset;
  }
}
