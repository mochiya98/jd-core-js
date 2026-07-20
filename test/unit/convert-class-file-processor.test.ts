import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import { Field } from "../../src/org/jd/core/v1/model/classfile/Field.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import { AttributeConstantValue } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeConstantValue.ts";
import { AttributeLineNumberTable } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeLineNumberTable.ts";
import { AttributeModule } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeModule.ts";
import { AttributeSignature } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeSignature.ts";
import { LineNumber } from "../../src/org/jd/core/v1/model/classfile/attribute/LineNumber.ts";
import { ModuleInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/ModuleInfo.ts";
import { PackageInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/PackageInfo.ts";
import { ServiceInfo } from "../../src/org/jd/core/v1/model/classfile/attribute/ServiceInfo.ts";
import { Constant } from "../../src/org/jd/core/v1/model/classfile/constant/Constant.ts";
import { ConstantDouble } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantDouble.ts";
import { ConstantFloat } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantFloat.ts";
import { ConstantInteger } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantInteger.ts";
import { ConstantLong } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantLong.ts";
import { ConstantUtf8 } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantUtf8.ts";
import { ConstantValue } from "../../src/org/jd/core/v1/model/classfile/constant/ConstantValue.ts";
import { CompilationUnit } from "../../src/org/jd/core/v1/model/javasyntax/CompilationUnit.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import { ModuleDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ModuleDeclaration.ts";
import { DoubleConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/DoubleConstantExpression.ts";
import { FloatConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/FloatConstantExpression.ts";
import { IntegerConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/IntegerConstantExpression.ts";
import { LongConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/LongConstantExpression.ts";
import { StringConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/StringConstantExpression.ts";
import type { BaseAnnotationReference } from "../../src/org/jd/core/v1/model/javasyntax/reference/BaseAnnotationReference.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import { GenericType } from "../../src/org/jd/core/v1/model/javasyntax/type/GenericType.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { PrimitiveType } from "../../src/org/jd/core/v1/model/javasyntax/type/PrimitiveType.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { TypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameter.ts";
import { TypeParameterWithTypeBounds } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameterWithTypeBounds.ts";
import { TypeParameters } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeParameters.ts";
import { Message } from "../../src/org/jd/core/v1/model/message/Message.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import { ClassFileAnnotationDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileAnnotationDeclaration.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import { ClassFileClassDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileClassDeclaration.ts";
import { ClassFileConstructorDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ClassFileEnumDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileEnumDeclaration.ts";
import { ClassFileFieldDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileFieldDeclaration.ts";
import { ClassFileInterfaceDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileInterfaceDeclaration.ts";
import { ClassFileMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileMethodDeclaration.ts";
import { ClassFileStaticInitializerDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileStaticInitializerDeclaration.ts";
import type { ClassFileTypeDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileTypeDeclaration.ts";
import { ConvertClassFileException } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/processor/ConvertClassFileException.ts";
import { ConvertClassFileProcessor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/processor/ConvertClassFileProcessor.ts";
import { AnnotationConverter } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/AnnotationConverter.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class RejectingLoader implements Loader {
  public canLoad(_internalName: string): boolean {
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    return null;
  }
}

function attributes(
  ...entries: readonly (readonly [string, Attribute])[]
): Map<string | null, Attribute | null> {
  return new Map(entries);
}

function classFile(
  internalName: string,
  accessFlags = 0,
  fields: (Field | null)[] | null = null,
  methods: (Method | null)[] | null = null,
  classAttributes: Map<string | null, Attribute | null> | null = null,
): ClassFile {
  return new ClassFile(
    52,
    3,
    accessFlags,
    internalName,
    "java/lang/Object",
    null,
    fields,
    methods,
    classAttributes,
  );
}

function process(source: ClassFile, maker: TypeMaker | null = null): CompilationUnit {
  const message = new Message(source);
  message.setHeader("typeMaker", maker ?? new TypeMaker(new RejectingLoader()));
  new ConvertClassFileProcessor().process(message);
  return message.getBody<CompilationUnit>() as CompilationUnit;
}

function assertJavaError(action: () => unknown, name: string): void {
  assert.throws(action, (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.equal(error.name, name);
    return true;
  });
}

class InvalidConstant extends ConstantValue {
  public constructor(tag = Constant.CONSTANT_Class) {
    super(tag);
  }
}

class ExposedProcessor extends ConvertClassFileProcessor {
  public body(
    maker: TypeMaker,
    source: ClassFile,
    typeParameters: BaseTypeParameter | null,
    outer: ClassFileBodyDeclaration | null,
  ): ClassFileBodyDeclaration {
    return this.convertBodyDeclaration(
      maker,
      new AnnotationConverter(maker),
      source,
      typeParameters,
      outer,
    );
  }

  public initializer(field: Field, type: Type) {
    return this.convertFieldInitializer(field, type);
  }

  public module(source: ClassFile): ModuleDeclaration {
    return this.convertModuleDeclaration(source);
  }

  public classDeclaration(
    maker: TypeMaker,
    source: ClassFile,
  ): ClassFileClassDeclaration {
    return this.convertClassDeclaration(
      maker,
      new AnnotationConverter(maker),
      source,
      null,
    );
  }
}

class OrderedTypeMaker extends TypeMaker {
  private readonly events: string[];

  public constructor(events: string[]) {
    super(new RejectingLoader());
    this.events = events;
  }

  public override parseClassFileSignature(source: ClassFile) {
    this.events.push("signature");
    return super.parseClassFileSignature(source);
  }
}

class OrderedProcessor extends ConvertClassFileProcessor {
  private readonly events: string[];

  public constructor(events: string[]) {
    super();
    this.events = events;
  }

  protected override convertAnnotationReferences(
    _converter: AnnotationConverter,
    _source: ClassFile | Field | Method,
  ): BaseAnnotationReference | null {
    this.events.push("annotations");
    return null;
  }

  protected override convertBodyDeclaration(
    _parser: TypeMaker | null,
    _converter: AnnotationConverter,
    source: ClassFile,
    _typeParameters: BaseTypeParameter | null,
    outer: ClassFileBodyDeclaration | null,
  ): ClassFileBodyDeclaration {
    this.events.push("body");
    return new ClassFileBodyDeclaration(source, null, null, outer);
  }

  public convert(maker: TypeMaker, source: ClassFile): ClassFileClassDeclaration {
    return this.convertClassDeclaration(
      maker,
      new AnnotationConverter(maker),
      source,
      null,
    );
  }
}

test("ConvertClassFileProcessor converts a class and transitions message headers and body", () => {
  const source = classFile("example/Basic");
  const message = new Message(source);
  message.setHeader("typeMaker", new TypeMaker(new RejectingLoader()));

  new ConvertClassFileProcessor().process(message);

  assert.equal(message.getHeader("majorVersion"), 52);
  assert.equal(message.getHeader("minorVersion"), 3);
  const compilationUnit = message.getBody<CompilationUnit>();
  assert.ok(compilationUnit instanceof CompilationUnit);
  const declaration = compilationUnit.getTypeDeclarations();
  assert.ok(declaration instanceof ClassFileClassDeclaration);
  assert.equal(declaration.getInternalTypeName(), "example/Basic");
  assert.equal(declaration.getName(), "Basic");
});

test("ConvertClassFileProcessor preserves enum, annotation, module, interface, class dispatch priority", () => {
  const moduleAttribute = attributes([
    "Module",
    new AttributeModule("example.module", 7, "1", null, null, null, [], null),
  ]);
  const cases = [
    [Constants.ACC_ENUM | Constants.ACC_ANNOTATION | Constants.ACC_MODULE | Constants.ACC_INTERFACE, ClassFileEnumDeclaration],
    [Constants.ACC_ANNOTATION | Constants.ACC_MODULE | Constants.ACC_INTERFACE, ClassFileAnnotationDeclaration],
    [Constants.ACC_MODULE | Constants.ACC_INTERFACE, ModuleDeclaration],
    [Constants.ACC_INTERFACE, ClassFileInterfaceDeclaration],
    [0, ClassFileClassDeclaration],
  ] as const;

  for (const [flags, declarationType] of cases) {
    const source = classFile(
      `example/T${flags}`,
      flags,
      null,
      null,
      (flags & Constants.ACC_MODULE) !== 0 ? moduleAttribute : null,
    );
    assert.ok(process(source).getTypeDeclarations() instanceof declarationType);
  }
});

test("class conversion reads annotations, signature, and body in Java source order", () => {
  const events: string[] = [];
  const maker = new OrderedTypeMaker(events);
  const declaration = new OrderedProcessor(events).convert(
    maker,
    classFile("example/Ordered"),
  );

  assert.deepEqual(events, ["annotations", "signature", "body"]);
  assert.equal(declaration.getInternalTypeName(), "example/Ordered");
});

test("body conversion preserves empty, outer-shared, and type-parameter-copied map ownership", () => {
  const processor = new ExposedProcessor();
  const maker = new TypeMaker(new RejectingLoader());
  const top = processor.body(maker, classFile("example/Top"), null, null);
  const emptyBindings = top.getBindings() as Map<string | null, TypeArgument | null>;
  const emptyBounds = top.getTypeBounds() as Map<string | null, BaseType | null>;

  assert.equal(emptyBindings, emptyBounds);
  assertJavaError(() => emptyBindings.set("X", null), "UnsupportedOperationException");
  assertJavaError(() => emptyBindings.delete("X"), "UnsupportedOperationException");
  assertJavaError(() => emptyBindings.clear(), "UnsupportedOperationException");

  const outerBindings = new Map<string | null, TypeArgument | null>([
    ["O", new GenericType("O")],
  ]);
  const outerBounds = new Map<string | null, BaseType | null>([
    ["O", ObjectType.TYPE_OBJECT],
  ]);
  const outer = new ClassFileBodyDeclaration(
    classFile("example/Outer"),
    outerBindings,
    outerBounds,
    null,
  );
  const shared = processor.body(
    maker,
    classFile("example/Outer$Shared"),
    null,
    outer,
  );
  assert.equal(shared.getBindings(), outerBindings);
  assert.equal(shared.getTypeBounds(), outerBounds);

  const parameters = new TypeParameters(
    new TypeParameter("T"),
    new TypeParameterWithTypeBounds("U", ObjectType.TYPE_OBJECT),
  );
  const copied = processor.body(
    maker,
    classFile("example/Outer$Copied"),
    parameters,
    outer,
  );
  assert.notEqual(copied.getBindings(), outerBindings);
  assert.notEqual(copied.getTypeBounds(), outerBounds);
  assert.equal(copied.getBindings()?.get("O"), outerBindings.get("O"));
  assert.ok(copied.getBindings()?.get("T") instanceof GenericType);
  assert.equal((copied.getBindings()?.get("T") as GenericType).getName(), "T");
  assert.ok(copied.getBindings()?.get("U") instanceof GenericType);
  assert.equal(copied.getTypeBounds()?.get("U"), ObjectType.TYPE_OBJECT);
  assert.equal(outerBindings.has("T"), false);

  const staticChild = processor.body(
    maker,
    classFile("example/Outer$Static", Constants.ACC_STATIC),
    null,
    outer,
  );
  assert.equal(staticChild.getBindings(), emptyBindings);
  assert.equal(staticChild.getTypeBounds(), emptyBounds);
});

test("field conversion preserves all supported constant expressions and exact exception classes", () => {
  const processor = new ExposedProcessor();
  const cases = [
    [new ConstantInteger(-7), IntegerConstantExpression, -7],
    [new ConstantFloat(1.25), FloatConstantExpression, Math.fround(1.25)],
    [new ConstantLong(-9n), LongConstantExpression, -9n],
    [new ConstantDouble(2.5), DoubleConstantExpression, 2.5],
    [new ConstantUtf8("text"), StringConstantExpression, "text"],
  ] as const;

  for (const [constant, expressionType, value] of cases) {
    const field = new Field(
      0,
      "value",
      "I",
      attributes(["ConstantValue", new AttributeConstantValue(constant)]),
    );
    const initializer = processor.initializer(field, PrimitiveType.TYPE_INT);
    assert.ok(initializer !== null);
    const expression = initializer.getExpression();
    assert.ok(expression instanceof expressionType);
    if (expression instanceof IntegerConstantExpression) {
      assert.equal(expression.getIntegerValue(), value);
    } else if (expression instanceof FloatConstantExpression) {
      assert.equal(expression.getFloatValue(), value);
    } else if (expression instanceof LongConstantExpression) {
      assert.equal(expression.getLongValue(), value);
    } else if (expression instanceof DoubleConstantExpression) {
      assert.equal(expression.getDoubleValue(), value);
    } else if (expression instanceof StringConstantExpression) {
      assert.equal(expression.getStringValue(), value);
    }
  }

  assert.equal(
    processor.initializer(new Field(0, "none", "I", null), PrimitiveType.TYPE_INT),
    null,
  );
  assert.throws(
    () =>
      processor.initializer(
        new Field(
          0,
          "invalid",
          "I",
          attributes([
            "ConstantValue",
            new AttributeConstantValue(new InvalidConstant()),
          ]),
        ),
        PrimitiveType.TYPE_INT,
      ),
    (error: unknown) => {
      assert.ok(error instanceof ConvertClassFileException);
      assert.equal(error.message, "Invalid attributes");
      return true;
    },
  );
  assertJavaError(
    () =>
      processor.initializer(
        new Field(
          0,
          "cast",
          "I",
          attributes([
            "ConstantValue",
            new AttributeConstantValue(
              new InvalidConstant(Constant.CONSTANT_Integer),
            ),
          ]),
        ),
        PrimitiveType.TYPE_INT,
      ),
    "ClassCastException",
  );
  assertJavaError(
    () =>
      processor.initializer(
        new Field(
          0,
          "null",
          "I",
          attributes(["ConstantValue", new AttributeConstantValue(null)]),
        ),
        PrimitiveType.TYPE_INT,
      ),
    "NullPointerException",
  );
});

test("method conversion preserves declaration kind, first line, interface default flags, and map ownership", () => {
  const lineTable = new AttributeLineNumberTable([new LineNumber(0, 123)]);
  const code = new AttributeCode(
    0,
    0,
    null,
    null,
    attributes(["LineNumberTable", lineTable]),
  );
  const methods = [
    new Method(Constants.ACC_PUBLIC, "<init>", "()V", null, null),
    new Method(Constants.ACC_STATIC, "<clinit>", "()V", null, null),
    new Method(Constants.ACC_PUBLIC, "run", "()V", attributes(["Code", code]), null),
    new Method(
      Constants.ACC_PUBLIC,
      "generic",
      "(Ljava/lang/Object;)Ljava/lang/Object;",
      attributes([
        "Signature",
        new AttributeSignature("<T:Ljava/lang/Object;>(TT;)TT;"),
      ]),
      null,
    ),
    new Method(Constants.ACC_PUBLIC | Constants.ACC_STATIC, "staticRun", "()V", null, null),
  ];
  const declaration = process(
    classFile("example/Methods", Constants.ACC_INTERFACE, null, methods),
  ).getTypeDeclarations() as ClassFileInterfaceDeclaration;
  const body = declaration.getBodyDeclaration() as ClassFileBodyDeclaration;
  const converted = body.getMethodDeclarations() as DefaultList<
    ClassFileConstructorOrMethodDeclaration | null
  >;

  assert.ok(converted.get(0) instanceof ClassFileConstructorDeclaration);
  assert.ok(converted.get(1) instanceof ClassFileStaticInitializerDeclaration);
  const run = converted.get(2) as ClassFileMethodDeclaration;
  assert.ok(run instanceof ClassFileMethodDeclaration);
  assert.equal(run.getFirstLineNumber(), 123);
  assert.equal(run.getFlags(), DeclarationFlag.PUBLIC | DeclarationFlag.DEFAULT);
  assert.equal(run.getBindings(), body.getBindings());
  assert.equal(run.getTypeBounds(), body.getTypeBounds());

  const generic = converted.get(3) as ClassFileMethodDeclaration;
  assert.notEqual(generic.getBindings(), body.getBindings());
  assert.ok(generic.getBindings()?.get("T") instanceof GenericType);
  assert.equal((generic.getBindings()?.get("T") as GenericType).getName(), "T");

  const staticRun = converted.get(4) as ClassFileMethodDeclaration;
  assert.equal(staticRun.getBindings(), staticRun.getTypeBounds());
  assertJavaError(
    () => staticRun.getBindings()?.set("X", null),
    "UnsupportedOperationException",
  );
});

test("line-number extraction preserves null, empty, and first-entry behavior", () => {
  const emptyCode = new AttributeCode(
    0,
    0,
    null,
    null,
    attributes(["LineNumberTable", new AttributeLineNumberTable([])]),
  );
  const nullCode = new AttributeCode(
    0,
    0,
    null,
    null,
    attributes(["LineNumberTable", new AttributeLineNumberTable(null)]),
  );

  assertJavaError(
    () =>
      process(
        classFile("example/EmptyLines", 0, null, [
          new Method(0, "m", "()V", attributes(["Code", emptyCode]), null),
        ]),
      ),
    "ArrayIndexOutOfBoundsException",
  );
  assertJavaError(
    () =>
      process(
        classFile("example/NullLines", 0, null, [
          new Method(0, "m", "()V", attributes(["Code", nullCode]), null),
        ]),
      ),
    "NullPointerException",
  );
});

test("inner conversion recurses in order and deliberately treats an inner module as a class", () => {
  const outer = classFile("example/Outer");
  outer.setInnerClassFiles(
    new DefaultList(
      classFile("example/Outer$Enum", Constants.ACC_ENUM),
      classFile("example/Outer$Annotation", Constants.ACC_ANNOTATION),
      classFile("example/Outer$Interface", Constants.ACC_INTERFACE),
      classFile("example/Outer$Class"),
      classFile("example/Outer$Module", Constants.ACC_MODULE),
    ),
  );

  const declaration = process(outer).getTypeDeclarations() as ClassFileClassDeclaration;
  const body = declaration.getBodyDeclaration() as ClassFileBodyDeclaration;
  const inner = body.getInnerTypeDeclarations() as DefaultList<ClassFileTypeDeclaration | null>;
  assert.ok(inner.get(0) instanceof ClassFileEnumDeclaration);
  assert.ok(inner.get(1) instanceof ClassFileAnnotationDeclaration);
  assert.ok(inner.get(2) instanceof ClassFileInterfaceDeclaration);
  assert.ok(inner.get(3) instanceof ClassFileClassDeclaration);
  assert.ok(inner.get(4) instanceof ClassFileClassDeclaration);
  for (const nested of inner) {
    const nestedBody = nested?.getBodyDeclaration() as ClassFileBodyDeclaration;
    assert.equal(nestedBody.getOuterBodyDeclaration(), body);
    assert.equal(nestedBody.getBindings(), body.getBindings());
    assert.equal(nestedBody.getTypeBounds(), body.getTypeBounds());
  }
});

test("module conversion normalizes only null or empty component arrays and copies child arrays", () => {
  const moduleAttribute = new AttributeModule(
    "example.module",
    Constants.ACC_OPEN,
    "2",
    null,
    [],
    [new PackageInfo("example/internal", 4, null)],
    ["example/Service"],
    [new ServiceInfo("example/Service", ["example/ServiceImpl"])],
  );
  const source = classFile(
    "module-info",
    Constants.ACC_MODULE,
    null,
    null,
    attributes(["Module", moduleAttribute]),
  );
  const declaration = new ExposedProcessor().module(source);

  assert.equal(declaration.getRequires(), null);
  assert.equal(declaration.getExports(), null);
  assert.equal(declaration.getOpens()?.size(), 1);
  assert.equal(declaration.getOpens()?.get(0)?.getModuleInfoNames(), null);
  assert.deepEqual(Array.from(declaration.getUses() ?? []), ["example/Service"]);
  assert.deepEqual(
    Array.from(
      declaration.getProvides()?.get(0)?.getImplementationTypeNames() ?? [],
    ),
    ["example/ServiceImpl"],
  );

  const originalUses = moduleAttribute.getUses() as (string | null)[];
  originalUses[0] = "changed";
  assert.deepEqual(Array.from(declaration.getUses() ?? []), ["example/Service"]);

  const nullUses = new ExposedProcessor().module(
    classFile(
      "module-info",
      Constants.ACC_MODULE,
      null,
      null,
      attributes([
        "Module",
        new AttributeModule("null-uses", 0, null, null, null, null, null, null),
      ]),
    ),
  );
  assert.equal(nullUses.getUses()?.size(), 0);
});

test("failed conversion leaves version headers and body untouched", () => {
  const source = classFile("example/Failure", 0, [
    new Field(
      0,
      "bad",
      "I",
      attributes([
        "ConstantValue",
        new AttributeConstantValue(new InvalidConstant()),
      ]),
    ),
  ]);
  const message = new Message(source);
  message.setHeader("typeMaker", new TypeMaker(new RejectingLoader()));

  assert.throws(
    () => new ConvertClassFileProcessor().process(message),
    ConvertClassFileException,
  );
  assert.equal(message.getHeader("majorVersion"), null);
  assert.equal(message.getHeader("minorVersion"), null);
  assert.equal(message.getBody(), source);
});
