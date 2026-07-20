/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { ClassFile } from "../../../../model/classfile/ClassFile.ts";
import { Constants } from "../../../../model/classfile/Constants.ts";
import type { Method } from "../../../../model/classfile/Method.ts";
import type { Annotations } from "../../../../model/classfile/attribute/Annotations.ts";
import type { AttributeCode } from "../../../../model/classfile/attribute/AttributeCode.ts";
import type { AttributeLocalVariableTable } from "../../../../model/classfile/attribute/AttributeLocalVariableTable.ts";
import type { AttributeLocalVariableTypeTable } from "../../../../model/classfile/attribute/AttributeLocalVariableTypeTable.ts";
import type { AttributeParameterAnnotations } from "../../../../model/classfile/attribute/AttributeParameterAnnotations.ts";
import { FormalParameters } from "../../../../model/javasyntax/declaration/FormalParameters.ts";
import type { Statements } from "../../../../model/javasyntax/statement/Statements.ts";
import type { BaseAnnotationReference } from "../../../../model/javasyntax/reference/BaseAnnotationReference.ts";
import type { BaseType } from "../../../../model/javasyntax/type/BaseType.ts";
import type { BaseTypeArgument } from "../../../../model/javasyntax/type/BaseTypeArgument.ts";
import { ObjectType } from "../../../../model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../../../model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../../../model/javasyntax/type/Type.ts";
import { WildcardTypeArgument } from "../../../../model/javasyntax/type/WildcardTypeArgument.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileFormalParameter } from "../model/javasyntax/declaration/ClassFileFormalParameter.ts";
import type { AbstractLocalVariable } from "../model/localvariable/AbstractLocalVariable.ts";
import { Frame } from "../model/localvariable/Frame.ts";
import { GenericLocalVariable } from "../model/localvariable/GenericLocalVariable.ts";
import { LocalVariableSet } from "../model/localvariable/LocalVariableSet.ts";
import { ObjectLocalVariable } from "../model/localvariable/ObjectLocalVariable.ts";
import { PrimitiveLocalVariable } from "../model/localvariable/PrimitiveLocalVariable.ts";
import { RootFrame } from "../model/localvariable/RootFrame.ts";
import { CreateLocalVariableVisitor } from "../visitor/CreateLocalVariableVisitor.ts";
import { CreateParameterVisitor } from "../visitor/CreateParameterVisitor.ts";
import { GenerateParameterSuffixNameVisitor } from "../visitor/GenerateParameterSuffixNameVisitor.ts";
import { PopulateBlackListNamesVisitor } from "../visitor/PopulateBlackListNamesVisitor.ts";
import { SearchInTypeArgumentVisitor } from "../visitor/SearchInTypeArgumentVisitor.ts";
import { UpdateTypeVisitor } from "../visitor/UpdateTypeVisitor.ts";
import { AnnotationConverter } from "./AnnotationConverter.ts";
import { TypeMaker } from "./TypeMaker.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireJavaReference<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw javaError("NullPointerException");
  }
  return value;
}

function javaEquals(left: unknown, right: unknown): boolean {
  if (left === right) {
    return true;
  }
  if (left === null || left === undefined) {
    return right === null || right === undefined;
  }
  if (typeof left === "object" || typeof left === "function") {
    const equals = (left as { equals?: unknown }).equals;
    if (typeof equals === "function") {
      return Boolean(equals.call(left, right));
    }
  }
  return false;
}

interface TypeMultiplicity {
  readonly type: Type;
  repeated: boolean;
}

function findMultiplicity(
  multiplicities: TypeMultiplicity[],
  type: Type,
): TypeMultiplicity | null {
  for (const multiplicity of multiplicities) {
    if (javaEquals(multiplicity.type, type)) {
      return multiplicity;
    }
  }
  return null;
}

function checkArrayIndex(index: number, length: number): void {
  if (index < 0 || index >= length) {
    throw javaError("ArrayIndexOutOfBoundsException");
  }
}

