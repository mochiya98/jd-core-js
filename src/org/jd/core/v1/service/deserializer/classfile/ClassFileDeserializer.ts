import type { Loader } from "../../../api/loader/Loader.ts";
import { ClassFile } from "../../../model/classfile/ClassFile.ts";
import { Constants } from "../../../model/classfile/Constants.ts";
import { ConstantPool } from "../../../model/classfile/ConstantPool.ts";
import { Field } from "../../../model/classfile/Field.ts";
import { Method } from "../../../model/classfile/Method.ts";
import { Annotation } from "../../../model/classfile/attribute/Annotation.ts";
import { Annotations } from "../../../model/classfile/attribute/Annotations.ts";
import type { Attribute } from "../../../model/classfile/attribute/Attribute.ts";
import { AttributeAnnotationDefault } from "../../../model/classfile/attribute/AttributeAnnotationDefault.ts";
import { AttributeBootstrapMethods } from "../../../model/classfile/attribute/AttributeBootstrapMethods.ts";
import { AttributeCode } from "../../../model/classfile/attribute/AttributeCode.ts";
import { AttributeConstantValue } from "../../../model/classfile/attribute/AttributeConstantValue.ts";
import { AttributeDeprecated } from "../../../model/classfile/attribute/AttributeDeprecated.ts";
import { AttributeExceptions } from "../../../model/classfile/attribute/AttributeExceptions.ts";
import { AttributeInnerClasses } from "../../../model/classfile/attribute/AttributeInnerClasses.ts";
import { AttributeLineNumberTable } from "../../../model/classfile/attribute/AttributeLineNumberTable.ts";
import { AttributeLocalVariableTable } from "../../../model/classfile/attribute/AttributeLocalVariableTable.ts";
import { AttributeLocalVariableTypeTable } from "../../../model/classfile/attribute/AttributeLocalVariableTypeTable.ts";
import { AttributeMethodParameters } from "../../../model/classfile/attribute/AttributeMethodParameters.ts";
import { AttributeModule } from "../../../model/classfile/attribute/AttributeModule.ts";
import { AttributeModuleMainClass } from "../../../model/classfile/attribute/AttributeModuleMainClass.ts";
import { AttributeModulePackages } from "../../../model/classfile/attribute/AttributeModulePackages.ts";
import { AttributeParameterAnnotations } from "../../../model/classfile/attribute/AttributeParameterAnnotations.ts";
import { AttributeSignature } from "../../../model/classfile/attribute/AttributeSignature.ts";
import { AttributeSourceFile } from "../../../model/classfile/attribute/AttributeSourceFile.ts";
import { AttributeSynthetic } from "../../../model/classfile/attribute/AttributeSynthetic.ts";
import { BootstrapMethod } from "../../../model/classfile/attribute/BootstrapMethod.ts";
import { CodeException } from "../../../model/classfile/attribute/CodeException.ts";
import type { ElementValue } from "../../../model/classfile/attribute/ElementValue.ts";
import { ElementValueAnnotationValue } from "../../../model/classfile/attribute/ElementValueAnnotationValue.ts";
import { ElementValueArrayValue } from "../../../model/classfile/attribute/ElementValueArrayValue.ts";
import { ElementValueClassInfo } from "../../../model/classfile/attribute/ElementValueClassInfo.ts";
import { ElementValueEnumConstValue } from "../../../model/classfile/attribute/ElementValueEnumConstValue.ts";
import { ElementValuePair } from "../../../model/classfile/attribute/ElementValuePair.ts";
import { ElementValuePrimitiveType } from "../../../model/classfile/attribute/ElementValuePrimitiveType.ts";
import { InnerClass } from "../../../model/classfile/attribute/InnerClass.ts";
import { LineNumber } from "../../../model/classfile/attribute/LineNumber.ts";
import { LocalVariable } from "../../../model/classfile/attribute/LocalVariable.ts";
import { LocalVariableType } from "../../../model/classfile/attribute/LocalVariableType.ts";
import { MethodParameter } from "../../../model/classfile/attribute/MethodParameter.ts";
import { ModuleInfo } from "../../../model/classfile/attribute/ModuleInfo.ts";
import { PackageInfo } from "../../../model/classfile/attribute/PackageInfo.ts";
import { ServiceInfo } from "../../../model/classfile/attribute/ServiceInfo.ts";
import { UnknownAttribute } from "../../../model/classfile/attribute/UnknownAttribute.ts";
import { Constant } from "../../../model/classfile/constant/Constant.ts";
import { ConstantClass } from "../../../model/classfile/constant/ConstantClass.ts";
import { ConstantDouble } from "../../../model/classfile/constant/ConstantDouble.ts";
import { ConstantFloat } from "../../../model/classfile/constant/ConstantFloat.ts";
import { ConstantInteger } from "../../../model/classfile/constant/ConstantInteger.ts";
import { ConstantLong } from "../../../model/classfile/constant/ConstantLong.ts";
import { ConstantMemberRef } from "../../../model/classfile/constant/ConstantMemberRef.ts";
import { ConstantMethodHandle } from "../../../model/classfile/constant/ConstantMethodHandle.ts";
import { ConstantMethodType } from "../../../model/classfile/constant/ConstantMethodType.ts";
import { ConstantNameAndType } from "../../../model/classfile/constant/ConstantNameAndType.ts";
import { ConstantString } from "../../../model/classfile/constant/ConstantString.ts";
import { ConstantUtf8 } from "../../../model/classfile/constant/ConstantUtf8.ts";
import { ConstantValue } from "../../../model/classfile/constant/ConstantValue.ts";
import { ClassFileFormatException } from "./ClassFileFormatException.ts";
import { DefaultList } from "../../../util/DefaultList.ts";
import { ClassFileReader } from "./ClassFileReader.ts";

