/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { ClassFile } from "../../../../model/classfile/ClassFile.ts";
import { Constants } from "../../../../model/classfile/Constants.ts";
import { Field } from "../../../../model/classfile/Field.ts";
import { Method } from "../../../../model/classfile/Method.ts";
import { Annotations } from "../../../../model/classfile/attribute/Annotations.ts";
import { AttributeAnnotationDefault } from "../../../../model/classfile/attribute/AttributeAnnotationDefault.ts";
import { AttributeCode } from "../../../../model/classfile/attribute/AttributeCode.ts";
import { AttributeConstantValue } from "../../../../model/classfile/attribute/AttributeConstantValue.ts";
import { AttributeLineNumberTable } from "../../../../model/classfile/attribute/AttributeLineNumberTable.ts";
import { AttributeModule } from "../../../../model/classfile/attribute/AttributeModule.ts";
import { ModuleInfo } from "../../../../model/classfile/attribute/ModuleInfo.ts";
import { PackageInfo } from "../../../../model/classfile/attribute/PackageInfo.ts";
import { ServiceInfo } from "../../../../model/classfile/attribute/ServiceInfo.ts";
import { Constant } from "../../../../model/classfile/constant/Constant.ts";
import { ConstantDouble } from "../../../../model/classfile/constant/ConstantDouble.ts";
import { ConstantFloat } from "../../../../model/classfile/constant/ConstantFloat.ts";
import { ConstantInteger } from "../../../../model/classfile/constant/ConstantInteger.ts";
import { ConstantLong } from "../../../../model/classfile/constant/ConstantLong.ts";
import { ConstantUtf8 } from "../../../../model/classfile/constant/ConstantUtf8.ts";
import type { ConstantValue } from "../../../../model/classfile/constant/ConstantValue.ts";
import { CompilationUnit } from "../../../../model/javasyntax/CompilationUnit.ts";
import { DeclarationFlag } from "../../../../model/javasyntax/declaration/Declaration.ts";
import { ExpressionVariableInitializer } from "../../../../model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { FieldDeclarator } from "../../../../model/javasyntax/declaration/FieldDeclarator.ts";
import {
  ModuleDeclaration,
  ModuleDeclarationModuleInfo,
  ModuleDeclarationPackageInfo,
  ModuleDeclarationServiceInfo,
} from "../../../../model/javasyntax/declaration/ModuleDeclaration.ts";
import type { TypeDeclaration } from "../../../../model/javasyntax/declaration/TypeDeclaration.ts";
import { DoubleConstantExpression } from "../../../../model/javasyntax/expression/DoubleConstantExpression.ts";
import { FloatConstantExpression } from "../../../../model/javasyntax/expression/FloatConstantExpression.ts";
import { IntegerConstantExpression } from "../../../../model/javasyntax/expression/IntegerConstantExpression.ts";
import { LongConstantExpression } from "../../../../model/javasyntax/expression/LongConstantExpression.ts";
import { StringConstantExpression } from "../../../../model/javasyntax/expression/StringConstantExpression.ts";
import type { BaseAnnotationReference } from "../../../../model/javasyntax/reference/BaseAnnotationReference.ts";
import type { ElementValue } from "../../../../model/javasyntax/reference/ElementValue.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../../../model/javasyntax/type/BaseTypeParameter.ts";
import { GenericType } from "../../../../model/javasyntax/type/GenericType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../../../model/javasyntax/type/TypeArgument.ts";
import { Message } from "../../../../model/message/Message.ts";
import type { Processor } from "../../../../model/processor/Processor.ts";
import { DefaultList } from "../../../../util/DefaultList.ts";
import { ClassFileAnnotationDeclaration } from "../model/javasyntax/declaration/ClassFileAnnotationDeclaration.ts";
import { ClassFileBodyDeclaration } from "../model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileEnumDeclaration } from "../model/javasyntax/declaration/ClassFileEnumDeclaration.ts";
import { ClassFileFieldDeclaration } from "../model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import { ClassFileInterfaceDeclaration } from "../model/javasyntax/declaration/ClassFileInterfaceDeclaration.ts";
import { ClassFileMethodDeclaration } from "../model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { ClassFileStaticInitializerDeclaration } from "../model/javasyntax/declaration/ClassFileStaticInitializerDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { AnnotationConverter } from "../util/AnnotationConverter.ts";
import { TypeMaker } from "../util/TypeMaker.ts";
import { PopulateBindingsWithTypeParameterVisitor } from "../visitor/PopulateBindingsWithTypeParameterVisitor.ts";
import { ConvertClassFileException } from "./ConvertClassFileException.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }
  return value;
}

