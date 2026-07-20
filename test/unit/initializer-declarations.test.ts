import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import { BaseMemberDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseMemberDeclaration.ts";
import { InstanceInitializerDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/InstanceInitializerDeclaration.ts";
import { StaticInitializerDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { NoStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/NoStatement.ts";

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class MutableInstanceInitializerDeclaration extends InstanceInitializerDeclaration {
  public replaceDescriptor(descriptor: string | null): void {
    this.descriptor = descriptor;
  }

  public replaceStatements(statements: BaseStatement | null): void {
    this.statements = statements;
  }
}

class MutableStaticInitializerDeclaration extends StaticInitializerDeclaration {
  public replaceDescriptor(descriptor: string | null): void {
    this.descriptor = descriptor;
  }

  public replaceStatements(statements: BaseStatement | null): void {
    this.statements = statements;
  }
}

class RecordingVisitor extends AbstractNopDeclarationVisitor {
  public readonly calls: Array<
    InstanceInitializerDeclaration | StaticInitializerDeclaration
  > = [];

  public override visitInstanceInitializerDeclaration(
    declaration: InstanceInitializerDeclaration,
  ): void {
    this.calls.push(declaration);
  }

  public override visitStaticInitializerDeclaration(
    declaration: StaticInitializerDeclaration,
  ): void {
    this.calls.push(declaration);
  }
}

function assertInheritedMemberDefaults(
  declaration: BaseMemberDeclaration,
): void {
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
}

test("initializer declarations preserve identity, protected state, member defaults, text, and dispatch", () => {
  const statements = NoStatement.NO_STATEMENT;
  const instance = new MutableInstanceInitializerDeclaration("()V", statements);
  const staticDeclaration = new MutableStaticInitializerDeclaration(
    "(I)V",
    statements,
  );

  assert.ok(instance instanceof BaseMemberDeclaration);
  assert.ok(staticDeclaration instanceof BaseMemberDeclaration);
  assert.equal(instance.getDescriptor(), "()V");
  assert.equal(instance.getStatements(), statements);
  assert.equal(staticDeclaration.getDescriptor(), "(I)V");
  assert.equal(staticDeclaration.getStatements(), statements);

  instance.replaceDescriptor("(J)V");
  instance.replaceStatements(null);
  staticDeclaration.replaceDescriptor(null);
  staticDeclaration.replaceStatements(null);

  assert.equal(instance.getDescriptor(), "(J)V");
  assert.equal(instance.getStatements(), null);
  assert.equal(staticDeclaration.getDescriptor(), null);
  assert.equal(staticDeclaration.getStatements(), null);

  assertInheritedMemberDefaults(instance);
  assertInheritedMemberDefaults(staticDeclaration);
  assert.equal(instance.toString(), "InstanceInitializerDeclaration{}");
  assert.equal(staticDeclaration.toString(), "StaticInitializerDeclaration{}");

  const visitor = new RecordingVisitor();
  instance.accept(visitor);
  staticDeclaration.accept(visitor);
  assert.deepEqual(visitor.calls, [instance, staticDeclaration]);
});

test("initializer declarations retain Java-null constructor values", () => {
  const instance = new InstanceInitializerDeclaration(null, null);
  const staticDeclaration = new StaticInitializerDeclaration(null, null);

  assert.equal(instance.getDescriptor(), null);
  assert.equal(instance.getStatements(), null);
  assert.equal(staticDeclaration.getDescriptor(), null);
  assert.equal(staticDeclaration.getStatements(), null);
});
