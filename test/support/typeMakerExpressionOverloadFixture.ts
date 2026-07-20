import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import {
  AbstractLineNumberTypeExpression,
  type BaseExpression,
} from "../../src/org/jd/core/v1/model/javasyntax/expression/BaseExpression.ts";
import type { ExpressionVisitor } from "../../src/org/jd/core/v1/model/javasyntax/expression/ExpressionVisitor.ts";
import { Expressions } from "../../src/org/jd/core/v1/model/javasyntax/expression/Expressions.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import { Types } from "../../src/org/jd/core/v1/model/javasyntax/type/Types.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

interface MethodSpec {
  readonly name: string;
  readonly descriptor: string;
}

interface CandidateSet extends Iterable<BaseType> {
  add(value: BaseType): boolean;
}

type CandidateState = {
  internalTypeNameMethodNameParameterCountToParameterTypes: Map<
    string,
    CandidateSet
  >;
};

class FixtureLoader implements Loader {
  private readonly classes: ReadonlyMap<string, Uint8Array>;

  public constructor(classes: ReadonlyMap<string, Uint8Array>) {
    this.classes = classes;
  }

  public canLoad(internalName: string): boolean {
    return this.classes.has(internalName);
  }

  public load(internalName: string): Uint8Array | null {
    return this.classes.get(internalName) ?? null;
  }
}

class ProbeExpression extends AbstractLineNumberTypeExpression {
  private readonly label: string | null;
  private readonly events: string[] | null;
  private readonly throwOnType: boolean;

  public constructor(
    type: Type,
    label: string | null = null,
    events: string[] | null = null,
    throwOnType = false,
  ) {
    super(type);
    this.label = label;
    this.events = events;
    this.throwOnType = throwOnType;
  }

  public override getType(): Type {
    if (this.throwOnType) {
      throw new Error("unexpected getType");
    }

    if (this.label !== null && this.events !== null) {
      this.events.push(this.label);
    }

    return super.getType();
  }