function isLocalVariable(
  value: Type | AbstractLocalVariable,
): value is AbstractLocalVariable {
  return (
    value instanceof GenericLocalVariable ||
    value instanceof ObjectLocalVariable ||
    value instanceof PrimitiveLocalVariable
  );
}

function searchCommonParentFrame(
  first: Frame | null,
  second: Frame | null,
): Frame | null {
  if (first === second) {
    return first;
  }

  if (requireJavaReference(second).getParent() === first) {
    return first;
  }

  if (requireJavaReference(first).getParent() === second) {
    return second;
  }

  const ancestors = new Set<Frame>();
  let frame = first;

  while (frame !== null) {
    ancestors.add(frame);
    frame = frame.getParent();
  }

  frame = second;
  while (frame !== null) {
    if (ancestors.has(frame)) {
      return frame;
    }
    frame = frame.getParent();
  }

  return null;
}

/** Active bootstrap, slot-refinement, and frame-navigation slices of org.jd.core.v1.service.converter.classfiletojavasyntax.util.LocalVariableMaker. */
export class LocalVariableMaker {
  protected localVariableSet = new LocalVariableSet();
  protected names = new Set<string>();
  protected blackListNames = new Set<string>();
  protected currentFrame: Frame | null = new RootFrame();
  protected localVariableCache!: Array<AbstractLocalVariable | null>;

  protected typeMaker: TypeMaker;
  protected typeBounds: Map<string | null, BaseType | null> | null;
  protected formalParameters: FormalParameters | null = null;

  protected populateBlackListNamesVisitor = new PopulateBlackListNamesVisitor(
    this.blackListNames,
  );
  protected searchInTypeArgumentVisitor = new SearchInTypeArgumentVisitor();
  protected createParameterVisitor: CreateParameterVisitor;
  protected createLocalVariableVisitor: CreateLocalVariableVisitor;

