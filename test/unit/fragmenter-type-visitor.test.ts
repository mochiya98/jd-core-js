import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ImportsFragment } from "../../src/org/jd/core/v1/model/javafragment/ImportsFragment.ts";
import type { Expression } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expression.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { TypeParameters } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameters.ts";
import { TypeParameterWithTypeBounds } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameterWithTypeBounds.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardSuperTypeArgument.ts";
import {
  GenericType,
  InnerObjectType,
  ObjectType,
  PrimitiveType,
  WildcardTypeArgument,
} from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { KeywordToken } from "../../src/org/jd/core/v1/model/token/KeywordToken.ts";
import { LineNumberToken } from "../../src/org/jd/core/v1/model/token/LineNumberToken.ts";
import { ReferenceToken } from "../../src/org/jd/core/v1/model/token/ReferenceToken.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import {
  TypeVisitor,
  TypeVisitorTokens,
} from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/TypeVisitor.ts";

class RecordingLoader implements Loader {
  public readonly requested: string[] = [];
  private readonly available: ReadonlySet<string>;

  public constructor(available: ReadonlySet<string> = new Set()) {
    this.available = available;
  }

  public canLoad(internalName: string): boolean {
    this.requested.push(internalName);
    return this.available.has(internalName);
  }

  public load(_internalName: string): Uint8Array | null {
    return null;
  }
}

class ExposedTypeVisitor extends TypeVisitor {
  public beginTokens(): TypeVisitorTokens {
    const value = new TypeVisitorTokens(this);
    this.tokens = value;
    return value;
  }

  public getTokensValue(): TypeVisitorTokens | null {
    return this.tokens;
  }

  public setCurrentInternalTypeName(value: string | null): void {
    this.currentInternalTypeName = value;
  }

  public getState(): readonly [string, boolean, number, string | null] {
    return [
      this.internalPackageName,
      this.genericTypesSupported,
      this.maxLineNumber,
      this.currentInternalTypeName,
    ];
  }

  public cachedText(text: string | null): TextToken {
    return this.newTextToken(text);
  }

  public typeReference(type: ObjectType, owner: string | null): ReferenceToken {
    return this.newTypeReferenceToken(type, owner);
  }

  public static containsType(packageName: string, internalName: string): boolean {
    return this.packageContainsType(packageName, internalName);
  }
}

function tokenRecord(token: Token): string {
  if (token instanceof LineNumberToken) {
    return `line:${token.getLineNumber()}`;
  }
  if (token instanceof ReferenceToken) {
    return [
      "reference",
      token.getType(),
      token.getInternalTypeName(),
      token.getName(),
      token.getDescriptor(),
      token.getOwnerInternalName(),
    ].map(String).join(":");
  }
  if (token instanceof KeywordToken) {
    return `keyword:${String(token.getKeyword())}`;
  }
  if (token instanceof TextToken) {
    return `text:${String(token.getText())}`;
  }
  return token.constructor.name;
}

function records(tokens: TypeVisitorTokens): string[] {
  return Array.from(tokens, tokenRecord);
}

test("constructs Java-equivalent state and keyword singletons", () => {
  const imports = new ImportsFragment(1);
  const oldVisitor = new ExposedTypeVisitor(
    new RecordingLoader(),
    "sample/Main",
    48,
    imports,
  );
  const java5Visitor = new ExposedTypeVisitor(
    new RecordingLoader(),
    "Main",
    49,
    imports,
  );

  assert.deepEqual(oldVisitor.getState(), ["sample/", false, 0, null]);
  assert.deepEqual(java5Visitor.getState(), ["", true, 0, null]);
  assert.equal(oldVisitor.getTokensValue(), null);
  assert.equal(TypeVisitor.Tokens, TypeVisitorTokens);

  const keywords: ReadonlyArray<readonly [KeywordToken, string]> = [
    [TypeVisitor.BOOLEAN, "boolean"],
    [TypeVisitor.BYTE, "byte"],
    [TypeVisitor.CHAR, "char"],
    [TypeVisitor.DOUBLE, "double"],
    [TypeVisitor.EXPORTS, "exports"],
    [TypeVisitor.EXTENDS, "extends"],
    [TypeVisitor.FLOAT, "float"],
    [TypeVisitor.INT, "int"],
    [TypeVisitor.LONG, "long"],
    [TypeVisitor.MODULE, "module"],
    [TypeVisitor.OPEN, "open"],
    [TypeVisitor.OPENS, "opens"],
    [TypeVisitor.PROVIDES, "provides"],
    [TypeVisitor.REQUIRES, "requires"],
    [TypeVisitor.SHORT, "short"],
    [TypeVisitor.SUPER, "super"],
    [TypeVisitor.TO, "to"],
    [TypeVisitor.TRANSITIVE, "transitive"],
    [TypeVisitor.USES, "uses"],
    [TypeVisitor.VOID, "void"],
    [TypeVisitor.WITH, "with"],
  ];

  assert.deepEqual(
    keywords.map(([token, expected]) => [token.getKeyword(), expected]),
    keywords.map(([, expected]) => [expected, expected]),
  );
  assert.equal(TypeVisitor.UNKNOWN_LINE_NUMBER, 0);
});

