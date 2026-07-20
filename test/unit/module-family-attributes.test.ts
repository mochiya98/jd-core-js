import assert from "node:assert/strict";
import test from "node:test";

import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeModule } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeModule.ts";
import { AttributeModuleMainClass } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeModuleMainClass.ts";
import { AttributeModulePackages } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeModulePackages.ts";
import { ModuleInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/ModuleInfo.ts";
import { PackageInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/PackageInfo.ts";
import { ServiceInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/ServiceInfo.ts";
import { ConstantClass } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantClass.ts";

class TestAttributeModule extends AttributeModule {
  public getProtectedValues(): readonly [
    string | null,
    number,
    string | null,
    (ModuleInfo | null)[] | null,
    (PackageInfo | null)[] | null,
    (PackageInfo | null)[] | null,
    (string | null)[] | null,
    (ServiceInfo | null)[] | null,
  ] {
    return [
      this.name,
      this.flags,
      this.version,
      this.requires,
      this.exports,
      this.opens,
      this.uses,
      this.provides,
    ];
  }
}

class TestAttributeModulePackages extends AttributeModulePackages {
  public getProtectedPackageNames(): (string | null)[] | null {
    return this.packageNames;
  }
}

class TestAttributeModuleMainClass extends AttributeModuleMainClass {
  public getProtectedMainClass(): ConstantClass | null {
    return this.mainClass;
  }
}

function acceptAttribute(attribute: Attribute): Attribute {
  return attribute;
}

test("AttributeModule preserves signed int flags and every caller-owned reference", () => {
  const requires: (ModuleInfo | null)[] = [
    new ModuleInfo("java.base", 0, null),
    null,
  ];
  const exports: (PackageInfo | null)[] = [
    new PackageInfo("sample/api", 0, null),
  ];
  const opens: (PackageInfo | null)[] = [null];
  const uses: (string | null)[] = ["sample/Service", null];
  const provides: (ServiceInfo | null)[] = [
    new ServiceInfo("sample/Service", ["sample/ServiceImpl"]),
    null,
  ];
  const attribute = new TestAttributeModule(
    "sample.module",
    0x1_0000_8001,
    "9",
    requires,
    exports,
    opens,
    uses,
    provides,
  );
  const nullable = new AttributeModule(null, -1, null, null, null, null, null, null);

  assert.deepEqual(attribute.getProtectedValues(), [
    "sample.module",
    32769,
    "9",
    requires,
    exports,
    opens,
    uses,
    provides,
  ]);
  assert.equal(attribute.getName(), "sample.module");
  assert.equal(attribute.getFlags(), 32769);
  assert.equal(attribute.getVersion(), "9");
  assert.strictEqual(attribute.getRequires(), requires);
  assert.strictEqual(attribute.getExports(), exports);
  assert.strictEqual(attribute.getOpens(), opens);
  assert.strictEqual(attribute.getUses(), uses);
  assert.strictEqual(attribute.getProvides(), provides);
  assert.equal(acceptAttribute(attribute), attribute);

  uses[0] = "sample/ChangedService";
  requires[1] = new ModuleInfo("sample.dependency", 1, "1");
  assert.equal(attribute.getUses()?.[0], "sample/ChangedService");
  assert.equal(attribute.getRequires()?.[1]?.getName(), "sample.dependency");

  assert.equal(nullable.getName(), null);
  assert.equal(nullable.getFlags(), -1);
  assert.equal(nullable.getVersion(), null);
  assert.equal(nullable.getRequires(), null);
  assert.equal(nullable.getExports(), null);
  assert.equal(nullable.getOpens(), null);
  assert.equal(nullable.getUses(), null);
  assert.equal(nullable.getProvides(), null);
});

test("module package and main-class wrappers preserve nullable direct identity", () => {
  const packageNames: (string | null)[] = ["sample/api", null];
  const packages = new TestAttributeModulePackages(packageNames);
  const nullPackages = new AttributeModulePackages(null);
  const mainClassConstant = new ConstantClass(7);
  const mainClass = new TestAttributeModuleMainClass(mainClassConstant);
  const nullMainClass = new AttributeModuleMainClass(null);

  assert.strictEqual(packages.getProtectedPackageNames(), packageNames);
  assert.strictEqual(packages.getPackageNames(), packageNames);
  assert.equal(acceptAttribute(packages), packages);
  assert.equal(nullPackages.getPackageNames(), null);

  packageNames[0] = "sample/changed";
  assert.equal(packages.getPackageNames()?.[0], "sample/changed");

  assert.strictEqual(mainClass.getProtectedMainClass(), mainClassConstant);
  assert.strictEqual(mainClass.getMainClass(), mainClassConstant);
  assert.equal(acceptAttribute(mainClass), mainClass);
  assert.equal(nullMainClass.getMainClass(), null);
});
