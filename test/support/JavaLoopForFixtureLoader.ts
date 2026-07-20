import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ZipFixtureLoader } from "./ZipFixtureLoader.ts";

interface MethodSpec {
  readonly name: string;
  readonly descriptor: string;
  readonly signature?: string;
  readonly accessFlags?: number;
}

interface InnerClassSpec {
  readonly internalName: string;
  readonly outerInternalName: string;
  readonly innerName: string;
  readonly accessFlags: number;
}

interface ClassSpec {
  readonly internalName: string;
  readonly accessFlags: number;
  readonly superName: string;
  readonly interfaces?: readonly string[];
  readonly signature?: string;
  readonly methods?: readonly MethodSpec[];
  readonly innerClasses?: readonly InnerClassSpec[];
}

const JAVA_UTIL_CLASS_BYTES = new Map<string, Uint8Array>(
  [
    {
      internalName: "java/util/Arrays",
      accessFlags: 0x0021,
      superName: "java/lang/Object",
      methods: [
        {
          name: "asList",
          descriptor: "([Ljava/lang/Object;)Ljava/util/List;",
          signature:
            "<T:Ljava/lang/Object;>([TT;)Ljava/util/List<TT;>;",
          accessFlags: 0x0109,
        },
      ],
    },
    {
      internalName: "java/lang/Iterable",
      accessFlags: 0x0601,
      superName: "java/lang/Object",
      signature: "<T:Ljava/lang/Object;>Ljava/lang/Object;",
      methods: [
        {
          name: "iterator",
          descriptor: "()Ljava/util/Iterator;",
          signature: "()Ljava/util/Iterator<TT;>;",
        },
      ],
    },
    {
      internalName: "java/util/Collection",
      accessFlags: 0x0601,
      superName: "java/lang/Object",
      interfaces: ["java/lang/Iterable"],
      signature:
        "<E:Ljava/lang/Object;>Ljava/lang/Object;Ljava/lang/Iterable<TE;>;",
    },
    {
      internalName: "java/util/List",
      accessFlags: 0x0601,
      superName: "java/lang/Object",
      interfaces: ["java/util/Collection"],
      signature:
        "<E:Ljava/lang/Object;>Ljava/lang/Object;Ljava/util/Collection<TE;>;",
      methods: [
        {
          name: "iterator",
          descriptor: "()Ljava/util/Iterator;",
          signature: "()Ljava/util/Iterator<TE;>;",
        },
      ],
    },
    {
      internalName: "java/util/Set",
      accessFlags: 0x0601,
      superName: "java/lang/Object",
      interfaces: ["java/util/Collection"],
      signature:
        "<E:Ljava/lang/Object;>Ljava/lang/Object;Ljava/util/Collection<TE;>;",
      methods: [
        {
          name: "iterator",
          descriptor: "()Ljava/util/Iterator;",
          signature: "()Ljava/util/Iterator<TE;>;",
        },
      ],
    },
    {
      internalName: "java/util/Iterator",
      accessFlags: 0x0601,
      superName: "java/lang/Object",
      signature: "<E:Ljava/lang/Object;>Ljava/lang/Object;",
      methods: [
        {
          name: "next",
          descriptor: "()Ljava/lang/Object;",
          signature: "()TE;",
        },
      ],
    },
    {
      internalName: "java/util/Map",
      accessFlags: 0x0601,
      superName: "java/lang/Object",
      signature:
        "<K:Ljava/lang/Object;V:Ljava/lang/Object;>Ljava/lang/Object;",
      methods: [
        {
          name: "entrySet",
          descriptor: "()Ljava/util/Set;",
          signature:
            "()Ljava/util/Set<Ljava/util/Map$Entry<TK;TV;>;>;",
        },
      ],
      innerClasses: [
        {
          internalName: "java/util/Map$Entry",
          outerInternalName: "java/util/Map",
          innerName: "Entry",
          accessFlags: 0x0609,
        },
      ],
    },
    {
      internalName: "java/util/Map$Entry",
      accessFlags: 0x0601,
      superName: "java/lang/Object",
      signature:
        "<K:Ljava/lang/Object;V:Ljava/lang/Object;>Ljava/lang/Object;",
      methods: [
        {
          name: "getValue",
          descriptor: "()Ljava/lang/Object;",
          signature: "()TV;",
        },
      ],
      innerClasses: [
        {
          internalName: "java/util/Map$Entry",
          outerInternalName: "java/util/Map",
          innerName: "Entry",
          accessFlags: 0x0609,
        },
      ],
    },
  ].map((spec) => [spec.internalName, createClassBytes(spec)]),
);

