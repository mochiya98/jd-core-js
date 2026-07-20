import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { MemberDeclarations } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclarations.ts";
import type { MemberDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclaration.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import type { ClassFileMemberDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMemberDeclaration.ts";
import { ClassFileMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { MergeMembersUtil } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/MergeMembersUtil.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

function newMethodDeclaration(
  classFile: ClassFile | null,
  method: Method,
  name: string,
  firstLineNumber = 0,
): ClassFileMethodDeclaration {
  return new ClassFileMethodDeclaration(
    null,
    classFile,
    method,
    name,
    PrimitiveType.TYPE_VOID,
    null,
    new Map(),
    new Map(),
    firstLineNumber,
  );
}

function newFields(): DefaultList<ClassFileMemberDeclaration | null> {
  const fields = new DefaultList<ClassFileMemberDeclaration | null>();

  fields.add(new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("a")));
  fields.add(new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("b")));
  fields.add(new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("c")));
  fields.add(new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("d"), 10));
  fields.add(new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("e"), 11));
  fields.add(new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("f")));
  fields.add(new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("g")));
  fields.add(new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("h"), 30));
  fields.add(new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("i")));
  fields.add(new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("j")));

  return fields;
}

function newMethods(): DefaultList<ClassFileMemberDeclaration | null> {
  const methods = new DefaultList<ClassFileMemberDeclaration | null>();
  const method = new Method(0, "method", "()V", null, null);

  methods.add(newMethodDeclaration(null, method, "a"));
  methods.add(newMethodDeclaration(null, method, "b"));
  methods.add(newMethodDeclaration(null, method, "c", 20));
  methods.add(newMethodDeclaration(null, method, "d", 21));
  methods.add(newMethodDeclaration(null, method, "e"));
  methods.add(newMethodDeclaration(null, method, "f"));
  methods.add(newMethodDeclaration(null, method, "g", 40));
  methods.add(newMethodDeclaration(null, method, "h"));
  methods.add(newMethodDeclaration(null, method, "i"));
  methods.add(newMethodDeclaration(null, method, "j"));

  return methods;
}

function newInnerTypes(
  lineNumber: number,
): DefaultList<ClassFileMemberDeclaration | null> {
  const innerTypes = new DefaultList<ClassFileMemberDeclaration | null>();
  const fields = new DefaultList<ClassFileFieldDeclaration | null>();
  fields.add(
    new ClassFileFieldDeclaration(
      0,
      PrimitiveType.TYPE_INT,
      new FieldDeclarator("d"),
      lineNumber,
    ),
  );

  const classFile = new ClassFile(
    49,
    0,
    0,
    "A",
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
  const bodyDeclaration = new ClassFileBodyDeclaration(
    classFile,
    null,
    null,
    null,
  );
  bodyDeclaration.setFieldDeclarations(fields);
  innerTypes.add(
    new ClassFileClassDeclaration(
      null,
      0,
      "A",
      "A",
      null,
      null,
      null,
      bodyDeclaration,
    ),
  );

  return innerTypes;
}

function lineNumbers(
  declarations: Iterable<MemberDeclaration | null>,
): number[] {
  return Array.from(declarations, (declaration) => {
    assert.notEqual(declaration, null);
    return (declaration as ClassFileMemberDeclaration).getFirstLineNumber();
  });
}

function assertSameMembers(
  expected: DefaultList<ClassFileMemberDeclaration | null>,
  actual: MemberDeclarations,
): void {
  assert.equal(actual.size(), expected.size());
  for (let index = 0; index < expected.size(); index++) {
    assert.equal(actual.get(index), expected.get(index));
  }
}

test("MergeMembersUtil translates testEmptyResult", () => {
  const methods = newMethods();

  const result = MergeMembersUtil.merge(null, methods, null);

  assertSameMembers(methods, result);
});

test("MergeMembersUtil translates testMergeFieldsAndMethods", () => {
  const fields = newFields();
  const methods = newMethods();

  const result = MergeMembersUtil.merge(fields, methods, null);

  assert.equal(result.size(), fields.size() + methods.size());
  assert.equal(lineNumbers(result)[3], 10);
  assert.equal(lineNumbers(result)[4], 11);
  assert.equal(lineNumbers(result)[9], 20);
  assert.equal(lineNumbers(result)[10], 21);
  assert.equal(lineNumbers(result)[11], 30);
});

test("MergeMembersUtil translates testMergeFieldsMethodsAndInnerTypes_0", () => {
  const fields = newFields();
  const methods = newMethods();
  const innerTypes = newInnerTypes(0);

  const result = MergeMembersUtil.merge(fields, methods, innerTypes);
  const lines = lineNumbers(result);

  assert.equal(result.size(), fields.size() + methods.size() + innerTypes.size());
  assert.equal(lines[3], 10);
  assert.equal(lines[4], 11);
  assert.equal(lines[9], 20);
  assert.equal(lines[10], 21);
  assert.equal(lines[11], 30);
  assert.equal(lines[12], 0);
  assert.equal(lines[20], 0);
});

test("MergeMembersUtil translates testMergeFieldsMethodsAndInnerTypes_25", () => {
  const fields = newFields();
  const methods = newMethods();
  const innerTypes = newInnerTypes(25);

  const result = MergeMembersUtil.merge(fields, methods, innerTypes);
  const lines = lineNumbers(result);

  assert.equal(result.size(), fields.size() + methods.size() + innerTypes.size());
  assert.equal(lines[3], 10);
  assert.equal(lines[4], 11);
  assert.equal(lines[9], 20);
  assert.equal(lines[10], 21);
  assert.equal(lines[11], 25);
  assert.equal(lines[12], 30);
});

test("MergeMembersUtil translates testMergeFields", () => {
  const a = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("a"));
  const b = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("b"));
  const c = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("c"));
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([a, b, c]);

  const result = MergeMembersUtil.merge(fields, null, null);

  assertSameMembers(fields, result);
});

