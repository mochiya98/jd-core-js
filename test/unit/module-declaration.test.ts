import assert from "node:assert/strict";
import test from "node:test";

import { AbstractNopDeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/AbstractNopDeclarationVisitor.ts";
import {
  ModuleDeclaration,
  ModuleDeclarationModuleInfo,
  ModuleDeclarationPackageInfo,
  ModuleDeclarationServiceInfo,
} from "../../src/org/jd/core/v1/model/javasyntax/declaration/ModuleDeclaration.ts";
import { TypeDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/TypeDeclaration.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class RecordingVisitor extends AbstractNopDeclarationVisitor {
  public readonly calls: ModuleDeclaration[] = [];

  public override visitModuleDeclaration(
    declaration: ModuleDeclaration,
  ): void {
    this.calls.push(declaration);
  }
}

function hasJavaName(error: unknown, name: string): boolean {
  return error instanceof Error && error.name === name;
}

test("ModuleDeclaration preserves list identity, inherited behavior, text, and dispatch", () => {
  const dependency = new ModuleDeclaration.ModuleInfo(
    "dep.one",
    0x8000_0001,
    "1.0",
  );
  const requires = new DefaultList<ModuleDeclarationModuleInfo | null>([
    dependency,
    null,
  ]);
  const targetNames = new DefaultList<string | null>(["target.one", null]);
  const exportedPackage = new ModuleDeclaration.PackageInfo(
    "pkg/api",
    -7,
    targetNames,
  );
  const exportsValue = new DefaultList<ModuleDeclarationPackageInfo | null>([
    exportedPackage,
  ]);
  const uses = new DefaultList<string | null>(["pkg/Service", null]);
  const implementationNames = new DefaultList<string | null>([
    "pkg/ServiceImpl",
    null,
  ]);
  const providedService = new ModuleDeclaration.ServiceInfo(
    "pkg/Service",
    implementationNames,
  );
  const provides = new DefaultList<ModuleDeclarationServiceInfo | null>([
    providedService,
  ]);

  const declaration = new ModuleDeclaration(
    0x8000_0001,
    "module-info",
    "example.module",
    "1.2.3",
    requires,
    exportsValue,
    null,
    uses,
    provides,
  );

  assert.ok(declaration instanceof TypeDeclaration);
  assert.equal(declaration.getAnnotationReferences(), null);
  assert.equal(declaration.getFlags(), -2_147_483_647);
  assert.equal(declaration.getInternalTypeName(), "module-info");
  assert.equal(declaration.getName(), "example.module");
  assert.equal(declaration.getVersion(), "1.2.3");
  assert.equal(declaration.getRequires(), requires);
  assert.equal(declaration.getExports(), exportsValue);
  assert.equal(declaration.getOpens(), null);
  assert.equal(declaration.getUses(), uses);
  assert.equal(declaration.getProvides(), provides);
  assert.equal(declaration.getBodyDeclaration(), null);
  assert.equal(declaration.isClassDeclaration(), false);
  assert.equal(declaration.isList(), false);
  assert.equal(declaration.getFirst(), declaration);
  assert.equal(declaration.getLast(), declaration);
  assert.equal(declaration.size(), 1);
  assert.throws(
    () => declaration.getList(),
    (error: unknown) => hasJavaName(error, "UnsupportedOperationException"),
  );
  assert.equal(declaration.toString(), "ModuleDeclaration{module-info}");

  const replacement = new ModuleDeclaration.ModuleInfo("dep.two", 2, null);
  requires.set(0, replacement);
  uses.add("pkg/OtherService");
  targetNames.add("target.two");
  implementationNames.set(0, "pkg/ReplacementImpl");

  assert.equal(declaration.getRequires()?.get(0), replacement);
  assert.equal(declaration.getUses()?.getLast(), "pkg/OtherService");
  assert.equal(
    declaration.getExports()?.getFirst()?.getModuleInfoNames()?.getLast(),
    "target.two",
  );
  assert.equal(
    declaration
      .getProvides()
      ?.getFirst()
      ?.getImplementationTypeNames()
      ?.getFirst(),
    "pkg/ReplacementImpl",
  );

  const visitor = new RecordingVisitor();
  declaration.accept(visitor);
  assert.deepEqual(visitor.calls, [declaration]);

  const nullDeclaration = new ModuleDeclaration(
    0,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
    null,
  );
  assert.equal(nullDeclaration.getVersion(), null);
  assert.equal(nullDeclaration.getRequires(), null);
  assert.equal(nullDeclaration.getExports(), null);
  assert.equal(nullDeclaration.getOpens(), null);
  assert.equal(nullDeclaration.getUses(), null);
  assert.equal(nullDeclaration.getProvides(), null);
  assert.equal(nullDeclaration.toString(), "ModuleDeclaration{null}");
});

test("module information records preserve nullable references, signed flags, conditional text, and aliases", () => {
  assert.equal(ModuleDeclaration.ModuleInfo, ModuleDeclarationModuleInfo);
  assert.equal(ModuleDeclaration.PackageInfo, ModuleDeclarationPackageInfo);
  assert.equal(ModuleDeclaration.ServiceInfo, ModuleDeclarationServiceInfo);

  const moduleInfo = new ModuleDeclaration.ModuleInfo(
    "dep.one",
    0x8000_0001,
    "1.0",
  );
  assert.equal(moduleInfo.getName(), "dep.one");
  assert.equal(moduleInfo.getFlags(), -2_147_483_647);
  assert.equal(moduleInfo.getVersion(), "1.0");
  assert.equal(
    moduleInfo.toString(),
    "ModuleInfo{name=dep.one, flags=-2147483647, version=1.0}",
  );

  const nullModuleInfo = new ModuleDeclaration.ModuleInfo(null, -7, null);
  assert.equal(nullModuleInfo.getName(), null);
  assert.equal(nullModuleInfo.getVersion(), null);
  assert.equal(nullModuleInfo.toString(), "ModuleInfo{name=null, flags=-7}");

  const moduleInfoNames = new DefaultList<string | null>([
    "target.one",
    null,
  ]);
  const packageInfo = new ModuleDeclaration.PackageInfo(
    "pkg/api",
    0x8000_0001,
    moduleInfoNames,
  );
  assert.equal(packageInfo.getInternalName(), "pkg/api");
  assert.equal(packageInfo.getFlags(), -2_147_483_647);
  assert.equal(packageInfo.getModuleInfoNames(), moduleInfoNames);
  assert.equal(
    packageInfo.toString(),
    "PackageInfo{internalName=pkg/api, flags=-2147483647, moduleInfoNames=[target.one, null]}",
  );

  const nullPackageInfo = new ModuleDeclaration.PackageInfo(null, 3, null);
  assert.equal(
    nullPackageInfo.toString(),
    "PackageInfo{internalName=null, flags=3}",
  );

  const implementationTypeNames = new DefaultList<string | null>([
    "pkg/Impl",
    null,
  ]);
  const serviceInfo = new ModuleDeclaration.ServiceInfo(
    "pkg/Service",
    implementationTypeNames,
  );
  assert.equal(serviceInfo.getInterfaceTypeName(), "pkg/Service");
  assert.equal(
    serviceInfo.getImplementationTypeNames(),
    implementationTypeNames,
  );
  assert.equal(
    serviceInfo.toString(),
    "ServiceInfo{interfaceTypeName=pkg/Service, implementationTypeNames=[pkg/Impl, null]}",
  );

  const nullServiceInfo = new ModuleDeclaration.ServiceInfo(null, null);
  assert.equal(
    nullServiceInfo.toString(),
    "ServiceInfo{interfaceTypeName=null}",
  );
});
