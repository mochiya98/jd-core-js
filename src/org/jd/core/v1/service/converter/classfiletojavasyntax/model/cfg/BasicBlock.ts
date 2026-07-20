/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { DefaultList } from "../../../../../util/DefaultList.ts";
import type { JavaIterator } from "../../../../../util/DefaultList.ts";
import type { ControlFlowGraph } from "./ControlFlowGraph.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

/** Java-shaped identity set used for CFG predecessor collections. */
export class BasicBlockSet implements Iterable<BasicBlock> {
  protected readonly values = new Set<BasicBlock>();
  protected modCount = 0;

  public constructor(values?: Iterable<BasicBlock>) {
    if (values !== undefined) {
      this.addAll(values);
    }
  }

  public add(value: BasicBlock): boolean {
    const previousSize = this.values.size;
    this.values.add(value);
    if (this.values.size !== previousSize) {
      this.modCount++;
      return true;
    }
    return false;
  }

  public addAll(values: Iterable<BasicBlock>): boolean {
    let changed = false;
    for (const value of values) {
      changed = this.add(value) || changed;
    }
    return changed;
  }

  public contains(value: BasicBlock | null): boolean {
    return value !== null && this.values.has(value);
  }

  public remove(value: BasicBlock | null): boolean {
    if (value === null || !this.values.delete(value)) {
      return false;
    }
    this.modCount++;
    return true;
  }

  public removeAll(values: Iterable<BasicBlock>): boolean {
    let changed = false;
    for (const value of values) {
      changed = this.remove(value) || changed;
    }
    return changed;
  }

  public clear(): void {
    if (this.values.size !== 0) {
      this.values.clear();
      this.modCount++;
    }
  }

  public size(): number {
    return this.values.size;
  }

  public isEmpty(): boolean {
    return this.values.size === 0;
  }

  public iterator(): JavaIterator<BasicBlock> {
    const snapshot = Array.from(this.values);
    let cursor = 0;
    let lastReturned: BasicBlock | null = null;
    let expectedModCount = this.modCount;

    return {
      hasNext: (): boolean => cursor < snapshot.length,
      next: (): BasicBlock => {
        if (expectedModCount !== this.modCount) {
          throw javaError("ConcurrentModificationException");
        }
        if (cursor >= snapshot.length) {
          throw javaError("NoSuchElementException");
        }
        const value = snapshot[cursor] as BasicBlock;
        cursor++;
        lastReturned = value;
        return value;
      },
      remove: (): void => {
        if (lastReturned === null) {
          throw javaError("IllegalStateException");
        }
        if (expectedModCount !== this.modCount) {
          throw javaError("ConcurrentModificationException");
        }
        this.remove(lastReturned);
        lastReturned = null;
        expectedModCount = this.modCount;
      },
    };
  }

  public toString(): string {
    return `[${Array.from(this.values, (value) => String(value)).join(", ")}]`;
  }

  public [Symbol.iterator](): Iterator<BasicBlock> {
    const iterator = this.values.values();
    const expectedModCount = this.modCount;
    let remaining = this.values.size;

    return {
      next: (): IteratorResult<BasicBlock> => {
        if (remaining === 0) {
          return { done: true, value: undefined };
        }
        if (expectedModCount !== this.modCount) {
          throw javaError("ConcurrentModificationException");
        }
        remaining--;
        return iterator.next();
      },
    };
  }
}

