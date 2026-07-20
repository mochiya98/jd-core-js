import type {
  SearchTargetType,
  SearchUsage,
} from "./SearchIndexProtocol.js";

const JAVA_CLASS_MAGIC = 0xcafe_babe;
const ACC_BRIDGE = 0x0040;
const ACC_SYNTHETIC = 0x1000;

export interface ClassFileSearchSymbol {
  readonly symbol: string;
  readonly targetType: SearchTargetType;
  readonly usage: SearchUsage;
}

interface NameAndTypeEntry {
  readonly nameIndex: number;
  readonly descriptorIndex: number;
}

interface MemberReferenceEntry {
  readonly tag: 9 | 10 | 11;
  readonly classIndex: number;
  readonly nameAndTypeIndex: number;
}

interface ConstantPool {
  readonly utf8: readonly (string | undefined)[];
  readonly classNameIndices: readonly (number | undefined)[];
  readonly stringIndices: readonly (number | undefined)[];
  readonly nameAndTypes: readonly (NameAndTypeEntry | undefined)[];
  readonly memberReferences: readonly (MemberReferenceEntry | undefined)[];
  readonly moduleNameIndices: readonly (number | undefined)[];
  readonly methodTypeDescriptorIndices: readonly (number | undefined)[];
}

interface ParsedType {
  readonly displayName: string;
  readonly nextOffset: number;
  readonly referencedTypes: readonly string[];
}

interface ParsedMethodDescriptor {
  readonly parameterTypes: readonly string[];
  readonly returnType: string;
  readonly referencedTypes: readonly string[];
}

class ClassReader {
  private readonly data: Uint8Array;
  private readonly view: DataView;
  private offset = 0;

  public constructor(data: Uint8Array) {
    this.data = data;
    this.view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  }

  public readU1(): number {
    this.ensure(1);
    return this.data[this.offset++]!;
  }

  public readU2(): number {
    this.ensure(2);
    const value = this.view.getUint16(this.offset, false);
    this.offset += 2;
    return value;
  }

  public readU4(): number {
    this.ensure(4);
    const value = this.view.getUint32(this.offset, false);
    this.offset += 4;
    return value;
  }

  public readBytes(length: number): Uint8Array {
    this.ensure(length);
    const bytes = this.data.subarray(this.offset, this.offset + length);
    this.offset += length;
    return bytes;
  }

  public skip(length: number): void {
    this.ensure(length);
    this.offset += length;
  }

  private ensure(length: number): void {
    if (length < 0 || this.offset + length > this.data.length) {
      throw new Error("Unexpected end of class file");
    }
  }
}

function decodeModifiedUtf8(bytes: Uint8Array): string {
  const codeUnits: number[] = [];

  for (let offset = 0; offset < bytes.length;) {
    const first = bytes[offset++]!;
    if ((first & 0x80) === 0) {
      codeUnits.push(first);
      continue;
    }

    if ((first & 0xe0) === 0xc0) {
      if (offset >= bytes.length) {
        throw new Error("Invalid modified UTF-8 sequence");
      }
      const second = bytes[offset++]!;
      if ((second & 0xc0) !== 0x80) {
        throw new Error("Invalid modified UTF-8 continuation byte");
      }
      codeUnits.push(((first & 0x1f) << 6) | (second & 0x3f));
      continue;
    }

    if ((first & 0xf0) === 0xe0) {
      if (offset + 1 >= bytes.length) {
        throw new Error("Invalid modified UTF-8 sequence");
      }
      const second = bytes[offset++]!;
      const third = bytes[offset++]!;
      if ((second & 0xc0) !== 0x80 || (third & 0xc0) !== 0x80) {
        throw new Error("Invalid modified UTF-8 continuation byte");
      }
      codeUnits.push(
        ((first & 0x0f) << 12) |
          ((second & 0x3f) << 6) |
          (third & 0x3f),
      );
      continue;
    }

    throw new Error("Unsupported modified UTF-8 byte sequence");
  }

  let result = "";
  const chunkSize = 8_192;
  for (let offset = 0; offset < codeUnits.length; offset += chunkSize) {
    result += String.fromCharCode(...codeUnits.slice(offset, offset + chunkSize));
  }
  return result;
}

