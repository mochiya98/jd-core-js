import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { AttributeLineNumberTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLineNumberTable.ts";
import { CodeException } from "../../src/org/jd/core/v1/model/classfile/attribute/CodeException.ts";
import { LineNumber } from "../../src/org/jd/core/v1/model/classfile/attribute/LineNumber.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraphMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ControlFlowGraphMaker.ts";

function methodWithCode(
  code: readonly number[],
  lineNumbers: readonly LineNumber[] | null = null,
  exceptionTable: (CodeException | null)[] | null = null,
  constants: ConstantPool | null = new ConstantPool([null]),
): Method {
  let codeAttributes: Map<string | null, Attribute | null> | null = null;

  if (lineNumbers !== null) {
    codeAttributes = new Map<string | null, Attribute | null>();
    codeAttributes.set(
      "LineNumberTable",
      new AttributeLineNumberTable(Array.from(lineNumbers)),
    );
  }

  const attributes = new Map<string | null, Attribute | null>();
  attributes.set(
    "Code",
    new AttributeCode(
      4,
      4,
      Uint8Array.from(code),
      exceptionTable,
      codeAttributes,
    ),
  );
  return new Method(0, "test", "()V", attributes, constants);
}

function intBytes(value: number): number[] {
  return [value >>> 24, value >>> 16, value >>> 8, value].map(
    (byte) => byte & 0xff,
  );
}

test("ControlFlowGraphMaker creates the start and return blocks in Java order", () => {
  const cfg = ControlFlowGraphMaker.make(methodWithCode([177]));

  assert.notEqual(cfg, null);
  const blocks = cfg!.getBasicBlocks();
  assert.equal(blocks.size(), 2);

  const start = blocks.get(0);
  const returned = blocks.get(1);
  assert.equal(start.getType(), BasicBlock.TYPE_START);
  assert.equal(start.getFromOffset(), 0);
  assert.equal(start.getToOffset(), 0);
  assert.equal(start.getNext(), returned);
  assert.equal(returned.getType(), BasicBlock.TYPE_RETURN);
  assert.equal(returned.getFromOffset(), 0);
  assert.equal(returned.getToOffset(), 1);
  assert.equal(returned.getNext(), BasicBlock.END);
  assert.deepEqual(Array.from(returned.getPredecessors()), [start]);
});

test("ControlFlowGraphMaker preserves signed short and wide backward branches", () => {
  const shortCfg = ControlFlowGraphMaker.make(
    methodWithCode([59, 167, 0xff, 0xff]),
  );
  assert.notEqual(shortCfg, null);

  const shortBlocks = shortCfg!.getBasicBlocks();
  assert.equal(shortBlocks.size(), 3);
  const shortStatements = shortBlocks.get(1);
  const shortBranch = shortBlocks.get(2);
  assert.deepEqual(
    [shortStatements.getFromOffset(), shortStatements.getToOffset()],
    [0, 1],
  );
  assert.equal(shortBranch.getType(), BasicBlock.TYPE_GOTO);
  assert.equal(shortBranch.getNext(), shortStatements);
  assert.deepEqual(Array.from(shortStatements.getPredecessors()), [
    shortBlocks.get(0),
    shortBranch,
  ]);

  const wideCfg = ControlFlowGraphMaker.make(
    methodWithCode([59, 200, 0xff, 0xff, 0xff, 0xff]),
  );
  assert.notEqual(wideCfg, null);

  const wideBlocks = wideCfg!.getBasicBlocks();
  assert.equal(wideBlocks.size(), 2);
  const wideBranch = wideBlocks.get(1);
  assert.equal(wideBranch.getType(), BasicBlock.TYPE_GOTO);
  assert.deepEqual(
    [wideBranch.getFromOffset(), wideBranch.getToOffset()],
    [0, 6],
  );
  assert.equal(wideBranch.getNext(), wideBranch);
  assert.deepEqual(Array.from(wideBranch.getPredecessors()), [
    wideBlocks.get(0),
    wideBranch,
  ]);
});

test("ControlFlowGraphMaker classifies JSR fallthrough, branch, and RET", () => {
  const cfg = ControlFlowGraphMaker.make(
    methodWithCode([168, 0, 4, 177, 169, 0]),
  );
  assert.notEqual(cfg, null);

  const blocks = cfg!.getBasicBlocks();
  assert.equal(blocks.size(), 4);
  const jsr = blocks.get(1);
  const returned = blocks.get(2);
  const ret = blocks.get(3);

  assert.equal(jsr.getType(), BasicBlock.TYPE_JSR);
  assert.equal(jsr.getNext(), returned);
  assert.equal(jsr.getBranch(), ret);
  assert.equal(returned.getType(), BasicBlock.TYPE_RETURN);
  assert.equal(ret.getType(), BasicBlock.TYPE_RET);
  assert.equal(ret.getNext(), BasicBlock.END);
  assert.deepEqual(Array.from(returned.getPredecessors()), [jsr]);
  assert.deepEqual(Array.from(ret.getPredecessors()), [jsr]);
});

test("ControlFlowGraphMaker decodes TABLESWITCH values and target order", () => {
  const code = [
    170,
    0,
    0,
    0,
    ...intBytes(26),
    ...intBytes(1),
    ...intBytes(2),
    ...intBytes(24),
    ...intBytes(25),
    177,
    177,
    177,
  ];
  const cfg = ControlFlowGraphMaker.make(methodWithCode(code));
  assert.notEqual(cfg, null);

  const blocks = cfg!.getBasicBlocks();
  assert.equal(blocks.size(), 5);
  const switchBlock = blocks.get(1);
  assert.equal(switchBlock.getType(), BasicBlock.TYPE_SWITCH_DECLARATION);
  assert.deepEqual(
    [switchBlock.getFromOffset(), switchBlock.getToOffset()],
    [0, 24],
  );

  const cases = switchBlock.getSwitchCases();
  assert.equal(cases.size(), 3);
  assert.equal(cases.get(0).isDefaultCase(), true);
  assert.equal(cases.get(0).getOffset(), 26);
  assert.equal(cases.get(1).getValue(), 1);
  assert.equal(cases.get(1).getOffset(), 24);
  assert.equal(cases.get(2).getValue(), 2);
  assert.equal(cases.get(2).getOffset(), 25);
});

test("ControlFlowGraphMaker decodes LOOKUPSWITCH values and target order", () => {
  const code = [
    171,
    0,
    0,
    0,
    ...intBytes(21),
    ...intBytes(1),
    ...intBytes(7),
    ...intBytes(20),
    177,
    177,
  ];
  const cfg = ControlFlowGraphMaker.make(methodWithCode(code));
  assert.notEqual(cfg, null);

  const blocks = cfg!.getBasicBlocks();
  assert.equal(blocks.size(), 4);
  const switchBlock = blocks.get(1);
  assert.equal(switchBlock.getType(), BasicBlock.TYPE_SWITCH_DECLARATION);
  assert.deepEqual(
    [switchBlock.getFromOffset(), switchBlock.getToOffset()],
    [0, 20],
  );

  const cases = switchBlock.getSwitchCases();
  assert.equal(cases.size(), 2);
  assert.equal(cases.get(0).isDefaultCase(), true);
  assert.equal(cases.get(0).getOffset(), 21);
  assert.equal(cases.get(1).getValue(), 7);
  assert.equal(cases.get(1).getOffset(), 20);
});

test("ControlFlowGraphMaker splits a block when source line numbers decrease", () => {
  const cfg = ControlFlowGraphMaker.make(
    methodWithCode(
      [0, 0, 177],
      [new LineNumber(0, 10), new LineNumber(1, 11), new LineNumber(2, 9)],
    ),
  );
  assert.notEqual(cfg, null);

  const blocks = cfg!.getBasicBlocks();
  assert.equal(blocks.size(), 3);
  const statements = blocks.get(1);
  const returned = blocks.get(2);
  assert.deepEqual(
    [statements.getFromOffset(), statements.getToOffset()],
    [0, 2],
  );
  assert.equal(statements.getFirstLineNumber(), 10);
  assert.equal(statements.getLastLineNumber(), 11);
  assert.equal(returned.getFirstLineNumber(), 9);
});

test("ControlFlowGraphMaker preserves the IINC and matching ILOAD heuristic", () => {
  const matching = ControlFlowGraphMaker.make(
    methodWithCode([59, 132, 0, 1, 26, 167, 0, 3, 177]),
  );
  const nonMatching = ControlFlowGraphMaker.make(
    methodWithCode([59, 132, 0, 1, 167, 0, 3, 177]),
  );
  assert.notEqual(matching, null);
  assert.notEqual(nonMatching, null);

  const matchingBlocks = matching!.getBasicBlocks();
  assert.deepEqual(
    [matchingBlocks.get(1).getFromOffset(), matchingBlocks.get(1).getToOffset()],
    [0, 1],
  );
  assert.equal(
    matchingBlocks.get(2).getType(),
    BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR,
  );

  const nonMatchingBlocks = nonMatching!.getBasicBlocks();
  assert.deepEqual(
    [
      nonMatchingBlocks.get(1).getFromOffset(),
      nonMatchingBlocks.get(1).getToOffset(),
    ],
    [0, 4],
  );
  assert.equal(nonMatchingBlocks.get(2).getType(), BasicBlock.TYPE_GOTO);
});

test("ControlFlowGraphMaker merges a positive-stack statement block with its goto", () => {
  const cfg = ControlFlowGraphMaker.make(
    methodWithCode([3, 89, 59, 167, 0, 4, 177, 177]),
  );
  assert.notEqual(cfg, null);

  const blocks = cfg!.getBasicBlocks();
  const merged = blocks.get(1);
  const deletedGoto = blocks.get(2);
  const branchTarget = blocks.get(4);

  assert.equal(merged.getType(), BasicBlock.TYPE_GOTO_IN_TERNARY_OPERATOR);
  assert.deepEqual([merged.getFromOffset(), merged.getToOffset()], [0, 6]);
  assert.equal(merged.getNext(), branchTarget);
  assert.equal(deletedGoto.getType(), BasicBlock.TYPE_DELETED);
  assert.deepEqual(Array.from(branchTarget.getPredecessors()), [merged]);
});

test("ControlFlowGraphMaker preserves the absent-Code and empty-code boundaries", () => {
  const withoutCode = new Method(
    0,
    "test",
    "()V",
    new Map<string | null, Attribute | null>(),
    new ConstantPool([null]),
  );

  assert.equal(ControlFlowGraphMaker.make(withoutCode), null);

  const attributes = new Map<string | null, Attribute | null>();
  attributes.set(
    "Code",
    new AttributeCode(1, 1, Uint8Array.from([177]), null, null),
  );
  const withoutConstants = new Method(
    0,
    "test",
    "()V",
    attributes,
    null,
  );
  assert.notEqual(ControlFlowGraphMaker.make(withoutConstants), null);

  assert.throws(
    () => ControlFlowGraphMaker.make(methodWithCode([])),
    (error: unknown) =>
      error instanceof Error && error.name === "ArrayIndexOutOfBoundsException",
  );
});

test("CodeExceptionComparator preserves upstream order and Java subtraction", () => {
  const ce0 = new CodeException(0, 10, 80, 50, 1);
  const ce1 = new CodeException(1, 20, 30, 35, 2);
  const ce2 = new CodeException(2, 20, 25, 35, 3);
  const ce3 = new CodeException(3, 25, 30, 40, 0);
  const ce4 = new CodeException(4, 10, 30, 60, 0);
  const codeExceptions = [ce0, ce1, ce2, ce3, ce4];
  const comparator = new ControlFlowGraphMaker.CodeExceptionComparator();

  codeExceptions.sort((left, right) => comparator.compare(left, right));

  assert.deepEqual(codeExceptions, [ce4, ce0, ce2, ce1, ce3]);
  assert.equal(
    comparator.compare(
      new CodeException(5, 0x7fffffff, 0, 0, 0),
      new CodeException(6, -1, 0, 0, 0),
    ),
    -0x80000000,
  );
  assert.equal(
    comparator.compare(
      new CodeException(7, 4, 0x7fffffff, 0, 0),
      new CodeException(8, 4, -1, 0, 0),
    ),
    -0x80000000,
  );
});

test("ControlFlowGraphMaker wraps equal and overlapping exception ranges", () => {
  const runtimeCatch = new CodeException(0, 0, 2, 3, 1);
  const exceptionCatch = new CodeException(1, 0, 2, 3, 3);
  const finallyCatch = new CodeException(2, 0, 4, 4, 0);
  const skippedOverlap = new CodeException(3, 1, 2, 3, 1);
  const exceptionTable = [
    skippedOverlap,
    finallyCatch,
    runtimeCatch,
    exceptionCatch,
  ];
  const constants = new ConstantPool([
    null,
    new ConstantClass(2),
    new ConstantUtf8("java/lang/RuntimeException"),
    new ConstantClass(4),
    new ConstantUtf8("java/lang/Exception"),
  ]);

  const cfg = ControlFlowGraphMaker.make(
    methodWithCode(
      [0, 0, 177, 177, 177],
      null,
      exceptionTable,
      constants,
    ),
  );

  assert.notEqual(cfg, null);
  assert.deepEqual(exceptionTable, [
    runtimeCatch,
    exceptionCatch,
    finallyCatch,
    skippedOverlap,
  ]);

  const blocks = cfg!.getBasicBlocks();
  assert.equal(blocks.size(), 7);
  const start = blocks.get(0);
  const tryBody = blocks.get(1);
  const firstHandler = blocks.get(3);
  const secondHandler = blocks.get(4);
  const innerTry = blocks.get(5);
  const outerTry = blocks.get(6);

  assert.equal(start.getNext(), outerTry);
  assert.equal(outerTry.getType(), BasicBlock.TYPE_TRY_DECLARATION);
  assert.deepEqual(
    [outerTry.getFromOffset(), outerTry.getToOffset(), outerTry.getNext()],
    [0, 4, innerTry],
  );
  assert.deepEqual(Array.from(outerTry.getPredecessors()), [start]);

  assert.equal(innerTry.getType(), BasicBlock.TYPE_TRY_DECLARATION);
  assert.deepEqual(
    [innerTry.getFromOffset(), innerTry.getToOffset(), innerTry.getNext()],
    [0, 2, tryBody],
  );
  assert.deepEqual(Array.from(innerTry.getPredecessors()), [outerTry]);
  assert.deepEqual(Array.from(tryBody.getPredecessors()), [innerTry]);

  const innerHandlers = innerTry.getExceptionHandlers();
  assert.equal(innerHandlers.size(), 1);
  assert.equal(
    innerHandlers.get(0).getInternalThrowableName(),
    "java/lang/RuntimeException",
  );
  assert.deepEqual(
    innerHandlers.get(0).getOtherInternalThrowableNames()?.toArray(),
    ["java/lang/Exception"],
  );
  assert.equal(innerHandlers.get(0).getBasicBlock(), firstHandler);
  assert.deepEqual(Array.from(firstHandler.getPredecessors()), [innerTry]);

  const outerHandlers = outerTry.getExceptionHandlers();
  assert.equal(outerHandlers.size(), 1);
  assert.equal(outerHandlers.get(0).getInternalThrowableName(), null);
  assert.equal(outerHandlers.get(0).getOtherInternalThrowableNames(), null);
  assert.equal(outerHandlers.get(0).getBasicBlock(), secondHandler);
  assert.deepEqual(Array.from(secondHandler.getPredecessors()), [outerTry]);
});