  public constructor(
    typeMaker: TypeMaker,
    comd: ClassFileConstructorOrMethodDeclaration,
    constructor: boolean,
  ) {
    const classFile = requireJavaReference(comd.getClassFile());
    const method = requireJavaReference(comd.getMethod());
    const parameterTypes = comd.getParameterTypes();

    this.typeMaker = typeMaker;
    this.typeBounds = comd.getTypeBounds();
    this.createParameterVisitor = new CreateParameterVisitor(typeMaker);
    this.createLocalVariableVisitor = new CreateLocalVariableVisitor(typeMaker);

    const fields = classFile.getFields();
    if (fields !== null) {
      for (const fieldValue of fields) {
        const field = requireJavaReference(fieldValue);
        const descriptor = requireJavaReference(field.getDescriptor());
        if (descriptor.charAt(descriptor.length - 1) === ";") {
          this.typeMaker
            .makeFromDescriptor(descriptor)
            .acceptTypeArgumentVisitor(this.populateBlackListNamesVisitor);
        }
      }
    }

    this.typeMaker
      .makeFromInternalTypeName(
        requireJavaReference(classFile.getInternalTypeName()),
      )
      .acceptTypeArgumentVisitor(this.populateBlackListNamesVisitor);

    const superTypeName = classFile.getSuperTypeName();
    if (superTypeName !== null) {
      this.typeMaker
        .makeFromInternalTypeName(superTypeName)
        .acceptTypeArgumentVisitor(this.populateBlackListNamesVisitor);
    }

    const interfaceTypeNames = classFile.getInterfaceTypeNames();
    if (interfaceTypeNames !== null) {
      for (const interfaceTypeName of interfaceTypeNames) {
        this.typeMaker
          .makeFromInternalTypeName(requireJavaReference(interfaceTypeName))
          .acceptTypeArgumentVisitor(this.populateBlackListNamesVisitor);
      }
    }

    if (parameterTypes !== null) {
      if (parameterTypes.isList()) {
        for (const type of parameterTypes) {
          type.acceptTypeArgumentVisitor(this.populateBlackListNamesVisitor);
        }
      } else {
        parameterTypes
          .getFirst()
          .acceptTypeArgumentVisitor(this.populateBlackListNamesVisitor);
      }
    }

    this.initLocalVariablesFromAttributes(method);

    let firstVariableIndex = 0;
    if ((method.getAccessFlags() & Constants.ACC_STATIC) === 0) {
      if (this.localVariableSet.root(0) === null) {
        this.localVariableSet.add(
          0,
          new ObjectLocalVariable(
            this.typeMaker,
            0,
            0,
            this.typeMaker.makeFromInternalTypeName(
              requireJavaReference(classFile.getInternalTypeName()),
            ),
            "this",
          ),
        );
      }
      firstVariableIndex = 1;
    }

    if (constructor) {
      if (classFile.isEnum()) {
        if (this.localVariableSet.root(1) === null) {
          this.localVariableSet.add(
            1,
            new ObjectLocalVariable(
              this.typeMaker,
              1,
              0,
              ObjectType.TYPE_STRING,
              "this$enum$name",
            ),
          );
        }
        if (this.localVariableSet.root(2) === null) {
          this.localVariableSet.add(
            2,
            new PrimitiveLocalVariable(
              2,
              0,
              PrimitiveType.TYPE_INT,
              "this$enum$index",
            ),
          );
        }
      } else {
        const outerClassFile = classFile.getOuterClassFile();
        if (outerClassFile !== null && !classFile.isStatic()) {
          if (this.localVariableSet.root(1) === null) {
            this.localVariableSet.add(
              1,
              new ObjectLocalVariable(
                this.typeMaker,
                1,
                0,
                this.typeMaker.makeFromInternalTypeName(
                  requireJavaReference(outerClassFile.getInternalTypeName()),
                ),
                "this$0",
              ),
            );
          }
        }
      }
    }

    if (parameterTypes !== null) {
      const lastParameterIndex = (parameterTypes.size() - 1) | 0;
      const varargs =
        (method.getAccessFlags() & Constants.ACC_VARARGS) !== 0;

      this.initLocalVariablesFromParameterTypes(
        classFile,
        parameterTypes,
        varargs,
        firstVariableIndex,
        lastParameterIndex,
      );

      this.formalParameters = new FormalParameters();
      const visibleParameterAnnotations =
        method.getAttribute<AttributeParameterAnnotations>(
          "RuntimeVisibleParameterAnnotations",
        );
      const invisibleParameterAnnotations =
        method.getAttribute<AttributeParameterAnnotations>(
          "RuntimeInvisibleParameterAnnotations",
        );

      if (
        visibleParameterAnnotations === null &&
        invisibleParameterAnnotations === null
      ) {
        this.addFormalParametersWithoutAnnotations(
          firstVariableIndex,
          lastParameterIndex,
          varargs,
        );
      } else {
        this.addFormalParametersWithAnnotations(
          firstVariableIndex,
          lastParameterIndex,
          varargs,
          visibleParameterAnnotations,
          invisibleParameterAnnotations,
        );
      }
    }

    this.localVariableCache = this.localVariableSet.initialize(
      requireJavaReference(this.currentFrame),
    );
  }