function parseConstantPool(reader: ClassReader): ConstantPool {
  const count = reader.readU2();
  const utf8: (string | undefined)[] = new Array(count);
  const classNameIndices: (number | undefined)[] = new Array(count);
  const stringIndices: (number | undefined)[] = new Array(count);
  const nameAndTypes: (NameAndTypeEntry | undefined)[] = new Array(count);
  const memberReferences: (MemberReferenceEntry | undefined)[] = new Array(count);
  const moduleNameIndices: (number | undefined)[] = new Array(count);
  const methodTypeDescriptorIndices: (number | undefined)[] = new Array(count);

  for (let index = 1; index < count; index++) {
    const tag = reader.readU1();
    switch (tag) {
      case 1: {
        const length = reader.readU2();
        utf8[index] = decodeModifiedUtf8(reader.readBytes(length));
        break;
      }
      case 3:
      case 4:
        reader.skip(4);
        break;
      case 5:
      case 6:
        reader.skip(8);
        index++;
        break;
      case 7:
        classNameIndices[index] = reader.readU2();
        break;
      case 8:
        stringIndices[index] = reader.readU2();
        break;
      case 9:
      case 10:
      case 11:
        memberReferences[index] = {
          tag,
          classIndex: reader.readU2(),
          nameAndTypeIndex: reader.readU2(),
        };
        break;
      case 12:
        nameAndTypes[index] = {
          nameIndex: reader.readU2(),
          descriptorIndex: reader.readU2(),
        };
        break;
      case 15:
        reader.skip(3);
        break;
      case 16:
        methodTypeDescriptorIndices[index] = reader.readU2();
        break;
      case 17:
      case 18:
        reader.skip(4);
        break;
      case 19:
        moduleNameIndices[index] = reader.readU2();
        break;
      case 20:
        reader.skip(2);
        break;
      default:
        throw new Error(`Unsupported class-file constant-pool tag ${tag}`);
    }
  }

  return {
    utf8,
    classNameIndices,
    stringIndices,
    nameAndTypes,
    memberReferences,
    moduleNameIndices,
    methodTypeDescriptorIndices,
  };
}

function getUtf8(pool: ConstantPool, index: number): string {
  const value = pool.utf8[index];
  if (value === undefined) {
    throw new Error(`Invalid CONSTANT_Utf8 index ${index}`);
  }
  return value;
}

function getClassInternalName(pool: ConstantPool, index: number): string {
  const nameIndex = pool.classNameIndices[index];
  if (nameIndex === undefined) {
    throw new Error(`Invalid CONSTANT_Class index ${index}`);
  }
  return getUtf8(pool, nameIndex);
}

function getModuleName(pool: ConstantPool, index: number): string {
  const nameIndex = pool.moduleNameIndices[index];
  if (nameIndex === undefined) {
    throw new Error(`Invalid CONSTANT_Module index ${index}`);
  }
  return getUtf8(pool, nameIndex);
}

function qualifiedTypeName(internalName: string): string {
  return internalName.replaceAll("/", ".").replaceAll("$", ".");
}

function parseDescriptorType(
  descriptor: string,
  initialOffset = 0,
  allowVoid = false,
): ParsedType {
  let offset = initialOffset;
  let dimensions = 0;
  while (descriptor[offset] === "[") {
    dimensions++;
    offset++;
  }

  const marker = descriptor[offset];
  let displayName: string;
  let nextOffset: number;
  let referencedTypes: readonly string[] = [];

  switch (marker) {
    case "B":
      displayName = "byte";
      nextOffset = offset + 1;
      break;
    case "C":
      displayName = "char";
      nextOffset = offset + 1;
      break;
    case "D":
      displayName = "double";
      nextOffset = offset + 1;
      break;
    case "F":
      displayName = "float";
      nextOffset = offset + 1;
      break;
    case "I":
      displayName = "int";
      nextOffset = offset + 1;
      break;
    case "J":
      displayName = "long";
      nextOffset = offset + 1;
      break;
    case "S":
      displayName = "short";
      nextOffset = offset + 1;
      break;
    case "Z":
      displayName = "boolean";
      nextOffset = offset + 1;
      break;
    case "V":
      if (!allowVoid || dimensions !== 0) {
        throw new Error(`Invalid descriptor: ${descriptor}`);
      }
      displayName = "void";
      nextOffset = offset + 1;
      break;
    case "L": {
      const end = descriptor.indexOf(";", offset);
      if (end === -1) {
        throw new Error(`Invalid descriptor: ${descriptor}`);
      }
      displayName = qualifiedTypeName(descriptor.slice(offset + 1, end));
      referencedTypes = [displayName];
      nextOffset = end + 1;
      break;
    }
    default:
      throw new Error(`Invalid descriptor: ${descriptor}`);
  }

  return {
    displayName: `${displayName}${"[]".repeat(dimensions)}`,
    nextOffset,
    referencedTypes,
  };
}

