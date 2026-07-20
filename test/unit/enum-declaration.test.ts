import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import {
  EnumDeclaration,
  EnumDeclarationConstant,
} from "../../src/org/jd/core/v1/model/javasyntax/declaration/EnumDeclaration.ts";
import { TypeDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/TypeDeclaration.ts";
import { NoExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/NoExpression.ts";
import type { Reference } from "../../src/org/jd/core/v1/model/javasyntax/reference/Reference.ts";
import type { ReferenceVisitor } from "../../src/org/jd/core/v1/model/javasyntax/reference/ReferenceVisitor.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";

class TestAnnotationReferences implements Reference {
  public accept(_visitor: ReferenceVisitor): void {}
}

class RecordingVisitor extends AbstractNopDeclarationVisitor {
  public readonly calls: Array<[string, unknown]> = [];

  public override visitEnumDeclaration(declaration: EnumDeclaration): void {
    this.calls.push(["enum", declaration]);
  }

  public override visitEnumDeclarationConstant(
    declaration: EnumDeclarationConstant,
  ): void {
    this.calls.push(["constant", declaration]);
  }
}

test("EnumDeclaration preserves both constructors, list identity, inherited behavior, text, and dispatch", () => {
  const simpleConstants = [new EnumDeclaration.Constant("A")];
  const simpleBody = new BodyDeclaration("pkg/Simple", null as never);
  const simple = new EnumDeclaration(
    0x8000_0001,
    "pkg/Simple",
    "Simple",
    simpleConstants,
    simpleBody,
  );

  assert.ok(simple instanceof TypeDeclaration);
  assert.equal(simple.getAnnotationReferences(), null);
  assert.equal(simple.getFlags(), -2_147_483_647);
  assert.equal(simple.getInternalTypeName(), "pkg/Simple");
  assert.equal(simple.getName(), "Simple");
  assert.equal(simple.getInterfaces(), null);
  assert.equal(simple.getConstants(), simpleConstants);
  assert.equal(simple.getBodyDeclaration(), simpleBody);
  assert.equal(simple.isClassDeclaration(), false);
  assert.equal(simple.isList(), false);
  assert.equal(simple.getFirst(), simple);
  assert.equal(simple.getLast(), simple);
  assert.equal(simple.size(), 1);
  assert.equal(simple.toString(), "EnumDeclaration{pkg/Simple}");

  const replacement = new EnumDeclaration.Constant("B");
  simpleConstants[0] = replacement;
  assert.equal(simple.getConstants()?.[0], replacement);

  const annotations = new TestAnnotationReferences();
  const interfaces = ObjectType.TYPE_STRING;
  const fullConstants: Array<EnumDeclarationConstant | null> = [null];
  const full = new EnumDeclaration(
    annotations,
    -7,
    "pkg/Full",
    "Full",
    interfaces,
    fullConstants,
    null,
  );

  assert.equal(full.getAnnotationReferences(), annotations);
  assert.equal(full.getFlags(), -7);
  assert.equal(full.getInterfaces(), interfaces);
  assert.equal(full.getConstants(), fullConstants);
  assert.equal(full.getBodyDeclaration(), null);

  const nullDeclaration = new EnumDeclaration(
    null,
    0,
    null,
    null,
    null,
    null,
    null,
  );
  assert.equal(nullDeclaration.getConstants(), null);
  assert.equal(nullDeclaration.toString(), "EnumDeclaration{null}");

  const visitor = new RecordingVisitor();
  simple.accept(visitor);
  full.accept(visitor);
  assert.deepEqual(visitor.calls, [
    ["enum", simple],
    ["enum", full],
  ]);
});

test("EnumDeclaration.Constant preserves all constructors, mutation, signed line numbers, and dispatch", () => {
  const argumentsValue = NoExpression.NO_EXPRESSION;
  const body = new BodyDeclaration("pkg/Anonymous", null as never);
  const annotations = new TestAnnotationReferences();

  const nameOnly = new EnumDeclaration.Constant("A");
  assert.equal(nameOnly.getLineNumber(), 0);
  assert.equal(nameOnly.getAnnotationReferences(), null);
  assert.equal(nameOnly.getName(), "A");
  assert.equal(nameOnly.getArguments(), null);
  assert.equal(nameOnly.getBodyDeclaration(), null);

  const lineAndName = new EnumDeclaration.Constant(0x8000_0001, "B");
  assert.equal(lineAndName.getLineNumber(), -2_147_483_647);
  assert.equal(lineAndName.getName(), "B");

  const nameAndArguments = new EnumDeclaration.Constant("C", argumentsValue);
  assert.equal(nameAndArguments.getLineNumber(), 0);
  assert.equal(nameAndArguments.getArguments(), argumentsValue);

  const lineNameArguments = new EnumDeclaration.Constant(
    12,
    "D",
    argumentsValue,
  );
  assert.equal(lineNameArguments.getLineNumber(), 12);
  assert.equal(lineNameArguments.getArguments(), argumentsValue);

  const withBody = new EnumDeclaration.Constant(
    13,
    "E",
    argumentsValue,
    body,
  );
  assert.equal(withBody.getBodyDeclaration(), body);

  const complete = new EnumDeclaration.Constant(
    14,
    annotations,
    "F",
    argumentsValue,
    body,
  );
  assert.ok(complete instanceof EnumDeclarationConstant);
  assert.equal(complete.getLineNumber(), 14);
  assert.equal(complete.getAnnotationReferences(), annotations);
  assert.equal(complete.getName(), "F");
  assert.equal(complete.getArguments(), argumentsValue);
  assert.equal(complete.getBodyDeclaration(), body);

  complete.setArguments(null);
  assert.equal(complete.getArguments(), null);
  complete.setArguments(argumentsValue);
  assert.equal(complete.getArguments(), argumentsValue);

  const visitor = new RecordingVisitor();
  complete.accept(visitor);
  assert.deepEqual(visitor.calls, [["constant", complete]]);
});