test("emits primitive, generic, argument, parameter, list, and dimension tokens in caller order", () => {
  const visitor = new ExposedTypeVisitor(
    new RecordingLoader(),
    "sample/Main",
    49,
    new ImportsFragment(1),
  );
  const tokens = visitor.beginTokens();

  new Types(
    PrimitiveType.TYPE_BOOLEAN,
    PrimitiveType.TYPE_BYTE,
    PrimitiveType.TYPE_CHAR,
    PrimitiveType.TYPE_DOUBLE,
    PrimitiveType.TYPE_FLOAT,
    PrimitiveType.TYPE_INT,
    PrimitiveType.TYPE_LONG,
    PrimitiveType.TYPE_SHORT,
    PrimitiveType.TYPE_VOID,
    new GenericType("T", 3),
  ).acceptTypeVisitor(visitor);

  const argumentsValue = new TypeArguments();
  argumentsValue.add(ObjectType.TYPE_STRING);
  argumentsValue.add(new WildcardExtendsTypeArgument(PrimitiveType.TYPE_INT));
  argumentsValue.add(new WildcardSuperTypeArgument(new GenericType("T")));
  argumentsValue.add(WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT);
  argumentsValue.acceptTypeArgumentVisitor(visitor);

  new TypeParameters(
    new TypeParameter("A"),
    new TypeParameterWithTypeBounds(
      "B",
      new Types(ObjectType.TYPE_STRING, ObjectType.TYPE_OBJECT),
    ),
  ).accept(visitor);

  assert.deepEqual(records(tokens), [
    "keyword:boolean", "text:, ",
    "keyword:byte", "text:, ",
    "keyword:char", "text:, ",
    "keyword:double", "text:, ",
    "keyword:float", "text:, ",
    "keyword:int", "text:, ",
    "keyword:long", "text:, ",
    "keyword:short", "text:, ",
    "keyword:void", "text:, ",
    "text:T", "text:[][][]",
    "reference:1:java/lang/String:String:null:null", "text:, ",
    "text:? ", "keyword:extends", "text: ", "keyword:int", "text:, ",
    "text:? ", "keyword:super", "text: ", "text:T", "text:, ",
    "text:?",
    "text:A", "text:, ", "text:B", "text: ", "keyword:extends", "text: ",
    "reference:1:java/lang/String:String:null:null", "text: & ",
    "reference:1:java/lang/Object:Object:null:null",
  ]);

  assert.equal(visitor.cachedText("T"), visitor.cachedText("T"));
  assert.equal(visitor.cachedText(null), visitor.cachedText(null));
  assert.notEqual(visitor.cachedText("T"), visitor.cachedText("[][][]"));
});

