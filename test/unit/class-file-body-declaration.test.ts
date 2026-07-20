import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import type { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { BaseFormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseFormalParameter.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { BaseMemberDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseMemberDeclaration.ts";
import type { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import { MemberDeclarations } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclarations.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

function listOf<T>(...values: T[]): DefaultList<T> {
  const list = new DefaultList<T>();
  for (const value of values) {
    list.add(value);
  }
  return list;
}

class MethodMember
  extends BaseMemberDeclaration
  implements ClassFileConstructorOrMethodDeclaration
{
  protected flags = 0;
  protected formalParameters: BaseFormalParameter | null = null;
  protected statements: BaseStatement | null = null;

  protected readonly firstLineNumber: number;
  protected readonly classFile: ClassFile;
  protected readonly bodyDeclaration: ClassFileBodyDeclaration;
  protected readonly bindings: Map<string | null, TypeArgument | null>;
  protected readonly typeBounds: Map<string | null, BaseType | null>;

  public constructor(
    firstLineNumber: number,
    classFile: ClassFile,
    bodyDeclaration: ClassFileBodyDeclaration,
    bindings: Map<string | null, TypeArgument | null>,
    typeBounds: Map<string | null, BaseType | null>,
  ) {
    super();
    this.firstLineNumber = firstLineNumber;
    this.classFile = classFile;
    this.bodyDeclaration = bodyDeclaration;
    this.bindings = bindings;
    this.typeBounds = typeBounds;
  }

  public getFirstLineNumber(): number { return this.firstLineNumber; }
  public getFlags(): number { return this.flags; }
  public setFlags(flags: number): void { this.flags = flags | 0; }
  public getClassFile(): ClassFile { return this.classFile; }
  public getMethod(): Method { return null as unknown as Method; }
  public getTypeParameters(): BaseTypeParameter | null { return null; }
  public getParameterTypes(): BaseType | null { return PrimitiveType.TYPE_INT; }
  public getReturnedType(): Type | null { return PrimitiveType.TYPE_VOID; }
  public getBodyDeclaration(): ClassFileBodyDeclaration { return this.bodyDeclaration; }
  public getBindings(): Map<string | null, TypeArgument | null> { return this.bindings; }
  public getTypeBounds(): Map<string | null, BaseType | null> { return this.typeBounds; }
  public setFormalParameters(formalParameters: BaseFormalParameter | null): void {
    this.formalParameters = formalParameters;
  }
  public getStatements(): BaseStatement | null { return this.statements; }
  public setStatements(statements: BaseStatement | null): void { this.statements = statements; }
  public accept(_visitor: DeclarationVisitor): void {}
}

class TypeMember extends BaseMemberDeclaration implements ClassFileTypeDeclaration {
  protected readonly internalTypeName: string | null;
  protected readonly firstLineNumber: number;
  protected readonly bodyDeclaration: BodyDeclaration | null;

  public constructor(
    internalTypeName: string | null,
    firstLineNumber: number,
    bodyDeclaration: BodyDeclaration | null = null,
  ) {
    super();
    this.internalTypeName = internalTypeName;
    this.firstLineNumber = firstLineNumber;
    this.bodyDeclaration = bodyDeclaration;
  }

  public getInternalTypeName(): string | null { return this.internalTypeName; }
  public getFirstLineNumber(): number { return this.firstLineNumber; }
  public getBodyDeclaration(): BodyDeclaration | null { return this.bodyDeclaration; }
  public accept(_visitor: DeclarationVisitor): void {}
}

function newClassFile(name: string | null): ClassFile {
  return new ClassFile(52, 0, 0, name, null, null, null, null, null);
}

test("ClassFileBodyDeclaration preserves constructor identity and Java single-member defaults", () => {
  const classFile = newClassFile("sample/Outer");
  const bindings = new Map<string | null, TypeArgument | null>();
  const typeBounds = new Map<string | null, BaseType | null>();
  const body = new ClassFileBodyDeclaration(classFile, bindings, typeBounds, null);

  assert.equal(body.getInternalTypeName(), "sample/Outer");
  assert.equal(body.getClassFile(), classFile);
  assert.equal(body.getBindings(), bindings);
  assert.equal(body.getTypeBounds(), typeBounds);
  assert.equal(body.getOuterBodyDeclaration(), null);
  assert.equal(body.getFirstLineNumber(), 0);
  assert.equal(body.getFieldDeclarations(), null);
  assert.equal(body.getMethodDeclarations(), null);
  assert.equal(body.getInnerTypeDeclarations(), null);
  assert.equal(body.getOuterTypeFieldName(), null);
  assert.equal(body.getSyntheticInnerFieldNames(), null);
  const nullNameBody = new ClassFileBodyDeclaration(
    newClassFile(null),
    bindings,
    typeBounds,
    null,
  );
  assert.equal(nullNameBody.getInternalTypeName(), null);
  assert.equal(
    (body as unknown as { getMemberDeclarations(): BaseMemberDeclaration | null })
      .getMemberDeclarations(),
    null,
  );

  assert.equal(body.isList(), false);
  assert.equal(body.isClassDeclaration(), false);
  assert.equal(body.size(), 1);
  assert.equal(body.getFirst(), body);
  assert.equal(body.getLast(), body);
  assert.throws(() => body.getList(), { name: "UnsupportedOperationException" });

  const iterator = body.iterator();
  assert.equal(iterator.hasNext(), true);
  assert.equal(iterator.next(), body);
  assert.equal(iterator.hasNext(), false);
  assert.throws(() => iterator.next(), { name: "NoSuchElementException" });
  assert.throws(() => iterator.remove(), { name: "UnsupportedOperationException" });
});

test("ClassFileBodyDeclaration adopts lists and retains the first positive minimum line", () => {
  const classFile = newClassFile("sample/Outer");
  const bindings = new Map<string | null, TypeArgument | null>();
  const typeBounds = new Map<string | null, BaseType | null>();
  const body = new ClassFileBodyDeclaration(classFile, bindings, typeBounds, null);

  const fields = listOf(
    new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("zero"), 0),
    new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("negative"), -1),
    new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("first"), 30),
    new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("later"), 10),
  );
  body.setFieldDeclarations(fields);
  assert.equal(body.getFieldDeclarations(), fields);
  assert.equal(body.getFirstLineNumber(), 30);

  const methods = listOf(
    new MethodMember(0, classFile, body, bindings, typeBounds),
    new MethodMember(20, classFile, body, bindings, typeBounds),
    new MethodMember(5, classFile, body, bindings, typeBounds),
  );
  body.setMethodDeclarations(methods);
  assert.equal(body.getMethodDeclarations(), methods);
  assert.equal(body.getFirstLineNumber(), 20);

  const innerTypes = listOf(
    new TypeMember("sample/Outer$First", 15),
    new TypeMember("sample/Outer$Later", 2),
  );
  body.setInnerTypeDeclarations(innerTypes);
  assert.equal(body.getInnerTypeDeclarations(), innerTypes);
  assert.equal(body.getFirstLineNumber(), 15);

  body.setFieldDeclarations(
    listOf(new ClassFileFieldDeclaration(0, PrimitiveType.TYPE_INT, new FieldDeclarator("smaller"), 7)),
  );
  assert.equal(body.getFirstLineNumber(), 7);

  body.setMethodDeclarations(null);
  body.setInnerTypeDeclarations(null);
  assert.equal(body.getMethodDeclarations(), methods);
  assert.equal(body.getInnerTypeDeclarations(), innerTypes);
});