  protected initLocalVariablesFromAttributes(method: Method): void {
    const code = method.getAttribute<AttributeCode>("Code");
    if (code === null) {
      return;
    }

    const localVariableTable =
      code.getAttribute<AttributeLocalVariableTable>("LocalVariableTable");
    if (localVariableTable !== null) {
      const staticFlag =
        (method.getAccessFlags() & Constants.ACC_STATIC) !== 0;
      const table = requireJavaReference(
        localVariableTable.getLocalVariableTable(),
      );

      for (const localVariableValue of table) {
        const localVariable = requireJavaReference(localVariableValue);
        const index = localVariable.getIndex();
        const startPc =
          !staticFlag && index === 0 ? 0 : localVariable.getStartPc();
        const descriptor = requireJavaReference(localVariable.getDescriptor());
        const name = requireJavaReference(localVariable.getName());
        let value: AbstractLocalVariable;

        if (descriptor.charAt(descriptor.length - 1) === ";") {
          value = new ObjectLocalVariable(
            this.typeMaker,
            index,
            startPc,
            this.typeMaker.makeFromDescriptor(descriptor),
            name,
          );
        } else {
          const dimension = TypeMaker.countDimension(descriptor);
          if (dimension === 0) {
            value = new PrimitiveLocalVariable(
              index,
              startPc,
              requireJavaReference(
                PrimitiveType.getPrimitiveType(descriptor.charAt(0)),
              ),
              name,
            );
          } else {
            const componentType = requireJavaReference(
              this.typeMaker.makeFromSignature(descriptor.substring(dimension)),
            );
            value = new ObjectLocalVariable(
              this.typeMaker,
              index,
              startPc,
              componentType.createType(dimension),
              name,
            );
          }
        }

        this.localVariableSet.add(index, value);
        this.names.add(name);
      }
    }

    const localVariableTypeTable =
      code.getAttribute<AttributeLocalVariableTypeTable>(
        "LocalVariableTypeTable",
      );
    if (localVariableTypeTable !== null) {
      const updateTypeVisitor = new UpdateTypeVisitor(this.localVariableSet);
      const table = requireJavaReference(
        localVariableTypeTable.getLocalVariableTypeTable(),
      );

      for (const localVariableTypeValue of table) {
        const localVariableType = requireJavaReference(localVariableTypeValue);
        updateTypeVisitor.setLocalVariableType(localVariableType);
        requireJavaReference(
          this.typeMaker.makeFromSignature(
            requireJavaReference(localVariableType.getSignature()),
          ),
        ).acceptTypeArgumentVisitor(updateTypeVisitor);
      }
    }
  }

  protected initLocalVariablesFromParameterTypes(
    classFile: ClassFile,
    parameterTypes: BaseType,
    varargs: boolean,
    firstVariableIndex: number,
    lastParameterIndex: number,
  ): void {
    const multiplicities: TypeMultiplicity[] = [];
    const types = parameterTypes.getList();

    for (
      let parameterIndex = 0;
      parameterIndex <= lastParameterIndex;
      parameterIndex++
    ) {
      const type = types.get(parameterIndex);
      const existing = findMultiplicity(multiplicities, type);
      if (existing === null) {
        multiplicities.push({ type, repeated: false });
      } else {
        existing.repeated = true;
      }
    }

    let parameterNamePrefix = "param";
    const outerClassFile = classFile.getOuterClassFile();
    if (outerClassFile !== null) {
      let innerTypeDepth = 1;
      let type: ObjectType | null = this.typeMaker.makeFromInternalTypeName(
        requireJavaReference(outerClassFile.getInternalTypeName()),
      );

      while (type !== null && type.isInnerObjectType()) {
        innerTypeDepth++;
        type = type.getOuterType() as ObjectType;
      }
      parameterNamePrefix += String(innerTypeDepth);
    }

    const generateParameterSuffixNameVisitor =
      new GenerateParameterSuffixNameVisitor();
    let variableIndex = firstVariableIndex | 0;

    for (
      let parameterIndex = 0;
      parameterIndex <= lastParameterIndex;
      parameterIndex++, variableIndex++
    ) {
      const type = types.get(parameterIndex);
      const localVariable = this.localVariableSet.root(variableIndex);

      if (localVariable === null) {
        let baseName = parameterNamePrefix;
        if (parameterIndex === lastParameterIndex && varargs) {
          baseName += "VarArgs";
        } else {
          if (type.getDimension() > 0) {
            baseName += "ArrayOf";
          }
          type.acceptTypeArgumentVisitor(generateParameterSuffixNameVisitor);
          baseName += String(generateParameterSuffixNameVisitor.getSuffix());
        }

        const multiplicity = requireJavaReference(
          findMultiplicity(multiplicities, type),
        );
        let counter = 1;
        let name = multiplicity.repeated
          ? `${baseName}${String(counter++)}`
          : baseName;

        while (this.names.has(name)) {
          name = `${baseName}${String(counter++)}`;
        }

        this.names.add(name);
        this.createParameterVisitor.init(variableIndex, name);
        type.acceptTypeArgumentVisitor(this.createParameterVisitor);
        const created = requireJavaReference(
          this.createParameterVisitor.getLocalVariable(),
        );
        created.setDeclared(true);
        this.localVariableSet.add(variableIndex, created);
      }

      if (
        PrimitiveType.TYPE_LONG.equals(type) ||
        PrimitiveType.TYPE_DOUBLE.equals(type)
      ) {
        variableIndex++;
      }
    }
  }