test("MergeMembersUtil translates testMergeAscendantSortedFields1", () => {
  const a = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("a"), 1);
  const b = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("b"), 2);
  const c = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("c"), 3);
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([a, b, c]);

  const result = MergeMembersUtil.merge(fields, null, null);

  assertSameMembers(fields, result);
  assert.deepEqual(result.toArray(), [a, b, c]);
});

test("MergeMembersUtil translates testMergeAscendantSortedFields2", () => {
  const a = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("a"));
  const b = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("b"), 1);
  const c = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("c"));
  const d = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("d"), 2);
  const e = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("e"), 3);
  const f = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("f"));
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([a, b, c, d, e, f]);

  const result = MergeMembersUtil.merge(fields, null, null);

  assertSameMembers(fields, result);
  assert.deepEqual(result.toArray(), [a, b, c, d, e, f]);
});

test("MergeMembersUtil translates testMergeDescendantSortedFields1", () => {
  const a = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("a"), 3);
  const b = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("b"), 2);
  const c = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("c"), 1);
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([a, b, c]);

  const result = MergeMembersUtil.merge(fields, null, null);

  assert.deepEqual(result.toArray(), [c, b, a]);
  assert.deepEqual(fields.toArray(), [c, b, a]);
});

test("MergeMembersUtil translates testMergeDescendantSortedFields2", () => {
  const a = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("a"));
  const b = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("b"), 3);
  const c = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("c"));
  const d = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("d"), 2);
  const e = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("e"), 1);
  const f = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("f"));
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([a, b, c, d, e, f]);

  const result = MergeMembersUtil.merge(fields, null, null);

  assert.deepEqual(result.toArray(), [f, e, d, c, b, a]);
  assert.deepEqual(fields.toArray(), [f, e, d, c, b, a]);
});

test("MergeMembersUtil translates testMergeUnsortedFields1", () => {
  const a = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("a"), 3);
  const b = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("b"), 1);
  const c = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("c"), 2);
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([a, b, c]);

  const result = MergeMembersUtil.merge(fields, null, null);

  assert.deepEqual(result.toArray(), [b, c, a]);
  assert.deepEqual(fields.toArray(), [b, c, a]);
});

test("MergeMembersUtil translates testMergeUnsortedFields2", () => {
  const a = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("a"));
  const b = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("b"), 3);
  const c = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("c"));
  const d = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("d"), 1);
  const e = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("e"), 2);
  const f = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("f"));
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([a, b, c, d, e, f]);

  const result = MergeMembersUtil.merge(fields, null, null);

  assert.deepEqual(result.toArray(), [d, e, b, a, c, f]);
  assert.deepEqual(fields.toArray(), [d, e, b, a, c, f]);
});

test("MergeMembersUtil preserves stable equal-line order, zero placement, and identities", () => {
  const a = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("a"));
  const b = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("b"), 2);
  const c = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("c"));
  const d = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("d"), 1);
  const e = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("e"), 2);
  const f = new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("f"));
  const fields = new DefaultList<ClassFileFieldDeclaration | null>([a, b, c, d, e, f]);

  const result = MergeMembersUtil.merge(fields, null, null);

  assert.ok(result instanceof MemberDeclarations);
  assert.notEqual(result, fields);
  assert.deepEqual(fields.toArray(), [d, b, e, a, c, f]);
  assert.deepEqual(result.toArray(), [d, b, e, a, c, f]);
  assert.equal(result.get(1), b);
  assert.equal(result.get(2), e);
});

test("MergeMembersUtil preserves null-list handling and Java null-member failure timing", () => {
  const empty = MergeMembersUtil.merge(null, null, null);
  assert.ok(empty instanceof MemberDeclarations);
  assert.equal(empty.size(), 0);

  const members = new DefaultList<ClassFileMemberDeclaration | null>([null]);
  assert.throws(
    () => MergeMembersUtil.merge(members, null, null),
    (error: unknown) =>
      error instanceof Error && error.name === "NullPointerException",
  );
  assert.deepEqual(members.toArray(), [null]);
});
