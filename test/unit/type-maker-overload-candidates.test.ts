import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

interface MethodSpec {
  readonly name: string;
  readonly descriptor: string;
}

interface CandidateSet extends Iterable<BaseType> {
  add(value: BaseType): boolean;
  size(): number;
}

type CandidateState = {
  internalTypeNameMethodNameParameterCountToDeclaredParameterTypes: Map<
    string,
    CandidateSet
  >;
  internalTypeNameMethodNameParameterCountToParameterTypes: Map<
    string,
    CandidateSet
  >;
};

class RecordingLoader implements Loader {
  public readonly events: string[] = [];
  private readonly classes: ReadonlyMap<string, Uint8Array>;

  public constructor(classes: ReadonlyMap<string, Uint8Array>) {
    this.classes = classes;
  }

  public canLoad(internalName: string): boolean {
    this.events.push(`canLoad:${internalName}`);
    return this.classes.has(internalName);
  }

  public load(internalName: string): Uint8Array | null {
    this.events.push(`load:${internalName}`);
    return this.classes.get(internalName) ?? null;
  }
}

function u2(value: number): number[] {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function u4(value: number): number[] {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}

function classBytes(
  internalName: string,
  superName: string,
  methods: readonly MethodSpec[],
  interfaces: readonly string[] = [],
): Uint8Array {
  const entries: number[][] = [];
  const utf8Indexes = new Map<string, number>();
  const classIndexes = new Map<string, number>();

  const utf8Index = (value: string): number => {
    const existing = utf8Indexes.get(value);

    if (existing !== undefined) {
      return existing;
    }

    const bytes = Buffer.from(value, "utf8");
    entries.push([1, ...u2(bytes.length), ...bytes]);
    const index = entries.length;
    utf8Indexes.set(value, index);
    return index;
  };

  const classIndex = (value: string): number => {
    const existing = classIndexes.get(value);

    if (existing !== undefined) {
      return existing;
    }

    const nameIndex = utf8Index(value);
    entries.push([7, ...u2(nameIndex)]);
    const index = entries.length;
    classIndexes.set(value, index);
    return index;
  };

  const thisClassIndex = classIndex(internalName);
  const superClassIndex = classIndex(superName);
  const interfaceIndexes = interfaces.map(classIndex);
  const methodIndexes = methods.map((method) => ({
    nameIndex: utf8Index(method.name),
    descriptorIndex: utf8Index(method.descriptor),
  }));

  return Uint8Array.from([
    ...u4(0xcafebabe),
    ...u2(0),
    ...u2(52),
    ...u2(entries.length + 1),
    ...entries.flat(),
    ...u2(0x0021),
    ...u2(thisClassIndex),
    ...u2(superClassIndex),
    ...u2(interfaceIndexes.length),
    ...interfaceIndexes.flatMap(u2),
    ...u2(0),
    ...u2(methodIndexes.length),
    ...methodIndexes.flatMap(({ nameIndex, descriptorIndex }) => [
      ...u2(0x0001),
      ...u2(nameIndex),
      ...u2(descriptorIndex),
      ...u2(0),
    ]),
    ...u2(0),
  ]);
}

function fixtureClasses(): ReadonlyMap<string, Uint8Array> {
  const parent = "org/jd/core/v1/oracle/TypeMakerOverloadCandidatesOracle$Parent";
  const child = "org/jd/core/v1/oracle/TypeMakerOverloadCandidatesOracle$Child";
  const interfaceOnly =
    "org/jd/core/v1/oracle/TypeMakerOverloadCandidatesOracle$InterfaceOnly";
  const candidateInterface =
    "org/jd/core/v1/oracle/TypeMakerOverloadCandidatesOracle$CandidateInterface";

  return new Map([
    [
      parent,
      classBytes(parent, "java/lang/Object", [
        { name: "<init>", descriptor: "(I)V" },
        { name: "<init>", descriptor: "(J)V" },
        { name: "pick", descriptor: "(I)V" },
        { name: "pick", descriptor: "(J)V" },
        { name: "pair", descriptor: "(IJ)V" },
        { name: "zero", descriptor: "()V" },
      ]),
    ],
    [
      child,
      classBytes(child, parent, [
        { name: "<init>", descriptor: "(I)V" },
        { name: "pick", descriptor: "(I)V" },
        { name: "pick", descriptor: "(D)V" },
        { name: "pair", descriptor: "(IJ)V" },
        { name: "pair", descriptor: "(JI)V" },
        { name: "zero", descriptor: "()V" },
      ]),
    ],
    [
      interfaceOnly,
      classBytes(interfaceOnly, "java/lang/Object", [], [candidateInterface]),
    ],
  ]);
}

function stateOf(maker: TypeMaker): CandidateState {
  return maker as unknown as CandidateState;
}

const parentName =
  "org/jd/core/v1/oracle/TypeMakerOverloadCandidatesOracle$Parent";
const childName =
  "org/jd/core/v1/oracle/TypeMakerOverloadCandidatesOracle$Child";
const interfaceOnlyName =
  "org/jd/core/v1/oracle/TypeMakerOverloadCandidatesOracle$InterfaceOnly";

test("TypeMaker deduplicates inherited scalar and list parameter candidates", () => {
  const loader = new RecordingLoader(fixtureClasses());
  const maker = new TypeMaker(loader);

  assert.equal(maker.matchCount(parentName, "pick", 1, false), 2);
  assert.equal(maker.matchCount(childName, "pick", 1, false), 3);
  assert.equal(maker.matchCount(childName, "pair", 2, false), 2);
  assert.ok(
    loader.events.lastIndexOf(`load:${parentName}`) <
      loader.events.lastIndexOf(`load:${childName}`),
  );
});

test("TypeMaker keeps zero-parameter declarations as empty candidate sets", () => {
  const maker = new TypeMaker(new RecordingLoader(fixtureClasses()));
  const state = stateOf(maker);

  assert.equal(maker.matchCount(parentName, "zero", 0, false), 0);
  assert.equal(maker.matchCount(childName, "zero", 0, false), 0);

  const parentDeclared =
    state.internalTypeNameMethodNameParameterCountToDeclaredParameterTypes.get(
      `${parentName}:zero:0`,
    );
  const childDeclared =
    state.internalTypeNameMethodNameParameterCountToDeclaredParameterTypes.get(
      `${childName}:zero:0`,
    );

  assert.ok(parentDeclared !== undefined);
  assert.strictEqual(childDeclared, parentDeclared);
  assert.equal(parentDeclared.size(), 0);
  assert.throws(() => parentDeclared.add(PrimitiveType.TYPE_INT), {
    name: "UnsupportedOperationException",
  });
});

test("TypeMaker does not inherit constructors or interface candidates", () => {
  const maker = new TypeMaker(new RecordingLoader(fixtureClasses()));

  assert.equal(maker.matchCount(childName, "<init>", 1, true), 1);
  assert.equal(maker.matchCount(interfaceOnlyName, "iface", 1, false), 0);
});

test("TypeMaker retains and reuses one mutable merged candidate set", () => {
  const loader = new RecordingLoader(fixtureClasses());
  const maker = new TypeMaker(loader);
  const state = stateOf(maker);

  assert.equal(maker.matchCount(childName, "pick", 1, false), 3);
  const events = [...loader.events];
  const key = `${childName}:pick:1`;
  const candidates =
    state.internalTypeNameMethodNameParameterCountToParameterTypes.get(key);

  assert.ok(candidates !== undefined);
  assert.equal(maker.matchCount(childName, "pick", 1, false), 3);
  assert.strictEqual(
    state.internalTypeNameMethodNameParameterCountToParameterTypes.get(key),
    candidates,
  );
  assert.deepEqual(loader.events, events);

  assert.equal(candidates.add(PrimitiveType.TYPE_FLOAT), true);
  assert.equal(maker.matchCount(childName, "pick", 1, false), 4);
});

test("TypeMaker caches an empty missing-class result after the first lazy lookup", () => {
  const loader = new RecordingLoader(new Map());
  const maker = new TypeMaker(loader);
  const state = stateOf(maker);
  const key = "missing/Owner:pick:1";

  assert.equal(maker.matchCount("missing/Owner", "pick", 1, false), 0);
  const candidates =
    state.internalTypeNameMethodNameParameterCountToParameterTypes.get(key);
  const events = [...loader.events];

  assert.ok(candidates !== undefined);
  assert.equal(maker.matchCount("missing/Owner", "pick", 1, false), 0);
  assert.strictEqual(
    state.internalTypeNameMethodNameParameterCountToParameterTypes.get(key),
    candidates,
  );
  assert.deepEqual(loader.events, events);
});

test("TypeMaker narrows the public parameter count to Java int width", () => {
  const maker = new TypeMaker(new RecordingLoader(fixtureClasses()));

  assert.equal(maker.matchCount(childName, "pick", 0x1_0000_0001, false), 3);
});