class ImmutableBasicBlockSet extends BasicBlockSet {
  public override add(_value: BasicBlock): boolean {
    return false;
  }
}

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.model.cfg.BasicBlock. */
export class BasicBlock {
  public static readonly TYPE_DELETED = 0;
  public static readonly TYPE_START = 1 << 0;
  public static readonly TYPE_END = 1 << 1;
  public static readonly TYPE_STATEMENTS = 1 << 2;
  public static readonly TYPE_THROW = 1 << 3;
  public static readonly TYPE_RETURN = 1 << 4;
  public static readonly TYPE_RETURN_VALUE = 1 << 5;
  public static readonly TYPE_SWITCH_DECLARATION = 1 << 6;
  public static readonly TYPE_SWITCH = 1 << 7;
  public static readonly TYPE_SWITCH_BREAK = 1 << 8;
  public static readonly TYPE_TRY_DECLARATION = 1 << 9;
  public static readonly TYPE_TRY = 1 << 10;
  public static readonly TYPE_TRY_JSR = 1 << 11;
  public static readonly TYPE_TRY_ECLIPSE = 1 << 12;
  public static readonly TYPE_JSR = 1 << 13;
  public static readonly TYPE_RET = 1 << 14;
  public static readonly TYPE_CONDITIONAL_BRANCH = 1 << 15;
  public static readonly TYPE_IF = 1 << 16;
  public static readonly TYPE_IF_ELSE = 1 << 17;
  public static readonly TYPE_CONDITION = 1 << 18;
  public static readonly TYPE_CONDITION_OR = 1 << 19;
  public static readonly TYPE_CONDITION_AND = 1 << 20;
  public static readonly TYPE_CONDITION_TERNARY_OPERATOR = 1 << 21;
  public static readonly TYPE_LOOP = 1 << 22;
  public static readonly TYPE_LOOP_START = 1 << 23;
  public static readonly TYPE_LOOP_CONTINUE = 1 << 24;
  public static readonly TYPE_LOOP_END = 1 << 25;
  public static readonly TYPE_GOTO = 1 << 26;
  public static readonly TYPE_INFINITE_GOTO = 1 << 27;
  public static readonly TYPE_GOTO_IN_TERNARY_OPERATOR = 1 << 28;
  public static readonly TYPE_TERNARY_OPERATOR = 1 << 29;
  public static readonly TYPE_JUMP = 1 << 30;

  public static readonly GROUP_SINGLE_SUCCESSOR =
    BasicBlock.TYPE_START |
    BasicBlock.TYPE_STATEMENTS |
    BasicBlock.TYPE_TRY_DECLARATION |
    BasicBlock.TYPE_JSR |
    BasicBlock.TYPE_LOOP |
    BasicBlock.TYPE_IF |
    BasicBlock.TYPE_IF_ELSE |
    BasicBlock.TYPE_SWITCH |
    BasicBlock.TYPE_TRY |
    BasicBlock.TYPE_TRY_JSR |
    BasicBlock.TYPE_TRY_ECLIPSE |
    BasicBlock.TYPE_GOTO |
    BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR |
    BasicBlock.TYPE_TERNARY_OPERATOR;
  public static readonly GROUP_SYNTHETIC =
    BasicBlock.TYPE_START |
    BasicBlock.TYPE_END |
    BasicBlock.TYPE_CONDITIONAL_BRANCH |
    BasicBlock.TYPE_SWITCH_DECLARATION |
    BasicBlock.TYPE_TRY_DECLARATION |
    BasicBlock.TYPE_RET |
    BasicBlock.TYPE_GOTO |
    BasicBlock.TYPE_JUMP;
  public static readonly GROUP_CODE =
    BasicBlock.TYPE_STATEMENTS |
    BasicBlock.TYPE_THROW |
    BasicBlock.TYPE_RETURN |
    BasicBlock.TYPE_RETURN_VALUE |
    BasicBlock.TYPE_SWITCH_DECLARATION |
    BasicBlock.TYPE_CONDITIONAL_BRANCH |
    BasicBlock.TYPE_JSR |
    BasicBlock.TYPE_RET |
    BasicBlock.TYPE_SWITCH |
    BasicBlock.TYPE_GOTO |
    BasicBlock.TYPE_INFINITE_GOTO |
    BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR |
    BasicBlock.TYPE_CONDITION |
    BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR;
  public static readonly GROUP_END =
    BasicBlock.TYPE_END |
    BasicBlock.TYPE_THROW |
    BasicBlock.TYPE_RETURN |
    BasicBlock.TYPE_RETURN_VALUE |
    BasicBlock.TYPE_RET |
    BasicBlock.TYPE_SWITCH_BREAK |
    BasicBlock.TYPE_LOOP_START |
    BasicBlock.TYPE_LOOP_CONTINUE |
    BasicBlock.TYPE_LOOP_END |
    BasicBlock.TYPE_INFINITE_GOTO |
    BasicBlock.TYPE_JUMP;
  public static readonly GROUP_CONDITION =
    BasicBlock.TYPE_CONDITION |
    BasicBlock.TYPE_CONDITION_OR |
    BasicBlock.TYPE_CONDITION_AND |
    BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR;

