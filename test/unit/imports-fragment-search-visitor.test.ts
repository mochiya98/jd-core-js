import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { JavaFragmentVisitor } from "../../src/org/jd/core/v1/model/javafragment/JavaFragmentVisitor.ts";
import {
  ImportsFragment,
  type ImportsFragmentImport,
} from "../../src/org/jd/core/v1/model/javafragment/ImportsFragment.ts";
import { CompilationUnit } from "../../src/org/jd/core/v1/model/javasyntax/CompilationUnit.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import { ClassDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ClassDeclaration.ts";
import { MemberDeclarations } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclarations.ts";
import { TypeDeclarations } from "../../src/org/jd/core/v1/model/javasyntax/declaration/TypeDeclarations.ts";
import type { ArrayExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/ArrayExpression.ts";
import type { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { SearchImportsVisitor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/SearchImportsVisitor.ts";

function names(imports: Iterable<ImportsFragmentImport>): string[] {
  return Array.from(imports, (value) => value.getInternalName());
}

function entries(imports: Iterable<ImportsFragmentImport>): string[] {
  return Array.from(
    imports,
    (value) => `${value.getInternalName()}:${value.getCounter()}`,
  );
}

function errorName(callback: () => void): string | undefined {
  try {
    callback();
    return undefined;
  } catch (error) {
    return error instanceof Error ? error.name : undefined;
  }
}

function noOpJavaFragmentVisitor(
  onImports: (fragment: ImportsFragment) => void,
): JavaFragmentVisitor {
  return {
    visitEndBodyFragment() {},
    visitEndBlockInParameterFragment() {},
    visitEndBlockFragment() {},
    visitEndBodyInParameterFragment() {},
    visitEndMovableJavaBlockFragment() {},
    visitEndSingleStatementBlockFragment() {},
    visitEndStatementsBlockFragment() {},
    visitImportsFragment(fragment) {
      onImports(fragment as ImportsFragment);
    },
    visitLineNumberTokensFragment() {},
    visitSpacerBetweenMembersFragment() {},
    visitSpacerFragment() {},
    visitSpaceSpacerFragment() {},
    visitStartBlockFragment() {},
    visitStartBodyFragment() {},
    visitStartMovableJavaBlockFragment() {},
    visitStartSingleStatementBlockFragment() {},
    visitStartStatementsBlockFragment() {},
    visitStartStatementsDoWhileBlockFragment() {},
    visitStartStatementsInfiniteForBlockFragment() {},
    visitStartStatementsInfiniteWhileBlockFragment() {},
    visitStartStatementsTryBlockFragment() {},
    visitTokensFragment() {},
  };
}

class ExposedSearchImportsVisitor extends SearchImportsVisitor {
  public addType(type: ObjectType): void {
    this.add(type);
  }

  public addLocalTypeName(name: string): void {
    this.localTypeNames.add(name);
  }

  public getPackagePrefix(): string {
    return this.internalPackagePrefix;
  }
}

function objectType(internalName: string): ObjectType {
  const separator = Math.max(
    internalName.lastIndexOf("/"),
    internalName.lastIndexOf("$"),
  );
  const name = internalName.slice(separator + 1);
  return new ObjectType(
    internalName,
    internalName.replaceAll("/", ".").replaceAll("$", "."),
    name,
  );
}

test("ImportsFragment preserves Java counters, HashMap value order, pruning, and dispatch", () => {
  const fragment = new ImportsFragment(0x1_0000_0001);

  assert.equal(fragment.getMinimalLineCount(), 0);
  assert.equal(fragment.getInitialLineCount(), -1);
  assert.equal(fragment.getLineCount(), -1);
  assert.equal(fragment.getMaximalLineCount(), -1);
  assert.equal(fragment.getWeight(), 1);
  assert.equal(fragment.getLabel(), "Imports");
  assert.equal(fragment.isEmpty(), true);
  assert.equal(errorName(() => fragment.getImports()), "IndexOutOfBoundsException");

  for (const internalName of [
    "Aa",
    "BB",
    "java/util/ArrayList",
    "org/junit/Assert/*",
    "z/Z",
    "a/A",
    "m/M",
    "x/X",
  ]) {
    fragment.addImport(internalName, internalName.replaceAll("/", "."));
  }

  fragment.addImport("BB", "ignored.BB");
  assert.equal(fragment.incCounter("BB"), true);
  assert.equal(fragment.incCounter("missing"), false);
  fragment.initLineCounts();

  assert.deepEqual(entries(fragment.getImports()), [
    "Aa:1",
    "BB:3",
    "x/X:1",
    "a/A:1",
    "z/Z:1",
    "org/junit/Assert/*:1",
    "java/util/ArrayList:1",
    "m/M:1",
  ]);
  assert.equal(fragment.getInitialLineCount(), 8);
  assert.equal(fragment.getLineCount(), 8);
  assert.equal(fragment.getMaximalLineCount(), 8);
  assert.equal(fragment.contains("BB"), true);

  const liveValues = fragment.getImports();
  fragment.addImport("new/N", "new.N");
  assert.deepEqual(names(liveValues), [
    "Aa",
    "BB",
    "x/X",
    "a/A",
    "new/N",
    "z/Z",
    "org/junit/Assert/*",
    "java/util/ArrayList",
    "m/M",
  ]);

  const failFast = new ImportsFragment(0);
  failFast.addImport("first/F", "first.F");
  failFast.addImport("second/S", "second.S");
  failFast.initLineCounts();
  const iterator = failFast.getImports()[Symbol.iterator]();
  assert.equal(iterator.next().done, false);
  failFast.addImport("third/T", "third.T");
  assert.equal(
    errorName(() => iterator.next()),
    "ConcurrentModificationException",
  );

  const pruning = new ImportsFragment(0);
  for (const internalName of ["Aa", "BB", "a/A", "z/Z"]) {
    pruning.addImport(internalName, internalName);
  }
  pruning.addImport("BB", "BB");
  pruning.addImport("BB", "BB");
  pruning.addImport("a/A", "a/A");
  pruning.initLineCounts();
  pruning.decLineCount(false);
  pruning.decLineCount(false);

  assert.deepEqual(entries(pruning.getImports()), ["BB:3", "a/A:2"]);
  assert.deepEqual(entries(pruning.getImports()), ["BB:3", "a/A:2"]);
  assert.equal(pruning.contains("Aa"), false);
  assert.equal(pruning.contains("BB"), true);
  assert.equal(pruning.contains("a/A"), true);
  assert.equal(pruning.contains("z/Z"), false);

  const overflow = new ImportsFragment(0);
  overflow.addImport("left", "left");
  overflow.addImport("right", "right");
  overflow.initLineCounts();
  for (const value of overflow.getImports()) {
    const mutable = value as unknown as { counter: number };
    mutable.counter =
      value.getInternalName() === "left" ? -2_147_483_648 : 2_147_483_647;
  }
  overflow.decLineCount(false);
  assert.deepEqual(entries(overflow.getImports()), ["left:-2147483648"]);

  assert.equal(ImportsFragment.Import, Object.getPrototypeOf(Array.from(fragment.getImports())[0]!).constructor);

  let dispatched: ImportsFragment | null = null;
  fragment.accept(noOpJavaFragmentVisitor((value) => {
    dispatched = value;
  }));
  assert.equal(dispatched, fragment);
  assert.equal(
    errorName(() => fragment.accept(null as unknown as JavaFragmentVisitor)),
    "TypeError",
  );
});

test("SearchImportsVisitor applies package, local-name, loader, duplicate, and max-line rules", () => {
  const loaderCalls: string[] = [];
  const loadable = new Set(["pkg/Date"]);
  const loader: Loader = {
    canLoad(internalName) {
      loaderCalls.push(internalName);
      return loadable.has(internalName);
    },
    load() {
      return null;
    },
  };
  const visitor = new ExposedSearchImportsVisitor(loader, "pkg/Main");

  assert.equal(visitor.getPackagePrefix(), "pkg/");
  visitor.addLocalTypeName("List");
  visitor.addLocalTypeName("LocalNested");

  visitor.addType(ObjectType.TYPE_STRING);
  visitor.addType(objectType("java/lang/invoke/MethodHandle"));
  visitor.addType(objectType("pkg/Helper"));
  visitor.addType(objectType("pkg/sub/LocalNested"));
  visitor.addType(objectType("pkg/sub/RemoteNested"));
  visitor.addType(objectType("other/List"));
  visitor.addType(objectType("other/Date"));
  visitor.addType(objectType("other/Map"));
  visitor.addType(objectType("another/Map"));
  visitor.addType(objectType("other/Map"));
  visitor.addType(new ObjectType("I"));

  const imports = visitor.getImportsFragment();
  const byName = new Map(
    Array.from(imports.getImports(), (value) => [
      value.getInternalName(),
      value.getCounter(),
    ] as const),
  );

  assert.deepEqual(loaderCalls, ["pkg/Date", "pkg/Map"]);
  assert.deepEqual(Array.from(byName.entries()).sort(), [
    ["java/lang/invoke/MethodHandle", 1],
    ["other/Map", 2],
    ["pkg/sub/RemoteNested", 1],
  ]);
  assert.equal(imports.getLineCount(), 3);
  assert.equal(imports.contains("another/Map"), false);

  const members = new MemberDeclarations();
  const body = new BodyDeclaration("pkg/Main", members);
  const root = new ClassDeclaration(0, "pkg/Main", "Main", body);
  const compilationUnit = new CompilationUnit(new TypeDeclarations([root]));
  visitor.visitCompilationUnit(compilationUnit);
  visitor.addType(objectType("external/Main"));
  assert.equal(visitor.getImportsFragment().contains("external/Main"), false);

  let bodyVisits = 0;
  const recordingBody = new BodyDeclaration(
    "pkg/Repeated",
    {
      accept() {
        bodyVisits++;
      },
    } as unknown as MemberDeclarations,
  );
  visitor.visitBodyDeclaration(recordingBody);
  visitor.visitBodyDeclaration(recordingBody);
  assert.equal(bodyVisits, 1);

  visitor.visitIntegerConstantExpression({
    getLineNumber() {
      return 7;
    },
  } as unknown as IntegerConstantExpression);

  const traversal: string[] = [];
  visitor.visitArrayExpression({
    getLineNumber() {
      return 12;
    },
    getExpression() {
      return {
        accept() {
          traversal.push("expression");
        },
      };
    },
    getIndex() {
      return {
        accept() {
          traversal.push("index");
        },
      };
    },
  } as unknown as ArrayExpression);

  assert.equal(visitor.getMaxLineNumber(), 12);
  assert.deepEqual(traversal, ["expression", "index"]);

  const defaultPackage = new ExposedSearchImportsVisitor(loader, "Main");
  assert.equal(defaultPackage.getPackagePrefix(), "");
  defaultPackage.addType(objectType("other/Thing"));
  assert.equal(defaultPackage.getImportsFragment().contains("other/Thing"), true);
});
