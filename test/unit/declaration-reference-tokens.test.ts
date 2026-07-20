import assert from "node:assert/strict";
import test from "node:test";

import { PrinterDeclarationType } from "../../src/org/jd/core/v1/api/printer/Printer.ts";
import { DeclarationToken } from "../../src/org/jd/core/v1/model/token/DeclarationToken.ts";
import { ReferenceToken } from "../../src/org/jd/core/v1/model/token/ReferenceToken.ts";
import type { TokenVisitor } from "../../src/org/jd/core/v1/model/token/TokenVisitor.ts";
import { createRecordingTokenVisitor } from "../support/tokenDispatchHarness.ts";

class DeclarationTokenProbe extends DeclarationToken {
  public getProtectedValues(): readonly [
    number,
    string | null,
    string | null,
    string | null,
  ] {
    return [this.type, this.internalTypeName, this.name, this.descriptor];
  }

  public replaceValues(
    type: number,
    internalTypeName: string | null,
    name: string | null,
    descriptor: string | null,
  ): void {
    this.type = type | 0;
    this.internalTypeName = internalTypeName;
    this.name = name;
    this.descriptor = descriptor;
  }
}

class ReferenceTokenProbe extends ReferenceToken {
  public getProtectedOwnerInternalName(): string | null {
    return this.ownerInternalName;
  }

  public replaceOwnerInternalName(ownerInternalName: string | null): void {
    this.ownerInternalName = ownerInternalName;
  }
}

function assertProtectedAndReadonlySurface(): void {
  const declaration = new DeclarationToken(1, "Owner", "name", "I");
  const reference = new ReferenceToken(1, "Owner", "name", "I", "Caller");

  // @ts-expect-error Java exposes declaration fields only to subclasses.
  void declaration.type;
  // @ts-expect-error Java exposes declaration fields only to subclasses.
  void declaration.internalTypeName;
  // @ts-expect-error Java exposes declaration fields only to subclasses.
  void declaration.name;
  // @ts-expect-error Java exposes declaration fields only to subclasses.
  void declaration.descriptor;
  // @ts-expect-error Java exposes ownerInternalName only to subclasses.
  void reference.ownerInternalName;
  // @ts-expect-error Java public static final constants map to readonly fields.
  DeclarationToken.TYPE = 7;
}
void assertProtectedAndReadonlySurface;

test("DeclarationToken preserves constants, signed type, nullable fields, mutation, and exact text", () => {
  assert.equal(DeclarationToken.TYPE, PrinterDeclarationType.TYPE);
  assert.equal(DeclarationToken.FIELD, PrinterDeclarationType.FIELD);
  assert.equal(DeclarationToken.METHOD, PrinterDeclarationType.METHOD);
  assert.equal(DeclarationToken.CONSTRUCTOR, PrinterDeclarationType.CONSTRUCTOR);
  assert.equal(DeclarationToken.PACKAGE, PrinterDeclarationType.PACKAGE);
  assert.equal(DeclarationToken.MODULE, PrinterDeclarationType.MODULE);

  const internalTypeName = new String("example/Owner");
  const name = new String("value");
  const descriptor = new String("I");
  const token = new DeclarationToken(
    0x1_0000_0001,
    internalTypeName as unknown as string,
    name as unknown as string,
    descriptor as unknown as string,
  );
  const nullToken = new DeclarationToken(-0x8000_0001, null, null, null);
  const probe = new DeclarationTokenProbe(2, "before/Owner", "before", "J");

  assert.equal(token.getType(), 1);
  assert.strictEqual(token.getInternalTypeName(), internalTypeName);
  assert.strictEqual(token.getName(), name);
  assert.strictEqual(token.getDescriptor(), descriptor);
  assert.equal(token.toString(), "DeclarationToken{declaration='value'}");
  assert.equal(nullToken.getType(), 0x7fff_ffff);
  assert.equal(nullToken.getInternalTypeName(), null);
  assert.equal(nullToken.getName(), null);
  assert.equal(nullToken.getDescriptor(), null);
  assert.equal(nullToken.toString(), "DeclarationToken{declaration='null'}");
  assert.deepEqual(probe.getProtectedValues(), [2, "before/Owner", "before", "J"]);
  probe.replaceValues(0xffff_ffff, null, "after", null);
  assert.deepEqual(probe.getProtectedValues(), [-1, null, "after", null]);
  assert.equal(probe.toString(), "DeclarationToken{declaration='after'}");
});

test("ReferenceToken inherits declaration state and preserves nullable owner identity", () => {
  assert.equal(ReferenceToken.TYPE, PrinterDeclarationType.TYPE);
  assert.equal(ReferenceToken.FIELD, PrinterDeclarationType.FIELD);
  assert.equal(ReferenceToken.METHOD, PrinterDeclarationType.METHOD);
  assert.equal(ReferenceToken.CONSTRUCTOR, PrinterDeclarationType.CONSTRUCTOR);
  assert.equal(ReferenceToken.PACKAGE, PrinterDeclarationType.PACKAGE);
  assert.equal(ReferenceToken.MODULE, PrinterDeclarationType.MODULE);

  const ownerInternalName = new String("example/Caller");
  const token = new ReferenceToken(
    0xffff_ffff,
    "example/Owner",
    "field",
    "I",
    ownerInternalName as unknown as string,
  );
  const nullToken = new ReferenceToken(1, null, null, null, null);
  const probe = new ReferenceTokenProbe(3, "Owner", "method", "()V", "Caller");

  assert.ok(token instanceof DeclarationToken);
  assert.equal(token.getType(), -1);
  assert.equal(token.getInternalTypeName(), "example/Owner");
  assert.equal(token.getName(), "field");
  assert.equal(token.getDescriptor(), "I");
  assert.strictEqual(token.getOwnerInternalName(), ownerInternalName);
  assert.equal(token.toString(), "ReferenceToken{'field'}");
  assert.equal(nullToken.getOwnerInternalName(), null);
  assert.equal(nullToken.toString(), "ReferenceToken{'null'}");
  assert.equal(probe.getProtectedOwnerInternalName(), "Caller");
  probe.replaceOwnerInternalName(null);
  assert.equal(probe.getOwnerInternalName(), null);
});

test("declaration and reference tokens dispatch to distinct exact visitor slots", () => {
  const declaration = new DeclarationToken(1, "Owner", "name", null);
  const reference = new ReferenceToken(1, "Owner", "name", null, "Caller");
  const { calls, visitor } = createRecordingTokenVisitor();

  declaration.accept(visitor);
  reference.accept(visitor);

  assert.deepEqual(calls, [
    { method: "visitDeclarationToken", token: declaration },
    { method: "visitReferenceToken", token: reference },
  ]);
});

test("declaration and reference tokens fail when the null visitor is dereferenced", () => {
  const visitor = null as unknown as TokenVisitor;

  assert.throws(
    () => new DeclarationToken(1, "Owner", "name", null).accept(visitor),
    TypeError,
  );
  assert.throws(
    () => new ReferenceToken(1, "Owner", "name", null, null).accept(visitor),
    TypeError,
  );
});