  protected static readonly TYPE_NAMES = [
    "DELETED",
    "START",
    "END",
    "STATEMENTS",
    "THROW",
    "RETURN",
    "RETURN_VALUE",
    "SWITCH_DECLARATION",
    "SWITCH",
    "SWITCH_BREAK",
    "TRY_DECLARATION",
    "TRY",
    "TRY_JSR",
    "TYPE_TRY_ECLIPSE",
    "JSR",
    "RET",
    "CONDITIONAL_BRANCH",
    "IF",
    "IF_ELSE",
    "CONDITION",
    "CONDITION_OR",
    "CONDITION_AND",
    "CONDITION_TERNARY_OPERATOR",
    "LOOP",
    "LOOP_START",
    "LOOP_CONTINUE",
    "LOOP_END",
    "GOTO",
    "INFINITE_GOTO",
    "GOTO_IN_TERNARY_OP",
    "TERNARY_OP",
    "JUMP",
  ] as const;

  protected static readonly EMPTY_EXCEPTION_HANDLERS =
    DefaultList.emptyList<BasicBlockExceptionHandler>();
  protected static readonly EMPTY_SWITCH_CASES =
    DefaultList.emptyList<BasicBlockSwitchCase>();

  public static readonly ExceptionHandler: typeof BasicBlockExceptionHandler;
  public static readonly SwitchCase: typeof BasicBlockSwitchCase;
  public static readonly SWITCH_BREAK: BasicBlock;
  public static readonly LOOP_START: BasicBlock;
  public static readonly LOOP_CONTINUE: BasicBlock;
  public static readonly LOOP_END: BasicBlock;
  public static readonly END: BasicBlock;
  public static readonly RETURN: BasicBlock;

  protected controlFlowGraph: ControlFlowGraph | null;
  protected index: number;
  protected type: number;
  protected fromOffset: number;
  protected toOffset: number;
  protected next: BasicBlock | null;
  protected branch: BasicBlock | null;
  protected condition: BasicBlock | null;
  protected inverseConditionFlag: boolean;
  protected sub1: BasicBlock | null;
  protected sub2: BasicBlock | null;
  protected exceptionHandlers = BasicBlock.EMPTY_EXCEPTION_HANDLERS;
  protected switchCases = BasicBlock.EMPTY_SWITCH_CASES;
  protected predecessors: BasicBlockSet;

