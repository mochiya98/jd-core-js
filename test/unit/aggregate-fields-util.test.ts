import assert from "node:assert/strict";
import test from "node:test";

import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { FieldDeclarators } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarators.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import { AggregateFieldsUtil } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/AggregateFieldsUtil.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

function field(
  name: string,
  firstLineNumber = 0,
  type: Type = PrimitiveType.TYPE_INT,
  flags = 0,
): ClassFileFieldDeclaration {
  return new ClassFileFieldDeclaration(
    flags,
    type,
    new FieldDeclarator(name),
    firstLineNumber,
  );
}

function declarators(
  declaration: ClassFileFieldDeclaration,
): FieldDeclarator[] {
  const base = declaration.getFieldDeclarators();
  return base.isList() ? base.getList().toArray() : [base.getFirst()];
}

function names(fields: DefaultList<ClassFileFieldDeclaration | null>): string[] {
  return fields.toArray().map((declaration) => {
    assert.notEqual(declaration, null);
    return declarators(declaration as ClassFileFieldDeclaration)
      .map((declarator) => declarator.getName())
      .join(",");
  });
}

class ThrowingRemoveList extends DefaultList<ClassFileFieldDeclaration | null> {
  public override remove(_index: number): ClassFileFieldDeclaration | null {
    const error = new Error();
    error.name = "UnsupportedOperationException";
    throw error;
  }
}

test("AggregateFieldsUtil translates test1", () => {
  const first = field("b", 10);
  const second = field("c", 10);
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([
    first,
    second,
  ]);

  AggregateFieldsUtil.aggregate(fields);

  assert.deepEqual(names(fields), ["b,c"]);
  assert.equal(fields.get(0), first);
});

test("AggregateFieldsUtil translates test2", () => {
  const first = field("a");
  const aggregateStart = field("b", 10);
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([
    first,
    aggregateStart,
    field("c", 10),
  ]);

  AggregateFieldsUtil.aggregate(fields);

  assert.deepEqual(names(fields), ["a", "b,c"]);
  assert.equal(fields.get(0), first);
  assert.equal(fields.get(1), aggregateStart);
});

test("AggregateFieldsUtil translates test3", () => {
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([
    field("a"),
    field("b", 10),
    field("c", 10),
    field("d"),
  ]);

  AggregateFieldsUtil.aggregate(fields);

  assert.deepEqual(names(fields), ["a", "b,c", "d"]);
});

test("AggregateFieldsUtil translates test4", () => {
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([
    field("a"),
    field("b", 10),
    field("c"),
    field("d", 10),
    field("e"),
    field("f", 10),
    field("g"),
    field("h", 15),
    field("i"),
  ]);

  AggregateFieldsUtil.aggregate(fields);

  assert.deepEqual(names(fields), ["a", "b,c,d,e,f", "g", "h", "i"]);
});

test("AggregateFieldsUtil translates test5", () => {
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([
    field("a"),
    field("b", 10),
    field("c"),
    field("d", 10, PrimitiveType.TYPE_LONG),
    field("e"),
    field("f", 10),
    field("g"),
    field("h", 15),
    field("i"),
  ]);

  AggregateFieldsUtil.aggregate(fields);

  assert.deepEqual(names(fields), ["a", "b", "c", "d", "e", "f", "g", "h", "i"]);
});

test("AggregateFieldsUtil preserves flags and exact line-number gates", () => {
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([
    field("a", 10, PrimitiveType.TYPE_INT, 1),
    field("b", 10, PrimitiveType.TYPE_INT, 2),
    field("c", 10, PrimitiveType.TYPE_INT, 2),
    field("d", -1, PrimitiveType.TYPE_INT, 2),
    field("e", 10, PrimitiveType.TYPE_INT, 2),
  ]);

  AggregateFieldsUtil.aggregate(fields);

  assert.deepEqual(names(fields), ["a", "b,c,d,e"]);
});

test("AggregateFieldsUtil flattens existing lists without rebinding declarator owners", () => {
  const a = new FieldDeclarator("a");
  const b = new FieldDeclarator("b");
  const c = new FieldDeclarator("c");
  const d = new FieldDeclarator("d");
  const first = new ClassFileFieldDeclaration(
    0,
    PrimitiveType.TYPE_INT,
    new FieldDeclarators(a, b),
    10,
  );
  const second = new ClassFileFieldDeclaration(
    0,
    PrimitiveType.TYPE_INT,
    new FieldDeclarators(c, d),
    10,
  );
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([
    first,
    second,
  ]);

  AggregateFieldsUtil.aggregate(fields);

  const aggregate = first.getFieldDeclarators();
  assert.ok(aggregate instanceof FieldDeclarators);
  assert.deepEqual(aggregate.toArray(), [a, b, c, d]);
  assert.equal(a.getFieldDeclaration(), first);
  assert.equal(b.getFieldDeclaration(), first);
  assert.equal(c.getFieldDeclaration(), second);
  assert.equal(d.getFieldDeclaration(), second);
});

test("AggregateFieldsUtil replaces the retained declaration before range removal", () => {
  const first = field("a", 10);
  const second = field("b", 10);
  const fields = new ThrowingRemoveList([first, second]);

  assert.throws(
    () => AggregateFieldsUtil.aggregate(fields),
    (error: unknown) =>
      error instanceof Error && error.name === "UnsupportedOperationException",
  );

  assert.equal(fields.size(), 2);
  assert.deepEqual(
    declarators(first).map((declarator) => declarator.getName()),
    ["a", "b"],
  );
});

test("AggregateFieldsUtil preserves Java null and small-list behavior", () => {
  AggregateFieldsUtil.aggregate(null);
  AggregateFieldsUtil.aggregate(
    new DefaultList<ClassFileFieldDeclaration | null>(),
  );

  const singletonNull = new DefaultList<ClassFileFieldDeclaration | null>([
    null,
  ]);
  AggregateFieldsUtil.aggregate(singletonNull);
  assert.deepEqual(singletonNull.toArray(), [null]);

  const zeroThenNull = new DefaultList<ClassFileFieldDeclaration | null>([
    field("a"),
    null,
  ]);
  AggregateFieldsUtil.aggregate(zeroThenNull);
  assert.equal(zeroThenNull.size(), 2);

  const positiveThenNull = new DefaultList<ClassFileFieldDeclaration | null>([
    field("a", 10),
    null,
  ]);
  assert.throws(
    () => AggregateFieldsUtil.aggregate(positiveThenNull),
    (error: unknown) =>
      error instanceof Error && error.name === "NullPointerException",
  );
  assert.equal(positiveThenNull.size(), 2);
});

test("AggregateFieldsUtil preserves null declarator failure timing", () => {
  const first = field("a", 10);
  const second = field("b", 10);
  second.setFieldDeclarators(null as unknown as FieldDeclarator);
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([
    first,
    second,
  ]);

  assert.throws(
    () => AggregateFieldsUtil.aggregate(fields),
    (error: unknown) =>
      error instanceof Error && error.name === "NullPointerException",
  );
  assert.equal(fields.size(), 2);
  assert.equal(first.getFieldDeclarators().getFirst().getName(), "a");
});
