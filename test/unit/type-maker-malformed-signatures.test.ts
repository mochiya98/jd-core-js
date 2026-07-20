import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { WildcardExtendsTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardExtendsTypeArgument.ts";
import { WildcardSuperTypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/WildcardSuperTypeArgument.ts";
import { SignatureFormatException } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/SignatureFormatException.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class RejectingLoader implements Loader {
  public calls = 0;

  public canLoad(_internalName: string): boolean {
    this.calls++;
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    this.calls++;
    return null;
  }
}

function assertJavaError(
  action: () => unknown,
  name: "ArrayIndexOutOfBoundsException" | "SignatureFormatException",
): void {
  assert.throws(
    action,
    (error: unknown) => error instanceof Error && error.name === name,
  );
}

test("TypeMaker preserves malformed signature exception classes and cursor timing", () => {
  const noLoadCases = [
    ["[", "ArrayIndexOutOfBoundsException"],
    ["Lsample/Thing", "SignatureFormatException"],
  ] as const;

  for (const [signature, exceptionName] of noLoadCases) {
    const loader = new RejectingLoader();
    const typeMaker = new TypeMaker(loader);
    assertJavaError(
      () => typeMaker.makeFromSignature(signature),
      exceptionName,
    );
    assert.equal(loader.calls, 0);
  }

  const afterLoadCases = [
    ["Ljava/util/List<>;", "SignatureFormatException"],
    ["Ljava/util/List<", "ArrayIndexOutOfBoundsException"],
    ["Ljava/util/List<Ljava/lang/String;", "ArrayIndexOutOfBoundsException"],
    ["Ljava/util/List<Ljava/lang/String;X", "SignatureFormatException"],
    ["Lsample/Outer.", "SignatureFormatException"],
    ["Ljava/util/List<+", "ArrayIndexOutOfBoundsException"],
    ["Ljava/util/List<-", "ArrayIndexOutOfBoundsException"],
  ] as const;

  for (const [signature, exceptionName] of afterLoadCases) {
    const loader = new RejectingLoader();
    const typeMaker = new TypeMaker(loader);
    assertJavaError(
      () => typeMaker.makeFromSignature(signature),
      exceptionName,
    );
    assert.equal(loader.calls, 1);
  }
});

test("TypeMaker preserves method delimiter and truncation failures", () => {
  const typeMaker = new TypeMaker(new RejectingLoader());
  const cases = [
    ["I)V", "SignatureFormatException"],
    ["(I", "ArrayIndexOutOfBoundsException"],
    ["(I]V", "SignatureFormatException"],
    ["()[", "ArrayIndexOutOfBoundsException"],
    ["<>()V", "SignatureFormatException"],
    ["<T:Ljava/lang/Object;()V", "SignatureFormatException"],
    ["()V^Lsample/Thing", "SignatureFormatException"],
  ] as const;

  for (const [signature, exceptionName] of cases) {
    assertJavaError(() => typeMaker.makeMethodTypes(signature), exceptionName);
  }
});

test("TypeMaker retains assertion-disabled and permissive malformed results", () => {
  const typeMaker = new TypeMaker(new RejectingLoader());

  assert.equal(typeMaker.makeFromSignature(""), null);
  assert.equal(typeMaker.makeFromSignature("TValue"), null);
  assert.equal(typeMaker.makeFromSignature("[V"), PrimitiveType.TYPE_VOID);
  assert.equal(typeMaker.makeFromSignature("[[V"), PrimitiveType.TYPE_VOID);

  const extendsType = typeMaker.makeFromSignature("Ljava/util/List<+>;");
  assert.ok(extendsType instanceof ObjectType);
  const extendsArgument = extendsType.getTypeArguments();
  assert.ok(extendsArgument instanceof WildcardExtendsTypeArgument);
  assert.equal(extendsArgument.getType(), null);

  const superType = typeMaker.makeFromSignature("Ljava/util/List<->;");
  assert.ok(superType instanceof ObjectType);
  const superArgument = superType.getTypeArguments();
  assert.ok(superArgument instanceof WildcardSuperTypeArgument);
  assert.equal(superArgument.getType(), null);

  const emptyClass = typeMaker.makeFromSignature("L;");
  assert.ok(emptyClass instanceof ObjectType);
  assert.equal(emptyClass.getInternalName(), "");

  const missingReturn = typeMaker.makeMethodTypes("()");
  assert.equal(missingReturn.returnedType, null);
  assert.equal(typeMaker.makeMethodTypes("()V^").exceptionTypes, null);
  assert.equal(typeMaker.makeMethodTypes("()V^TValue").exceptionTypes, null);
  assert.equal(typeMaker.makeMethodTypes("()Vx").returnedType, PrimitiveType.TYPE_VOID);
  assert.equal(
    typeMaker.makeMethodTypes("([V)V").parameterTypes?.getFirst(),
    PrimitiveType.TYPE_VOID,
  );
});


test("SignatureFormatException preserves Java class naming and messages", () => {
  const empty = new SignatureFormatException();
  assert.equal(empty.name, "SignatureFormatException");
  assert.equal(empty.message, "");

  const text = new SignatureFormatException("bad");
  assert.equal(text.name, "SignatureFormatException");
  assert.equal(text.message, "bad");
});
