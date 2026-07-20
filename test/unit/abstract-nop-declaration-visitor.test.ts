import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import type { Declaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";

type Equal<Left, Right> =
  (<Value>() => Value extends Left ? 1 : 2) extends
  (<Value>() => Value extends Right ? 1 : 2)
    ? true
    : false;

type Expect<Value extends true> = Value;

type MethodsAreExact = Expect<
  Equal<keyof AbstractNopDeclarationVisitor, keyof DeclarationVisitor>
>;
type BaseIsAbstract = Expect<
  Equal<
    typeof AbstractNopDeclarationVisitor extends new () => object ? false : true,
    true
  >
>;

class NopDeclarationVisitor extends AbstractNopDeclarationVisitor {}

function createUnreadableDeclaration(): {
  readonly value: Declaration;
  readonly accessCount: () => number;
} {
  let count = 0;
  const value = new Proxy(
    {},
    {
      get() {
        count++;
        throw new Error("visitor read its argument");
      },
      set() {
        count++;
        throw new Error("visitor mutated its argument");
      },
      defineProperty() {
        count++;
        throw new Error("visitor defined a property on its argument");
      },
      deleteProperty() {
        count++;
        throw new Error("visitor deleted a property from its argument");
      },
    },
  ) as Declaration;

  return { value, accessCount: () => count };
}

test("AbstractNopDeclarationVisitor exposes every declaration visit as an inert default", () => {
  const visitor = new NopDeclarationVisitor();
  const declaration = createUnreadableDeclaration();

  assert.equal(visitor.visitAnnotationDeclaration(declaration.value), undefined);
  assert.equal(visitor.visitArrayVariableInitializer(declaration.value), undefined);
  assert.equal(visitor.visitBodyDeclaration(declaration.value), undefined);
  assert.equal(visitor.visitClassDeclaration(declaration.value), undefined);
  assert.equal(visitor.visitConstructorDeclaration(declaration.value), undefined);
  assert.equal(visitor.visitEnumDeclaration(declaration.value), undefined);
  assert.equal(visitor.visitEnumDeclarationConstant(declaration.value), undefined);
  assert.equal(visitor.visitExpressionVariableInitializer(declaration.value), undefined);
  assert.equal(visitor.visitFieldDeclaration(declaration.value), undefined);
  assert.equal(visitor.visitFieldDeclarator(declaration.value), undefined);
  assert.equal(visitor.visitFieldDeclarators(declaration.value), undefined);
  assert.equal(visitor.visitFormalParameter(declaration.value), undefined);
  assert.equal(visitor.visitFormalParameters(declaration.value), undefined);
  assert.equal(visitor.visitInstanceInitializerDeclaration(declaration.value), undefined);
  assert.equal(visitor.visitInterfaceDeclaration(declaration.value), undefined);
  assert.equal(visitor.visitLocalVariableDeclaration(declaration.value), undefined);
  assert.equal(visitor.visitLocalVariableDeclarator(declaration.value), undefined);
  assert.equal(visitor.visitLocalVariableDeclarators(declaration.value), undefined);
  assert.equal(visitor.visitMethodDeclaration(declaration.value), undefined);
  assert.equal(visitor.visitMemberDeclarations(declaration.value), undefined);
  assert.equal(visitor.visitModuleDeclaration(declaration.value), undefined);
  assert.equal(visitor.visitStaticInitializerDeclaration(declaration.value), undefined);
  assert.equal(visitor.visitTypeDeclarations(declaration.value), undefined);

  assert.equal(declaration.accessCount(), 0);
  assert.deepEqual(Object.keys(visitor), []);
  assert.deepEqual(
    Object.getOwnPropertyNames(AbstractNopDeclarationVisitor.prototype).sort(),
    [
      "constructor",
      "visitAnnotationDeclaration",
      "visitArrayVariableInitializer",
      "visitBodyDeclaration",
      "visitClassDeclaration",
      "visitConstructorDeclaration",
      "visitEnumDeclaration",
      "visitEnumDeclarationConstant",
      "visitExpressionVariableInitializer",
      "visitFieldDeclaration",
      "visitFieldDeclarator",
      "visitFieldDeclarators",
      "visitFormalParameter",
      "visitFormalParameters",
      "visitInstanceInitializerDeclaration",
      "visitInterfaceDeclaration",
      "visitLocalVariableDeclaration",
      "visitLocalVariableDeclarator",
      "visitLocalVariableDeclarators",
      "visitMethodDeclaration",
      "visitMemberDeclarations",
      "visitModuleDeclaration",
      "visitStaticInitializerDeclaration",
      "visitTypeDeclarations",
    ].sort(),
  );
});

void (0 as unknown as MethodsAreExact);
void (0 as unknown as BaseIsAbstract);
