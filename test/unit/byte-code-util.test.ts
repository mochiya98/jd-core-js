import assert from "node:assert/strict";
import test from "node:test";

import { ConstantPool } from "../../src/org/jd/core/v1/model/classfile/ConstantPool.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import type { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantMemberRef } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantMemberRef.ts";
import { ConstantNameAndType } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantNameAndType.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { BasicBlock } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/BasicBlock.ts";
import { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import { ByteCodeUtil } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ByteCodeUtil.ts";

function block(
  code: readonly number[],
  fromOffset: number,
  toOffset: number,
  constants: ConstantPool | null = null,
): BasicBlock {
  const attributes = new Map<string | null, Attribute | null>([
    ["Code", new AttributeCode(0, 0, Uint8Array.from(code), null, null)],
  ]);
  const method = new Method(0, "m", "()V", attributes, constants);
  const graph = new ControlFlowGraph(method);
  return graph.newBasicBlock(BasicBlock.TYPE_STATEMENTS, fromOffset, toOffset);
}

function invocationPool(descriptor: string): ConstantPool {
  const constants: Array<Constant | null> = [
    null,
    new ConstantMemberRef(0, 2),
    new ConstantNameAndType(0, 3),
    new ConstantUtf8(descriptor),
  ];
  return new ConstantPool(constants);
}

test("ByteCodeUtil follows positive branches but scans past negative branches", () => {
  const shortForward = block(
    [16, 1, 153, 0, 5, 0, 0, 177],
    0,
    5,
  );
  assert.equal(ByteCodeUtil.searchNextOpcode(shortForward, 7), 177);

  const shortBackward = block([153, 255, 254, 177], 0, 3);
  assert.equal(ByteCodeUtil.searchNextOpcode(shortBackward, 3), 177);

  const wideForward = block(
    [200, 0, 0, 0, 7, 0, 0, 191],
    0,
    5,
  );
  assert.equal(ByteCodeUtil.searchNextOpcode(wideForward, 7), 191);
});

test("ByteCodeUtil evaluates stack depth for a constant-producing block", () => {
  const constant = block([3], 0, 1);
  assert.equal(ByteCodeUtil.evalStackDepth(constant), 1);
  assert.equal(ByteCodeUtil.getMinDepth(constant), 0);
});

test("ByteCodeUtil preserves category-one deltas and consumption-time minima", () => {
  assert.deepEqual(
    [
      block([3, 3, 96], 0, 3),
      block([96], 0, 1),
      block([89], 0, 1),
      block([92], 0, 1),
      block([79], 0, 1),
      block([180, 0, 0], 0, 3),
      block([188, 10], 0, 2),
    ].map((basicBlock) => [
      ByteCodeUtil.evalStackDepth(basicBlock),
      ByteCodeUtil.getMinDepth(basicBlock),
    ]),
    [
      [1, 0],
      [-1, -2],
      [1, -1],
      [2, -2],
      [-3, -3],
      [0, -1],
      [0, -1],
    ],
  );
});

test("ByteCodeUtil counts invocation parameters and receiver/return effects", () => {
  const descriptor = "(I[Ljava/lang/String;JD)Ljava/lang/Object;";
  const pool = invocationPool(descriptor);

  const virtual = block([182, 0, 1], 0, 3, pool);
  assert.equal(ByteCodeUtil.evalStackDepth(virtual), -4);
  assert.equal(ByteCodeUtil.getMinDepth(virtual), -5);

  const staticCall = block([184, 0, 1], 0, 3, pool);
  assert.equal(ByteCodeUtil.evalStackDepth(staticCall), -3);
  assert.equal(ByteCodeUtil.getMinDepth(staticCall), -4);

  const interfaceCall = block([185, 0, 1, 5, 0], 0, 5, pool);
  assert.equal(ByteCodeUtil.evalStackDepth(interfaceCall), -4);
  assert.equal(ByteCodeUtil.getMinDepth(interfaceCall), -5);

  const dynamicCall = block([186, 0, 1, 0, 0], 0, 5, pool);
  assert.equal(ByteCodeUtil.evalStackDepth(dynamicCall), -3);
  assert.equal(ByteCodeUtil.getMinDepth(dynamicCall), -4);

  const voidPool = invocationPool("(I[[I)V");
  const staticVoid = block([184, 0, 1], 0, 3, voidPool);
  assert.equal(ByteCodeUtil.evalStackDepth(staticVoid), -2);
  assert.equal(ByteCodeUtil.getMinDepth(staticVoid), -2);
});

test("ByteCodeUtil preserves wide, multi-array, switch, and JSR_W scanning", () => {
  const cases = [
    block([196, 21, 0, 1], 0, 4),
    block([196, 54, 0, 1], 0, 4),
    block([196, 132, 0, 1, 0, 2], 0, 6),
    block([197, 0, 1, 2], 0, 4),
    block([201, 0, 0, 0, 0, 87, 87, 87, 87, 3], 0, 10),
  ];
  assert.deepEqual(
    cases.map((basicBlock) => [
      ByteCodeUtil.evalStackDepth(basicBlock),
      ByteCodeUtil.getMinDepth(basicBlock),
    ]),
    [
      [1, 0],
      [-1, -1],
      [0, 0],
      [-1, -2],
      [2, 0],
    ],
  );

  const tableSwitch = new Array<number>(25).fill(0);
  tableSwitch[0] = 170;
  tableSwitch[11] = 1;
  tableSwitch[15] = 2;
  assert.deepEqual(
    [
      ByteCodeUtil.evalStackDepth(block(tableSwitch, 0, 24)),
      ByteCodeUtil.getMinDepth(block(tableSwitch, 0, 24)),
    ],
    [-1, -1],
  );

  const lookupSwitch = new Array<number>(29).fill(0);
  lookupSwitch[0] = 171;
  lookupSwitch[11] = 2;
  assert.deepEqual(
    [
      ByteCodeUtil.evalStackDepth(block(lookupSwitch, 0, 28)),
      ByteCodeUtil.getMinDepth(block(lookupSwitch, 0, 28)),
    ],
    [-1, -1],
  );
});

test("ByteCodeUtil exposes the public constants/code overload and Java failures", () => {
  const pool = invocationPool("()V");
  const basicBlock = block([184, 0, 1], 0, 3, pool);
  assert.equal(
    ByteCodeUtil.evalStackDepth(pool, Uint8Array.from([184, 0, 1]), basicBlock),
    0,
  );

  assert.throws(
    () =>
      ByteCodeUtil.evalStackDepth(
        invocationPool("("),
        Uint8Array.from([184, 0, 1]),
        basicBlock,
      ),
    { name: "StringIndexOutOfBoundsException" },
  );
  assert.throws(
    () =>
      ByteCodeUtil.evalStackDepth(
        new ConstantPool([null, new ConstantNameAndType(0, 0)]),
        Uint8Array.from([184, 0, 1]),
        basicBlock,
      ),
    { name: "ClassCastException" },
  );
  assert.throws(
    () => ByteCodeUtil.evalStackDepth(null as unknown as BasicBlock),
    { name: "NullPointerException" },
  );
  assert.throws(
    () =>
      ByteCodeUtil.evalStackDepth(
        null,
        null as unknown as Uint8Array,
        block([3], 0, 1),
      ),
    { name: "NullPointerException" },
  );
});

test("ByteCodeUtil skips switch payloads and wide instructions with Java alignment", () => {
  const tableSwitch = new Array<number>(25).fill(0);
  tableSwitch[0] = 170;
  tableSwitch[11] = 1;
  tableSwitch[15] = 2;
  tableSwitch[24] = 177;
  const tableBlock = block(tableSwitch, 0, 25);
  assert.equal(ByteCodeUtil.getLastOpcode(tableBlock), 177);

  const lookupSwitch = new Array<number>(29).fill(0);
  lookupSwitch[0] = 171;
  lookupSwitch[11] = 2;
  lookupSwitch[28] = 172;
  const lookupBlock = block(lookupSwitch, 0, 29);
  assert.equal(ByteCodeUtil.getLastOpcode(lookupBlock), 172);

  const wideIinc = block([196, 132, 0, 1, 0, 2, 177], 0, 7);
  assert.equal(ByteCodeUtil.getLastOpcode(wideIinc), 177);

  const wideLoad = block([196, 21, 0, 1, 176], 0, 5);
  assert.equal(ByteCodeUtil.getLastOpcode(wideLoad), 176);
});

test("ByteCodeUtil preserves zero sentinels, max-offset clipping, and malformed reads", () => {
  assert.equal(ByteCodeUtil.getLastOpcode(block([177], 0, 0)), 0);
  assert.equal(ByteCodeUtil.searchNextOpcode(block([177], 1, 1), 0), 0);
  assert.equal(ByteCodeUtil.searchNextOpcode(block([0, 177], 0, 2), 0), 0);

  assert.throws(
    () => ByteCodeUtil.searchNextOpcode(block([], 0, 0), 0),
    { name: "ArrayIndexOutOfBoundsException" },
  );
  assert.throws(
    () => ByteCodeUtil.getLastOpcode(block([153, 0], 0, 2)),
    { name: "ArrayIndexOutOfBoundsException" },
  );
  assert.throws(
    () => ByteCodeUtil.getLastOpcode(block([170], 0, 1)),
    { name: "ArrayIndexOutOfBoundsException" },
  );
});


test("ByteCodeUtil preserves Java null-dereference failures along the code lookup chain", () => {
  assert.throws(
    () => ByteCodeUtil.getLastOpcode(null as unknown as BasicBlock),
    { name: "NullPointerException" },
  );
  assert.throws(
    () =>
      ByteCodeUtil.getLastOpcode(
        new BasicBlock(null, 0, BasicBlock.TYPE_STATEMENTS, 0, 1, true),
      ),
    { name: "NullPointerException" },
  );

  const nullMethodGraph = new ControlFlowGraph(null);
  const nullMethodBlock = nullMethodGraph.newBasicBlock(
    BasicBlock.TYPE_STATEMENTS,
    0,
    1,
  );
  assert.throws(() => ByteCodeUtil.getLastOpcode(nullMethodBlock), {
    name: "NullPointerException",
  });

  const missingCodeMethod = new Method(0, "m", "()V", null, null);
  const missingCodeBlock = new ControlFlowGraph(
    missingCodeMethod,
  ).newBasicBlock(BasicBlock.TYPE_STATEMENTS, 0, 1);
  assert.throws(() => ByteCodeUtil.getLastOpcode(missingCodeBlock), {
    name: "NullPointerException",
  });

  const nullCodeAttributes = new Map<string | null, Attribute | null>([
    ["Code", new AttributeCode(0, 0, null, null, null)],
  ]);
  const nullCodeBlock = new ControlFlowGraph(
    new Method(0, "m", "()V", nullCodeAttributes, null),
  ).newBasicBlock(BasicBlock.TYPE_STATEMENTS, 0, 1);
  assert.throws(() => ByteCodeUtil.getLastOpcode(nullCodeBlock), {
    name: "NullPointerException",
  });
});