test("applies package, java.lang shadow, import, generic-version, and inner-type naming rules", () => {
  const imports = new ImportsFragment(1);
  const loader = new RecordingLoader(new Set(["sample/String"]));
  const visitor = new ExposedTypeVisitor(loader, "sample/Main", 49, imports);

  const currentPackage = visitor.typeReference(
    new ObjectType("sample/Local", "sample.Local", "Local"),
    "sample/Main",
  );
  assert.equal(currentPackage.getName(), "Local");

  const javaLang = visitor.typeReference(ObjectType.TYPE_STRING, "sample/Main");
  assert.equal(javaLang.getName(), "java.lang.String");
  assert.deepEqual(loader.requested, ["sample/String"]);

  const external = visitor.typeReference(
    new ObjectType("other/Thing", "other.Thing", "Thing"),
    "sample/Main",
  );
  assert.equal(external.getName(), "other.Thing");
  imports.addImport("other/Thing", "other.Thing");
  assert.equal(external.getName(), "Thing");

  assert.equal(ExposedTypeVisitor.containsType("sample/", "sample/Local"), true);
  assert.equal(ExposedTypeVisitor.containsType("sample/", "sample/sub/Local"), false);
  assert.equal(ExposedTypeVisitor.containsType("", "Local"), true);
  assert.equal(ExposedTypeVisitor.containsType("", "sample/Local"), false);

  const genericArguments = new TypeArguments();
  genericArguments.add(ObjectType.TYPE_STRING);
  const listType = new ObjectType(
    "java/util/List",
    "java.util.List",
    "List",
    genericArguments,
    2,
  );

  const java4 = new ExposedTypeVisitor(
    new RecordingLoader(),
    "sample/Main",
    48,
    new ImportsFragment(1),
  );
  const java4Tokens = java4.beginTokens();
  listType.acceptTypeVisitor(java4);
  assert.deepEqual(records(java4Tokens), [
    "reference:1:java/util/List:java.util.List:null:null",
    "text:[][]",
  ]);

  const java5 = new ExposedTypeVisitor(
    new RecordingLoader(),
    "sample/Main",
    49,
    new ImportsFragment(1),
  );
  const java5Tokens = java5.beginTokens();
  listType.acceptTypeVisitor(java5);
  assert.deepEqual(records(java5Tokens), [
    "reference:1:java/util/List:java.util.List:null:null",
    "text:<",
    "reference:1:java/lang/String:String:null:null",
    "text:>",
    "text:[][]",
  ]);

  const outer = new ObjectType("sample/Outer", "sample.Outer", "Outer");
  const inner = new InnerObjectType(
    "sample/Outer$Inner",
    "sample.Outer.Inner",
    "Inner",
    outer,
  );

  java5.beginTokens();
  java5.setCurrentInternalTypeName(null);
  inner.acceptTypeVisitor(java5);
  assert.deepEqual(records(java5.getTokensValue()!), [
    "reference:1:sample/Outer:Outer:null:null",
    "text:.",
    "reference:1:sample/Outer$Inner:Inner:null:null",
  ]);

  java5.beginTokens();
  java5.setCurrentInternalTypeName("sample/Outer");
  inner.acceptTypeVisitor(java5);
  assert.deepEqual(records(java5.getTokensValue()!), [
    "reference:1:sample/Outer$Inner:Inner:null:sample/Outer",
  ]);

  java5.beginTokens();
  java5.setCurrentInternalTypeName("sample/Outer$Inner");
  inner.acceptTypeVisitor(java5);
  assert.deepEqual(records(java5.getTokensValue()!), [
    "reference:1:sample/Outer$Inner:Inner:null:sample/Outer$Inner",
  ]);
});

test("shares monotonic maximum line state while retaining per-list current lines", () => {
  const visitor = new ExposedTypeVisitor(
    new RecordingLoader(),
    "sample/Main",
    49,
    new ImportsFragment(1),
  );
  const first = visitor.beginTokens();

  first.addLineNumberToken(TypeVisitor.UNKNOWN_LINE_NUMBER);
  first.addLineNumberToken(5);
  first.addLineNumberToken(4);
  first.addLineNumberToken(5);
  first.addLineNumberToken({ getLineNumber: () => 7 } as Expression);
  first.add(new LineNumberToken(2));

  assert.deepEqual(records(first), ["line:5", "line:5", "line:7", "line:2"]);
  assert.equal(first.getCurrentLineNumber(), 7);
  assert.deepEqual(visitor.getState(), ["sample/", true, 7, null]);

  const second = visitor.beginTokens();
  assert.equal(second.getCurrentLineNumber(), TypeVisitor.UNKNOWN_LINE_NUMBER);
  second.addLineNumberToken(6);
  second.addLineNumberToken(7);
  second.addLineNumberToken(8);

  assert.deepEqual(records(second), ["line:7", "line:8"]);
  assert.equal(second.getCurrentLineNumber(), 8);
  assert.deepEqual(visitor.getState(), ["sample/", true, 8, null]);
});

test("preserves partial mutation and Java negative-dimension failure", () => {
  const visitor = new ExposedTypeVisitor(
    new RecordingLoader(),
    "sample/Main",
    49,
    new ImportsFragment(1),
  );
  const tokens = visitor.beginTokens();

  assert.throws(
    () => new GenericType("Broken", -1).acceptTypeVisitor(visitor),
    (error: unknown) => error instanceof Error && error.name === "NegativeArraySizeException",
  );
  assert.deepEqual(records(tokens), ["text:Broken"]);

  const nullExpressionTokens = visitor.beginTokens();
  assert.throws(
    () => nullExpressionTokens.addLineNumberToken(null as unknown as Expression),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
  assert.deepEqual(records(nullExpressionTokens), []);

  visitor.beginTokens();
  assert.throws(
    () => new WildcardExtendsTypeArgument(null).acceptTypeArgumentVisitor(visitor),
    (error: unknown) => error instanceof Error && error.name === "NullPointerException",
  );
  assert.deepEqual(records(visitor.getTokensValue()!), [
    "text:? ",
    "keyword:extends",
    "text: ",
  ]);
});