  public override accept(_visitor: ExpressionVisitor): void {}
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
  methods: readonly MethodSpec[],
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
  const superClassIndex = classIndex("java/lang/Object");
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
    ...u2(0),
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

const singleName =
  "org/jd/core/v1/oracle/TypeMakerExpressionOverloadMatchingOracle$Single";
const overloadsName =
  "org/jd/core/v1/oracle/TypeMakerExpressionOverloadMatchingOracle$Overloads";

function fixtureClasses(): ReadonlyMap<string, Uint8Array> {
  return new Map([
    [
      singleName,
      classBytes(singleName, [
        { name: "one", descriptor: "(Ljava/lang/String;)V" },
        { name: "zero", descriptor: "()V" },
      ]),
    ],
    [
      overloadsName,
      classBytes(overloadsName, [
        { name: "<init>", descriptor: "(Ljava/lang/Object;)V" },
        { name: "<init>", descriptor: "(Ljava/lang/String;)V" },
        { name: "choose", descriptor: "(Ljava/lang/Object;)V" },
        { name: "choose", descriptor: "(Ljava/lang/String;)V" },
        { name: "numeric", descriptor: "(I)V" },
        { name: "numeric", descriptor: "(J)V" },
        { name: "numeric", descriptor: "(Ljava/lang/Object;)V" },
        {
          name: "pair",
          descriptor: "(Ljava/lang/Object;Ljava/lang/String;)V",
        },
        {
          name: "pair",
          descriptor: "(Ljava/lang/String;Ljava/lang/Object;)V",
        },
        {
          name: "rejectPair",
          descriptor: "(Ljava/lang/Object;Ljava/lang/String;)V",
        },
        {
          name: "rejectPair",
          descriptor: "(Ljava/lang/String;Ljava/lang/Object;)V",
        },
      ]),
    ],
  ]);
}

export interface TypeMakerExpressionOverloadObservation {
  readonly singleShortCircuit: number;
  readonly zeroParameters: number;
  readonly methodStringMatches: number;
  readonly methodStringUnique: boolean;
  readonly methodStringForceCast: boolean;
  readonly methodObjectMatches: number;
  readonly methodObjectUnique: boolean;
  readonly methodObjectForceCast: boolean;
  readonly constructorStringMatches: number;
  readonly constructorStringUnique: boolean;
  readonly constructorStringForceCast: boolean;
  readonly constructorObjectMatches: number;
  readonly constructorObjectUnique: boolean;
  readonly constructorObjectForceCast: boolean;
  readonly primitiveMatches: number;
  readonly mixedKindMatches: number;
  readonly pairMatches: number;
  readonly pairEvents: readonly string[];
  readonly rejectedPairMatches: number;
  readonly rejectedPairEvents: readonly string[];
  readonly wrongArityMatches: number;
  readonly nullParametersError: string;
}

export function observeTypeMakerExpressionOverloadMatching(): TypeMakerExpressionOverloadObservation {
  const maker = new TypeMaker(new FixtureLoader(fixtureClasses()));
  const typeBounds = new Map<string, BaseType>();

  const singleShortCircuit = maker.matchCount(
    typeBounds,
    singleName,
    "one",
    new ProbeExpression(
      ObjectType.TYPE_STRING,
      null,
      null,
      true,
    ),
    false,
  );
  const zeroParameters = maker.matchCount(
    typeBounds,
    singleName,
    "zero",
    new Expressions(),
    false,
  );

  const methodCandidateCount = maker.matchCount(
    overloadsName,
    "choose",
    1,
    false,
  );
  const methodStringMatches = maker.matchCount(
    typeBounds,
    overloadsName,
    "choose",
    new ProbeExpression(ObjectType.TYPE_STRING),
    false,
  );
  const methodObjectMatches = maker.matchCount(
    typeBounds,
    overloadsName,
    "choose",
    new ProbeExpression(ObjectType.TYPE_OBJECT),
    false,
  );

  const constructorCandidateCount = maker.matchCount(
    overloadsName,
    "<init>",
    1,
    true,
  );
  const constructorStringMatches = maker.matchCount(
    typeBounds,
    overloadsName,
    "<init>",
    new ProbeExpression(ObjectType.TYPE_STRING),
    true,
  );
  const constructorObjectMatches = maker.matchCount(
    typeBounds,
    overloadsName,
    "<init>",
    new ProbeExpression(ObjectType.TYPE_OBJECT),
    true,
  );

  const primitiveMatches = maker.matchCount(
    typeBounds,
    overloadsName,
    "numeric",
    new ProbeExpression(PrimitiveType.TYPE_INT),
    false,
  );
  const mixedKindMatches = maker.matchCount(
    typeBounds,
    overloadsName,
    "numeric",
    new ProbeExpression(ObjectType.TYPE_STRING),
    false,
  );

  const pairEvents: string[] = [];
  const pairParameters = new Expressions(
    new ProbeExpression(ObjectType.TYPE_STRING, "first", pairEvents),
    new ProbeExpression(ObjectType.TYPE_STRING, "second", pairEvents),
  );
  const pairMatches = maker.matchCount(
    typeBounds,
    overloadsName,
    "pair",
    pairParameters,
    false,
  );

  const rejectedPairEvents: string[] = [];
  const rejectedPairParameters = new Expressions(
    new ProbeExpression(PrimitiveType.TYPE_INT, "first", rejectedPairEvents),
    new ProbeExpression(ObjectType.TYPE_STRING, "second", rejectedPairEvents),
  );
  const rejectedPairMatches = maker.matchCount(
    typeBounds,
    overloadsName,
    "rejectPair",
    rejectedPairParameters,
    false,
  );

  const state = maker as unknown as CandidateState;
  const chooseCandidates =
    state.internalTypeNameMethodNameParameterCountToParameterTypes.get(
      `${overloadsName}:choose:1`,
    );
  if (chooseCandidates === undefined) {
    throw new Error("missing choose candidate set");
  }
  const wrongArity = new Types();
  wrongArity.add(PrimitiveType.TYPE_INT);
  wrongArity.add(PrimitiveType.TYPE_INT);
  chooseCandidates.add(wrongArity);
  const wrongArityMatches = maker.matchCount(
    typeBounds,
    overloadsName,
    "choose",
    new ProbeExpression(ObjectType.TYPE_STRING),
    false,
  );

  let nullParametersError = "none";
  try {
    maker.matchCount(
      typeBounds,
      overloadsName,
      "choose",
      null as unknown as BaseExpression,
      false,
    );
  } catch (error) {
    nullParametersError = (error as Error).name;
  }

  const methodStringUnique = methodCandidateCount <= 1;
  const methodObjectUnique = methodCandidateCount <= 1;
  const constructorStringUnique = constructorCandidateCount <= 1;
  const constructorObjectUnique = constructorCandidateCount <= 1;

  return {
    singleShortCircuit,
    zeroParameters,
    methodStringMatches,
    methodStringUnique,
    methodStringForceCast:
      !methodStringUnique && methodStringMatches > 1,
    methodObjectMatches,
    methodObjectUnique,
    methodObjectForceCast:
      !methodObjectUnique && methodObjectMatches > 1,
    constructorStringMatches,
    constructorStringUnique,
    constructorStringForceCast:
      !constructorStringUnique && constructorStringMatches > 1,
    constructorObjectMatches,
    constructorObjectUnique,
    constructorObjectForceCast:
      !constructorObjectUnique && constructorObjectMatches > 1,
    primitiveMatches,
    mixedKindMatches,
    pairMatches,
    pairEvents,
    rejectedPairMatches,
    rejectedPairEvents,
    wrongArityMatches,
    nullParametersError,
  };
}

export function serializeTypeMakerExpressionOverloadObservation(
  observation: TypeMakerExpressionOverloadObservation,
): string {
  return [
    `single.shortCircuit=${String(observation.singleShortCircuit)}`,
    `zero.parameters=${String(observation.zeroParameters)}`,
    `method.string.matches=${String(observation.methodStringMatches)}`,
    `method.string.unique=${String(observation.methodStringUnique)}`,
    `method.string.forceCast=${String(observation.methodStringForceCast)}`,
    `method.object.matches=${String(observation.methodObjectMatches)}`,
    `method.object.unique=${String(observation.methodObjectUnique)}`,
    `method.object.forceCast=${String(observation.methodObjectForceCast)}`,
    `constructor.string.matches=${String(observation.constructorStringMatches)}`,
    `constructor.string.unique=${String(observation.constructorStringUnique)}`,
    `constructor.string.forceCast=${String(observation.constructorStringForceCast)}`,
    `constructor.object.matches=${String(observation.constructorObjectMatches)}`,
    `constructor.object.unique=${String(observation.constructorObjectUnique)}`,
    `constructor.object.forceCast=${String(observation.constructorObjectForceCast)}`,
    `primitive.matches=${String(observation.primitiveMatches)}`,
    `mixed.matches=${String(observation.mixedKindMatches)}`,
    `pair.matches=${String(observation.pairMatches)}`,
    `pair.events=${observation.pairEvents.join(",")}`,
    `pair.rejected.matches=${String(observation.rejectedPairMatches)}`,
    `pair.rejected.events=${observation.rejectedPairEvents.join(",")}`,
    `wrongArity.matches=${String(observation.wrongArityMatches)}`,
    `null.parameters=${observation.nullParametersError}`,
    "",
  ].join("\n");
}