  public constructor(
    controlFlowGraph: ControlFlowGraph | null,
    index: number,
    original: BasicBlock,
  );
  public constructor(
    controlFlowGraph: ControlFlowGraph | null,
    index: number,
    original: BasicBlock,
    predecessors: BasicBlockSet,
  );
  public constructor(
    controlFlowGraph: ControlFlowGraph | null,
    index: number,
    type: number,
    fromOffset: number,
    toOffset: number,
    inverseCondition: boolean,
  );
  public constructor(
    controlFlowGraph: ControlFlowGraph | null,
    index: number,
    type: number,
    fromOffset: number,
    toOffset: number,
    inverseCondition: boolean,
    predecessors: BasicBlockSet,
  );
  public constructor(
    controlFlowGraph: ControlFlowGraph | null,
    index: number,
    originalOrType: BasicBlock | number,
    predecessorsOrFromOffset?: BasicBlockSet | number,
    toOffset?: number,
    inverseCondition?: boolean,
    predecessors?: BasicBlockSet,
  ) {
    this.controlFlowGraph = controlFlowGraph;
    this.index = index | 0;

    if (originalOrType instanceof BasicBlock) {
      const original = originalOrType;
      this.type = original.type;
      this.fromOffset = original.fromOffset;
      this.toOffset = original.toOffset;
      this.next = original.next;
      this.branch = original.branch;
      this.condition = original.condition;
      this.inverseConditionFlag = original.inverseConditionFlag;
      this.sub1 = original.sub1;
      this.sub2 = original.sub2;
      this.exceptionHandlers = original.exceptionHandlers;
      this.switchCases = original.switchCases;
      this.predecessors =
        predecessorsOrFromOffset instanceof BasicBlockSet
          ? predecessorsOrFromOffset
          : new BasicBlockSet();
      return;
    }

    this.type = originalOrType | 0;
    this.fromOffset = (predecessorsOrFromOffset as number) | 0;
    this.toOffset = (toOffset as number) | 0;
    const end = BasicBlock.END ?? null;
    this.next = end;
    this.branch = end;
    this.condition = end;
    this.sub1 = end;
    this.sub2 = end;
    this.predecessors = predecessors ?? new BasicBlockSet();
    this.inverseConditionFlag = inverseCondition === true;
  }

  public getControlFlowGraph(): ControlFlowGraph | null {
    return this.controlFlowGraph;
  }

  public getIndex(): number {
    return this.index;
  }

  public getType(): number {
    return this.type;
  }

  public setType(type: number): void {
    this.type = type | 0;
  }

  public getFromOffset(): number {
    return this.fromOffset;
  }

  public setFromOffset(fromOffset: number): void {
    this.fromOffset = fromOffset | 0;
  }

  public getToOffset(): number {
    return this.toOffset;
  }

  public setToOffset(toOffset: number): void {
    this.toOffset = toOffset | 0;
  }

  public getFirstLineNumber(): number {
    if (this.controlFlowGraph === null) {
      throw javaError("NullPointerException");
    }
    return this.controlFlowGraph.getLineNumber(this.fromOffset);
  }

  public getLastLineNumber(): number {
    if (this.controlFlowGraph === null) {
      throw javaError("NullPointerException");
    }
    return this.controlFlowGraph.getLineNumber((this.toOffset - 1) | 0);
  }

  public getNext(): BasicBlock | null {
    return this.next;
  }

  public setNext(next: BasicBlock | null): void {
    this.next = next;
  }

  public getBranch(): BasicBlock | null {
    return this.branch;
  }

  public setBranch(branch: BasicBlock | null): void {
    this.branch = branch;
  }

  public getExceptionHandlers(): DefaultList<BasicBlockExceptionHandler> {
    return this.exceptionHandlers;
  }

  public getSwitchCases(): DefaultList<BasicBlockSwitchCase> {
    return this.switchCases;
  }

  public setSwitchCases(switchCases: DefaultList<BasicBlockSwitchCase>): void {
    this.switchCases = switchCases;
  }

  public getCondition(): BasicBlock | null {
    return this.condition;
  }

  public setCondition(condition: BasicBlock | null): void {
    this.condition = condition;
  }

  public getSub1(): BasicBlock | null {
    return this.sub1;
  }

  public setSub1(sub1: BasicBlock | null): void {
    this.sub1 = sub1;
  }

  public getSub2(): BasicBlock | null {
    return this.sub2;
  }

  public setSub2(sub2: BasicBlock | null): void {
    this.sub2 = sub2;
  }

  public getPredecessors(): BasicBlockSet {
    return this.predecessors;
  }

  public mustInverseCondition(): boolean {
    return this.inverseConditionFlag;
  }

  public setInverseCondition(inverseCondition: boolean): void {
    this.inverseConditionFlag = inverseCondition;
  }