function parseFieldDescriptor(descriptor: string): ParsedType {
  const parsed = parseDescriptorType(descriptor);
  if (parsed.nextOffset !== descriptor.length) {
    throw new Error(`Invalid field descriptor: ${descriptor}`);
  }
  return parsed;
}

function parseMethodDescriptor(descriptor: string): ParsedMethodDescriptor {
  if (descriptor[0] !== "(") {
    throw new Error(`Invalid method descriptor: ${descriptor}`);
  }

  const parameterTypes: string[] = [];
  const referencedTypes: string[] = [];
  let offset = 1;
  while (descriptor[offset] !== ")") {
    if (offset >= descriptor.length) {
      throw new Error(`Invalid method descriptor: ${descriptor}`);
    }
    const parameter = parseDescriptorType(descriptor, offset);
    parameterTypes.push(parameter.displayName);
    referencedTypes.push(...parameter.referencedTypes);
    offset = parameter.nextOffset;
  }

  const returned = parseDescriptorType(descriptor, offset + 1, true);
  if (returned.nextOffset !== descriptor.length) {
    throw new Error(`Invalid method descriptor: ${descriptor}`);
  }
  referencedTypes.push(...returned.referencedTypes);

  return {
    parameterTypes,
    returnType: returned.displayName,
    referencedTypes,
  };
}

function typeFromClassConstant(value: string): string {
  if (!value.startsWith("[")) {
    return qualifiedTypeName(value);
  }
  return parseFieldDescriptor(value).displayName;
}

function addSymbol(
  results: ClassFileSearchSymbol[],
  seen: Set<string>,
  symbol: string,
  targetType: SearchTargetType,
  usage: SearchUsage,
): void {
  const key = `${targetType}\u0000${usage}\u0000${symbol}`;
  if (seen.has(key)) {
    return;
  }
  seen.add(key);
  results.push({ symbol, targetType, usage });
}

function addTypeReference(
  results: ClassFileSearchSymbol[],
  seen: Set<string>,
  typeName: string,
  declaredTypeName: string,
): void {
  if (typeName !== declaredTypeName) {
    addSymbol(results, seen, typeName, "type", "reference");
  }
}

function skipAttributes(reader: ClassReader): void {
  const count = reader.readU2();
  for (let index = 0; index < count; index++) {
    reader.skip(2);
    reader.skip(reader.readU4());
  }
}

function readModuleDeclaration(
  reader: ClassReader,
  pool: ConstantPool,
): string | null {
  let moduleName: string | null = null;
  const count = reader.readU2();

  for (let index = 0; index < count; index++) {
    const attributeName = getUtf8(pool, reader.readU2());
    const data = new ClassReader(reader.readBytes(reader.readU4()));
    if (attributeName === "Module") {
      moduleName = getModuleName(pool, data.readU2());
    }
  }

  return moduleName;
}

function quoteStringConstant(value: string): string {
  return JSON.stringify(value);
}