function requireJavaCast<T extends ConstantValue>(
  value: ConstantValue,
  constructor: abstract new (...arguments_: never[]) => T,
): T {
  if (!(value instanceof constructor)) {
    throw javaError("ClassCastException");
  }
  return value;
}

class JavaEmptyMap<K, V> extends Map<K, V> {
  public override set(_key: K, _value: V): this {
    throw javaError("UnsupportedOperationException");
  }

  public override delete(_key: K): boolean {
    throw javaError("UnsupportedOperationException");
  }

  public override clear(): void {
    throw javaError("UnsupportedOperationException");
  }
}

const EMPTY_MAP = new JavaEmptyMap<unknown, unknown>();

function emptyMap<K, V>(): Map<K, V> {
  return EMPTY_MAP as Map<K, V>;
}

class ConverterBindingsVisitor extends PopulateBindingsWithTypeParameterVisitor {
  public override visitTypeParameter(parameter: import("../../../../model/javasyntax/type/TypeParameter.ts").TypeParameter): void {
    const source = requireJavaReference(parameter);
    const identifier = source.getIdentifier();
    requireJavaReference(this.bindings).set(identifier, new GenericType(identifier));
  }

  public override visitTypeParameterWithTypeBounds(
    parameter: import("../../../../model/javasyntax/type/TypeParameterWithTypeBounds.ts").TypeParameterWithTypeBounds,
  ): void {
    const source = requireJavaReference(parameter);
    const identifier = source.getIdentifier();
    requireJavaReference(this.bindings).set(identifier, new GenericType(identifier));
    requireJavaReference(this.typeBounds).set(identifier, source.getTypeBounds());
  }
}

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.processor.ConvertClassFileProcessor. */
export class ConvertClassFileProcessor implements Processor {
  protected populateBindingsWithTypeParameterVisitor = new ConverterBindingsVisitor();

  public process(message: Message): void {
    const sourceMessage = requireJavaReference(message);
    const typeMaker = sourceMessage.getHeader<TypeMaker>("typeMaker");
    const classFile = sourceMessage.getBody<ClassFile>();
    const annotationConverter = new AnnotationConverter(typeMaker);
    const sourceClassFile = requireJavaReference(classFile);

    let typeDeclaration: TypeDeclaration;

    if (sourceClassFile.isEnum()) {
      typeDeclaration = this.convertEnumDeclaration(typeMaker, annotationConverter, sourceClassFile, null);
    } else if (sourceClassFile.isAnnotation()) {
      typeDeclaration = this.convertAnnotationDeclaration(typeMaker, annotationConverter, sourceClassFile, null);
    } else if (sourceClassFile.isModule()) {
      typeDeclaration = this.convertModuleDeclaration(sourceClassFile);
    } else if (sourceClassFile.isInterface()) {
      typeDeclaration = this.convertInterfaceDeclaration(typeMaker, annotationConverter, sourceClassFile, null);
    } else {
      typeDeclaration = this.convertClassDeclaration(typeMaker, annotationConverter, sourceClassFile, null);
    }

    sourceMessage.setHeader("majorVersion", sourceClassFile.getMajorVersion());
    sourceMessage.setHeader("minorVersion", sourceClassFile.getMinorVersion());
    sourceMessage.setBody(new CompilationUnit(typeDeclaration));
  }