  private addFormalParametersWithoutAnnotations(
    firstVariableIndex: number,
    lastParameterIndex: number,
    varargs: boolean,
  ): void {
    let variableIndex = firstVariableIndex | 0;
    const formalParameters = requireJavaReference(this.formalParameters);

    for (
      let parameterIndex = 0;
      parameterIndex <= lastParameterIndex;
      parameterIndex++, variableIndex++
    ) {
      const localVariable = requireJavaReference(
        this.localVariableSet.root(variableIndex),
      );
      formalParameters.add(
        new ClassFileFormalParameter(
          localVariable,
          varargs && parameterIndex === lastParameterIndex,
        ),
      );

      if (
        PrimitiveType.TYPE_LONG.equals(localVariable.getType()) ||
        PrimitiveType.TYPE_DOUBLE.equals(localVariable.getType())
      ) {
        variableIndex++;
      }
    }
  }

  private addFormalParametersWithAnnotations(
    firstVariableIndex: number,
    lastParameterIndex: number,
    varargs: boolean,
    visibleParameterAnnotations: AttributeParameterAnnotations | null,
    invisibleParameterAnnotations: AttributeParameterAnnotations | null,
  ): void {
    const visibleArray =
      visibleParameterAnnotations === null
        ? null
        : visibleParameterAnnotations.getParameterAnnotations();
    const invisibleArray =
      invisibleParameterAnnotations === null
        ? null
        : invisibleParameterAnnotations.getParameterAnnotations();
    const annotationConverter = new AnnotationConverter(this.typeMaker);
    const formalParameters = requireJavaReference(this.formalParameters);
    let variableIndex = firstVariableIndex | 0;

    for (
      let parameterIndex = 0;
      parameterIndex <= lastParameterIndex;
      parameterIndex++, variableIndex++
    ) {
      const localVariable = requireJavaReference(
        this.localVariableSet.root(variableIndex),
      );
      const visible = this.annotationAt(visibleArray, parameterIndex);
      const invisible = this.annotationAt(invisibleArray, parameterIndex);
      const annotationReferences: BaseAnnotationReference | null =
        annotationConverter.convert(visible, invisible);

      formalParameters.add(
        new ClassFileFormalParameter(
          annotationReferences,
          localVariable,
          varargs && parameterIndex === lastParameterIndex,
        ),
      );

      if (
        PrimitiveType.TYPE_LONG.equals(localVariable.getType()) ||
        PrimitiveType.TYPE_DOUBLE.equals(localVariable.getType())
      ) {
        variableIndex++;
      }
    }
  }

  private annotationAt(
    values: (Annotations | null)[] | null,
    index: number,
  ): Annotations | null {
    if (values === null || values.length <= index) {
      return null;
    }
    return values[index] ?? null;
  }

