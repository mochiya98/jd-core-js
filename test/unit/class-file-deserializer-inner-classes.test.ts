import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeInnerClasses } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeInnerClasses.ts";
import { InnerClass } from "../../src/org/jd/core/v1/model/classfile/attribute/InnerClass.ts";
import { ClassFileDeserializer } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileDeserializer.ts";
import { ClassFileReader } from "../../src/org/jd/core/v1/service/deserializer/classfile/ClassFileReader.ts";

const OUTER = "pkg/Outer";
const MEMBER = "pkg/Outer$Member";
const NESTED = "pkg/Outer$Member$Nested";
const LOCAL = "pkg/Outer$1Local";
const UNICODE_LOCAL = "pkg/Outer$١Unicode";
const FOREIGN = "foreign/$2Member";
const EMPTY = "pkg/Outer$Empty";
const MISSING = "pkg/Outer$Missing";

function attributes(
  classes: InnerClass[],
): Map<string | null, Attribute | null> {
  return new Map([["InnerClasses", new AttributeInnerClasses(classes)]]);
}

function classFile(
  internalTypeName: string,
  classAttributes: Map<string | null, Attribute | null> | null = null,
  accessFlags = 0x7fff,
  majorVersion = 52,
  minorVersion = 0,
): ClassFile {
  return new ClassFile(
    majorVersion,
    minorVersion,
    accessFlags,
    internalTypeName,
    "java/lang/Object",
    null,
    null,
    null,
    classAttributes,
  );
}

class RecordingLoader implements Loader {
  public readonly calls: string[] = [];

  private readonly markers = new Map<string, number>([
    [OUTER, 1],
    [MEMBER, 2],
    [NESTED, 3],
    [LOCAL, 4],
    [UNICODE_LOCAL, 5],
    [FOREIGN, 6],
    [EMPTY, 7],
  ]);

  public canLoad(internalName: string): boolean {
    this.calls.push(`canLoad:${internalName}`);
    return this.markers.has(internalName);
  }

  public load(internalName: string): Uint8Array | null {
    this.calls.push(`load:${internalName}`);
    const marker = this.markers.get(internalName);
    return marker === undefined ? null : Uint8Array.of(marker);
  }
}

class FixtureDeserializer extends ClassFileDeserializer {
  protected override loadClassFileFromReader(
    reader: ClassFileReader,
  ): ClassFile {
    switch (reader.readUnsignedByte()) {
      case 1:
        return classFile(
          OUTER,
          attributes([
            new InnerClass(OUTER, null, "Outer", Constants.ACC_PUBLIC),
            new InnerClass(MEMBER, OUTER, "Member", Constants.ACC_PUBLIC),
            new InnerClass(NESTED, MEMBER, "Nested", Constants.ACC_PRIVATE),
            new InnerClass(
              "pkg/Other$Ignored",
              "pkg/Other",
              "Ignored",
              Constants.ACC_PUBLIC,
            ),
            new InnerClass(LOCAL, null, null, Constants.ACC_FINAL),
            new InnerClass(UNICODE_LOCAL, null, null, Constants.ACC_FINAL),
            new InnerClass(FOREIGN, OUTER, "Member", Constants.ACC_PROTECTED),
            new InnerClass(EMPTY, OUTER, "Empty", Constants.ACC_STATIC),
            new InnerClass(MISSING, OUTER, "Missing", Constants.ACC_ABSTRACT),
          ]),
          0,
          61,
          7,
        );
      case 2:
        return classFile(
          MEMBER,
          attributes([
            new InnerClass(MEMBER, OUTER, "Member", Constants.ACC_PUBLIC),
            new InnerClass(NESTED, MEMBER, "Nested", Constants.ACC_STATIC),
            new InnerClass(
              "pkg/Other$Ignored",
              "pkg/Other",
              "Ignored",
              Constants.ACC_PUBLIC,
            ),
          ]),
        );
      case 3:
        return classFile(NESTED);
      case 4:
        return classFile(LOCAL);
      case 5:
        return classFile(UNICODE_LOCAL);
      case 6:
        return classFile(FOREIGN);
      case 7:
        return classFile(
          EMPTY,
          attributes([
            new InnerClass(EMPTY, OUTER, "Empty", Constants.ACC_STATIC),
            new InnerClass(
              "pkg/Other$Ignored",
              "pkg/Other",
              "Ignored",
              Constants.ACC_PUBLIC,
            ),
          ]),
        );
      default:
        assert.fail("Unexpected fixture marker");
    }
  }
}