  protected convertInterfaceDeclaration(
    parser: TypeMaker | null,
    converter: AnnotationConverter,
    classFile: ClassFile,
    outerClassFileBodyDeclaration: ClassFileBodyDeclaration | null,
  ): ClassFileInterfaceDeclaration {
    const annotationReferences = this.convertAnnotationReferences(converter, classFile);
    const typeTypes = requireJavaReference(parser).parseClassFileSignature(classFile);
    const bodyDeclaration = this.convertBodyDeclaration(parser, converter, classFile, typeTypes.typeParameters, outerClassFileBodyDeclaration);
    const thisType = requireJavaReference(typeTypes.thisType);

    return new ClassFileInterfaceDeclaration(
      annotationReferences,
      classFile.getAccessFlags(),
      thisType.getInternalName(),
      thisType.getName(),
      typeTypes.typeParameters,
      typeTypes.interfaces,
      bodyDeclaration,
    );
  }

  protected convertEnumDeclaration(
    parser: TypeMaker | null,
    converter: AnnotationConverter,
    classFile: ClassFile,
    outerClassFileBodyDeclaration: ClassFileBodyDeclaration | null,
  ): ClassFileEnumDeclaration {
    const annotationReferences = this.convertAnnotationReferences(converter, classFile);
    const typeTypes = requireJavaReference(parser).parseClassFileSignature(classFile);
    const bodyDeclaration = this.convertBodyDeclaration(parser, converter, classFile, typeTypes.typeParameters, outerClassFileBodyDeclaration);
    const thisType = requireJavaReference(typeTypes.thisType);

    return new ClassFileEnumDeclaration(
      annotationReferences,
      classFile.getAccessFlags(),
      thisType.getInternalName(),
      thisType.getName(),
      typeTypes.interfaces,
      bodyDeclaration,
    );
  }

  protected convertAnnotationDeclaration(
    parser: TypeMaker | null,
    converter: AnnotationConverter,
    classFile: ClassFile,
    outerClassFileBodyDeclaration: ClassFileBodyDeclaration | null,
  ): ClassFileAnnotationDeclaration {
    const annotationReferences = this.convertAnnotationReferences(converter, classFile);
    const typeTypes = requireJavaReference(parser).parseClassFileSignature(classFile);
    const bodyDeclaration = this.convertBodyDeclaration(parser, converter, classFile, typeTypes.typeParameters, outerClassFileBodyDeclaration);
    const thisType = requireJavaReference(typeTypes.thisType);

    return new ClassFileAnnotationDeclaration(
      annotationReferences,
      classFile.getAccessFlags(),
      thisType.getInternalName(),
      thisType.getName(),
      bodyDeclaration,
    );
  }

  protected convertClassDeclaration(
    parser: TypeMaker | null,
    converter: AnnotationConverter,
    classFile: ClassFile,
    outerClassFileBodyDeclaration: ClassFileBodyDeclaration | null,
  ): ClassFileClassDeclaration {
    const annotationReferences = this.convertAnnotationReferences(converter, classFile);
    const typeTypes = requireJavaReference(parser).parseClassFileSignature(classFile);
    const bodyDeclaration = this.convertBodyDeclaration(parser, converter, classFile, typeTypes.typeParameters, outerClassFileBodyDeclaration);
    const thisType = requireJavaReference(typeTypes.thisType);

    return new ClassFileClassDeclaration(
      annotationReferences,
      classFile.getAccessFlags(),
      thisType.getInternalName(),
      thisType.getName(),
      typeTypes.typeParameters,
      typeTypes.superType,
      typeTypes.interfaces,
      bodyDeclaration,
    );
  }

