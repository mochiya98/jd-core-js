import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { InnerObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/InnerObjectType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { TypeArguments } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArguments.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { TypeParameters } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameters.ts";
import { TypeParameterWithTypeBounds } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameterWithTypeBounds.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { WildcardTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardTypeArgument.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class RejectingLoader implements Loader {
  public canLoad(_internalName: string): boolean {
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    return null;
  }
}

class TestSignatureReader {
  public index = 0;
  public readonly length: number;
  public readonly signature: string;

  public constructor(signature: string) {
    this.signature = signature;
    this.length = signature.length;
  }

  public read(): string {
    return this.signature.charAt(this.index++);
  }

  public nextEqualsTo(character: string): boolean {
    return this.index < this.length && this.signature.charAt(this.index) === character;
  }

  public search(character: string): boolean {
    const foundIndex = this.signature.indexOf(character, this.index);
    if (foundIndex === -1) return false;
    this.index = foundIndex;
    return true;
  }

  public searchEndMarker(): string {
    while (this.index < this.length) {
      const character = this.signature.charAt(this.index);
      if (character === ";" || character === "<" || character === ".") return character;
      this.index++;
    }
    return "";
  }

  public available(): boolean {
    return this.index < this.length;
  }

  public substring(beginIndex: number): string {
    return this.signature.substring(beginIndex, this.index);
  }
}

interface TypeMakerGenericParser {
  parseTypeParameters(reader: TestSignatureReader): BaseTypeParameter<TypeParameter> | null;
}

function parser(typeMaker: TypeMaker): TypeMakerGenericParser {
  return typeMaker as unknown as TypeMakerGenericParser;
}

function requireObjectType(value: unknown): ObjectType {
  assert.ok(value instanceof ObjectType);
  return value;
}

function requireBounds(parameter: TypeParameter): BaseType {
  assert.ok(parameter instanceof TypeParameterWithTypeBounds);
  return parameter.getTypeBounds();
}

test("TypeMaker parses generic type arguments and parameterized inner suffixes", () => {
  const typeMaker = new TypeMaker(new RejectingLoader());
  const map = requireObjectType(
    typeMaker.makeFromSignature(
      "Ljava/util/Map<+Ljava/lang/Number;-Ljava/io/Serializable;>;",
    ),
  );
  const mapArguments = map.getTypeArguments();
  assert.ok(mapArguments instanceof TypeArguments);
  assert.equal(mapArguments.size(), 2);
  assert.ok(mapArguments.get(0) instanceof WildcardExtendsTypeArgument);
  assert.equal(mapArguments.get(0).getType().getDescriptor(), "Ljava/lang/Number;");
  assert.ok(mapArguments.get(1) instanceof WildcardSuperTypeArgument);
  assert.equal(mapArguments.get(1).getType().getDescriptor(), "Ljava/io/Serializable;");

  const wildcards = requireObjectType(typeMaker.makeFromSignature("Ljava/util/Map<**>;"));
  const wildcardArguments = wildcards.getTypeArguments();
  assert.ok(wildcardArguments instanceof TypeArguments);
  assert.equal(wildcardArguments.get(0), WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT);
  assert.equal(wildcardArguments.get(1), WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT);

  const inner = requireObjectType(
    typeMaker.makeFromSignature(
      "Lorg/apache/commons/collections4/multimap/AbstractMultiValuedMap<TK;TV;>.AsMap.AsMapEntrySetIterator;",
    ),
  );
  assert.ok(inner instanceof InnerObjectType);
  assert.equal(
    inner.getInternalName(),
    "org/apache/commons/collections4/multimap/AbstractMultiValuedMap$AsMap$AsMapEntrySetIterator",
  );
  assert.equal(inner.getTypeArguments(), null);
  const middle = inner.getOuterType();
  assert.ok(middle instanceof InnerObjectType);
  assert.equal(middle.getTypeArguments(), null);
  const outer = middle.getOuterType();
  const outerArguments = outer.getTypeArguments();
  assert.ok(outerArguments instanceof TypeArguments);
  assert.equal(outerArguments.size(), 2);
  const firstOuterArgument = outerArguments.getFirst();
  assert.ok(firstOuterArgument instanceof GenericType);
  assert.equal(firstOuterArgument.getName(), "K");
  const lastOuterArgument = outerArguments.getLast();
  assert.ok(lastOuterArgument instanceof GenericType);
  assert.equal(lastOuterArgument.getName(), "V");
});

test("TypeMaker parses ordered type parameters and omits Object bounds", () => {
  const typeMaker = new TypeMaker(new RejectingLoader());
  const reader = new TestSignatureReader(
    "<T1:Ljava/lang/Object;T2::Ljava/io/Serializable;T3:Ljava/lang/Number;:Ljava/io/Serializable;:Ljava/lang/Comparable<TT1;>;T4:TT2;>Ljava/lang/Object;",
  );
  const typeParameters = parser(typeMaker).parseTypeParameters(reader);

  assert.ok(typeParameters instanceof TypeParameters);
  assert.equal(typeParameters.size(), 4);
  assert.ok(typeParameters.get(0) instanceof TypeParameter);
  assert.equal(typeParameters.get(0).constructor, TypeParameter);
  assert.equal(typeParameters.get(0).getIdentifier(), "T1");

  const interfaceBound = requireBounds(typeParameters.get(1));
  assert.equal(interfaceBound.getFirst().getDescriptor(), "Ljava/io/Serializable;");

  const multipleBounds = requireBounds(typeParameters.get(2));
  assert.equal(multipleBounds.size(), 3);
  assert.deepEqual(
    multipleBounds.getList().toArray().map((type) => type.getDescriptor()),
    ["Ljava/lang/Number;", "Ljava/io/Serializable;", "Ljava/lang/Comparable;"],
  );
  const comparable = requireObjectType(multipleBounds.getList().get(2));
  const comparableArgument = comparable.getTypeArguments();
  assert.ok(comparableArgument instanceof GenericType);
  assert.equal(comparableArgument.getName(), "T1");

  const genericBound = requireBounds(typeParameters.get(3));
  assert.ok(genericBound instanceof GenericType);
  assert.equal(genericBound.getName(), "T2");
  assert.equal(reader.index, reader.signature.lastIndexOf("Ljava/lang/Object;"));
});
