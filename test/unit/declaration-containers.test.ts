import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import { BaseMemberDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseMemberDeclaration.ts";
import type { BaseTypeDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseTypeDeclaration.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import type { MemberDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclaration.ts";
import { MemberDeclarations } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclarations.ts";
import { TypeDeclarations } from "../../src/org/jd/core/v1/model/javasyntax/declaration/TypeDeclarations.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class TestMemberDeclaration extends BaseMemberDeclaration implements MemberDeclaration {
  public readonly label: string;

  public constructor(label: string) {
    super();
    this.label = label;
  }

  public accept(_visitor: DeclarationVisitor): void {}
}

class TestTypeDeclaration extends BaseMemberDeclaration implements BaseTypeDeclaration, MemberDeclaration {
  public readonly label: string;

  public constructor(label: string) {
    super();
    this.label = label;
  }

  public accept(_visitor: DeclarationVisitor): void {}
}

class RecordingVisitor extends AbstractNopDeclarationVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitBodyDeclaration(declaration: unknown): void {
    this.calls.push(["body", declaration]);
  }

  public override visitMemberDeclarations(declarations: unknown): void {
    this.calls.push(["members", declarations]);
  }

  public override visitTypeDeclarations(declarations: unknown): void {
    this.calls.push(["types", declarations]);
  }
}

function labels(declarations: MemberDeclarations | TypeDeclarations): string {
  return declarations
    .toArray()
    .map((declaration) => (declaration as TestMemberDeclaration).label)
    .join(",");
}

test("single member and type declarations inherit Java Base defaults", () => {
  for (const declaration of [
    new TestMemberDeclaration("member"),
    new TestTypeDeclaration("type"),
  ]) {
    assert.equal(declaration.isClassDeclaration(), false);
    assert.equal(declaration.isList(), false);
    assert.equal(declaration.getFirst(), declaration);
    assert.equal(declaration.getLast(), declaration);
    assert.equal(declaration.size(), 1);
    assertJavaError(() => declaration.getList(), "UnsupportedOperationException");

    const iterator = declaration.iterator();
    assert.equal(iterator.hasNext(), true);
    assert.equal(iterator.next(), declaration);
    assert.equal(iterator.hasNext(), false);
    assertJavaError(() => iterator.next(), "NoSuchElementException");
    assertJavaError(() => iterator.remove(), "UnsupportedOperationException");
    assert.deepEqual([...declaration], [declaration]);
  }
});

test("BodyDeclaration preserves collaborator identity and exact visitor dispatch", () => {
  const members = new TestMemberDeclaration("member");
  const body = new BodyDeclaration("pkg/Owner", members);
  const visitor = new RecordingVisitor();

  assert.equal(body.getInternalTypeName(), "pkg/Owner");
  assert.equal(body.getMemberDeclarations(), members);

  body.accept(visitor);
  assert.deepEqual(visitor.calls, [["body", body]]);
});

test("MemberDeclarations preserves every constructor and Java list behavior", () => {
  const first = new TestMemberDeclaration("first");
  const second = new TestMemberDeclaration("second");
  const third = new TestMemberDeclaration("third");
  const source = [first, second];

  const empty = new MemberDeclarations();
  const withCapacity = new MemberDeclarations(4);
  const fromCollection = new MemberDeclarations(source);
  const oneFromCollection = new MemberDeclarations([first]);
  const oneFromVarargs = new MemberDeclarations(first);
  const fromVarargs = new MemberDeclarations(first, second, third);
  source[0] = third;

  assert.equal(empty.size(), 0);
  assert.equal(withCapacity.size(), 0);
  assert.equal(fromCollection.get(0), first);
  assert.equal(labels(oneFromCollection), "first");
  assert.equal(labels(oneFromVarargs), "first");
  assert.equal(labels(fromVarargs), "first,second,third");
  assertJavaError(() => new MemberDeclarations(-1), "IllegalArgumentException");
  assertJavaError(
    () => new MemberDeclarations(null as unknown as Iterable<MemberDeclaration>),
    "NullPointerException",
  );

  assert.equal(fromCollection.isClassDeclaration(), false);
  assert.equal(fromCollection.isList(), true);
  assert.equal(fromCollection.getFirst(), first);
  assert.equal(fromCollection.getLast(), second);
  assert.equal(fromCollection.getList(), fromCollection);
  assert.equal(fromCollection.set(1, third), second);
  assert.equal(fromCollection.add(second), true);
  assert.equal(fromCollection.remove(0), first);
  assert.equal(labels(fromCollection), "third,second");

  const iterator = fromVarargs.iterator();
  assert.equal(iterator.next(), first);
  assert.equal(iterator.next(), second);
  assert.equal(iterator.next(), third);
  assert.equal(iterator.hasNext(), false);
  assertJavaError(() => iterator.next(), "NoSuchElementException");

  const visitor = new RecordingVisitor();
  fromCollection.accept(visitor);
  assert.deepEqual(visitor.calls, [["members", fromCollection]]);
});

test("TypeDeclarations copies its collection and keeps disabled-assertion behavior", () => {
  const first = new TestTypeDeclaration("first");
  const second = new TestTypeDeclaration("second");
  const source: MemberDeclaration[] = [first, second];
  const declarations = new TypeDeclarations(source);
  const one = new TypeDeclarations([first]);
  const empty = new TypeDeclarations([]);
  source[0] = second;

  assert.equal(labels(declarations), "first,second");
  assert.equal(labels(one), "first");
  assert.equal(empty.size(), 0);
  assert.equal(declarations.isClassDeclaration(), false);
  assert.equal(declarations.isList(), true);
  assert.equal(declarations.getFirst(), first);
  assert.equal(declarations.getLast(), second);
  assert.equal(declarations.getList(), declarations);
  assertJavaError(
    () => new TypeDeclarations(null as unknown as Iterable<MemberDeclaration>),
    "NullPointerException",
  );

  const visitor = new RecordingVisitor();
  declarations.accept(visitor);
  assert.deepEqual(visitor.calls, [["types", declarations]]);
});