  protected convertBodyDeclaration(
    parser: TypeMaker | null,
    converter: AnnotationConverter,
    classFile: ClassFile,
    typeParameters: BaseTypeParameter | null,
    outerClassFileBodyDeclaration: ClassFileBodyDeclaration | null,
  ): ClassFileBodyDeclaration {
    let bindings: Map<string | null, TypeArgument | null> | null;
    let typeBounds: Map<string | null, BaseType | null> | null;

    if (!classFile.isStatic() && outerClassFileBodyDeclaration !== null) {
      bindings = outerClassFileBodyDeclaration.getBindings();
      typeBounds = outerClassFileBodyDeclaration.getTypeBounds();
    } else {
      bindings = emptyMap<string | null, TypeArgument | null>();
      typeBounds = emptyMap<string | null, BaseType | null>();
    }

    if (typeParameters !== null) {
      bindings = new Map(requireJavaReference(bindings));
      typeBounds = new Map(requireJavaReference(typeBounds));
      this.populateBindingsWithTypeParameterVisitor.init(bindings, typeBounds);
      typeParameters.accept(this.populateBindingsWithTypeParameterVisitor);
    }

    const bodyDeclaration = new ClassFileBodyDeclaration(classFile, bindings, typeBounds, outerClassFileBodyDeclaration);
    bodyDeclaration.setFieldDeclarations(this.convertFields(parser, converter, classFile));
    bodyDeclaration.setMethodDeclarations(this.convertMethods(parser, converter, bodyDeclaration, classFile));
    bodyDeclaration.setInnerTypeDeclarations(this.convertInnerTypes(parser, converter, classFile, bodyDeclaration));
    return bodyDeclaration;
  }

  protected convertFields(
    parser: TypeMaker | null,
    converter: AnnotationConverter,
    classFile: ClassFile,
  ): DefaultList<ClassFileFieldDeclaration | null> | null {
    const fields = classFile.getFields();
    if (fields === null) {
      return null;
    }

    const list = new DefaultList<ClassFileFieldDeclaration | null>(fields.length);
    for (const fieldValue of fields) {
      const field = requireJavaReference(fieldValue);
      const annotationReferences = this.convertAnnotationReferences(converter, field);
      const typeField = requireJavaReference(parser).parseFieldSignature(classFile, field);
      const variableInitializer = this.convertFieldInitializer(field, typeField);
      const fieldDeclarator = new FieldDeclarator(field.getName(), variableInitializer);
      list.add(new ClassFileFieldDeclaration(annotationReferences, field.getAccessFlags(), typeField, fieldDeclarator));
    }
    return list;
  }

  protected convertMethods(
    parser: TypeMaker | null,
    converter: AnnotationConverter,
    bodyDeclaration: ClassFileBodyDeclaration,
    classFile: ClassFile,
  ): DefaultList<ClassFileConstructorOrMethodDeclaration | null> | null {
    const methods = classFile.getMethods();
    if (methods === null) {
      return null;
    }

    const list = new DefaultList<ClassFileConstructorOrMethodDeclaration | null>(methods.length);
    for (const methodValue of methods) {
      const method = requireJavaReference(methodValue);
      const name = method.getName();
      const annotationReferences = this.convertAnnotationReferences(converter, method);
      const annotationDefault = method.getAttribute<AttributeAnnotationDefault>("AnnotationDefault");
      let defaultAnnotationValue: ElementValue | null = null;
      if (annotationDefault !== null) {
        defaultAnnotationValue = converter.convert(annotationDefault.getDefaultValue());
      }

      const methodTypes = requireJavaReference(parser).parseMethodSignature(classFile, method);
      let bindings: Map<string | null, TypeArgument | null> | null;
      let typeBounds: Map<string | null, BaseType | null> | null;

      if ((method.getAccessFlags() & Constants.ACC_STATIC) === 0) {
        bindings = bodyDeclaration.getBindings();
        typeBounds = bodyDeclaration.getTypeBounds();
      } else {
        bindings = emptyMap<string | null, TypeArgument | null>();
        typeBounds = emptyMap<string | null, BaseType | null>();
      }

      if (methodTypes.typeParameters !== null) {
        bindings = new Map(requireJavaReference(bindings));
        typeBounds = new Map(requireJavaReference(typeBounds));
        this.populateBindingsWithTypeParameterVisitor.init(bindings, typeBounds);
        methodTypes.typeParameters.accept(this.populateBindingsWithTypeParameterVisitor);
      }

      const code = method.getAttribute<AttributeCode>("Code");
      let firstLineNumber = 0;
      if (code !== null) {
        const lineNumberTable = code.getAttribute<AttributeLineNumberTable>("LineNumberTable");
        if (lineNumberTable !== null) {
          const lines = requireJavaReference(lineNumberTable.getLineNumberTable());
          if (lines.length === 0) {
            throw javaError("ArrayIndexOutOfBoundsException");
          }
          firstLineNumber = requireJavaReference(lines[0]).getLineNumber();
        }
      }

      if (name === "<init>") {
        list.add(new ClassFileConstructorDeclaration(
          bodyDeclaration,
          classFile,
          method,
          annotationReferences,
          methodTypes.typeParameters,
          methodTypes.parameterTypes,
          methodTypes.exceptionTypes,
          bindings,
          typeBounds,
          firstLineNumber,
        ));
      } else if (name === "<clinit>") {
        list.add(new ClassFileStaticInitializerDeclaration(
          bodyDeclaration,
          classFile,
          method,
          bindings,
          typeBounds,
          firstLineNumber,
        ));
      } else {
        const methodDeclaration = new ClassFileMethodDeclaration(
          bodyDeclaration,
          classFile,
          method,
          annotationReferences,
          name,
          methodTypes.typeParameters,
          methodTypes.returnedType,
          methodTypes.parameterTypes,
          methodTypes.exceptionTypes,
          defaultAnnotationValue,
          bindings,
          typeBounds,
          firstLineNumber,
        );
        if (classFile.isInterface() && methodDeclaration.getFlags() === Constants.ACC_PUBLIC) {
          methodDeclaration.setFlags(DeclarationFlag.PUBLIC | DeclarationFlag.DEFAULT);
        }
        list.add(methodDeclaration);
      }
    }
    return list;
  }

