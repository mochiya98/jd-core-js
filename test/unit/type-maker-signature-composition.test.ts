import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Field } from "../../src/org/jd/core/v1/model/classfile/Field.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeExceptions } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeExceptions.ts";
import { AttributeSignature } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeSignature.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { TypeParameters } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameters.ts";
import { UnmodifiableTypes } from "../../src/org/jd/core/v1/model/javasyntax/type/UnmodifiableTypes.ts";
import {
  MethodTypes,
  TypeMaker,
  TypeTypes,
} from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class RejectingLoader implements Loader {
  public canLoad(_internalName: string): boolean {
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    return null;
  }
}

function attributes(
  ...values: readonly (readonly [string, Attribute])[]
): Map<string | null, Attribute | null> {
  return new Map<string | null, Attribute | null>(values);
}

function classFile(
  internalTypeName: string,
  superTypeName: string | null,
  interfaceTypeNames: string[] | null,
  classAttributes: Map<string | null, Attribute | null> | null = null,
): ClassFile {
  return new ClassFile(
    52,
    0,
    0,
    internalTypeName,
    superTypeName,
    interfaceTypeNames,
    null,
    null,
    classAttributes,
  );
}

function descriptors(types: UnmodifiableTypes): string[] {
  return types.toArray().map((type) => type.getDescriptor());
}

test("TypeMaker signature result records start with Java-default null fields", () => {
  const typeTypes = new TypeTypes();
  assert.deepEqual(
    [
      typeTypes.thisType,
      typeTypes.typeParameters,
      typeTypes.superType,
      typeTypes.interfaces,
    ],
    [null, null, null, null],
  );

  const methodTypes = new MethodTypes();
  assert.deepEqual(
    [
      methodTypes.typeParameters,
      methodTypes.parameterTypes,
      methodTypes.returnedType,
      methodTypes.exceptionTypes,
    ],
    [null, null, null, null],
  );
});

test("TypeMaker composes descriptor-only method signatures and caches by signature", () => {
  const typeMaker = new TypeMaker(new RejectingLoader());
  const empty = typeMaker.makeMethodTypes("()V");

  assert.equal(empty.parameterTypes, null);
  assert.equal(empty.returnedType, PrimitiveType.TYPE_VOID);
  assert.equal(empty.exceptionTypes, null);
  assert.equal(typeMaker.makeMethodTypes("()V"), empty);

  const populated = typeMaker.makeMethodTypes("(I[Ljava/lang/String;)Z");
  assert.ok(populated.parameterTypes instanceof UnmodifiableTypes);
  assert.deepEqual(descriptors(populated.parameterTypes), [
    "I",
    "[Ljava/lang/String;",
  ]);
  assert.equal(populated.returnedType, PrimitiveType.TYPE_BOOLEAN);
});

test("TypeMaker preserves raw class super and interface scalar/list/null shapes", () => {
  const typeMaker = new TypeMaker(new RejectingLoader());

  const none = typeMaker.parseClassFileSignature(
    classFile("sample/None", "java/lang/Object", null),
  );
  assert.equal(none.thisType?.getInternalName(), "sample/None");
  assert.equal(none.superType, null);
  assert.equal(none.interfaces, null);

  const empty = typeMaker.parseClassFileSignature(
    classFile("sample/Empty", "java/lang/Object", []),
  );
  assert.ok(empty.interfaces instanceof UnmodifiableTypes);
  assert.equal(empty.interfaces.size(), 0);

  const single = typeMaker.parseClassFileSignature(
    classFile("sample/Single", "sample/Base", ["sample/One"]),
  );
  assert.equal(single.superType?.getInternalName(), "sample/Base");
  assert.ok(single.interfaces instanceof ObjectType);
  assert.equal(single.interfaces.getInternalName(), "sample/One");

  const multiple = typeMaker.parseClassFileSignature(
    classFile("sample/Multiple", "sample/Base", ["sample/One", "sample/Two"]),
  );
  assert.ok(multiple.interfaces instanceof UnmodifiableTypes);
  assert.deepEqual(
    multiple.interfaces.toArray().map((type) => type.getInternalName()),
    ["sample/One", "sample/Two"],
  );
});

