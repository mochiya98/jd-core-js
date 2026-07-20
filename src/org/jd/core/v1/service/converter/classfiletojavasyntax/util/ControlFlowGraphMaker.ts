/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { ConstantPool } from "../../../../model/classfile/ConstantPool.ts";
import { Method } from "../../../../model/classfile/Method.ts";
import type { Attribute } from "../../../../model/classfile/attribute/Attribute.ts";
import { AttributeCode } from "../../../../model/classfile/attribute/AttributeCode.ts";
import { AttributeLineNumberTable } from "../../../../model/classfile/attribute/AttributeLineNumberTable.ts";
import { CodeException } from "../../../../model/classfile/attribute/CodeException.ts";
import { LineNumber } from "../../../../model/classfile/attribute/LineNumber.ts";
import { ConstantMemberRef } from "../../../../model/classfile/constant/ConstantMemberRef.ts";
import { ConstantNameAndType } from "../../../../model/classfile/constant/ConstantNameAndType.ts";
import { DefaultList } from "../../../../util/DefaultList.ts";
import {
  BasicBlock,
  type BasicBlockSwitchCase,
} from "../model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../model/cfg/ControlFlowGraph.ts";
import { ByteCodeUtil } from "./ByteCodeUtil.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function checkIndex(length: number, index: number): void {
  if (!Number.isInteger(index) || index < 0 || index >= length) {
    throw javaError(
      "ArrayIndexOutOfBoundsException",
      `Index ${index} out of bounds for length ${length}`,
    );
  }
}

function arrayGet<T>(array: ArrayLike<T>, index: number): T {
  checkIndex(array.length, index);
  return array[index] as T;
}

function arraySet<T>(array: T[], index: number, value: T): void {
  checkIndex(array.length, index);
  array[index] = value;
}

function byteAt(code: Uint8Array, offset: number): number {
  return arrayGet(code, offset);
}

function readSignedShort(code: Uint8Array, offset: number): number {
  return (((byteAt(code, offset) << 8) | byteAt(code, (offset + 1) | 0)) << 16) >> 16;
}

function readInt(code: Uint8Array, offset: number): number {
  return (
    (byteAt(code, offset) << 24) |
    (byteAt(code, (offset + 1) | 0) << 16) |
    (byteAt(code, (offset + 2) | 0) << 8) |
    byteAt(code, (offset + 3) | 0)
  );
}

function requireAttributeCode(attribute: Attribute | null): AttributeCode | null {
  if (attribute !== null && !(attribute instanceof AttributeCode)) {
    throw javaError("ClassCastException");
  }
  return attribute;
}

function requireLineNumberTable(
  attribute: Attribute | null,
): AttributeLineNumberTable | null {
  if (attribute !== null && !(attribute instanceof AttributeLineNumberTable)) {
    throw javaError("ClassCastException");
  }
  return attribute;
}

function requireConstants(constants: ConstantPool | null): ConstantPool {
  if (constants === null) {
    throw javaError("NullPointerException");
  }
  return constants;
}

function requireCode(code: Uint8Array | null): Uint8Array {
  if (code === null) {
    throw javaError("NullPointerException");
  }
  return code;
}

function requireMemberRef(value: unknown): ConstantMemberRef {
  if (!(value instanceof ConstantMemberRef)) {
    if (value === null) {
      throw javaError("NullPointerException");
    }
    throw javaError("ClassCastException");
  }
  return value;
}

function requireNameAndType(value: unknown): ConstantNameAndType {
  if (!(value instanceof ConstantNameAndType)) {
    if (value === null) {
      throw javaError("NullPointerException");
    }
    throw javaError("ClassCastException");
  }
  return value;
}

function requireString(value: string | null): string {
  if (value === null) {
    throw javaError("NullPointerException");
  }
  return value;
}

function javaCharAt(value: string, index: number): string {
  checkIndex(value.length, index);
  return value.charAt(index);
}

function requireCodeException(value: CodeException | null): CodeException {
  if (value === null) {
    throw javaError("NullPointerException");
  }
  return value;
}

function requireLineNumber(value: LineNumber | null): LineNumber {
  if (value === null) {
    throw javaError("NullPointerException");
  }
  return value;
}