  protected convertInnerTypes(
    parser: TypeMaker | null,
    converter: AnnotationConverter,
    classFile: ClassFile,
    outerClassFileBodyDeclaration: ClassFileBodyDeclaration,
  ): DefaultList<ClassFileTypeDeclaration | null> | null {
    const innerClassFiles = classFile.getInnerClassFiles();
    if (innerClassFiles === null) {
      return null;
    }

    const list = new DefaultList<ClassFileTypeDeclaration | null>(innerClassFiles.size());
    for (const innerClassFileValue of innerClassFiles) {
      const innerClassFile = requireJavaReference(innerClassFileValue);
      let innerTypeDeclaration: ClassFileTypeDeclaration;
      if (innerClassFile.isEnum()) {
        innerTypeDeclaration = this.convertEnumDeclaration(parser, converter, innerClassFile, outerClassFileBodyDeclaration);
      } else if (innerClassFile.isAnnotation()) {
        innerTypeDeclaration = this.convertAnnotationDeclaration(parser, converter, innerClassFile, outerClassFileBodyDeclaration);
      } else if (innerClassFile.isInterface()) {
        innerTypeDeclaration = this.convertInterfaceDeclaration(parser, converter, innerClassFile, outerClassFileBodyDeclaration);
      } else {
        innerTypeDeclaration = this.convertClassDeclaration(parser, converter, innerClassFile, outerClassFileBodyDeclaration);
      }
      list.add(innerTypeDeclaration);
    }
    return list;
  }

  protected convertAnnotationReferences(
    converter: AnnotationConverter,
    source: ClassFile | Field | Method,
  ): BaseAnnotationReference | null {
    const visibles = source.getAttribute<Annotations>("RuntimeVisibleAnnotations");
    const invisibles = source.getAttribute<Annotations>("RuntimeInvisibleAnnotations");
    return converter.convert(visibles, invisibles);
  }