  public getLocalVariable(index: number, offset: number): AbstractLocalVariable {
    const javaIndex = index | 0;
    const javaOffset = offset | 0;
    checkArrayIndex(javaIndex, this.localVariableCache.length);
    let localVariable = this.localVariableCache[javaIndex] as
      | AbstractLocalVariable
      | null;

    if (localVariable === null) {
      localVariable = requireJavaReference(this.currentFrame).getLocalVariable(
        javaIndex,
      );

      if (localVariable === null) {
        localVariable = new ObjectLocalVariable(
          this.typeMaker,
          javaIndex,
          javaOffset,
          ObjectType.TYPE_OBJECT,
          `SYNTHETIC_LOCAL_VARIABLE_${String(javaIndex)}`,
          true,
        );
      }
    } else if (localVariable.getFrame() !== this.currentFrame) {
      const frame = requireJavaReference(
        searchCommonParentFrame(localVariable.getFrame(), this.currentFrame),
      );
      frame.mergeLocalVariable(
        this.typeBounds as Map<string, BaseType>,
        this,
        localVariable,
      );

      if (localVariable.getFrame() !== frame) {
        requireJavaReference(localVariable.getFrame()).removeLocalVariable(
          localVariable,
        );
        frame.addLocalVariable(localVariable);
      }
    }

    localVariable.setToOffset(javaOffset);
    return localVariable;
  }

  protected searchLocalVariable(
    index: number,
    offset: number,
  ): AbstractLocalVariable | null {
    const javaIndex = index | 0;
    const javaOffset = offset | 0;
    let localVariable = this.localVariableSet.get(javaIndex, javaOffset);

    if (localVariable === null) {
      localVariable = requireJavaReference(this.currentFrame).getLocalVariable(
        javaIndex,
      );
    } else {
      const currentLocalVariable = requireJavaReference(
        this.currentFrame,
      ).getLocalVariable(javaIndex);

      if (
        currentLocalVariable !== null &&
        javaEquals(localVariable.getName(), currentLocalVariable.getName()) &&
        javaEquals(localVariable.getType(), currentLocalVariable.getType())
      ) {
        localVariable = currentLocalVariable;
      }

      this.localVariableSet.remove(javaIndex, javaOffset);
    }

    return localVariable;
  }

  public isCompatible(
    localVariable: AbstractLocalVariable,
    valueType: Type,
  ): boolean {
    if (valueType === ObjectType.TYPE_UNDEFINED_OBJECT) {
      return true;
    }

    if (
      valueType.isObjectType() &&
      localVariable.getType().getDimension() === valueType.getDimension()
    ) {
      const valueObjectType = valueType as ObjectType;

      if (localVariable.getType().isObjectType()) {
        const localObjectType = localVariable.getType() as ObjectType;
        const localTypeArguments = localObjectType.getTypeArguments();
        const valueTypeArguments = valueObjectType.getTypeArguments();

        if (
          localTypeArguments === null ||
          valueTypeArguments === null ||
          valueTypeArguments === WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT
        ) {
          return this.typeMaker.isRawTypeAssignable(
            localObjectType,
            valueObjectType,
          );
        }

        this.searchInTypeArgumentVisitor.init();
        localTypeArguments.acceptTypeArgumentVisitor(
          this.searchInTypeArgumentVisitor,
        );

        if (!this.searchInTypeArgumentVisitor.containsGeneric()) {
          this.searchInTypeArgumentVisitor.init();
          (valueTypeArguments as BaseTypeArgument).acceptTypeArgumentVisitor(
            this.searchInTypeArgumentVisitor,
          );

          if (this.searchInTypeArgumentVisitor.containsGeneric()) {
            return this.typeMaker.isRawTypeAssignable(
              localObjectType,
              valueObjectType,
            );
          }
        }
      } else if (
        localVariable.getType().isGenericType() &&
        valueObjectType.getInternalName() ===
          ObjectType.TYPE_OBJECT.getInternalName()
      ) {
        return true;
      }
    }

    return false;
  }

  public getLocalVariableInAssignment(
    typeBounds: Map<string, BaseType>,
    index: number,
    offset: number,
    valueType: Type,
  ): AbstractLocalVariable;
  public getLocalVariableInAssignment(
    typeBounds: Map<string, BaseType>,
    index: number,
    offset: number,
    valueLocalVariable: AbstractLocalVariable,
  ): AbstractLocalVariable;
  public getLocalVariableInAssignment(
    typeBounds: Map<string, BaseType>,
    index: number,
    offset: number,
    value: Type | AbstractLocalVariable,
  ): AbstractLocalVariable {
    if (isLocalVariable(value)) {
      return this.getLocalVariableInVariableAssignment(
        typeBounds,
        index,
        offset,
        value,
      );
    }

    return this.getLocalVariableInTypeAssignment(
      typeBounds,
      index,
      offset,
      value,
    );
  }