export class JavaLoopForFixtureLoader implements Loader {
  private readonly zipLoader: ZipFixtureLoader;

  public constructor(path: string) {
    this.zipLoader = new ZipFixtureLoader(path);
  }

  public canLoad(internalName: string): boolean {
    return (
      JAVA_UTIL_CLASS_BYTES.has(internalName) ||
      this.zipLoader.canLoad(internalName)
    );
  }

  public load(internalName: string): Uint8Array | null {
    return (
      JAVA_UTIL_CLASS_BYTES.get(internalName) ??
      this.zipLoader.load(internalName)
    );
  }
}

function unsignedShort(value: number): number[] {
  return [(value >>> 8) & 0xff, value & 0xff];
}

function integer(value: number): number[] {
  return [
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff,
  ];
}

function createClassBytes(spec: ClassSpec): Uint8Array {
  const entries: number[][] = [];
  const utf8Indexes = new Map<string, number>();
  const classIndexes = new Map<string, number>();

  const utf8Index = (value: string): number => {
    const existing = utf8Indexes.get(value);
    if (existing !== undefined) {
      return existing;
    }
    const bytes = Buffer.from(value, "utf8");
    entries.push([1, ...unsignedShort(bytes.length), ...bytes]);
    const index = entries.length;
    utf8Indexes.set(value, index);
    return index;
  };

  const classIndex = (internalName: string): number => {
    const existing = classIndexes.get(internalName);
    if (existing !== undefined) {
      return existing;
    }
    const nameIndex = utf8Index(internalName);
    entries.push([7, ...unsignedShort(nameIndex)]);
    const index = entries.length;
    classIndexes.set(internalName, index);
    return index;
  };

  const thisClassIndex = classIndex(spec.internalName);
  const superClassIndex = classIndex(spec.superName);
  const interfaceIndexes = (spec.interfaces ?? []).map(classIndex);
  const signatureNameIndex = utf8Index("Signature");

  const methods = (spec.methods ?? []).map((method) => {
    const nameIndex = utf8Index(method.name);
    const descriptorIndex = utf8Index(method.descriptor);
    const signatureIndex =
      method.signature === undefined ? null : utf8Index(method.signature);
    return [
      ...unsignedShort(method.accessFlags ?? 0x0401),
      ...unsignedShort(nameIndex),
      ...unsignedShort(descriptorIndex),
      ...unsignedShort(signatureIndex === null ? 0 : 1),
      ...(signatureIndex === null
        ? []
        : [
            ...unsignedShort(signatureNameIndex),
            ...integer(2),
            ...unsignedShort(signatureIndex),
          ]),
    ];
  });

  const classSignatureIndex =
    spec.signature === undefined ? null : utf8Index(spec.signature);
  const innerClassesNameIndex =
    spec.innerClasses === undefined ? null : utf8Index("InnerClasses");
  const innerClasses = (spec.innerClasses ?? []).map((innerClass) => [
    ...unsignedShort(classIndex(innerClass.internalName)),
    ...unsignedShort(classIndex(innerClass.outerInternalName)),
    ...unsignedShort(utf8Index(innerClass.innerName)),
    ...unsignedShort(innerClass.accessFlags),
  ]);
  const classAttributeCount =
    (classSignatureIndex === null ? 0 : 1) +
    (innerClassesNameIndex === null ? 0 : 1);

  return Uint8Array.from([
    ...integer(0xcafebabe),
    ...unsignedShort(0),
    ...unsignedShort(51),
    ...unsignedShort(entries.length + 1),
    ...entries.flat(),
    ...unsignedShort(spec.accessFlags),
    ...unsignedShort(thisClassIndex),
    ...unsignedShort(superClassIndex),
    ...unsignedShort(interfaceIndexes.length),
    ...interfaceIndexes.flatMap(unsignedShort),
    ...unsignedShort(0),
    ...unsignedShort(methods.length),
    ...methods.flat(),
    ...unsignedShort(classAttributeCount),
    ...(classSignatureIndex === null
      ? []
      : [
          ...unsignedShort(signatureNameIndex),
          ...integer(2),
          ...unsignedShort(classSignatureIndex),
        ]),
    ...(innerClassesNameIndex === null
      ? []
      : [
          ...unsignedShort(innerClassesNameIndex),
          ...integer(2 + innerClasses.length * 8),
          ...unsignedShort(innerClasses.length),
          ...innerClasses.flat(),
        ]),
  ]);
}