  protected convertFieldInitializer(
    field: Field,
    typeField: Type,
  ): ExpressionVariableInitializer | null {
    const attribute = field.getAttribute<AttributeConstantValue>("ConstantValue");
    if (attribute === null) {
      return null;
    }

    const constantValue = requireJavaReference(attribute.getConstantValue());
    let expression;
    switch (constantValue.getTag()) {
      case Constant.CONSTANT_Integer:
        expression = new IntegerConstantExpression(
          typeField,
          requireJavaCast(constantValue, ConstantInteger).getValue(),
        );
        break;
      case Constant.CONSTANT_Float:
        expression = new FloatConstantExpression(
          requireJavaCast(constantValue, ConstantFloat).getValue(),
        );
        break;
      case Constant.CONSTANT_Long:
        expression = new LongConstantExpression(
          requireJavaCast(constantValue, ConstantLong).getValue(),
        );
        break;
      case Constant.CONSTANT_Double:
        expression = new DoubleConstantExpression(
          requireJavaCast(constantValue, ConstantDouble).getValue(),
        );
        break;
      case Constant.CONSTANT_Utf8:
        expression = new StringConstantExpression(
          requireJavaCast(constantValue, ConstantUtf8).getValue() as string,
        );
        break;
      default:
        throw new ConvertClassFileException("Invalid attributes");
    }

    return new ExpressionVariableInitializer(expression);
  }

  protected convertModuleDeclaration(classFile: ClassFile): ModuleDeclaration {
    const attributeModule = requireJavaReference(
      classFile.getAttribute<AttributeModule>("Module"),
    );
    const requires = this.convertModuleDeclarationModuleInfo(attributeModule.getRequires());
    const exportsValue = this.convertModuleDeclarationPackageInfo(attributeModule.getExports());
    const opens = this.convertModuleDeclarationPackageInfo(attributeModule.getOpens());
    const uses = new DefaultList<string | null>(attributeModule.getUses());
    const provides = this.convertModuleDeclarationServiceInfo(attributeModule.getProvides());

    return new ModuleDeclaration(
      attributeModule.getFlags(),
      classFile.getInternalTypeName(),
      attributeModule.getName(),
      attributeModule.getVersion(),
      requires,
      exportsValue,
      opens,
      uses,
      provides,
    );
  }

  protected convertModuleDeclarationModuleInfo(
    moduleInfos: (ModuleInfo | null)[] | null,
  ): DefaultList<ModuleDeclarationModuleInfo | null> | null {
    if (moduleInfos === null || moduleInfos.length === 0) {
      return null;
    }

    const list = new DefaultList<ModuleDeclarationModuleInfo | null>(moduleInfos.length);
    for (const moduleInfoValue of moduleInfos) {
      const moduleInfo = requireJavaReference(moduleInfoValue);
      list.add(new ModuleDeclarationModuleInfo(moduleInfo.getName(), moduleInfo.getFlags(), moduleInfo.getVersion()));
    }
    return list;
  }

  protected convertModuleDeclarationPackageInfo(
    packageInfos: (PackageInfo | null)[] | null,
  ): DefaultList<ModuleDeclarationPackageInfo | null> | null {
    if (packageInfos === null || packageInfos.length === 0) {
      return null;
    }

    const list = new DefaultList<ModuleDeclarationPackageInfo | null>(packageInfos.length);
    for (const packageInfoValue of packageInfos) {
      const packageInfo = requireJavaReference(packageInfoValue);
      const names = packageInfo.getModuleInfoNames();
      const moduleInfoNames = names === null ? null : new DefaultList<string | null>(names);
      list.add(new ModuleDeclarationPackageInfo(packageInfo.getInternalName(), packageInfo.getFlags(), moduleInfoNames));
    }
    return list;
  }

  protected convertModuleDeclarationServiceInfo(
    serviceInfos: (ServiceInfo | null)[] | null,
  ): DefaultList<ModuleDeclarationServiceInfo | null> | null {
    if (serviceInfos === null || serviceInfos.length === 0) {
      return null;
    }

    const list = new DefaultList<ModuleDeclarationServiceInfo | null>(serviceInfos.length);
    for (const serviceInfoValue of serviceInfos) {
      const serviceInfo = requireJavaReference(serviceInfoValue);
      const names = serviceInfo.getImplementationTypeNames();
      const implementationTypeNames = names === null ? null : new DefaultList<string | null>(names);
      list.add(new ModuleDeclarationServiceInfo(serviceInfo.getInterfaceTypeName(), implementationTypeNames));
    }
    return list;
  }
}