  private getLocalVariableInTypeAssignment(
    typeBounds: Map<string, BaseType>,
    index: number,
    offset: number,
    valueType: Type,
  ): AbstractLocalVariable {
    const javaIndex = index | 0;
    const javaOffset = offset | 0;
    let localVariable = this.searchLocalVariable(javaIndex, javaOffset);

    if (localVariable === null) {
      this.createLocalVariableVisitor.init(javaIndex, javaOffset);
      valueType.acceptTypeArgumentVisitor(this.createLocalVariableVisitor);
      localVariable = requireJavaReference(
        this.createLocalVariableVisitor.getLocalVariable(),
      );
    } else if (
      localVariable.isAssignableFrom(typeBounds, valueType) ||
      this.isCompatible(localVariable, valueType)
    ) {
      localVariable.typeOnRight(typeBounds, valueType);
    } else if (
      !localVariable.getType().isGenericType() ||
      valueType !== ObjectType.TYPE_OBJECT
    ) {
      this.createLocalVariableVisitor.init(javaIndex, javaOffset);
      valueType.acceptTypeArgumentVisitor(this.createLocalVariableVisitor);
      localVariable = requireJavaReference(
        this.createLocalVariableVisitor.getLocalVariable(),
      );
    }

    localVariable.setToOffset(javaOffset);
    this.store(localVariable);
    return localVariable;
  }

  public getLocalVariableInNullAssignment(
    index: number,
    offset: number,
    valueType: Type,
  ): AbstractLocalVariable {
    const javaIndex = index | 0;
    const javaOffset = offset | 0;
    let localVariable = this.searchLocalVariable(javaIndex, javaOffset);

    if (localVariable === null) {
      this.createLocalVariableVisitor.init(javaIndex, javaOffset);
      valueType.acceptTypeArgumentVisitor(this.createLocalVariableVisitor);
      localVariable = requireJavaReference(
        this.createLocalVariableVisitor.getLocalVariable(),
      );
    } else {
      const type = localVariable.getType();

      if (type.getDimension() === 0 && type.isPrimitiveType()) {
        this.createLocalVariableVisitor.init(javaIndex, javaOffset);
        valueType.acceptTypeArgumentVisitor(this.createLocalVariableVisitor);
        localVariable = requireJavaReference(
          this.createLocalVariableVisitor.getLocalVariable(),
        );
      }
    }

    localVariable.setToOffset(javaOffset);
    this.store(localVariable);
    return localVariable;
  }

  private getLocalVariableInVariableAssignment(
    typeBounds: Map<string, BaseType>,
    index: number,
    offset: number,
    valueLocalVariable: AbstractLocalVariable,
  ): AbstractLocalVariable {
    const javaIndex = index | 0;
    const javaOffset = offset | 0;
    let localVariable = this.searchLocalVariable(javaIndex, javaOffset);

    if (localVariable === null) {
      this.createLocalVariableVisitor.init(javaIndex, javaOffset);
      valueLocalVariable.accept(this.createLocalVariableVisitor);
      localVariable = requireJavaReference(
        this.createLocalVariableVisitor.getLocalVariable(),
      );
    } else if (
      !localVariable.isAssignableFrom(typeBounds, valueLocalVariable) &&
      !this.isCompatible(localVariable, valueLocalVariable.getType()) &&
      (!localVariable.getType().isGenericType() ||
        valueLocalVariable.getType() !== ObjectType.TYPE_OBJECT)
    ) {
      this.createLocalVariableVisitor.init(javaIndex, javaOffset);
      valueLocalVariable.accept(this.createLocalVariableVisitor);
      localVariable = requireJavaReference(
        this.createLocalVariableVisitor.getLocalVariable(),
      );
    }

    localVariable.variableOnRight(typeBounds, valueLocalVariable);
    localVariable.setToOffset(javaOffset);
    this.store(localVariable);
    return localVariable;
  }

