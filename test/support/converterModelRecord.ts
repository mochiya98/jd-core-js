import { AbstractJavaSyntaxVisitor } from "../../src/org/jd/core/v1/model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import type { CompilationUnit } from "../../src/org/jd/core/v1/model/javasyntax/CompilationUnit.ts";
import { ClassDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ClassDeclaration.ts";
import { ConstructorDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ConstructorDeclaration.ts";
import { FieldDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclaration.ts";
import { InstanceInitializerDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/InstanceInitializerDeclaration.ts";
import { InterfaceDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/InterfaceDeclaration.ts";
import type { MemberDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MemberDeclaration.ts";
import { MethodDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MethodDeclaration.ts";
import { StaticInitializerDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/StaticInitializerDeclaration.ts";
import { TypeDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/TypeDeclaration.ts";
import { FormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameter.ts";
import { FormalParameters } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FormalParameters.ts";
import { AnnotationElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationElementValue.ts";
import { AnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReference.ts";
import { AnnotationReferences } from "../../src/org/jd/core/v1/model/javasyntax/reference/AnnotationReferences.ts";
import { ElementValueArrayInitializerElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValueArrayInitializerElementValue.ts";
import { ElementValuePair } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValuePair.ts";
import { ElementValuePairs } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValuePairs.ts";
import { ElementValues } from "../../src/org/jd/core/v1/model/javasyntax/reference/ElementValues.ts";
import { ExpressionElementValue } from "../../src/org/jd/core/v1/model/javasyntax/reference/ExpressionElementValue.ts";
import { ClassFileEnumDeclarationClassFileConstant } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileEnumDeclaration.ts";
import {
  SwitchStatementDefaultLabel,
  SwitchStatementExpressionLabel,
  SwitchStatementLabelBlock,
  SwitchStatementMultiLabelsBlock,
} from "../../src/org/jd/core/v1/model/javasyntax/statement/SwitchStatement.ts";
import { TryStatementResource } from "../../src/org/jd/core/v1/model/javasyntax/statement/TryStatement.ts";
import { ClassFileTryStatementCatchClause } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/statement/ClassFileTryStatement.ts";

interface Visitable {
  accept(visitor: AbstractJavaSyntaxVisitor): void;
}

class RecordingSyntaxVisitor extends AbstractJavaSyntaxVisitor {}

function javaSimpleClassName(value: object): string {
  if (value instanceof ClassFileEnumDeclarationClassFileConstant) {
    return "ClassFileConstant";
  }
  if (value instanceof ClassFileTryStatementCatchClause) {
    return "CatchClause";
  }
  if (value instanceof TryStatementResource) {
    return "Resource";
  }
  if (value instanceof SwitchStatementDefaultLabel) {
    return "DefaultLabel";
  }
  if (value instanceof SwitchStatementExpressionLabel) {
    return "ExpressionLabel";
  }
  if (value instanceof SwitchStatementLabelBlock) {
    return "LabelBlock";
  }
  if (value instanceof SwitchStatementMultiLabelsBlock) {
    return "MultiLabelsBlock";
  }

  return value.constructor.name;
}

function escapeRecord(value: unknown): string {
  return String(value)
    .replaceAll("\\", "\\\\")
    .replaceAll("|", "\\|")
    .replaceAll("\r", "\\r")
    .replaceAll("\n", "\\n");
}

function elementValueRecord(value: unknown): string {
  if (value === null || value === undefined) {
    return "null";
  }

  if (value instanceof AnnotationElementValue) {
    return annotationReferenceRecord(value);
  }

  if (value instanceof ExpressionElementValue) {
    return `ExpressionElementValue{${escapeRecord(value.getExpression())}}`;
  }

  if (value instanceof ElementValueArrayInitializerElementValue) {
    return `ElementValueArrayInitializerElementValue{${baseElementValueRecord(
      value.getElementValueArrayInitializer(),
    )}}`;
  }

  return value.constructor.name;
}

function baseElementValueRecord(value: unknown): string {
  if (value === null || value === undefined) {
    return "null";
  }

  if (value instanceof ElementValues) {
    return `[${Array.from(value, elementValueRecord).join(", ")}]`;
  }

  return elementValueRecord(value);
}

function elementValuePairRecord(pair: ElementValuePair): string {
  return `ElementValuePair{name=${escapeRecord(pair.getName())},value=${elementValueRecord(
    pair.getElementValue(),
  )}}`;
}

function elementValuePairsRecord(value: unknown): string {
  if (value === null || value === undefined) {
    return "null";
  }

  if (value instanceof ElementValuePairs) {
    return `[${Array.from(value, elementValuePairRecord).join(", ")}]`;
  }

  if (value instanceof ElementValuePair) {
    return elementValuePairRecord(value);
  }

  return value.constructor.name;
}

function annotationReferenceRecord(reference: AnnotationReference): string {
  return `${reference.constructor.name}{type=${escapeRecord(
    reference.getType(),
  )},elementValue=${elementValueRecord(
    reference.getElementValue(),
  )},elementValuePairs=${elementValuePairsRecord(
    reference.getElementValuePairs(),
  )}}`;
}

function annotationReferencesRecord(value: unknown): string {
  if (value === null || value === undefined) {
    return "null";
  }

  if (value instanceof AnnotationReferences) {
    return `[${Array.from(value, annotationReferenceRecord).join(", ")}]`;
  }

  if (value instanceof AnnotationReference) {
    return annotationReferenceRecord(value);
  }

  return value.constructor.name;
}

function formalParameterRecord(parameter: FormalParameter): string {
  let text = `${parameter.constructor.name}{`;
  const annotationReferences = parameter.getAnnotationReferences();

  if (annotationReferences !== null) {
    text += `${annotationReferencesRecord(annotationReferences)} `;
  }

  const type = parameter.getType();
  if (parameter.isVarargs()) {
    if (type === null) {
      throw new TypeError("NullPointerException");
    }
    text += `${String(type.createType((type.getDimension() - 1) | 0))}... `;
  } else {
    text += `${String(type)} `;
  }

  return `${text}${String(parameter.getName())}}`;
}

function formalParametersRecord(value: unknown): string {
  if (value === null || value === undefined) {
    return "null";
  }

  if (value instanceof FormalParameters) {
    return `[${Array.from(value, formalParameterRecord).join(", ")}]`;
  }

  if (value instanceof FormalParameter) {
    return formalParameterRecord(value);
  }

  return String(value);
}

function firstLineNumber(value: object): number | null {
  const getter = (value as { getFirstLineNumber?: unknown }).getFirstLineNumber;
  return typeof getter === "function"
    ? Number(getter.call(value))
    : null;
}

function nodeKindsForCompilationUnit(compilationUnit: CompilationUnit): string[] {
  const events: string[] = [];
  const target = new RecordingSyntaxVisitor();
  const visitor = new Proxy(target, {
    get(object, property, receiver): unknown {
      const value = Reflect.get(object, property, receiver);

      if (
        typeof property === "string" &&
        property.startsWith("visit") &&
        Object.prototype.hasOwnProperty.call(
          AbstractJavaSyntaxVisitor.prototype,
          property,
        ) &&
        typeof value === "function"
      ) {
        return (node: object): unknown => {
          events.push(javaSimpleClassName(node));
          return Reflect.apply(value, receiver, [node]);
        };
      }

      return value;
    },
  });

  visitor.visitCompilationUnit(compilationUnit);
  return events;
}

function nodeKindsForVisitable(visitable: Visitable | null): string {
  if (visitable === null) {
    return "null";
  }

  const events: string[] = [];
  const target = new RecordingSyntaxVisitor();
  const visitor = new Proxy(target, {
    get(object, property, receiver): unknown {
      const value = Reflect.get(object, property, receiver);

      if (
        typeof property === "string" &&
        property.startsWith("visit") &&
        Object.prototype.hasOwnProperty.call(
          AbstractJavaSyntaxVisitor.prototype,
          property,
        ) &&
        typeof value === "function"
      ) {
        return (node: object): unknown => {
          events.push(javaSimpleClassName(node));
          return Reflect.apply(value, receiver, [node]);
        };
      }

      return value;
    },
  });

  visitable.accept(visitor);
  return events.join(",");
}

function memberRecord(member: MemberDeclaration): string {
  const fields = [`kind=${member.constructor.name}`];

  if (member instanceof FieldDeclaration) {
    fields.push(`flags=${member.getFlags()}`);
    fields.push(`type=${escapeRecord(member.getType())}`);
    if (member.getAnnotationReferences() !== null) {
      fields.push(
        `annotations=${escapeRecord(
          annotationReferencesRecord(member.getAnnotationReferences()),
        )}`,
      );
    }
    const declarators = Array.from(member.getFieldDeclarators(), (declarator) =>
      [
        escapeRecord(declarator.getName()),
        String(declarator.getDimension()),
        nodeKindsForVisitable(declarator.getVariableInitializer() as Visitable | null),
      ].join(":"),
    );
    fields.push(`declarators=${declarators.join(",")}`);
  } else if (member instanceof MethodDeclaration) {
    fields.push(`flags=${member.getFlags()}`);
    if (member.getAnnotationReferences() !== null) {
      fields.push(
        `annotations=${escapeRecord(
          annotationReferencesRecord(member.getAnnotationReferences()),
        )}`,
      );
    }
    fields.push(`name=${escapeRecord(member.getName())}`);
    fields.push(`descriptor=${escapeRecord(member.getDescriptor())}`);
    fields.push(`firstLine=${String(firstLineNumber(member))}`);
    fields.push(`returnedType=${escapeRecord(member.getReturnedType())}`);
    fields.push(
      `parameters=${escapeRecord(formalParametersRecord(member.getFormalParameters()))}`,
    );
    fields.push(`exceptions=${escapeRecord(member.getExceptionTypes())}`);
    fields.push(
      `statementNodes=${nodeKindsForVisitable(member.getStatements() as Visitable | null)}`,
    );
  } else if (member instanceof ConstructorDeclaration) {
    fields.push(`flags=${member.getFlags()}`);
    fields.push(`descriptor=${escapeRecord(member.getDescriptor())}`);
    fields.push(`firstLine=${String(firstLineNumber(member))}`);
    fields.push(
      `parameters=${escapeRecord(formalParametersRecord(member.getFormalParameters()))}`,
    );
    fields.push(`exceptions=${escapeRecord(member.getExceptionTypes())}`);
    fields.push(
      `statementNodes=${nodeKindsForVisitable(member.getStatements() as Visitable | null)}`,
    );
  } else if (
    member instanceof StaticInitializerDeclaration ||
    member instanceof InstanceInitializerDeclaration
  ) {
    fields.push(`descriptor=${escapeRecord(member.getDescriptor())}`);
    fields.push(`firstLine=${String(firstLineNumber(member))}`);
    fields.push(
      `statementNodes=${nodeKindsForVisitable(member.getStatements() as Visitable | null)}`,
    );
  } else if (member instanceof TypeDeclaration) {
    fields.push(`flags=${member.getFlags()}`);
    fields.push(`internalName=${escapeRecord(member.getInternalTypeName())}`);
    fields.push(`name=${escapeRecord(member.getName())}`);
    fields.push(`firstLine=${String(firstLineNumber(member))}`);
  }

  return fields.join("|");
}

export function converterModelRecord(
  compilationUnit: CompilationUnit,
  internalName: string,
): string {
  const declarations = Array.from(compilationUnit.getTypeDeclarations());
  const lines = [`fixture=${escapeRecord(internalName)}`];

  for (const declaration of declarations) {
    if (!(declaration instanceof TypeDeclaration)) {
      lines.push(`type=kind=${declaration.constructor.name}`);
      continue;
    }

    const typeFields = [
      `kind=${declaration.constructor.name}`,
      `flags=${declaration.getFlags()}`,
      `internalName=${escapeRecord(declaration.getInternalTypeName())}`,
      `name=${escapeRecord(declaration.getName())}`,
      `firstLine=${String(firstLineNumber(declaration))}`,
    ];

    if (declaration.getAnnotationReferences() !== null) {
      typeFields.push(
        `annotations=${escapeRecord(
          annotationReferencesRecord(declaration.getAnnotationReferences()),
        )}`,
      );
    }

    if (declaration instanceof InterfaceDeclaration) {
      typeFields.push(`typeParameters=${escapeRecord(declaration.getTypeParameters())}`);
      typeFields.push(`interfaces=${escapeRecord(declaration.getInterfaces())}`);
    }
    if (declaration instanceof ClassDeclaration) {
      typeFields.push(`superType=${escapeRecord(declaration.getSuperType())}`);
    }

    lines.push(`type=${typeFields.join("|")}`);
    const body = declaration.getBodyDeclaration();
    if (body !== null) {
      let index = 0;
      for (const member of body.getMemberDeclarations()) {
        lines.push(`member[${index}]=${memberRecord(member)}`);
        index++;
      }
    }
  }

  lines.push(`nodes=${nodeKindsForCompilationUnit(compilationUnit).join(",")}`);
  return `${lines.join("\n")}\n`;
}