test("TypeMaker composes generic class signatures in source order", () => {
  const typeMaker = new TypeMaker(new RejectingLoader());
  const parsed = typeMaker.parseClassFileSignature(
    classFile(
      "sample/Generic",
      "java/lang/Object",
      ["java/io/Serializable", "java/lang/Comparable"],
      attributes([
        "Signature",
        new AttributeSignature(
          "<T:Ljava/lang/Object;>Ljava/lang/Object;Ljava/io/Serializable;Ljava/lang/Comparable<TT;>;",
        ),
      ]),
    ),
  );

  assert.ok(parsed.typeParameters instanceof TypeParameter);
  assert.equal(parsed.typeParameters.getIdentifier(), "T");
  assert.equal(parsed.superType, ObjectType.TYPE_OBJECT);
  assert.ok(parsed.interfaces instanceof UnmodifiableTypes);
  assert.deepEqual(
    parsed.interfaces.toArray().map((type) => type.getInternalName()),
    ["java/io/Serializable", "java/lang/Comparable"],
  );
  const comparable = parsed.interfaces.getLast() as ObjectType;
  const comparableArgument = comparable.getTypeArguments();
  assert.ok(comparableArgument instanceof GenericType);
  assert.equal(comparableArgument.getName(), "T");
});

test("TypeMaker selects field Signature attributes over descriptors", () => {
  const typeMaker = new TypeMaker(new RejectingLoader());
  const owner = classFile("sample/Fields", "java/lang/Object", null);
  const rawField = new Field(0, "count", "I", null);
  const genericField = new Field(
    0,
    "values",
    "Ljava/util/List;",
    attributes([
      "Signature",
      new AttributeSignature("Ljava/util/List<Ljava/lang/String;>;"),
    ]),
  );

  assert.equal(typeMaker.parseFieldSignature(owner, rawField), PrimitiveType.TYPE_INT);
  const parsed = typeMaker.parseFieldSignature(owner, genericField);
  assert.ok(parsed instanceof ObjectType);
  assert.equal(parsed.getInternalName(), "java/util/List");
  const fieldArgument = parsed.getTypeArguments()?.getTypeArgumentFirst();
  assert.ok(fieldArgument instanceof ObjectType);
  assert.equal(fieldArgument.getDescriptor(), "Ljava/lang/String;");
});

test("TypeMaker prepends descriptor-only synthetic parameters to generic method parameters", () => {
  const typeMaker = new TypeMaker(new RejectingLoader());
  const owner = classFile("sample/Methods", "java/lang/Object", null);
  const method = new Method(
    0,
    "synthetic",
    "(Ljava/lang/String;ILjava/util/List;)Ljava/lang/Object;",
    attributes(
      [
        "Signature",
        new AttributeSignature(
          "<T:Ljava/lang/Object;>(Ljava/util/List<TT;>;)TT;^TT;^Ljava/io/IOException;",
        ),
      ],
      [
        "Exceptions",
        new AttributeExceptions(["java/lang/IllegalStateException"]),
      ],
    ),
    null,
  );
  const parsed = typeMaker.parseMethodSignature(owner, method);

  assert.ok(parsed.typeParameters instanceof TypeParameter);
  assert.equal(parsed.typeParameters.getIdentifier(), "T");
  assert.ok(parsed.parameterTypes instanceof UnmodifiableTypes);
  assert.deepEqual(descriptors(parsed.parameterTypes), [
    "Ljava/lang/String;",
    "I",
    "Ljava/util/List;",
  ]);
  const genericParameter = parsed.parameterTypes.getLast() as ObjectType;
  const genericArgument = genericParameter
    .getTypeArguments()
    ?.getTypeArgumentFirst();
  assert.ok(genericArgument instanceof GenericType);
  assert.equal(genericArgument.getName(), "T");
  assert.ok(parsed.returnedType instanceof GenericType);
  assert.equal(parsed.returnedType.getName(), "T");
  assert.ok(parsed.exceptionTypes instanceof UnmodifiableTypes);
  assert.equal(parsed.exceptionTypes.getFirst().getName(), "T");
  assert.equal(
    parsed.exceptionTypes.getLast().getInternalName(),
    "java/io/IOException",
  );
  assert.notEqual(typeMaker.parseMethodSignature(owner, method), parsed);
});