test("recursive inner-class loading preserves filtering, order, identity, flags, and placeholders", () => {
  const loader = new RecordingLoader();
  const outer = new FixtureDeserializer().loadClassFile(loader, OUTER);
  const innerClassFiles = outer.getInnerClassFiles();

  assert.ok(innerClassFiles !== null);
  const inners = innerClassFiles.toArray();
  assert.deepEqual(
    inners.map((inner) => inner?.getInternalTypeName()),
    [MEMBER, NESTED, LOCAL, UNICODE_LOCAL, FOREIGN, EMPTY, MISSING],
  );
  assert.deepEqual(
    inners.map((inner) => inner?.getAccessFlags()),
    [
      Constants.ACC_PUBLIC,
      Constants.ACC_PRIVATE,
      Constants.ACC_FINAL | Constants.ACC_SYNTHETIC,
      Constants.ACC_FINAL | Constants.ACC_SYNTHETIC,
      Constants.ACC_PROTECTED | Constants.ACC_SYNTHETIC,
      Constants.ACC_STATIC,
      Constants.ACC_ABSTRACT,
    ],
  );
  for (const inner of inners) {
    assert.equal(inner?.getOuterClassFile(), outer);
  }

  const member = inners[0];
  assert.ok(member !== null && member !== undefined);
  const memberInners = member.getInnerClassFiles();
  assert.ok(memberInners !== null);
  const recursiveNested = memberInners.getFirst();
  assert.ok(recursiveNested !== null);
  const directNested = inners[1];
  assert.equal(recursiveNested.getInternalTypeName(), NESTED);
  assert.equal(recursiveNested.getAccessFlags(), Constants.ACC_STATIC);
  assert.equal(recursiveNested.getOuterClassFile(), member);
  assert.notEqual(recursiveNested, directNested);

  const empty = inners[5];
  assert.ok(empty !== null && empty !== undefined);
  assert.equal(empty.getInnerClassFiles(), null);

  const missing = inners[6];
  assert.ok(missing !== null && missing !== undefined);
  assert.equal(missing.getMajorVersion(), outer.getMajorVersion());
  assert.equal(missing.getMinorVersion(), outer.getMinorVersion());
  assert.equal(missing.getSuperTypeName(), "java/lang/Object");
  assert.equal(missing.getInterfaceTypeNames(), null);
  assert.equal(missing.getFields(), null);
  assert.equal(missing.getMethods(), null);
  assert.equal(missing.getInnerClassFiles(), null);

  assert.deepEqual(loader.calls, [
    `canLoad:${OUTER}`,
    `load:${OUTER}`,
    `canLoad:${MEMBER}`,
    `load:${MEMBER}`,
    `canLoad:${NESTED}`,
    `load:${NESTED}`,
    `canLoad:${NESTED}`,
    `load:${NESTED}`,
    `canLoad:${LOCAL}`,
    `load:${LOCAL}`,
    `canLoad:${UNICODE_LOCAL}`,
    `load:${UNICODE_LOCAL}`,
    `canLoad:${FOREIGN}`,
    `load:${FOREIGN}`,
    `canLoad:${EMPTY}`,
    `load:${EMPTY}`,
    `canLoad:${MISSING}`,
  ]);
});

class EmptyInnerClassesAttributeDeserializer extends ClassFileDeserializer {
  protected override loadClassFileFromReader(
    _reader: ClassFileReader,
  ): ClassFile {
    return classFile(
      OUTER,
      new Map([
        ["InnerClasses", new AttributeInnerClasses(null)],
      ]),
    );
  }
}

test("a zero-entry InnerClasses attribute fails with the Java null-array exception", () => {
  const loader: Loader = {
    canLoad(): boolean {
      return true;
    },
    load(): Uint8Array {
      return Uint8Array.of(1);
    },
  };

  assert.throws(
    () =>
      new EmptyInnerClassesAttributeDeserializer().loadClassFile(
        loader,
        OUTER,
      ),
    (error: unknown) => {
      assert.ok(error instanceof Error);
      assert.equal(error.name, "NullPointerException");
      assert.equal(
        error.message,
        'Cannot read the array length because "<local9>" is null',
      );
      return true;
    },
  );
});