const constantPackage = "org.jd.core.v1.model.classfile.constant";
const javaDecimalDigit = /^\p{Decimal_Number}$/u;

function javaError(name: string, message: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function classCastException(constant: Constant, targetName: string): Error {
  const sourceClassName = `${constantPackage}.${constant.constructor.name}`;
  const targetClassName = `${constantPackage}.${targetName}`;

  return javaError(
    "ClassCastException",
    `class ${sourceClassName} cannot be cast to class ${targetClassName} (${sourceClassName} and ${targetClassName} are in unnamed module of loader 'app')`,
  );
}

/** Incremental port of org.jd.core.v1.service.deserializer.classfile.ClassFileDeserializer. */
export class ClassFileDeserializer {
  protected static readonly EMPTY_INT_ARRAY: number[] = [];

  public loadClassFile(loader: Loader, internalTypeName: string): ClassFile {
    const classFile = this.innerLoadClassFile(loader, internalTypeName);

    if (classFile === null) {
      throw javaError(
        "IllegalArgumentException",
        `Class '${internalTypeName}' could not be loaded`,
      );
    }

    return classFile;
  }

  protected innerLoadClassFile(
    loader: Loader,
    internalTypeName: string,
  ): ClassFile | null {
    if (!loader.canLoad(internalTypeName)) {
      return null;
    }

    const data = loader.load(internalTypeName);

    if (data === null) {
      return null;
    }

    const classFile = this.loadClassFileFromReader(new ClassFileReader(data));
    const innerClassesAttribute =
      classFile.getAttribute<AttributeInnerClasses>("InnerClasses");

    if (innerClassesAttribute !== null) {
      const innerClassFiles = new DefaultList<ClassFile | null>();
      const innerTypePrefix = `${internalTypeName}$`;
      const innerClasses = innerClassesAttribute.getInnerClasses();

      if (innerClasses === null) {
        throw javaError(
          "NullPointerException",
          'Cannot read the array length because "<local9>" is null',
        );
      }

      for (const innerClass of innerClasses) {
        const innerTypeName = innerClass!.getInnerTypeName()!;

        if (internalTypeName !== innerTypeName) {
          if (
            internalTypeName === innerClass!.getOuterTypeName() ||
            innerTypeName.startsWith(innerTypePrefix)
          ) {
            let innerClassFile = this.innerLoadClassFile(
              loader,
              innerTypeName,
            );
            let flags = innerClass!.getInnerAccessFlags();
            const length = innerTypeName.startsWith(innerTypePrefix)
              ? internalTypeName.length + 1
              : innerTypeName.indexOf("$") + 1;

            if (javaDecimalDigit.test(innerTypeName.charAt(length))) {
              flags |= Constants.ACC_SYNTHETIC;
            }

            if (innerClassFile === null) {
              innerClassFile = new ClassFile(
                classFile.getMajorVersion(),
                classFile.getMinorVersion(),
                0,
                innerTypeName,
                "java/lang/Object",
                null,
                null,
                null,
                null,
              );
            }

            innerClassFile.setOuterClassFile(classFile);
            innerClassFile.setAccessFlags(flags);
            innerClassFiles.add(innerClassFile);
          }
        }
      }

      if (!innerClassFiles.isEmpty()) {
        classFile.setInnerClassFiles(innerClassFiles);
      }
    }

    return classFile;
  }

  protected loadClassFileFromReader(reader: ClassFileReader): ClassFile {
    const magic = reader.readInt();

    if (magic !== ClassFileReader.JAVA_MAGIC_NUMBER) {
      throw new ClassFileFormatException("Invalid CLASS file");
    }

    const minorVersion = reader.readUnsignedShort();
    const majorVersion = reader.readUnsignedShort();
    const constants = new ConstantPool(this.loadConstants(reader)!);
    const accessFlags = reader.readUnsignedShort();
    const thisClassIndex = reader.readUnsignedShort();
    const superClassIndex = reader.readUnsignedShort();
    const internalTypeName = constants.getConstantTypeName(thisClassIndex);
    const superTypeName =
      superClassIndex === 0
        ? null
        : constants.getConstantTypeName(superClassIndex);
    const interfaceTypeNames = this.loadInterfaces(reader, constants);
    const fields = this.loadFields(reader, constants);
    const methods = this.loadMethods(reader, constants);
    const attributes = this.loadAttributes(reader, constants);

    return new ClassFile(
      majorVersion,
      minorVersion,
      accessFlags,
      internalTypeName,
      superTypeName,
      interfaceTypeNames,
      fields,
      methods,
      attributes,
    );
  }

  protected loadConstants(reader: ClassFileReader): (Constant | null)[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const constants = new Array<Constant | null>(count).fill(null);

    for (let index = 1; index < count; index++) {
      const tag = reader.readByte();

      switch (tag) {
        case 1:
          constants[index] = new ConstantUtf8(reader.readUTF8());
          break;
        case 3:
          constants[index] = new ConstantInteger(reader.readInt());
          break;
        case 4:
          constants[index] = new ConstantFloat(reader.readFloat());
          break;
        case 5:
          constants[index++] = new ConstantLong(reader.readLong());
          break;
        case 6:
          constants[index++] = new ConstantDouble(reader.readDouble());
          break;
        case 7:
        case 19:
        case 20:
          constants[index] = new ConstantClass(reader.readUnsignedShort());
          break;
        case 8:
          constants[index] = new ConstantString(reader.readUnsignedShort());
          break;
        case 9:
        case 10:
        case 11:
        case 17:
        case 18:
          constants[index] = new ConstantMemberRef(
            reader.readUnsignedShort(),
            reader.readUnsignedShort(),
          );
          break;
        case 12:
          constants[index] = new ConstantNameAndType(
            reader.readUnsignedShort(),
            reader.readUnsignedShort(),
          );
          break;
        case 15:
          constants[index] = new ConstantMethodHandle(
            reader.readByte(),
            reader.readUnsignedShort(),
          );
          break;
        case 16:
          constants[index] = new ConstantMethodType(reader.readUnsignedShort());
          break;
        default:
          throw new ClassFileFormatException("Invalid constant pool entry");
      }
    }

    return constants;
  }

  protected loadInterfaces(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): (string | null)[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const interfaceTypeNames = new Array<string | null>(count);

    for (let index = 0; index < count; index++) {
      const constantIndex = reader.readUnsignedShort();
      interfaceTypeNames[index] =
        constants.getConstantTypeName(constantIndex);
    }

    return interfaceTypeNames;
  }

  protected loadFields(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): Array<Field | null> | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const fields = new Array<Field | null>(count);

    for (let index = 0; index < count; index++) {
      const accessFlags = reader.readUnsignedShort();
      const nameIndex = reader.readUnsignedShort();
      const descriptorIndex = reader.readUnsignedShort();
      const attributes = this.loadAttributes(reader, constants);
      const name = constants.getConstantUtf8(nameIndex);
      const descriptor = constants.getConstantUtf8(descriptorIndex);

      fields[index] = new Field(accessFlags, name, descriptor, attributes);
    }

    return fields;
  }

  protected loadMethods(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): Array<Method | null> | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const methods = new Array<Method | null>(count);

    for (let index = 0; index < count; index++) {
      const accessFlags = reader.readUnsignedShort();
      const nameIndex = reader.readUnsignedShort();
      const descriptorIndex = reader.readUnsignedShort();
      const attributes = this.loadAttributes(reader, constants);
      const name = constants.getConstantUtf8(nameIndex);
      const descriptor = constants.getConstantUtf8(descriptorIndex);

      methods[index] = new Method(
        accessFlags,
        name,
        descriptor,
        attributes,
        constants,
      );
    }

    return methods;
  }

  protected loadAttributes(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): Map<string | null, Attribute | null> | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const attributes = new Map<string | null, Attribute | null>();

    for (let index = 0; index < count; index++) {
      const attributeNameIndex = reader.readUnsignedShort();
      const attributeLength = reader.readInt();
      const constant = constants.getConstant(attributeNameIndex);

      if (constant === null) {
        throw javaError(
          "NullPointerException",
          'Cannot invoke "org.jd.core.v1.model.classfile.constant.Constant.getTag()" because "<local8>" is null',
        );
      }

      if (constant.getTag() !== Constant.CONSTANT_Utf8) {
        throw new ClassFileFormatException("Invalid attributes");
      }

      if (!(constant instanceof ConstantUtf8)) {
        throw classCastException(constant, "ConstantUtf8");
      }

      const name = constant.getValue();

      if (name === null) {
        throw javaError(
          "NullPointerException",
          'Cannot invoke "String.hashCode()" because "<local10>" is null',
        );
      }

      switch (name) {
        case "AnnotationDefault":
          attributes.set(
            name,
            new AttributeAnnotationDefault(
              this.loadElementValue(reader, constants),
            ),
          );
          break;
        case "BootstrapMethods":
          attributes.set(
            name,
            new AttributeBootstrapMethods(this.loadBootstrapMethods(reader)),
          );
          break;
        case "Code":
          attributes.set(
            name,
            new AttributeCode(
              reader.readUnsignedShort(),
              reader.readUnsignedShort(),
              this.loadCode(reader),
              this.loadCodeExceptions(reader),
              this.loadAttributes(reader, constants),
            ),
          );
          break;
        case "ConstantValue":
          if (attributeLength !== 2) {
            throw new ClassFileFormatException("Invalid attribute length");
          }
          attributes.set(
            name,
            new AttributeConstantValue(
              this.loadConstantValue(reader, constants),
            ),
          );
          break;
        case "Deprecated":
          if (attributeLength !== 0) {
            throw new ClassFileFormatException("Invalid attribute length");
          }
          attributes.set(name, new AttributeDeprecated());
          break;
        case "Exceptions":
          attributes.set(
            name,
            new AttributeExceptions(
              this.loadExceptionTypeNames(reader, constants),
            ),
          );
          break;
        case "InnerClasses":
          attributes.set(
            name,
            new AttributeInnerClasses(this.loadInnerClasses(reader, constants)),
          );
          break;
        case "LocalVariableTable": {
          const localVariables = this.loadLocalVariables(reader, constants);

          if (localVariables !== null) {
            attributes.set(
              name,
              new AttributeLocalVariableTable(localVariables),
            );
          }
          break;
        }
        case "LocalVariableTypeTable":
          attributes.set(
            name,
            new AttributeLocalVariableTypeTable(
              this.loadLocalVariableTypes(reader, constants),
            ),
          );
          break;
        case "LineNumberTable":
          attributes.set(
            name,
            new AttributeLineNumberTable(this.loadLineNumbers(reader)),
          );
          break;
        case "MethodParameters":
          attributes.set(
            name,
            new AttributeMethodParameters(
              this.loadParameters(reader, constants),
            ),
          );
          break;
        case "Module":
          attributes.set(
            name,
            new AttributeModule(
              constants.getConstantTypeName(reader.readUnsignedShort()),
              reader.readUnsignedShort(),
              constants.getConstantUtf8(reader.readUnsignedShort()),
              this.loadModuleInfos(reader, constants),
              this.loadPackageInfos(reader, constants),
              this.loadPackageInfos(reader, constants),
              this.loadConstantClassNames(reader, constants),
              this.loadServiceInfos(reader, constants),
            ),
          );
          break;
        case "ModulePackages":
          attributes.set(
            name,
            new AttributeModulePackages(
              this.loadConstantClassNames(reader, constants),
            ),
          );
          break;
        case "ModuleMainClass": {
          const mainClass = constants.getConstant(
            reader.readUnsignedShort(),
          );

          if (mainClass !== null && !(mainClass instanceof ConstantClass)) {
            throw classCastException(mainClass, "ConstantClass");
          }

          attributes.set(name, new AttributeModuleMainClass(mainClass));
          break;
        }
        case "RuntimeInvisibleAnnotations":
        case "RuntimeVisibleAnnotations": {
          const annotations = this.loadAnnotations(reader, constants);

          if (annotations !== null) {
            attributes.set(name, new Annotations(annotations));
          }
          break;
        }
        case "RuntimeInvisibleParameterAnnotations":
        case "RuntimeVisibleParameterAnnotations":
          attributes.set(
            name,
            new AttributeParameterAnnotations(
              this.loadParameterAnnotations(reader, constants),
            ),
          );
          break;
        case "Signature":
          if (attributeLength !== 2) {
            throw new ClassFileFormatException("Invalid attribute length");
          }
          attributes.set(
            name,
            new AttributeSignature(
              constants.getConstantUtf8(reader.readUnsignedShort()),
            ),
          );
          break;
        case "SourceFile":
          if (attributeLength !== 2) {
            throw new ClassFileFormatException("Invalid attribute length");
          }
          attributes.set(
            name,
            new AttributeSourceFile(
              constants.getConstantUtf8(reader.readUnsignedShort()),
            ),
          );
          break;
        case "Synthetic":
          if (attributeLength !== 0) {
            throw new ClassFileFormatException("Invalid attribute length");
          }
          attributes.set(name, new AttributeSynthetic());
          break;
        default:
          attributes.set(name, new UnknownAttribute());
          reader.skip(attributeLength);
      }
    }

    return attributes;
  }

  protected loadElementValue(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): ElementValue {
    const type = reader.readByte();

    switch (type) {
      case 66:
      case 68:
      case 70:
      case 73:
      case 74:
      case 83:
      case 90:
      case 67:
      case 115: {
        const constValueIndex = reader.readUnsignedShort();
        const constant = constants.getConstant(constValueIndex);

        if (constant !== null && !(constant instanceof ConstantValue)) {
          throw classCastException(constant, "ConstantValue");
        }

        return new ElementValuePrimitiveType(type, constant);
      }
      case 101: {
        const descriptorIndex = reader.readUnsignedShort();
        const descriptor = constants.getConstantUtf8(descriptorIndex);
        const constNameIndex = reader.readUnsignedShort();
        const constName = constants.getConstantUtf8(constNameIndex);
        return new ElementValueEnumConstValue(descriptor, constName);
      }
      case 99: {
        const classInfoIndex = reader.readUnsignedShort();
        const classInfo = constants.getConstantUtf8(classInfoIndex);
        return new ElementValueClassInfo(classInfo);
      }
      case 64: {
        const typeIndex = reader.readUnsignedShort();
        const descriptor = constants.getConstantUtf8(typeIndex);
        return new ElementValueAnnotationValue(
          new Annotation(
            descriptor,
            this.loadElementValuePairs(reader, constants),
          ),
        );
      }
      case 91:
        return new ElementValueArrayValue(
          this.loadElementValues(reader, constants),
        );
      default:
        throw new ClassFileFormatException(
          `Invalid element value type: ${type}`,
        );
    }
  }

  protected loadElementValuePairs(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): ElementValuePair[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const pairs = new Array<ElementValuePair>(count);

    for (let index = 0; index < count; index++) {
      const elementNameIndex = reader.readUnsignedShort();
      const elementName = constants.getConstantUtf8(elementNameIndex);
      pairs[index] = new ElementValuePair(
        elementName,
        this.loadElementValue(reader, constants),
      );
    }

    return pairs;
  }

  protected loadElementValues(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): ElementValue[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const values = new Array<ElementValue>(count);

    for (let index = 0; index < count; index++) {
      values[index] = this.loadElementValue(reader, constants);
    }

    return values;
  }

  protected loadBootstrapMethods(
    reader: ClassFileReader,
  ): BootstrapMethod[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const values = new Array<BootstrapMethod>(count);

    for (let index = 0; index < count; index++) {
      const bootstrapMethodRef = reader.readUnsignedShort();
      const numBootstrapArguments = reader.readUnsignedShort();
      let bootstrapArguments: number[];

      if (numBootstrapArguments === 0) {
        bootstrapArguments = ClassFileDeserializer.EMPTY_INT_ARRAY;
      } else {
        bootstrapArguments = new Array<number>(numBootstrapArguments);

        for (
          let argumentIndex = 0;
          argumentIndex < numBootstrapArguments;
          argumentIndex++
        ) {
          bootstrapArguments[argumentIndex] = reader.readUnsignedShort();
        }
      }

      values[index] = new BootstrapMethod(
        bootstrapMethodRef,
        bootstrapArguments,
      );
    }

    return values;
  }

  protected loadCode(reader: ClassFileReader): Uint8Array | null {
    const codeLength = reader.readInt();

    if (codeLength === 0) {
      return null;
    }
    if (codeLength < 0) {
      throw javaError("NegativeArraySizeException", String(codeLength));
    }

    const code = new Uint8Array(codeLength);
    reader.readFully(code);
    return code;
  }

  protected loadCodeExceptions(
    reader: ClassFileReader,
  ): CodeException[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const codeExceptions = new Array<CodeException>(count);

    for (let index = 0; index < count; index++) {
      codeExceptions[index] = new CodeException(
        index,
        reader.readUnsignedShort(),
        reader.readUnsignedShort(),
        reader.readUnsignedShort(),
        reader.readUnsignedShort(),
      );
    }

    return codeExceptions;
  }

  protected loadConstantValue(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): ConstantValue | null {
    const constantValueIndex = reader.readUnsignedShort();
    return constants.getConstantValue(constantValueIndex);
  }

  protected loadExceptionTypeNames(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): (string | null)[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const exceptionTypeNames = new Array<string | null>(count);

    for (let index = 0; index < count; index++) {
      const exceptionClassIndex = reader.readUnsignedShort();
      exceptionTypeNames[index] =
        constants.getConstantTypeName(exceptionClassIndex);
    }

    return exceptionTypeNames;
  }

  protected loadInnerClasses(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): InnerClass[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const innerClasses = new Array<InnerClass>(count);

    for (let index = 0; index < count; index++) {
      const innerTypeIndex = reader.readUnsignedShort();
      const outerTypeIndex = reader.readUnsignedShort();
      const innerNameIndex = reader.readUnsignedShort();
      const innerAccessFlags = reader.readUnsignedShort();
      const innerTypeName = constants.getConstantTypeName(innerTypeIndex);
      const outerTypeName =
        outerTypeIndex === 0
          ? null
          : constants.getConstantTypeName(outerTypeIndex);
      const innerName =
        innerNameIndex === 0
          ? null
          : constants.getConstantUtf8(innerNameIndex);

      innerClasses[index] = new InnerClass(
        innerTypeName,
        outerTypeName,
        innerName,
        innerAccessFlags,
      );
    }

    return innerClasses;
  }

  protected loadLocalVariables(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): LocalVariable[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const localVariables = new Array<LocalVariable>(count);

    for (let index = 0; index < count; index++) {
      const startPc = reader.readUnsignedShort();
      const length = reader.readUnsignedShort();
      const nameIndex = reader.readUnsignedShort();
      const descriptorIndex = reader.readUnsignedShort();
      const variableIndex = reader.readUnsignedShort();
      const name = constants.getConstantUtf8(nameIndex);
      const descriptor = constants.getConstantUtf8(descriptorIndex);

      localVariables[index] = new LocalVariable(
        startPc,
        length,
        name,
        descriptor,
        variableIndex,
      );
    }

    return localVariables;
  }

  protected loadLocalVariableTypes(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): LocalVariableType[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const localVariableTypes = new Array<LocalVariableType>(count);

    for (let index = 0; index < count; index++) {
      const startPc = reader.readUnsignedShort();
      const length = reader.readUnsignedShort();
      const nameIndex = reader.readUnsignedShort();
      const signatureIndex = reader.readUnsignedShort();
      const variableIndex = reader.readUnsignedShort();
      const name = constants.getConstantUtf8(nameIndex);
      const signature = constants.getConstantUtf8(signatureIndex);

      localVariableTypes[index] = new LocalVariableType(
        startPc,
        length,
        name,
        signature,
        variableIndex,
      );
    }

    return localVariableTypes;
  }

  protected loadLineNumbers(reader: ClassFileReader): LineNumber[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const lineNumbers = new Array<LineNumber>(count);

    for (let index = 0; index < count; index++) {
      lineNumbers[index] = new LineNumber(
        reader.readUnsignedShort(),
        reader.readUnsignedShort(),
      );
    }

    return lineNumbers;
  }

  protected loadParameters(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): MethodParameter[] | null {
    const count = reader.readUnsignedByte();

    if (count === 0) {
      return null;
    }

    const parameters = new Array<MethodParameter>(count);

    for (let index = 0; index < count; index++) {
      const nameIndex = reader.readUnsignedShort();
      const name = constants.getConstantUtf8(nameIndex);

      parameters[index] = new MethodParameter(
        name,
        reader.readUnsignedShort(),
      );
    }

    return parameters;
  }

  protected loadModuleInfos(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): ModuleInfo[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const moduleInfos = new Array<ModuleInfo>(count);

    for (let index = 0; index < count; index++) {
      const moduleInfoIndex = reader.readUnsignedShort();
      const moduleFlag = reader.readUnsignedShort();
      const moduleVersionIndex = reader.readUnsignedShort();
      const moduleInfoName = constants.getConstantTypeName(moduleInfoIndex);
      const moduleVersion =
        moduleVersionIndex === 0
          ? null
          : constants.getConstantUtf8(moduleVersionIndex);

      moduleInfos[index] = new ModuleInfo(
        moduleInfoName,
        moduleFlag,
        moduleVersion,
      );
    }

    return moduleInfos;
  }

  protected loadPackageInfos(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): PackageInfo[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const packageInfos = new Array<PackageInfo>(count);

    for (let index = 0; index < count; index++) {
      const packageInfoIndex = reader.readUnsignedShort();
      const packageFlag = reader.readUnsignedShort();
      const packageInfoName = constants.getConstantTypeName(packageInfoIndex);

      packageInfos[index] = new PackageInfo(
        packageInfoName,
        packageFlag,
        this.loadConstantClassNames(reader, constants),
      );
    }

    return packageInfos;
  }

  protected loadConstantClassNames(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): (string | null)[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const names = new Array<string | null>(count);

    for (let index = 0; index < count; index++) {
      names[index] = constants.getConstantTypeName(reader.readUnsignedShort());
    }

    return names;
  }

  protected loadServiceInfos(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): ServiceInfo[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const services = new Array<ServiceInfo>(count);

    for (let index = 0; index < count; index++) {
      services[index] = new ServiceInfo(
        constants.getConstantTypeName(reader.readUnsignedShort()),
        this.loadConstantClassNames(reader, constants),
      );
    }

    return services;
  }

  protected loadAnnotations(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): Annotation[] | null {
    const count = reader.readUnsignedShort();

    if (count === 0) {
      return null;
    }

    const annotations = new Array<Annotation>(count);

    for (let index = 0; index < count; index++) {
      const descriptorIndex = reader.readUnsignedShort();
      const descriptor = constants.getConstantUtf8(descriptorIndex);
      annotations[index] = new Annotation(
        descriptor,
        this.loadElementValuePairs(reader, constants),
      );
    }

    return annotations;
  }

  protected loadParameterAnnotations(
    reader: ClassFileReader,
    constants: ConstantPool,
  ): (Annotations | null)[] | null {
    const count = reader.readUnsignedByte();

    if (count === 0) {
      return null;
    }

    const parameterAnnotations = new Array<Annotations | null>(count).fill(
      null,
    );

    for (let index = 0; index < count; index++) {
      const annotations = this.loadAnnotations(reader, constants);

      if (annotations !== null) {
        parameterAnnotations[index] = new Annotations(annotations);
      }
    }

    return parameterAnnotations;
  }
}
