import assert from "node:assert/strict";
import test from "node:test";

import { ModuleInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/ModuleInfo.ts";
import { PackageInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/PackageInfo.ts";
import { ServiceInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/ServiceInfo.ts";

class TestModuleInfo extends ModuleInfo {
  public getProtectedValues(): readonly [string | null, number, string | null] {
    return [this.name, this.flags, this.version];
  }
}

class TestPackageInfo extends PackageInfo {
  public getProtectedValues(): readonly [
    string | null,
    number,
    (string | null)[] | null,
  ] {
    return [this.internalName, this.flags, this.moduleInfoNames];
  }
}

class TestServiceInfo extends ServiceInfo {
  public getProtectedValues(): readonly [
    string | null,
    (string | null)[] | null,
  ] {
    return [this.interfaceTypeName, this.implementationTypeNames];
  }
}

test("ModuleInfo preserves nullable fields, Java int width, and exact text", () => {
  const info = new TestModuleInfo("java.base", 0x1_0000_8001, "9");
  const nullable = new ModuleInfo(null, -1, null);

  assert.deepEqual(info.getProtectedValues(), ["java.base", 32769, "9"]);
  assert.equal(info.getName(), "java.base");
  assert.equal(info.getFlags(), 32769);
  assert.equal(info.getVersion(), "9");
  assert.equal(info.toString(), "ModuleInfo{name=java.base, flags=32769, version=9}");

  assert.equal(nullable.getName(), null);
  assert.equal(nullable.getVersion(), null);
  assert.equal(nullable.toString(), "ModuleInfo{name=null, flags=-1}");
});

test("PackageInfo preserves caller-owned nullable name arrays and opaque array text", () => {
  const names: (string | null)[] = ["alpha", null, "beta"];
  const info = new TestPackageInfo("sample/pkg", 0x1_0000_0002, names);
  const nullNames = new PackageInfo(null, -2, null);

  assert.deepEqual(info.getProtectedValues(), ["sample/pkg", 2, names]);
  assert.equal(info.getInternalName(), "sample/pkg");
  assert.equal(info.getFlags(), 2);
  assert.strictEqual(info.getModuleInfoNames(), names);
  assert.deepEqual(info.getModuleInfoNames(), ["alpha", null, "beta"]);
  assert.equal(nullNames.getModuleInfoNames(), null);
  assert.equal(nullNames.toString(), "PackageInfo{internalName=null, flags=-2}");

  const beforeMutation = info.toString();
  assert.match(
    beforeMutation,
    /^PackageInfo\{internalName=sample\/pkg, flags=2, moduleInfoNames=\[Ljava\.lang\.String;@[0-9a-f]+\}$/,
  );
  assert.doesNotMatch(beforeMutation, /alpha|beta/);

  names[0] = "changed";
  assert.equal(info.getModuleInfoNames()?.[0], "changed");
  assert.equal(info.toString(), beforeMutation);
});

test("ServiceInfo preserves caller-owned arrays and shared array identity text", () => {
  const names: (string | null)[] = ["sample/Impl", null];
  const packageInfo = new PackageInfo("sample/pkg", 0, names);
  const serviceInfo = new TestServiceInfo("sample/Service", names);
  const nullNames = new ServiceInfo(null, null);

  assert.deepEqual(serviceInfo.getProtectedValues(), ["sample/Service", names]);
  assert.equal(serviceInfo.getInterfaceTypeName(), "sample/Service");
  assert.strictEqual(serviceInfo.getImplementationTypeNames(), names);
  assert.equal(nullNames.getImplementationTypeNames(), null);
  assert.equal(nullNames.toString(), "ServiceInfo{interfaceTypeName=null}");

  const packageArrayText = packageInfo
    .toString()
    .match(/moduleInfoNames=(\[Ljava\.lang\.String;@[0-9a-f]+)/)?.[1];
  const serviceArrayText = serviceInfo
    .toString()
    .match(/implementationTypeNames=(\[Ljava\.lang\.String;@[0-9a-f]+)/)?.[1];

  assert.equal(serviceArrayText, packageArrayText);
  assert.equal(
    serviceInfo.toString(),
    `ServiceInfo{interfaceTypeName=sample/Service, implementationTypeNames=${serviceArrayText}}`,
  );
});
