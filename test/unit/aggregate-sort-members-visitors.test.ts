import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { FieldDeclarators } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarators.ts";
import { MemberDeclarations } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclarations.ts";
import type { Declaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileAnnotationDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileAnnotationDeclaration.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileEnumDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileEnumDeclaration.ts";
import { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import { ClassFileInterfaceDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileInterfaceDeclaration.ts";
import { ClassFileMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { AggregateFieldsVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/AggregateFieldsVisitor.ts";
import { SortMembersVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/SortMembersVisitor.ts";

function classFile(internalName: string): ClassFile {
  return new ClassFile(
    52,
    0,
    0,
    internalName,
    "java/lang/Object",
    null,
    null,
    null,
    null,
  );
}

function body(internalName: string): ClassFileBodyDeclaration {
  return new ClassFileBodyDeclaration(
    classFile(internalName),
    null,
    null,
    null,
  );
}

function field(
  name: string,
  lineNumber: number,
): {
  declaration: ClassFileFieldDeclaration;
  declarator: FieldDeclarator;
} {
  const declarator = new FieldDeclarator(name);
  return {
    declaration: new ClassFileFieldDeclaration(
      0,
      PrimitiveType.TYPE_INT,
      declarator,
      lineNumber,
    ),
    declarator,
  };
}

function method(
  ownerBody: ClassFileBodyDeclaration,
  name: string,
  lineNumber: number,
): ClassFileMethodDeclaration {
  const owner = ownerBody.getClassFile();
  return new ClassFileMethodDeclaration(
    ownerBody,
    owner,
    new Method(0, name, "()V", null, null),
    name,
    PrimitiveType.TYPE_VOID,
    null,
    new Map(),
    new Map(),
    lineNumber,
  );
}

function declarationKinds(
  prefix: string,
  bodies: readonly ClassFileBodyDeclaration[],
): readonly Declaration[] {
  return [
    new ClassFileAnnotationDeclaration(
      null,
      0,
      `${prefix}/Annotation`,
      "Annotation",
      bodies[0] as ClassFileBodyDeclaration,
    ),
    new ClassFileClassDeclaration(
      null,
      0,
      `${prefix}/Class`,
      "Class",
      null,
      null,
      null,
      bodies[1] as ClassFileBodyDeclaration,
    ),
    new ClassFileEnumDeclaration(
      null,
      0,
      `${prefix}/Enum`,
      "Enum",
      null,
      bodies[2] as ClassFileBodyDeclaration,
    ),
    new ClassFileInterfaceDeclaration(
      null,
      0,
      `${prefix}/Interface`,
      "Interface",
      null,
      null,
      bodies[3] as ClassFileBodyDeclaration,
    ),
  ];
}

function errorName(action: () => void): string {
  try {
    action();
    return "none";
  } catch (error) {
    return error instanceof Error ? error.name : typeof error;
  }
}

test("AggregateFieldsVisitor aggregates the original field list through every supported type declaration", () => {
  const bodies = [
    body("sample/Annotation"),
    body("sample/Class"),
    body("sample/Enum"),
    body("sample/Interface"),
  ] as const;
  const originalLists: DefaultList<ClassFileFieldDeclaration | null>[] = [];
  const retainedFields: ClassFileFieldDeclaration[] = [];
  const retainedDeclarators: FieldDeclarator[] = [];
  const absorbedDeclarators: FieldDeclarator[] = [];

  for (const declarationBody of bodies) {
    const first = field("first", 10);
    const second = field("second", 10);
    const fields = new DefaultList<ClassFileFieldDeclaration | null>(
      first.declaration,
      second.declaration,
    );
    declarationBody.setFieldDeclarations(fields);
    originalLists.push(fields);
    retainedFields.push(first.declaration);
    retainedDeclarators.push(first.declarator);
    absorbedDeclarators.push(second.declarator);
  }

  const visitor = new AggregateFieldsVisitor();
  for (const declaration of declarationKinds("sample", bodies)) {
    declaration.accept(visitor);
  }

  for (let index = 0; index < bodies.length; index++) {
    const declarationBody = bodies[index] as ClassFileBodyDeclaration;
    const fields = declarationBody.getFieldDeclarations();
    assert.equal(fields, originalLists[index]);
    assert.equal(fields?.size(), 1);
    assert.equal(fields?.get(0), retainedFields[index]);

    const declarators = retainedFields[index]?.getFieldDeclarators();
    assert.ok(declarators instanceof FieldDeclarators);
    assert.equal(declarators.size(), 2);
    assert.equal(declarators.get(0), retainedDeclarators[index]);
    assert.equal(declarators.get(1), absorbedDeclarators[index]);
  }
});

test("SortMembersVisitor mutates source lists and replaces members with exact merged identities", () => {
  const declarationBody = body("sample/Owner");
  const field40 = field("field40", 40).declaration;
  const fields = new DefaultList<ClassFileFieldDeclaration | null>(field40);
  declarationBody.setFieldDeclarations(fields);

  const method30 = method(declarationBody, "method30", 30);
  const method20 = method(declarationBody, "method20", 20);
  const methods = new DefaultList<ClassFileConstructorOrMethodDeclaration | null>(
    method30,
    method20,
  );
  declarationBody.setMethodDeclarations(methods);

  const innerBody = body("sample/Owner$Inner");
  innerBody.setFieldDeclarations(
    new DefaultList<ClassFileFieldDeclaration | null>(
      field("innerField", 10).declaration,
    ),
  );
  const inner = new ClassFileClassDeclaration(
    null,
    0,
    "sample/Owner$Inner",
    "Inner",
    null,
    null,
    null,
    innerBody,
  );
  const innerTypes = new DefaultList<ClassFileTypeDeclaration | null>(inner);
  declarationBody.setInnerTypeDeclarations(innerTypes);

  const priorMembers = new MemberDeclarations();
  declarationBody.setMemberDeclarations(priorMembers);

  new SortMembersVisitor().visitBodyDeclaration(declarationBody);

  assert.equal(declarationBody.getFieldDeclarations(), fields);
  assert.equal(declarationBody.getMethodDeclarations(), methods);
  assert.equal(declarationBody.getInnerTypeDeclarations(), innerTypes);
  assert.equal(methods.get(0), method20);
  assert.equal(methods.get(1), method30);

  const members = declarationBody.getMemberDeclarations();
  assert.ok(members instanceof MemberDeclarations);
  assert.notEqual(members, priorMembers);
  assert.equal(members.size(), 4);
  assert.equal(members.get(0), inner);
  assert.equal(members.get(1), method20);
  assert.equal(members.get(2), method30);
  assert.equal(members.get(3), field40);
});

test("SortMembersVisitor dispatches through every supported type declaration and ignores null bodies", () => {
  const bodies = [
    body("sort/Annotation"),
    body("sort/Class"),
    body("sort/Enum"),
    body("sort/Interface"),
  ] as const;
  const priorMembers = bodies.map(() => new MemberDeclarations());

  for (let index = 0; index < bodies.length; index++) {
    bodies[index]?.setMemberDeclarations(
      priorMembers[index] as MemberDeclarations,
    );
  }

  const visitor = new SortMembersVisitor();
  for (const declaration of declarationKinds("sort", bodies)) {
    declaration.accept(visitor);
  }

  for (let index = 0; index < bodies.length; index++) {
    const members = bodies[index]?.getMemberDeclarations();
    assert.ok(members instanceof MemberDeclarations);
    assert.notEqual(members, priorMembers[index]);
    assert.equal(members.size(), 0);
  }

  const nullBodyDeclarations: readonly Declaration[] = [
    new ClassFileAnnotationDeclaration(
      null,
      0,
      "null/Annotation",
      "Annotation",
      null,
    ),
    new ClassFileClassDeclaration(
      null,
      0,
      "null/Class",
      "Class",
      null,
      null,
      null,
      null,
    ),
    new ClassFileEnumDeclaration(
      null,
      0,
      "null/Enum",
      "Enum",
      null,
      null,
    ),
    new ClassFileInterfaceDeclaration(
      null,
      0,
      "null/Interface",
      "Interface",
      null,
      null,
      null,
    ),
  ];

  for (const declaration of nullBodyDeclarations) {
    assert.doesNotThrow(() => declaration.accept(visitor));
  }
});

test("member wrapper visitors preserve null-list behavior and Java cast/null failures", () => {
  const emptyBody = body("sample/Empty");
  const priorMembers = new MemberDeclarations();
  emptyBody.setMemberDeclarations(priorMembers);

  new AggregateFieldsVisitor().visitBodyDeclaration(emptyBody);
  new SortMembersVisitor().visitBodyDeclaration(emptyBody);

  const members = emptyBody.getMemberDeclarations();
  assert.ok(members instanceof MemberDeclarations);
  assert.notEqual(members, priorMembers);
  assert.equal(members.size(), 0);

  const plainBody = new BodyDeclaration("sample/Plain", new MemberDeclarations());
  assert.equal(
    errorName(() => new AggregateFieldsVisitor().visitBodyDeclaration(plainBody)),
    "ClassCastException",
  );
  assert.equal(
    errorName(() => new SortMembersVisitor().visitBodyDeclaration(plainBody)),
    "ClassCastException",
  );
  assert.equal(
    errorName(() =>
      new AggregateFieldsVisitor().visitClassDeclaration(null as never),
    ),
    "NullPointerException",
  );
  assert.equal(
    errorName(() => new SortMembersVisitor().visitBodyDeclaration(null as never)),
    "NullPointerException",
  );
});