  public contains(basicBlock: BasicBlock | null): boolean {
    if (this.next === basicBlock || this.branch === basicBlock) {
      return true;
    }
    for (const exceptionHandler of this.exceptionHandlers) {
      if (exceptionHandler.getBasicBlock() === basicBlock) {
        return true;
      }
    }
    for (const switchCase of this.switchCases) {
      if (switchCase.getBasicBlock() === basicBlock) {
        return true;
      }
    }
    return this.sub1 === basicBlock || this.sub2 === basicBlock;
  }

  public replace(old: BasicBlock, nevv: BasicBlock): void;
  public replace(olds: BasicBlockSet, nevv: BasicBlock): void;
  public replace(oldOrOlds: BasicBlock | BasicBlockSet, nevv: BasicBlock): void {
    if (oldOrOlds instanceof BasicBlockSet) {
      const olds = oldOrOlds;
      if (olds.contains(this.next)) {
        this.next = nevv;
      }
      if (olds.contains(this.branch)) {
        this.branch = nevv;
      }
      for (const exceptionHandler of this.exceptionHandlers) {
        exceptionHandler.replace(olds, nevv);
      }
      for (const switchCase of this.switchCases) {
        switchCase.replace(olds, nevv);
      }
      if (olds.contains(this.sub1)) {
        this.sub1 = nevv;
      }
      if (olds.contains(this.sub2)) {
        this.sub2 = nevv;
      }
      this.predecessors.removeAll(olds);
      this.predecessors.add(nevv);
      return;
    }

    const old = oldOrOlds;
    if (this.next === old) {
      this.next = nevv;
    }
    if (this.branch === old) {
      this.branch = nevv;
    }
    for (const exceptionHandler of this.exceptionHandlers) {
      exceptionHandler.replace(old, nevv);
    }
    for (const switchCase of this.switchCases) {
      switchCase.replace(old, nevv);
    }
    if (this.sub1 === old) {
      this.sub1 = nevv;
    }
    if (this.sub2 === old) {
      this.sub2 = nevv;
    }
    if (this.predecessors.contains(old)) {
      this.predecessors.remove(old);
      if (nevv !== BasicBlock.END) {
        this.predecessors.add(nevv);
      }
    }
  }

  public addExceptionHandler(
    internalThrowableName: string | null,
    basicBlock: BasicBlock,
  ): void {
    if (this.exceptionHandlers === BasicBlock.EMPTY_EXCEPTION_HANDLERS) {
      this.exceptionHandlers = new DefaultList();
      this.exceptionHandlers.add(
        new BasicBlockExceptionHandler(internalThrowableName, basicBlock),
      );
      return;
    }

    for (const exceptionHandler of this.exceptionHandlers) {
      if (exceptionHandler.getBasicBlock() === basicBlock) {
        exceptionHandler.addInternalThrowableName(internalThrowableName);
        return;
      }
    }
    this.exceptionHandlers.add(
      new BasicBlockExceptionHandler(internalThrowableName, basicBlock),
    );
  }

  public inverseCondition(): void {
    switch (this.type) {
      case BasicBlock.TYPE_CONDITION:
      case BasicBlock.TYPE_CONDITION_TERNARY_OPERATOR:
      case BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR:
        this.inverseConditionFlag = !this.inverseConditionFlag;
        break;
      case BasicBlock.TYPE_CONDITION_AND:
        this.type = BasicBlock.TYPE_CONDITION_OR;
        this.requireSub1().inverseCondition();
        this.requireSub2().inverseCondition();
        break;
      case BasicBlock.TYPE_CONDITION_OR:
        this.type = BasicBlock.TYPE_CONDITION_AND;
        this.requireSub1().inverseCondition();
        this.requireSub2().inverseCondition();
        break;
      default:
        break;
    }
  }

  public matchType(types: number): boolean {
    return (this.type & (types | 0)) !== 0;
  }

