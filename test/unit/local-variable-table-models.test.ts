import assert from "node:assert/strict";
import test from "node:test";

import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeLocalVariableTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLocalVariableTable.ts";
import { AttributeLocalVariableTypeTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLocalVariableTypeTable.ts";
import { LocalVariable } from "../../src/org/jd/core/v1/model/classfile/attribute/LocalVariable.ts";
import { LocalVariableType } from "../../src/org/jd/core/v1/model/classfile/attribute/LocalVariableType.ts";

class TestLocalVariable extends LocalVariable {
  public getProtectedValues(): readonly [number, number, string | null, string | null, number] {
    return [this.startPc, this.length, this.name, this.descriptor, this.index];
  }
}

class TestLocalVariableType extends LocalVariableType {
  public getProtectedValues(): readonly [number, number, string | null, string | null, number] {
    return [this.startPc, this.length, this.name, this.signature, this.index];
  }
}

class TestAttributeLocalVariableTable extends AttributeLocalVariableTable {
  public getProtectedTable(): (LocalVariable | null)[] | null {
    return this.localVariableTable;
  }
}

class TestAttributeLocalVariableTypeTable extends AttributeLocalVariableTypeTable {
  public getProtectedTable(): (LocalVariableType | null)[] | null {
    return this.localVariableTypeTable;
  }
}

function acceptsAttribute(_attribute: Attribute): void {}

test("local-variable entries preserve Java int fields, nullable strings, and exact text", () => {
  const localVariable = new TestLocalVariable(
    0x1_0000_0001,
    0xffff_ffff,
    null,
    "Ljava/lang/String;",
    0x8000_0000,
  );
  const localVariableType = new TestLocalVariableType(
    0xffff_ffff,
    0x1_0000_0002,
    "values",
    null,
    0x1_0000_0003,
  );

  assert.deepEqual(localVariable.getProtectedValues(), [1, -1, null, "Ljava/lang/String;", -2147483648]);
  assert.equal(localVariable.getStartPc(), 1);
  assert.equal(localVariable.getLength(), -1);
  assert.equal(localVariable.getName(), null);
  assert.equal(localVariable.getDescriptor(), "Ljava/lang/String;");
  assert.equal(localVariable.getIndex(), -2147483648);
  assert.equal(
    localVariable.toString(),
    "LocalVariable{index=-2147483648, name=null, descriptor=Ljava/lang/String;, startPc=1, length=-1}",
  );

  assert.deepEqual(localVariableType.getProtectedValues(), [-1, 2, "values", null, 3]);
  assert.equal(localVariableType.getStartPc(), -1);
  assert.equal(localVariableType.getLength(), 2);
  assert.equal(localVariableType.getName(), "values");
  assert.equal(localVariableType.getSignature(), null);
  assert.equal(localVariableType.getIndex(), 3);
  assert.equal(
    localVariableType.toString(),
    "LocalVariableType{index=3, name=values, signature=null, index=3, startPc=-1, length=2}",
  );
});

test("local-variable table attributes retain nullable caller-owned arrays", () => {
  const first = new LocalVariable(0, 4, "first", "I", 0);
  const second = new LocalVariable(4, 8, "second", "J", 1);
  const firstType = new LocalVariableType(0, 4, "first", "TT;", 0);
  const secondType = new LocalVariableType(4, 8, "second", "TU;", 1);
  const localVariables: (LocalVariable | null)[] = [first, null];
  const localVariableTypes: (LocalVariableType | null)[] = [firstType, null];
  const table = new TestAttributeLocalVariableTable(localVariables);
  const typeTable = new TestAttributeLocalVariableTypeTable(localVariableTypes);
  const nullTable = new AttributeLocalVariableTable(null);
  const nullTypeTable = new AttributeLocalVariableTypeTable(null);

  acceptsAttribute(table);
  acceptsAttribute(typeTable);
  assert.strictEqual(table.getProtectedTable(), localVariables);
  assert.strictEqual(table.getLocalVariableTable(), localVariables);
  assert.strictEqual(typeTable.getProtectedTable(), localVariableTypes);
  assert.strictEqual(typeTable.getLocalVariableTypeTable(), localVariableTypes);
  assert.equal(nullTable.getLocalVariableTable(), null);
  assert.equal(nullTypeTable.getLocalVariableTypeTable(), null);

  localVariables[0] = second;
  localVariableTypes[0] = secondType;
  assert.strictEqual(table.getLocalVariableTable()?.[0], second);
  assert.strictEqual(typeTable.getLocalVariableTypeTable()?.[0], secondType);
});