  public getExceptionLocalVariable(
    index: number,
    offset: number,
    type: ObjectType,
  ): AbstractLocalVariable {
    const javaIndex = index | 0;
    const javaOffset = offset | 0;
    let localVariable: AbstractLocalVariable;

    if (javaIndex === -1) {
      localVariable = new ObjectLocalVariable(
        this.typeMaker,
        javaIndex,
        javaOffset,
        type,
        null,
        true,
      );
      requireJavaReference(this.currentFrame).setExceptionLocalVariable(
        localVariable,
      );
    } else {
      const pending = this.localVariableSet.remove(javaIndex, javaOffset);

      if (pending === null) {
        localVariable = new ObjectLocalVariable(
          this.typeMaker,
          javaIndex,
          javaOffset,
          type,
          null,
          true,
        );
      } else {
        localVariable = pending;
        localVariable.setDeclared(true);
      }

      requireJavaReference(this.currentFrame).addLocalVariable(localVariable);
    }

    return localVariable;
  }

  public removeLocalVariable(localVariable: AbstractLocalVariable): void {
    const index = localVariable.getIndex();

    if (index < 0) {
      throw javaError("ArrayIndexOutOfBoundsException");
    }

    if (index < this.localVariableCache.length) {
      this.localVariableCache[index] = null;
      requireJavaReference(this.currentFrame).removeLocalVariable(localVariable);
    }
  }

  protected store(localVariable: AbstractLocalVariable): void {
    const index = localVariable.getIndex();

    if (index < 0) {
      throw javaError("ArrayIndexOutOfBoundsException");
    }

    if (index >= this.localVariableCache.length) {
      const newLength = Math.imul(index, 2);

      if (newLength < 0) {
        throw javaError("NegativeArraySizeException");
      }

      const previous = this.localVariableCache;
      this.localVariableCache =
        new Array<AbstractLocalVariable | null>(newLength).fill(null);

      for (let slot = 0; slot < previous.length; slot++) {
        this.localVariableCache[slot] = previous[slot] as
          | AbstractLocalVariable
          | null;
      }
    }

    this.localVariableCache[index] = localVariable;

    if (localVariable.getFrame() === null) {
      requireJavaReference(this.currentFrame).addLocalVariable(localVariable);
    }
  }

  public containsName(name: string): boolean {
    return this.names.has(name);
  }

  public make(containsLineNumber: boolean, typeMaker: TypeMaker): void {
    requireJavaReference(this.currentFrame).updateLocalVariableInForStatements(
      typeMaker,
    );
    requireJavaReference(this.currentFrame).createNames(this.blackListNames);
    requireJavaReference(this.currentFrame).createDeclarations(
      containsLineNumber,
    );
  }

  public getFormalParameters(): FormalParameters | null {
    return this.formalParameters;
  }

  public pushFrame(statements: Statements): void {
    const parent = this.currentFrame;
    this.currentFrame = new Frame(this.currentFrame, statements);
    requireJavaReference(parent).addChild(this.currentFrame);
  }

  public popFrame(): void {
    requireJavaReference(this.currentFrame).close();
    this.currentFrame = requireJavaReference(this.currentFrame).getParent();
  }

  protected static searchCommonParentFrame(
    first: Frame | null,
    second: Frame | null,
  ): Frame | null {
    return searchCommonParentFrame(first, second);
  }

  public changeFrame(localVariable: AbstractLocalVariable): void {
    const frame = LocalVariableMaker.searchCommonParentFrame(
      requireJavaReference(localVariable).getFrame(),
      this.currentFrame,
    );

    if (requireJavaReference(localVariable).getFrame() !== frame) {
      requireJavaReference(
        requireJavaReference(localVariable).getFrame(),
      ).removeLocalVariable(localVariable);
      requireJavaReference(frame).addLocalVariable(localVariable);
    }
  }
}