  public getTypeName(): string {
    const index =
      this.type === 0
        ? 0
        : 32 - Math.clz32((this.type & -this.type) >>> 0);
    const typeName = BasicBlock.TYPE_NAMES[index];
    if (typeName === undefined) {
      throw javaError(
        "ArrayIndexOutOfBoundsException",
        `Index ${index} out of bounds for length ${BasicBlock.TYPE_NAMES.length}`,
      );
    }
    return typeName;
  }

  public toString(): string {
    let text =
      `BasicBlock{index=${this.index}, from=${this.fromOffset}, ` +
      `to=${this.toOffset}, type=${this.getTypeName()}, ` +
      `inverseCondition=${this.inverseConditionFlag}`;
    if (!this.predecessors.isEmpty()) {
      text += ", predecessors=[";
      const iterator = this.predecessors.iterator();
      if (iterator.hasNext()) {
        text += iterator.next().getIndex();
        while (iterator.hasNext()) {
          text += `, ${iterator.next().getIndex()}`;
        }
      }
      text += "]";
    }
    return `${text}}`;
  }

  public hashCode(): number {
    return (378887654 + this.index) | 0;
  }

  public equals(other: unknown): boolean {
    if (other === null) {
      throw javaError(
        "NullPointerException",
        'Cannot read field "index" because "<parameter1>" is null',
      );
    }
    if (!(other instanceof BasicBlock)) {
      const javaClass =
        typeof other === "string"
          ? "java.lang.String"
          : typeof other === "number"
            ? "java.lang.Double"
            : "java.lang.Object";
      const target =
        "org.jd.core.v1.service.converter.classfiletojavasyntax.model.cfg.BasicBlock";
      throw javaError(
        "ClassCastException",
        `class ${javaClass} cannot be cast to class ${target} ` +
          `(${javaClass} is in module java.base of loader 'bootstrap'; ` +
          `${target} is in unnamed module of loader 'app')`,
      );
    }
    return this.index === other.index;
  }

  protected requireSub1(): BasicBlock {
    if (this.sub1 === null) {
      throw javaError("NullPointerException");
    }
    return this.sub1;
  }

  protected requireSub2(): BasicBlock {
    if (this.sub2 === null) {
      throw javaError("NullPointerException");
    }
    return this.sub2;
  }
}

export class BasicBlockExceptionHandler {
  protected internalThrowableName: string | null;
  protected otherInternalThrowableNames: DefaultList<string | null> | null = null;
  protected basicBlock: BasicBlock;

  public constructor(
    internalThrowableName: string | null,
    basicBlock: BasicBlock,
  ) {
    this.internalThrowableName = internalThrowableName;
    this.basicBlock = basicBlock;
  }

  public getInternalThrowableName(): string | null {
    return this.internalThrowableName;
  }

  public getOtherInternalThrowableNames(): DefaultList<string | null> | null {
    return this.otherInternalThrowableNames;
  }

  public getBasicBlock(): BasicBlock {
    return this.basicBlock;
  }

  public setBasicBlock(basicBlock: BasicBlock): void {
    this.basicBlock = basicBlock;
  }

  public addInternalThrowableName(internalThrowableName: string | null): void {
    if (this.otherInternalThrowableNames === null) {
      this.otherInternalThrowableNames = new DefaultList();
    }
    this.otherInternalThrowableNames.add(internalThrowableName);
  }

  public replace(old: BasicBlock, nevv: BasicBlock): void;
  public replace(olds: BasicBlockSet, nevv: BasicBlock): void;
  public replace(oldOrOlds: BasicBlock | BasicBlockSet, nevv: BasicBlock): void {
    if (oldOrOlds instanceof BasicBlockSet) {
      if (oldOrOlds.contains(this.basicBlock)) {
        this.basicBlock = nevv;
      }
    } else if (this.basicBlock === oldOrOlds) {
      this.basicBlock = nevv;
    }
  }

