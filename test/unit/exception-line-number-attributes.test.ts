import assert from "node:assert/strict";
import test from "node:test";

import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeExceptions } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeExceptions.ts";
import { AttributeLineNumberTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLineNumberTable.ts";
import { LineNumber } from "../../src/org/jd/core/v1/model/classfile/attribute/LineNumber.ts";

class TestLineNumber extends LineNumber {
  public getProtectedStartPc(): number {
    return this.startPc;
  }

  public getProtectedLineNumber(): number {
    return this.lineNumber;
  }
}

class TestAttributeExceptions extends AttributeExceptions {
  public getProtectedExceptionTypeNames(): (string | null)[] | null {
    return this.exceptionTypeNames;
  }
}

class TestAttributeLineNumberTable extends AttributeLineNumberTable {
  public getProtectedLineNumberTable(): (LineNumber | null)[] | null {
    return this.lineNumberTable;
  }
}

function acceptsAttribute(_attribute: Attribute): void {}

test("LineNumber preserves Java int fields and exact text", () => {
  const lineNumber = new TestLineNumber(0x1_0000_0001, 0xffff_ffff);

  assert.equal(lineNumber.getProtectedStartPc(), 1);
  assert.equal(lineNumber.getStartPc(), 1);
  assert.equal(lineNumber.getProtectedLineNumber(), -1);
  assert.equal(lineNumber.getLineNumber(), -1);
  assert.equal(lineNumber.toString(), "LineNumber{startPc=1, lineNumber=-1}");
});

test("exception and line-number attributes retain nullable caller-owned arrays", () => {
  const first = new LineNumber(0, 10);
  const second = new LineNumber(4, 20);
  const exceptionTypeNames: (string | null)[] = ["java/lang/Exception", null];
  const lineNumberTable: (LineNumber | null)[] = [first, null];
  const exceptions = new TestAttributeExceptions(exceptionTypeNames);
  const table = new TestAttributeLineNumberTable(lineNumberTable);
  const nullExceptions = new AttributeExceptions(null);
  const nullTable = new AttributeLineNumberTable(null);

  acceptsAttribute(exceptions);
  acceptsAttribute(table);
  assert.strictEqual(exceptions.getProtectedExceptionTypeNames(), exceptionTypeNames);
  assert.strictEqual(exceptions.getExceptionTypeNames(), exceptionTypeNames);
  assert.strictEqual(table.getProtectedLineNumberTable(), lineNumberTable);
  assert.strictEqual(table.getLineNumberTable(), lineNumberTable);
  assert.equal(nullExceptions.getExceptionTypeNames(), null);
  assert.equal(nullTable.getLineNumberTable(), null);

  exceptionTypeNames[0] = "java/lang/RuntimeException";
  lineNumberTable[0] = second;
  assert.equal(exceptions.getExceptionTypeNames()?.[0], "java/lang/RuntimeException");
  assert.strictEqual(table.getLineNumberTable()?.[0], second);
});