test("ClassFileBodyDeclaration replaces, searches, and removes inner types in Java order", () => {
  const outerClassFile = newClassFile("sample/Outer");
  const bindings = new Map<string | null, TypeArgument | null>();
  const typeBounds = new Map<string | null, BaseType | null>();
  const outer = new ClassFileBodyDeclaration(outerClassFile, bindings, typeBounds, null);
  const inherited = new TypeMember("sample/Outer$Inherited", 11);
  outer.setInnerTypeDeclarations(listOf(inherited));

  const inner = new ClassFileBodyDeclaration(
    newClassFile("sample/Outer$Inner"),
    bindings,
    typeBounds,
    outer,
  );
  const duplicateFirst = new TypeMember("sample/Outer$Dup", 12);
  const duplicateLast = new TypeMember("sample/Outer$Dup", 13);
  const local = new TypeMember("sample/Outer$Local", 14);
  const innerTypes = listOf<ClassFileTypeDeclaration | null>(
    duplicateFirst,
    duplicateLast,
    local,
  );
  inner.setInnerTypeDeclarations(innerTypes);

  assert.equal(inner.getInnerTypeDeclaration("sample/Outer$Dup"), duplicateLast);
  assert.equal(inner.getInnerTypeDeclaration("sample/Outer$Inherited"), inherited);
  assert.equal(inner.getInnerTypeDeclaration("missing"), null);

  assert.equal(inner.removeInnerType("sample/Outer$Local"), local);
  assert.equal(innerTypes.size(), 2);
  assert.equal(innerTypes.indexOf(local), -1);
  assert.equal(inner.getInnerTypeDeclaration("sample/Outer$Local"), null);

  innerTypes.add(null);
  assert.equal(inner.removeInnerType("missing"), null);
  assert.equal(innerTypes.indexOf(null), -1);

  inner.setInnerTypeDeclarations(listOf(new TypeMember("replacement", 9)));
  assert.equal(inner.getInnerTypeDeclaration("sample/Outer$Dup"), null);
  assert.equal(inner.getInnerTypeDeclaration("replacement")?.getInternalTypeName(), "replacement");

  const uninitialized = new ClassFileBodyDeclaration(
    newClassFile("sample/Empty"),
    bindings,
    typeBounds,
    null,
  );
  assert.throws(
    () => uninitialized.removeInnerType("missing"),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
});

test("ClassFileBodyDeclaration preserves mutable metadata identity, null setter values, and text", () => {
  const body = new ClassFileBodyDeclaration(
    newClassFile("sample/Outer"),
    new Map(),
    new Map(),
    null,
  );
  const members = new MemberDeclarations(new TypeMember("member", 4));
  const syntheticNames = listOf<string | null>("this$0", "val$name");

  body.setMemberDeclarations(members);
  body.setOuterTypeFieldName("this$0");
  body.setSyntheticInnerFieldNames(syntheticNames);

  assert.equal(body.getMemberDeclarations(), members);
  assert.equal(body.getOuterTypeFieldName(), "this$0");
  assert.equal(body.getSyntheticInnerFieldNames(), syntheticNames);
  assert.equal(body.toString(), "ClassFileBodyDeclaration{firstLineNumber=0}");

  body.setMemberDeclarations(null);
  body.setOuterTypeFieldName(null);
  body.setSyntheticInnerFieldNames(null);
  assert.equal(
    (body as unknown as { getMemberDeclarations(): BaseMemberDeclaration | null })
      .getMemberDeclarations(),
    null,
  );
  assert.equal(body.getOuterTypeFieldName(), null);
  assert.equal(body.getSyntheticInnerFieldNames(), null);
});