export function extractClassFileSearchSymbols(
  data: Uint8Array,
): readonly ClassFileSearchSymbol[] {
  const reader = new ClassReader(data);
  if (reader.readU4() !== JAVA_CLASS_MAGIC) {
    throw new Error("Invalid CLASS file magic number");
  }

  reader.skip(4);
  const pool = parseConstantPool(reader);
  const classAccessFlags = reader.readU2();
  const thisClassIndex = reader.readU2();
  reader.skip(2);
  const declaredInternalName = getClassInternalName(pool, thisClassIndex);
  const declaredTypeName = qualifiedTypeName(declaredInternalName);

  const interfaceCount = reader.readU2();
  reader.skip(interfaceCount * 2);

  const results: ClassFileSearchSymbol[] = [];
  const seen = new Set<string>();
  const fieldDescriptors: string[] = [];
  const methodDescriptors: string[] = [];
  const fieldCount = reader.readU2();

  for (let index = 0; index < fieldCount; index++) {
    const accessFlags = reader.readU2();
    const name = getUtf8(pool, reader.readU2());
    const descriptor = getUtf8(pool, reader.readU2());
    fieldDescriptors.push(descriptor);

    if ((accessFlags & ACC_SYNTHETIC) === 0) {
      const parsed = parseFieldDescriptor(descriptor);
      addSymbol(
        results,
        seen,
        `${declaredTypeName}.${name} : ${parsed.displayName}`,
        "field",
        "declaration",
      );
    }
    skipAttributes(reader);
  }

  const methodCount = reader.readU2();
  for (let index = 0; index < methodCount; index++) {
    const accessFlags = reader.readU2();
    const name = getUtf8(pool, reader.readU2());
    const descriptor = getUtf8(pool, reader.readU2());
    methodDescriptors.push(descriptor);

    if (
      name !== "<clinit>" &&
      (accessFlags & (ACC_SYNTHETIC | ACC_BRIDGE)) === 0
    ) {
      const parsed = parseMethodDescriptor(descriptor);
      if (name === "<init>") {
        addSymbol(
          results,
          seen,
          `${declaredTypeName}(${parsed.parameterTypes.join(", ")})`,
          "constructor",
          "declaration",
        );
      } else {
        addSymbol(
          results,
          seen,
          `${declaredTypeName}.${name}(${parsed.parameterTypes.join(", ")}) : ${parsed.returnType}`,
          "method",
          "declaration",
        );
      }
    }
    skipAttributes(reader);
  }

  const declaredModuleName = readModuleDeclaration(reader, pool);
  if (declaredModuleName !== null) {
    addSymbol(
      results,
      seen,
      declaredModuleName,
      "javaModule",
      "declaration",
    );
  } else if ((classAccessFlags & 0x8000) === 0) {
    addSymbol(results, seen, declaredTypeName, "type", "declaration");
  }

  for (const nameIndex of pool.classNameIndices) {
    if (nameIndex === undefined) {
      continue;
    }
    const referenced = typeFromClassConstant(getUtf8(pool, nameIndex));
    addTypeReference(results, seen, referenced, declaredTypeName);
  }

  const addDescriptorTypes = (descriptor: string): void => {
    const referencedTypes = descriptor.startsWith("(")
      ? parseMethodDescriptor(descriptor).referencedTypes
      : parseFieldDescriptor(descriptor).referencedTypes;
    for (const typeName of referencedTypes) {
      addTypeReference(results, seen, typeName, declaredTypeName);
    }
  };

  for (const descriptor of fieldDescriptors) {
    addDescriptorTypes(descriptor);
  }
  for (const descriptor of methodDescriptors) {
    addDescriptorTypes(descriptor);
  }
  for (const entry of pool.nameAndTypes) {
    if (entry !== undefined) {
      addDescriptorTypes(getUtf8(pool, entry.descriptorIndex));
    }
  }
  for (const descriptorIndex of pool.methodTypeDescriptorIndices) {
    if (descriptorIndex !== undefined) {
      addDescriptorTypes(getUtf8(pool, descriptorIndex));
    }
  }

  for (const stringIndex of pool.stringIndices) {
    if (stringIndex !== undefined) {
      addSymbol(
        results,
        seen,
        quoteStringConstant(getUtf8(pool, stringIndex)),
        "stringConstant",
        "declaration",
      );
    }
  }

  for (const reference of pool.memberReferences) {
    if (reference === undefined) {
      continue;
    }

    const owner = typeFromClassConstant(
      getClassInternalName(pool, reference.classIndex),
    );
    const nameAndType = pool.nameAndTypes[reference.nameAndTypeIndex];
    if (nameAndType === undefined) {
      throw new Error(
        `Invalid CONSTANT_NameAndType index ${reference.nameAndTypeIndex}`,
      );
    }
    const name = getUtf8(pool, nameAndType.nameIndex);
    const descriptor = getUtf8(pool, nameAndType.descriptorIndex);

    if (reference.tag === 9) {
      const parsed = parseFieldDescriptor(descriptor);
      addSymbol(
        results,
        seen,
        `${owner}.${name} : ${parsed.displayName}`,
        "field",
        "reference",
      );
    } else {
      const parsed = parseMethodDescriptor(descriptor);
      if (name === "<init>") {
        addSymbol(
          results,
          seen,
          `${owner}(${parsed.parameterTypes.join(", ")})`,
          "constructor",
          "reference",
        );
      } else if (name !== "<clinit>") {
        addSymbol(
          results,
          seen,
          `${owner}.${name}(${parsed.parameterTypes.join(", ")}) : ${parsed.returnType}`,
          "method",
          "reference",
        );
      }
    }
  }

  for (let index = 1; index < pool.moduleNameIndices.length; index++) {
    if (pool.moduleNameIndices[index] === undefined) {
      continue;
    }
    const moduleName = getModuleName(pool, index);
    if (moduleName !== declaredModuleName) {
      addSymbol(
        results,
        seen,
        moduleName,
        "javaModule",
        "reference",
      );
    }
  }

  return results;
}