  public toString(): string {
    if (this.otherInternalThrowableNames === null) {
      return `BasicBlock.Handler{${this.internalThrowableName} -> ${this.basicBlock}}`;
    }
    return (
      `BasicBlock.Handler{${this.internalThrowableName}, ` +
      `${this.otherInternalThrowableNames} -> ${this.basicBlock}}`
    );
  }
}

export class BasicBlockSwitchCase {
  protected value = 0;
  protected offset: number;
  protected basicBlock: BasicBlock;
  protected defaultCase: boolean;

  public constructor(basicBlock: BasicBlock);
  public constructor(value: number, basicBlock: BasicBlock);
  public constructor(valueOrBlock: number | BasicBlock, basicBlock?: BasicBlock) {
    if (valueOrBlock instanceof BasicBlock) {
      this.offset = valueOrBlock.getFromOffset();
      this.basicBlock = valueOrBlock;
      this.defaultCase = true;
    } else {
      this.value = valueOrBlock | 0;
      this.basicBlock = basicBlock as BasicBlock;
      this.offset = this.basicBlock.getFromOffset();
      this.defaultCase = false;
    }
  }

  public getValue(): number {
    return this.value;
  }

  public getOffset(): number {
    return this.offset;
  }

  public getBasicBlock(): BasicBlock {
    return this.basicBlock;
  }

  public setBasicBlock(basicBlock: BasicBlock): void {
    this.basicBlock = basicBlock;
  }

  public isDefaultCase(): boolean {
    return this.defaultCase;
  }

  public replace(old: BasicBlock, nevv: BasicBlock): void;
  public replace(olds: BasicBlockSet, nevv: BasicBlock): void;
  public replace(oldOrOlds: BasicBlock | BasicBlockSet, nevv: BasicBlock): void {
    if (oldOrOlds instanceof BasicBlockSet) {
      if (oldOrOlds.contains(this.basicBlock)) {
        this.basicBlock = nevv;
      }
    } else if (this.basicBlock === oldOrOlds) {
      this.basicBlock = nevv;
    }
  }

  public toString(): string {
    return this.defaultCase
      ? `BasicBlock.SwitchCase{default: ${this.basicBlock}}`
      : `BasicBlock.SwitchCase{'${this.value}': ${this.basicBlock}}`;
  }
}

class ImmutableBasicBlock extends BasicBlock {
  public constructor(type: number) {
    super(null, -1, type, 0, 0, true, new ImmutableBasicBlockSet());
  }

  public override getFirstLineNumber(): number {
    return 0;
  }

  public override getLastLineNumber(): number {
    return 0;
  }
}

Object.defineProperty(BasicBlock, "ExceptionHandler", {
  value: BasicBlockExceptionHandler,
  writable: false,
  configurable: false,
});
Object.defineProperty(BasicBlock, "SwitchCase", {
  value: BasicBlockSwitchCase,
  writable: false,
  configurable: false,
});
Object.defineProperty(BasicBlock, "SWITCH_BREAK", {
  value: new ImmutableBasicBlock(BasicBlock.TYPE_SWITCH_BREAK),
  writable: false,
  configurable: false,
});
Object.defineProperty(BasicBlock, "LOOP_START", {
  value: new ImmutableBasicBlock(BasicBlock.TYPE_LOOP_START),
  writable: false,
  configurable: false,
});
Object.defineProperty(BasicBlock, "LOOP_CONTINUE", {
  value: new ImmutableBasicBlock(BasicBlock.TYPE_LOOP_CONTINUE),
  writable: false,
  configurable: false,
});
Object.defineProperty(BasicBlock, "LOOP_END", {
  value: new ImmutableBasicBlock(BasicBlock.TYPE_LOOP_END),
  writable: false,
  configurable: false,
});
Object.defineProperty(BasicBlock, "END", {
  value: new ImmutableBasicBlock(BasicBlock.TYPE_END),
  writable: false,
  configurable: false,
});
Object.defineProperty(BasicBlock, "RETURN", {
  value: new ImmutableBasicBlock(BasicBlock.TYPE_RETURN),
  writable: false,
  configurable: false,
});
