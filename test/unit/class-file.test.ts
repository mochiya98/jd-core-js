import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import { Field } from "../../src/org/jd/core/v1/model/classfile/Field.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class NamedAttribute implements Attribute {
  public readonly label: string;

  public constructor(label: string) {
    this.label = label;
  }
}

class OtherAttribute implements Attribute {}

class InspectableClassFile extends ClassFile {
  public hasSameInterfaceTypeNames(
    interfaceTypeNames: (string | null)[] | null,
  ): boolean {
    return this.interfaceTypeNames === interfaceTypeNames;
  }

  public hasSameFields(fields: (Field | null)[] | null): boolean {
    return this.fields === fields;
  }

  public hasSameMethods(methods: (Method | null)[] | null): boolean {
    return this.methods === methods;
  }

  public hasSameAttributes(
    attributes: Map<string | null, Attribute | null> | null,
  ): boolean {
    return this.attributes === attributes;
  }
}

test("ClassFile preserves constructor values, owned references, flags, and Java text", () => {
  const field = new Field(0, "value", "I", null);
  const method = new Method(0, "run", "()V", null, null);
  const interfaceTypeNames: (string | null)[] = ["java/io/Serializable", null];
  const fields: (Field | null)[] = [field, null];
  const methods: (Method | null)[] = [method, null];
  const attribute = new NamedAttribute("class");
  const nullKeyAttribute = new NamedAttribute("null-key");
  const attributes = new Map<string | null, Attribute | null>([
    ["Known", attribute],
    ["NullValue", null],
    [null, nullKeyAttribute],
  ]);
  const allKindFlags =
    Constants.ACC_ENUM |
    Constants.ACC_ANNOTATION |
    Constants.ACC_INTERFACE |
    Constants.ACC_MODULE |
    Constants.ACC_STATIC;
  const classFile = new InspectableClassFile(
    0x1_0000_0001,
    0xffff_ffff,
    allKindFlags,
    "example/Type",
    "java/lang/Object",
    interfaceTypeNames,
    fields,
    methods,
    attributes,
  );

  assert.equal(classFile.getMajorVersion(), 1);
  assert.equal(classFile.getMinorVersion(), -1);
  assert.equal(classFile.getAccessFlags(), allKindFlags);
  assert.equal(classFile.isEnum(), true);
  assert.equal(classFile.isAnnotation(), true);
  assert.equal(classFile.isInterface(), true);
  assert.equal(classFile.isModule(), true);
  assert.equal(classFile.isStatic(), true);
  assert.equal(classFile.getInternalTypeName(), "example/Type");
  assert.equal(classFile.getSuperTypeName(), "java/lang/Object");

  assert.equal(classFile.getInterfaceTypeNames(), interfaceTypeNames);
  assert.equal(classFile.getFields(), fields);
  assert.equal(classFile.getMethods(), methods);
  assert.equal(classFile.hasSameInterfaceTypeNames(interfaceTypeNames), true);
  assert.equal(classFile.hasSameFields(fields), true);
  assert.equal(classFile.hasSameMethods(methods), true);
  assert.equal(classFile.hasSameAttributes(attributes), true);

  interfaceTypeNames[0] = "example/Changed";
  fields[0] = null;
  methods[0] = null;
  assert.equal(classFile.getInterfaceTypeNames()?.[0], "example/Changed");
  assert.equal(classFile.getFields()?.[0], null);
  assert.equal(classFile.getMethods()?.[0], null);

  assert.equal(classFile.getAttribute<OtherAttribute>("Known"), attribute);
  assert.equal(classFile.getAttribute("Missing"), null);
  assert.equal(classFile.getAttribute("NullValue"), null);
  assert.equal(classFile.getAttribute(null), nullKeyAttribute);
  const replacement = new NamedAttribute("replacement");
  attributes.set("Known", replacement);
  assert.equal(classFile.getAttribute("Known"), replacement);

  classFile.setAccessFlags(0x1_0000_0008);
  assert.equal(classFile.getAccessFlags(), Constants.ACC_STATIC);
  assert.equal(classFile.isEnum(), false);
  assert.equal(classFile.isAnnotation(), false);
  assert.equal(classFile.isInterface(), false);
  assert.equal(classFile.isModule(), false);
  assert.equal(classFile.isStatic(), true);

  const outer = new ClassFile(61, 0, 0, "example/Outer", null, null, null, null, null);
  assert.equal(classFile.getOuterClassFile(), null);
  classFile.setOuterClassFile(outer);
  assert.equal(classFile.getOuterClassFile(), outer);
  classFile.setOuterClassFile(null);
  assert.equal(classFile.getOuterClassFile(), null);

  const inner = new ClassFile(61, 0, 0, "example/Type$Inner", null, null, null, null, null);
  const innerClassFiles = new DefaultList<ClassFile | null>([inner, null]);
  assert.equal(classFile.getInnerClassFiles(), null);
  classFile.setInnerClassFiles(innerClassFiles);
  assert.equal(classFile.getInnerClassFiles(), innerClassFiles);
  innerClassFiles.add(outer);
  assert.equal(classFile.getInnerClassFiles()?.getLast(), outer);
  classFile.setInnerClassFiles(null);
  assert.equal(classFile.getInnerClassFiles(), null);

  assert.equal(classFile.toString(), "ClassFile{example/Type}");

  const nullClassFile = new ClassFile(0, 0, 0, null, null, null, null, null, null);
  assert.equal(nullClassFile.getInternalTypeName(), null);
  assert.equal(nullClassFile.getSuperTypeName(), null);
  assert.equal(nullClassFile.getInterfaceTypeNames(), null);
  assert.equal(nullClassFile.getFields(), null);
  assert.equal(nullClassFile.getMethods(), null);
  assert.equal(nullClassFile.getAttribute("Known"), null);
  assert.equal(nullClassFile.getOuterClassFile(), null);
  assert.equal(nullClassFile.getInnerClassFiles(), null);
  assert.equal(nullClassFile.toString(), "ClassFile{null}");
});
