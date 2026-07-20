import assert from "node:assert/strict";
import test from "node:test";

import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import { AbstractLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/AbstractLocalVariable.ts";
import { Frame } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/Frame.ts";
import { GenericLocalVariable } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/GenericLocalVariable.ts";
import type { LocalVariableReference } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableReference.ts";
import type { LocalVariableVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/LocalVariableVisitor.ts";
import { RootFrame } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/RootFrame.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class ProbeLocalVariable extends AbstractLocalVariable {
  private type: GenericType;
  public readonly events: string[];

  public constructor(
    index: number,
    offset: number,
    name: string | null,
    declared: boolean | undefined,
    type = new GenericType("P"),
    events: string[] = [],
  ) {
    if (declared === undefined) {
      super(index, offset, name);
    } else {
      super(index, offset, name, declared);
    }
    this.type = type;
    this.events = events;
  }

  public getType(): GenericType {
    return this.type;
  }

  public getDimension(): number {
    return this.type.getDimension();
  }

  public accept(
    visitor: LocalVariableVisitor<GenericLocalVariable, unknown, unknown>,
  ): void {
    visitor.visitGenericLocalVariable(
      this as unknown as GenericLocalVariable,
    );
  }

  public isAssignableFrom(
    _typeBounds: Map<string, BaseType>,
    value: Type | AbstractLocalVariable,
  ): boolean {
    const type = value instanceof AbstractLocalVariable ? value.getType() : value;
    return this.type.equals(type);
  }

  public typeOnRight(_typeBounds: Map<string, BaseType>, _type: Type): void {}
  public typeOnLeft(_typeBounds: Map<string, BaseType>, _type: Type): void {}

  public variableOnRight(
    _typeBounds: Map<string, BaseType>,
    variable: AbstractLocalVariable,
  ): void {
    this.events.push(`${String(this.getName())}.right:${String(variable.getName())}`);
  }

  public variableOnLeft(
    _typeBounds: Map<string, BaseType>,
    variable: AbstractLocalVariable,
  ): void {
    this.events.push(`${String(this.getName())}.left:${String(variable.getName())}`);
  }

  public linkLeft(variable: AbstractLocalVariable): void {
    this.addVariableOnLeft(variable);
  }

  public linkRight(variable: AbstractLocalVariable): void {
    this.addVariableOnRight(variable);
  }

  public fire(typeBounds = new Map<string, BaseType>()): void {
    this.fireChangeEvent(typeBounds);
  }

  public leftSize(): number {
    return this.variablesOnLeft?.size ?? 0;
  }

  public rightSize(): number {
    return this.variablesOnRight?.size ?? 0;
  }

  public hasLeft(variable: AbstractLocalVariable): boolean {
    return this.variablesOnLeft?.has(variable) ?? false;
  }

  public hasRight(variable: AbstractLocalVariable): boolean {
    return this.variablesOnRight?.has(variable) ?? false;
  }
}

class InspectableFrame extends Frame {
  public slotLength(): number {
    return this.localVariableArray.length;
  }

  public slot(index: number): AbstractLocalVariable | null {
    return this.localVariableArray[index] ?? null;
  }

  public childCount(): number {
    return this.children?.size() ?? 0;
  }

  public child(index: number): Frame {
    return this.children!.get(index);
  }

  public statementIdentity(): Statements | null {
    return this.statements;
  }
}

class InspectableRootFrame extends RootFrame {
  public slotLength(): number {
    return this.localVariableArray.length;
  }

  public childCount(): number {
    return this.children?.size() ?? 0;
  }

  public child(index: number): Frame {
    return this.children!.get(index);
  }
}

test("AbstractLocalVariable preserves signed state, ranges, links, and references", () => {
  const variable = new ProbeLocalVariable(
    0x1_0000_0001,
    0xffff_ffff,
    null,
    undefined,
  );
  const zero = new ProbeLocalVariable(2, 0, "zero", undefined);
  const explicit = new ProbeLocalVariable(3, 0, "explicit", false);
  const next = new ProbeLocalVariable(4, 4, "next", undefined);
  const frame = new InspectableFrame(new InspectableRootFrame(), new Statements());
  const reference: LocalVariableReference<AbstractLocalVariable> = {
    getLocalVariable: () => variable,
    setLocalVariable() {},
  };

  assert.equal(variable.getIndex(), 1);
  assert.equal(variable.getFromOffset(), -1);
  assert.equal(variable.getToOffset(), -1);
  assert.equal(variable.isDeclared(), false);
  assert.equal(zero.isDeclared(), true);
  assert.equal(explicit.isDeclared(), false);

  variable.setFrame(frame);
  variable.setNext(next);
  variable.setName("renamed");
  variable.setDeclared(true);
  variable.addReference(reference);
  assert.equal(variable.getFrame(), frame);
  assert.equal(variable.getNext(), next);
  assert.equal(variable.getName(), "renamed");
  assert.equal(variable.isDeclared(), true);
  assert.equal(variable.getReferences().get(0), reference);

  const ranges = new ProbeLocalVariable(5, 10, "ranges", undefined);
  ranges.setToOffset(5);
  assert.equal(ranges.getFromOffset(), 5);
  assert.equal(ranges.getToOffset(), 10);
  ranges.setToOffset(20);
  assert.equal(ranges.getFromOffset(), 5);
  assert.equal(ranges.getToOffset(), 20);
  ranges.setToOffset(-7, true);
  assert.equal(ranges.getFromOffset(), 5);
  assert.equal(ranges.getToOffset(), -7);
  ranges.setFromOffset(0x1_0000_0001);
  assert.equal(ranges.getFromOffset(), 1);
  assert.equal(ranges.isPrimitiveLocalVariable(), false);
});

test("AbstractLocalVariable dependency links are reciprocal and notify left before right", () => {
  const events: string[] = [];
  const source = new ProbeLocalVariable(0, 1, "source", undefined, undefined, events);
  const left = new ProbeLocalVariable(1, 1, "left", undefined, undefined, events);
  const right = new ProbeLocalVariable(2, 1, "right", undefined, undefined, events);

  source.linkLeft(left);
  source.linkLeft(left);
  source.linkRight(right);
  source.linkRight(right);

  assert.equal(source.leftSize(), 1);
  assert.equal(source.rightSize(), 1);
  assert.equal(source.hasLeft(left), true);
  assert.equal(left.hasRight(source), true);
  assert.equal(source.hasRight(right), true);
  assert.equal(right.hasLeft(source), true);

  source.fire();
  assert.deepEqual(events, ["left.right:source", "right.left:source"]);

  const self = new ProbeLocalVariable(3, 1, "self", undefined);
  self.linkLeft(self);
  assert.equal(self.leftSize(), 1);
  assert.equal(self.rightSize(), 1);
  assert.equal(self.hasLeft(self), true);
  assert.equal(self.hasRight(self), true);
});

test("GenericLocalVariable preserves type identity, equality, text, no-op propagation, and dispatch", () => {
  const type = new GenericType("T", 2);
  const variable = new GenericLocalVariable(3, 7, type, "value");
  const next = new GenericLocalVariable(4, 9, new GenericType("U"));
  const calls: unknown[] = [];
  const visitor: LocalVariableVisitor<GenericLocalVariable, unknown, unknown> = {
    visitGenericLocalVariable(localVariable) {
      calls.push(localVariable);
    },
    visitObjectLocalVariable() {},
    visitPrimitiveLocalVariable() {},
  };

  assert.equal(variable.getType(), type);
  assert.equal(variable.getDimension(), 2);
  assert.equal(
    variable.isAssignableFrom(new Map(), new GenericType("T", 2)),
    true,
  );
  assert.equal(variable.isAssignableFrom(new Map(), next), false);
  variable.typeOnRight(new Map(), new GenericType("X"));
  variable.typeOnLeft(new Map(), new GenericType("X"));
  variable.variableOnRight(new Map(), next);
  variable.variableOnLeft(new Map(), next);
  assert.equal(variable.getType(), type);

  variable.setNext(next);
  assert.equal(
    variable.toString(),
    "GenericLocalVariable{T[][] value, index=3, next=GenericLocalVariable{U null, index=4}}",
  );

  const replacement = new GenericType("R", 1);
  variable.setType(replacement);
  assert.equal(variable.getType(), replacement);
  assert.equal(variable.getDimension(), 1);
  variable.accept(visitor);
  assert.deepEqual(calls, [variable]);
});

test("Frame and RootFrame preserve slot chains, growth, parent fallback, and child order", () => {
  const root = new InspectableRootFrame();
  const statements = new Statements();
  const child = new InspectableFrame(root, statements);
  const grandchild = new InspectableFrame(child, new Statements());
  root.addChild(child);
  root.addChild(grandchild);

  assert.equal(child.getParent(), root);
  assert.equal(child.statementIdentity(), statements);
  assert.equal(root.childCount(), 2);
  assert.equal(root.child(0), child);
  assert.equal(root.child(1), grandchild);

  const rootVariable = new GenericLocalVariable(2, 0, new GenericType("R"), "root");
  const first = new GenericLocalVariable(4, 1, new GenericType("A"), "first");
  const second = new GenericLocalVariable(4, 2, new GenericType("B"), "second");
  root.addLocalVariable(rootVariable);
  child.addLocalVariable(first);
  child.addLocalVariable(second);

  assert.equal(child.getLocalVariable(2), rootVariable);
  assert.equal(child.getLocalVariable(4), second);
  assert.equal(child.slot(4), second);
  assert.equal(second.getNext(), first);
  assert.equal(first.getNext(), null);
  assert.equal(first.getFrame(), child);
  assert.equal(second.getFrame(), child);

  child.addLocalVariable(second);
  assert.equal(child.slot(4), second);
  assert.equal(second.getNext(), first);

  const grown = new GenericLocalVariable(12, 1, new GenericType("G"));
  root.addLocalVariable(grown);
  assert.equal(root.slotLength(), 24);
  assert.equal(root.getLocalVariable(12), grown);
  assert.equal(root.getLocalVariable(23), null);

  assertJavaError(
    () => root.addLocalVariable(new GenericLocalVariable(-1, 0, new GenericType("N"))),
    "ArrayIndexOutOfBoundsException",
  );
  assertJavaError(() => root.getLocalVariable(-1), "ArrayIndexOutOfBoundsException");
  assertJavaError(
    () =>
      root.addLocalVariable(
        new GenericLocalVariable(0x4000_0000, 0, new GenericType("Huge")),
      ),
    "NegativeArraySizeException",
  );
  assertJavaError(
    () => new Frame(null, null).getLocalVariable(0),
    "NullPointerException",
  );
});