function requireBasicBlock(value: BasicBlock | null): BasicBlock {
  if (value === null) {
    throw javaError("NullPointerException");
  }
  return value;
}

function requireNumberArray(value: number[] | null): number[] {
  if (value === null) {
    throw javaError("NullPointerException");
  }
  return value;
}

interface CodeExceptionCacheEntry {
  readonly key: CodeException;
  readonly value: BasicBlock;
}

function getCachedTryDeclaration(
  cache: readonly CodeExceptionCacheEntry[],
  codeException: CodeException,
): BasicBlock | null {
  for (const entry of cache) {
    if (codeException.equals(entry.key)) {
      return entry.value;
    }
  }
  return null;
}

export class ControlFlowGraphMakerCodeExceptionComparator {
  public compare(ce1: CodeException, ce2: CodeException): number {
    let comparison = (ce1.getStartPc() - ce2.getStartPc()) | 0;
    if (comparison === 0) {
      comparison = (ce1.getEndPc() - ce2.getEndPc()) | 0;
    }
    return comparison;
  }
}

export class ControlFlowGraphMaker {
  protected static readonly MARK = BasicBlock.END;
  protected static readonly CODE_EXCEPTION_COMPARATOR =
    new ControlFlowGraphMakerCodeExceptionComparator();

  public static readonly CodeExceptionComparator =
    ControlFlowGraphMakerCodeExceptionComparator;