test("TypeMaker keeps descriptor parameters when a generic Signature has none", () => {
  const typeMaker = new TypeMaker(new RejectingLoader());
  const owner = classFile("sample/Methods", "java/lang/Object", null);
  const method = new Method(
    0,
    "constructorShape",
    "(Ljava/lang/String;)Ljava/lang/Object;",
    attributes([
      "Signature",
      new AttributeSignature("<T:Ljava/lang/Object;>()TT;"),
    ]),
    null,
  );
  const parsed = typeMaker.parseMethodSignature(owner, method);

  assert.ok(parsed.parameterTypes instanceof UnmodifiableTypes);
  assert.deepEqual(descriptors(parsed.parameterTypes), ["Ljava/lang/String;"]);
  assert.ok(parsed.returnedType instanceof GenericType);
  assert.equal(parsed.returnedType.getName(), "T");
});

test("TypeMaker preserves exception fallback representation, order, and cache identity", () => {
  const typeMaker = new TypeMaker(new RejectingLoader());
  const owner = classFile("sample/Methods", "java/lang/Object", null);

  const single = new Method(
    0,
    "single",
    "()V",
    attributes([
      "Exceptions",
      new AttributeExceptions(["java/io/IOException"]),
    ]),
    null,
  );
  const singleTypes = typeMaker.parseMethodSignature(owner, single);
  assert.ok(singleTypes.exceptionTypes instanceof ObjectType);
  assert.equal(singleTypes.exceptionTypes.getInternalName(), "java/io/IOException");

  const multipleAttributes = attributes([
    "Exceptions",
    new AttributeExceptions([
      "java/lang/IllegalStateException",
      "java/io/IOException",
    ]),
  ]);
  const multiple = new Method(0, "multiple", "()V", multipleAttributes, null);
  const multipleTypes = typeMaker.parseMethodSignature(owner, multiple);
  assert.ok(multipleTypes.exceptionTypes instanceof UnmodifiableTypes);
  assert.deepEqual(
    multipleTypes.exceptionTypes.toArray().map((type) => type.getInternalName()),
    ["java/lang/IllegalStateException", "java/io/IOException"],
  );

  const sameFallback = new Method(0, "same", "()V", multipleAttributes, null);
  assert.equal(typeMaker.parseMethodSignature(owner, sameFallback), multipleTypes);

  const differentFallback = new Method(
    0,
    "different",
    "()V",
    attributes([
      "Exceptions",
      new AttributeExceptions(["java/lang/RuntimeException"]),
    ]),
    null,
  );
  assert.notEqual(
    typeMaker.parseMethodSignature(owner, differentFallback),
    multipleTypes,
  );

  const empty = new Method(
    0,
    "empty",
    "()V",
    attributes(["Exceptions", new AttributeExceptions([])]),
    null,
  );
  const emptyTypes = typeMaker.parseMethodSignature(owner, empty);
  assert.ok(emptyTypes.exceptionTypes instanceof UnmodifiableTypes);
  assert.equal(emptyTypes.exceptionTypes.size(), 0);
});

test("TypeMaker keeps ordered multiple method type parameters", () => {
  const typeMaker = new TypeMaker(new RejectingLoader());
  const owner = classFile("sample/Methods", "java/lang/Object", null);
  const method = new Method(
    0,
    "parameters",
    "(Ljava/lang/Object;)Ljava/lang/Object;",
    attributes([
      "Signature",
      new AttributeSignature(
        "<T:Ljava/lang/Object;S:TT;>(TS;)TT;",
      ),
    ]),
    null,
  );
  const parsed = typeMaker.parseMethodSignature(owner, method);

  assert.ok(parsed.typeParameters instanceof TypeParameters);
  assert.deepEqual(
    parsed.typeParameters.toArray().map((parameter) => parameter.getIdentifier()),
    ["T", "S"],
  );
});