  public static make(method: Method): ControlFlowGraph | null {
    if (method === null) {
      throw javaError("NullPointerException");
    }

    const attributeCode = requireAttributeCode(
      method.getAttribute<AttributeCode>("Code"),
    );

    if (attributeCode === null) {
      return null;
    }

    const constants = method.getConstants();
    const code = requireCode(attributeCode.getCode());
    const length = code.length;
    const map = new Array<BasicBlock | null>(length).fill(null);
    const types = new Array<string>(length).fill("\0");
    const nextOffsets = new Array<number>(length).fill(0);
    const branchOffsets = new Array<number>(length).fill(0);
    const switchValues = new Array<number[] | null>(length).fill(null);
    const switchOffsets = new Array<number[] | null>(length).fill(null);

    arraySet(map, 0, ControlFlowGraphMaker.MARK);

    let lastOffset = 0;
    let lastStatementOffset = -1;

    for (let offset = 0; offset < length; offset = (offset + 1) | 0) {
      arraySet(nextOffsets, lastOffset, offset);
      lastOffset = offset;

      let opcode = byteAt(code, offset);

      switch (opcode) {
        case 16:
        case 18:
        case 21:
        case 22:
        case 23:
        case 24:
        case 25:
        case 188:
          offset = (offset + 1) | 0;
          break;
        case 54:
        case 55:
        case 56:
        case 57:
        case 58:
          offset = (offset + 1) | 0;
          lastStatementOffset = offset;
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
        case 79:
        case 80:
        case 81:
        case 82:
        case 83:
        case 84:
        case 85:
        case 86:
        case 87:
        case 88:
        case 194:
        case 195:
          lastStatementOffset = offset;
          break;
        case 169:
          offset = (offset + 1) | 0;
          arraySet(types, offset, "R");
          if (((offset + 1) | 0) < length) {
            arraySet(map, (offset + 1) | 0, ControlFlowGraphMaker.MARK);
          }
          lastStatementOffset = offset;
          break;
        case 179:
        case 181:
          offset = (offset + 2) | 0;
          lastStatementOffset = offset;
          break;
        case 182:
        case 183:
        case 184: {
          const constantIndex =
            (byteAt(code, (offset + 1) | 0) << 8) |
            byteAt(code, (offset + 2) | 0);
          offset = (offset + 2) | 0;
          const constantMemberRef = requireMemberRef(
            requireConstants(constants).getConstant(constantIndex),
          );
          const constantNameAndType = requireNameAndType(
            requireConstants(constants).getConstant(constantMemberRef.getNameAndTypeIndex()),
          );
          const descriptor = requireString(
            requireConstants(constants).getConstantUtf8(constantNameAndType.getDescriptorIndex()),
          );
          if (javaCharAt(descriptor, descriptor.length - 1) === "V") {
            lastStatementOffset = offset;
          }
          break;
        }
        case 185:
        case 186: {
          const constantIndex =
            (byteAt(code, (offset + 1) | 0) << 8) |
            byteAt(code, (offset + 2) | 0);
          const constantMemberRef = requireMemberRef(
            requireConstants(constants).getConstant(constantIndex),
          );
          const constantNameAndType = requireNameAndType(
            requireConstants(constants).getConstant(constantMemberRef.getNameAndTypeIndex()),
          );
          const descriptor = requireString(
            requireConstants(constants).getConstantUtf8(constantNameAndType.getDescriptorIndex()),
          );
          offset = (offset + 4) | 0;
          if (javaCharAt(descriptor, descriptor.length - 1) === "V") {
            lastStatementOffset = offset;
          }
          break;
        }
        case 132: {
          offset = (offset + 2) | 0;
          const index = byteAt(code, (offset - 1) | 0);
          if (
            ((lastStatementOffset + 3) | 0) === offset &&
            !ControlFlowGraphMaker.checkILOADForIINC(code, offset, index)
          ) {
            lastStatementOffset = offset;
          }
          break;
        }
        case 17:
        case 19:
        case 20:
        case 178:
        case 180:
        case 187:
        case 189:
        case 192:
        case 193:
          offset = (offset + 2) | 0;
          break;
        case 167: {
          const type = ((lastStatementOffset + 1) | 0) === offset ? "g" : "G";
          if (lastStatementOffset !== -1) {
            arraySet(
              map,
              (lastStatementOffset + 1) | 0,
              ControlFlowGraphMaker.MARK,
            );
          }
          arraySet(types, offset, type);
          const branchOffset = (offset + readSignedShort(code, (offset + 1) | 0)) | 0;
          offset = (offset + 2) | 0;
          arraySet(map, branchOffset, ControlFlowGraphMaker.MARK);
          arraySet(types, offset, type);
          arraySet(branchOffsets, offset, branchOffset);
          if (((offset + 1) | 0) < length) {
            arraySet(map, (offset + 1) | 0, ControlFlowGraphMaker.MARK);
          }
          lastStatementOffset = offset;
          break;
        }
        case 168: {
          if (lastStatementOffset !== -1) {
            arraySet(
              map,
              (lastStatementOffset + 1) | 0,
              ControlFlowGraphMaker.MARK,
            );
          }
          arraySet(types, offset, "j");
          const branchOffset = (offset + readSignedShort(code, (offset + 1) | 0)) | 0;
          offset = (offset + 2) | 0;
          arraySet(map, branchOffset, ControlFlowGraphMaker.MARK);
          arraySet(types, offset, "j");
          arraySet(branchOffsets, offset, branchOffset);
          if (((offset + 1) | 0) < length) {
            arraySet(map, (offset + 1) | 0, ControlFlowGraphMaker.MARK);
          }
          lastStatementOffset = offset;
          break;
        }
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
        case 198:
        case 199: {
          if (lastStatementOffset !== -1) {
            arraySet(
              map,
              (lastStatementOffset + 1) | 0,
              ControlFlowGraphMaker.MARK,
            );
          }
          const branchOffset = (offset + readSignedShort(code, (offset + 1) | 0)) | 0;
          offset = (offset + 2) | 0;
          arraySet(map, branchOffset, ControlFlowGraphMaker.MARK);
          arraySet(types, offset, "c");
          arraySet(branchOffsets, offset, branchOffset);
          if (((offset + 1) | 0) < length) {
            arraySet(map, (offset + 1) | 0, ControlFlowGraphMaker.MARK);
          }
          lastStatementOffset = offset;
          break;
        }
        case 170: {
          let i = ((offset + 4) & 0xfffc) | 0;
          const defaultOffset = (offset + readInt(code, i)) | 0;
          i = (i + 4) | 0;
          arraySet(map, defaultOffset, ControlFlowGraphMaker.MARK);
          const low = readInt(code, i);
          i = (i + 4) | 0;
          const high = readInt(code, i);
          i = (i + 4) | 0;
          const count = (high - low + 2) | 0;
          if (count < 0) {
            throw javaError("NegativeArraySizeException", String(count));
          }
          const values = new Array<number>(count).fill(0);
          const offsets = new Array<number>(count).fill(0);
          arraySet(offsets, 0, defaultOffset);
          for (let j = 1; j < count; j = (j + 1) | 0) {
            arraySet(values, j, (low + j - 1) | 0);
            const branchOffset = (offset + readInt(code, i)) | 0;
            i = (i + 4) | 0;
            arraySet(offsets, j, branchOffset);
            arraySet(map, branchOffset, ControlFlowGraphMaker.MARK);
          }
          offset = (i - 1) | 0;
          arraySet(types, offset, "s");
          arraySet(switchValues, offset, values);
          arraySet(switchOffsets, offset, offsets);
          lastStatementOffset = offset;
          break;
        }
        case 171: {
          let i = ((offset + 4) & 0xfffc) | 0;
          const defaultOffset = (offset + readInt(code, i)) | 0;
          i = (i + 4) | 0;
          arraySet(map, defaultOffset, ControlFlowGraphMaker.MARK);
          const npairs = readInt(code, i);
          i = (i + 4) | 0;
          const count = (npairs + 1) | 0;
          if (count < 0) {
            throw javaError("NegativeArraySizeException", String(count));
          }
          const values = new Array<number>(count).fill(0);
          const offsets = new Array<number>(count).fill(0);
          arraySet(offsets, 0, defaultOffset);
          for (let j = 1; j <= npairs; j = (j + 1) | 0) {
            arraySet(values, j, readInt(code, i));
            i = (i + 4) | 0;
            const branchOffset = (offset + readInt(code, i)) | 0;
            i = (i + 4) | 0;
            arraySet(offsets, j, branchOffset);
            arraySet(map, branchOffset, ControlFlowGraphMaker.MARK);
          }
          offset = (i - 1) | 0;
          arraySet(types, offset, "s");
          arraySet(switchValues, offset, values);
          arraySet(switchOffsets, offset, offsets);
          lastStatementOffset = offset;
          break;
        }
        case 172:
        case 173:
        case 174:
        case 175:
        case 176:
          arraySet(types, offset, "v");
          if (((offset + 1) | 0) < length) {
            arraySet(map, (offset + 1) | 0, ControlFlowGraphMaker.MARK);
          }
          lastStatementOffset = offset;
          break;
        case 177:
          if (lastStatementOffset !== -1) {
            arraySet(
              map,
              (lastStatementOffset + 1) | 0,
              ControlFlowGraphMaker.MARK,
            );
          }
          arraySet(types, offset, "r");
          if (((offset + 1) | 0) < length) {
            arraySet(map, (offset + 1) | 0, ControlFlowGraphMaker.MARK);
          }
          lastStatementOffset = offset;
          break;
        case 191:
          arraySet(types, offset, "t");
          if (((offset + 1) | 0) < length) {
            arraySet(map, (offset + 1) | 0, ControlFlowGraphMaker.MARK);
          }
          lastStatementOffset = offset;
          break;
        case 196:
          opcode = byteAt(code, (offset + 1) | 0);
          offset = (offset + 1) | 0;
          switch (opcode) {
            case 132: {
              offset = (offset + 4) | 0;
              const index =
                (byteAt(code, (offset - 3) | 0) << 8) |
                byteAt(code, (offset - 2) | 0);
              if (
                ((lastStatementOffset + 6) | 0) === offset &&
                !ControlFlowGraphMaker.checkILOADForIINC(code, offset, index)
              ) {
                lastStatementOffset = offset;
              }
              break;
            }
            case 169:
              offset = (offset + 2) | 0;
              arraySet(types, offset, "R");
              if (((offset + 1) | 0) < length) {
                arraySet(map, (offset + 1) | 0, ControlFlowGraphMaker.MARK);
              }
              lastStatementOffset = offset;
              break;
            case 54:
            case 55:
            case 56:
            case 57:
            case 58:
              lastStatementOffset = (offset + 2) | 0;
              offset = (offset + 2) | 0;
              break;
            default:
              offset = (offset + 2) | 0;
              break;
          }
          break;
        case 197:
          offset = (offset + 3) | 0;
          break;
        case 200: {
          const type = ((lastStatementOffset + 1) | 0) === offset ? "g" : "G";
          arraySet(types, offset, type);
          const branchOffset = (offset + readInt(code, (offset + 1) | 0)) | 0;
          offset = (offset + 4) | 0;
          arraySet(map, branchOffset, ControlFlowGraphMaker.MARK);
          arraySet(types, offset, type);
          arraySet(branchOffsets, offset, branchOffset);
          if (((offset + 1) | 0) < length) {
            arraySet(map, (offset + 1) | 0, ControlFlowGraphMaker.MARK);
          }
          lastStatementOffset = offset;
          break;
        }
        case 201: {
          if (lastStatementOffset !== -1) {
            arraySet(
              map,
              (lastStatementOffset + 1) | 0,
              ControlFlowGraphMaker.MARK,
            );
          }
          arraySet(types, offset, "j");
          const branchOffset = (offset + readInt(code, (offset + 1) | 0)) | 0;
          offset = (offset + 4) | 0;
          arraySet(map, branchOffset, ControlFlowGraphMaker.MARK);
          arraySet(types, offset, "j");
          arraySet(branchOffsets, offset, branchOffset);
          if (((offset + 1) | 0) < length) {
            arraySet(map, (offset + 1) | 0, ControlFlowGraphMaker.MARK);
          }
          lastStatementOffset = offset;
          break;
        }
        default:
          break;
      }
    }

    arraySet(nextOffsets, lastOffset, length);

    const codeExceptions = attributeCode.getExceptionTable();
    if (codeExceptions !== null) {
      for (const nullableCodeException of codeExceptions) {
        const codeException = requireCodeException(nullableCodeException);
        arraySet(map, codeException.getStartPc(), ControlFlowGraphMaker.MARK);
        arraySet(map, codeException.getHandlerPc(), ControlFlowGraphMaker.MARK);
      }
    }

    const cfg = new ControlFlowGraph(method);
    const attributeLineNumberTable = requireLineNumberTable(
      attributeCode.getAttribute<AttributeLineNumberTable>("LineNumberTable"),
    );

    if (attributeLineNumberTable !== null) {
      const lineNumberTable = attributeLineNumberTable.getLineNumberTable();
      if (lineNumberTable === null) {
        throw javaError("NullPointerException");
      }

      const offsetToLineNumbers = new Array<number>(length).fill(0);
      let offset = 0;
      let lineNumber = requireLineNumber(arrayGet(lineNumberTable, 0)).getLineNumber();

      for (let i = 1; i < lineNumberTable.length; i = (i + 1) | 0) {
        const lineNumberEntry = requireLineNumber(arrayGet(lineNumberTable, i));
        const toIndex = lineNumberEntry.getStartPc();

        while (offset < toIndex) {
          arraySet(offsetToLineNumbers, offset, lineNumber);
          offset = (offset + 1) | 0;
        }

        if (lineNumber > lineNumberEntry.getLineNumber()) {
          arraySet(map, offset, ControlFlowGraphMaker.MARK);
        }

        lineNumber = lineNumberEntry.getLineNumber();
      }

      while (offset < length) {
        arraySet(offsetToLineNumbers, offset, lineNumber);
        offset = (offset + 1) | 0;
      }

      cfg.setOffsetToLineNumbers(offsetToLineNumbers);
    }

    lastOffset = 0;
    const startBasicBlock = cfg.newBasicBlock(BasicBlock.TYPE_START, 0, 0);

    for (
      let offset = arrayGet(nextOffsets, 0);
      offset < length;
      offset = arrayGet(nextOffsets, offset)
    ) {
      if (arrayGet(map, offset) !== null) {
        arraySet(map, lastOffset, cfg.newBasicBlock(lastOffset, offset));
        lastOffset = offset;
      }
    }

    arraySet(map, lastOffset, cfg.newBasicBlock(lastOffset, length));

    const list = cfg.getBasicBlocks();
    const basicBlocks = new DefaultList<BasicBlock>(list.size());
    let successor = list.get(1);
    startBasicBlock.setNext(successor);
    successor.getPredecessors().add(startBasicBlock);

    for (let i = 1; i < list.size(); i = (i + 1) | 0) {
      const basicBlock = list.get(i);
      const lastInstructionOffset = (basicBlock.getToOffset() - 1) | 0;

      switch (arrayGet(types, lastInstructionOffset)) {
        case "g":
          basicBlock.setType(BasicBlock.TYPE_GOTO);
          successor = requireBasicBlock(
            arrayGet(map, arrayGet(branchOffsets, lastInstructionOffset)),
          );
          basicBlock.setNext(successor);
          successor.getPredecessors().add(basicBlock);
          break;
        case "G":
          basicBlock.setType(BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR);
          successor = requireBasicBlock(
            arrayGet(map, arrayGet(branchOffsets, lastInstructionOffset)),
          );
          basicBlock.setNext(successor);
          successor.getPredecessors().add(basicBlock);
          break;
        case "t":
          basicBlock.setType(BasicBlock.TYPE_THROW);
          basicBlock.setNext(BasicBlock.END);
          break;
        case "r":
          basicBlock.setType(BasicBlock.TYPE_RETURN);
          basicBlock.setNext(BasicBlock.END);
          break;
        case "c":
          basicBlock.setType(BasicBlock.TYPE_CONDITIONAL_BRANCH);
          successor = requireBasicBlock(arrayGet(map, basicBlock.getToOffset()));
          basicBlock.setNext(successor);
          successor.getPredecessors().add(basicBlock);
          successor = requireBasicBlock(
            arrayGet(map, arrayGet(branchOffsets, lastInstructionOffset)),
          );
          basicBlock.setBranch(successor);
          successor.getPredecessors().add(basicBlock);
          break;
        case "s": {
          basicBlock.setType(BasicBlock.TYPE_SWITCH_DECLARATION);
          const values = requireNumberArray(
            arrayGet(switchValues, lastInstructionOffset),
          );
          const offsets = requireNumberArray(
            arrayGet(switchOffsets, lastInstructionOffset),
          );
          const switchCases = new DefaultList<BasicBlockSwitchCase>(
            offsets.length,
          );
          const defaultOffset = arrayGet(offsets, 0);
          let basicBlockCase = requireBasicBlock(arrayGet(map, defaultOffset));
          switchCases.add(new BasicBlock.SwitchCase(basicBlockCase));
          basicBlockCase.getPredecessors().add(basicBlock);

          for (let j = 1; j < offsets.length; j = (j + 1) | 0) {
            const caseOffset = arrayGet(offsets, j);
            if (caseOffset !== defaultOffset) {
              basicBlockCase = requireBasicBlock(arrayGet(map, caseOffset));
              switchCases.add(
                new BasicBlock.SwitchCase(arrayGet(values, j), basicBlockCase),
              );
              basicBlockCase.getPredecessors().add(basicBlock);
            }
          }

          basicBlock.setSwitchCases(switchCases);
          break;
        }
        case "j":
          basicBlock.setType(BasicBlock.TYPE_JSR);
          successor = requireBasicBlock(arrayGet(map, basicBlock.getToOffset()));
          basicBlock.setNext(successor);
          successor.getPredecessors().add(basicBlock);
          successor = requireBasicBlock(
            arrayGet(map, arrayGet(branchOffsets, lastInstructionOffset)),
          );
          basicBlock.setBranch(successor);
          successor.getPredecessors().add(basicBlock);
          break;
        case "R":
          basicBlock.setType(BasicBlock.TYPE_RET);
          basicBlock.setNext(BasicBlock.END);
          break;
        case "v":
          basicBlock.setType(BasicBlock.TYPE_RETURN_VALUE);
          basicBlock.setNext(BasicBlock.END);
          break;
        default:
          basicBlock.setType(BasicBlock.TYPE_STATEMENTS);
          successor = requireBasicBlock(arrayGet(map, basicBlock.getToOffset()));
          basicBlock.setNext(successor);
          successor.getPredecessors().add(basicBlock);
          basicBlocks.add(basicBlock);
          break;
      }
    }

    if (codeExceptions !== null) {
      const cache: CodeExceptionCacheEntry[] = [];
      const constantPool = method.getConstants();
      const handlerPcToStartPc = branchOffsets;
      const handlerPcMarks = types;

      codeExceptions.sort((left, right) =>
        ControlFlowGraphMaker.CODE_EXCEPTION_COMPARATOR.compare(
          requireCodeException(left),
          requireCodeException(right),
        ),
      );

      for (const nullableCodeException of codeExceptions) {
        const codeException = requireCodeException(nullableCodeException);
        const startPc = codeException.getStartPc();
        const handlerPc = codeException.getHandlerPc();

        if (startPc !== handlerPc) {
          const previousStartPc = arrayGet(handlerPcToStartPc, handlerPc);
          if (
            arrayGet(handlerPcMarks, handlerPc) !== "T" ||
            startPc <=
              requireBasicBlock(arrayGet(map, previousStartPc)).getFromOffset()
          ) {
            const catchType = codeException.getCatchType();
            let tryDeclaration = getCachedTryDeclaration(cache, codeException);

            if (tryDeclaration === null) {
              const endPc = codeException.getEndPc();
              const start = requireBasicBlock(arrayGet(map, startPc));

              tryDeclaration = cfg.newBasicBlock(
                BasicBlock.TYPE_TRY_DECLARATION,
                startPc,
                endPc,
              );
              tryDeclaration.setNext(start);

              const tryPredecessors = tryDeclaration.getPredecessors();
              const startPredecessors = start.getPredecessors();
              const iterator = startPredecessors.iterator();

              while (iterator.hasNext()) {
                const predecessor = iterator.next();
                if (!start.contains(predecessor)) {
                  predecessor.replace(start, tryDeclaration);
                  tryPredecessors.add(predecessor);
                  iterator.remove();
                }
              }

              startPredecessors.add(tryDeclaration);
              arraySet(map, startPc, tryDeclaration);
              cache.push({ key: codeException, value: tryDeclaration });
            }

            const internalThrowableName =
              catchType === 0
                ? null
                : requireConstants(constantPool).getConstantTypeName(catchType);
            const handlerBasicBlock = requireBasicBlock(
              arrayGet(map, handlerPc),
            );
            tryDeclaration.addExceptionHandler(
              internalThrowableName,
              handlerBasicBlock,
            );
            handlerBasicBlock.getPredecessors().add(tryDeclaration);
            arraySet(handlerPcToStartPc, handlerPc, startPc);
            arraySet(handlerPcMarks, handlerPc, "T");
          }
        }
      }
    }

    for (const basicBlock of basicBlocks) {
      const next = requireBasicBlock(basicBlock.getNext());

      if (
        basicBlock.getType() === BasicBlock.TYPE_STATEMENTS &&
        next.getPredecessors().size() === 1
      ) {
        if (
          next.getType() === BasicBlock.TYPE_GOTO &&
          ByteCodeUtil.evalStackDepth(constants, code, basicBlock) > 0
        ) {
          basicBlock.setType(BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR);
          basicBlock.setToOffset(next.getToOffset());
          basicBlock.setNext(next.getNext());
          const nextNext = requireBasicBlock(next.getNext());
          nextNext.getPredecessors().remove(next);
          nextNext.getPredecessors().add(basicBlock);
          next.setType(BasicBlock.TYPE_DELETED);
        } else if (
          next.getType() === BasicBlock.TYPE_CONDITIONAL_BRANCH &&
          ByteCodeUtil.evalStackDepth(constants, code, basicBlock) > 0
        ) {
          basicBlock.setType(BasicBlock.TYPE_CONDITIONAL_BRANCH);
          basicBlock.setToOffset(next.getToOffset());
          basicBlock.setNext(next.getNext());
          const nextNext = requireBasicBlock(next.getNext());
          nextNext.getPredecessors().remove(next);
          nextNext.getPredecessors().add(basicBlock);
          basicBlock.setBranch(next.getBranch());
          const branch = requireBasicBlock(next.getBranch());
          branch.getPredecessors().remove(next);
          branch.getPredecessors().add(basicBlock);
          next.setType(BasicBlock.TYPE_DELETED);
        }
      }
    }

    return cfg;
  }

  protected static checkILOADForIINC(
    code: Uint8Array,
    offset: number,
    index: number,
  ): boolean {
    offset = (offset + 1) | 0;
    if (offset < code.length) {
      const nextOpcode = byteAt(code, offset);

      if (nextOpcode === 21) {
        if (index === byteAt(code, (offset + 1) | 0)) {
          return true;
        }
      } else if (nextOpcode === ((26 + index) | 0)) {
        return true;
      }
    }

    return false;
  }
}
