import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { Attribute } from "../../src/org/jd/core/v1/model/classfile/attribute/Attribute.ts";
import { AttributeCode } from "../../src/org/jd/core/v1/model/classfile/attribute/AttributeCode.ts";
import type { BaseFormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseFormalParameter.ts";
import { BodyDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BodyDeclaration.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import { DeclarationFlag } from "../../src/org/jd/core/v1/model/javasyntax/declaration/Declaration.ts";
import type { MethodDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/MethodDeclaration.ts";
import { ByteCodeStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/ByteCodeStatement.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import type { Type } from "../../src/org/jd/core/v1/model/javasyntax/type/Type.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";
import type { ControlFlowGraph } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/cfg/ControlFlowGraph.ts";
import { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { ByteCodeWriter } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ByteCodeWriter.ts";
import { ControlFlowGraphGotoReducer } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ControlFlowGraphGotoReducer.ts";
import { ControlFlowGraphLoopReducer } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ControlFlowGraphLoopReducer.ts";
import { ControlFlowGraphMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ControlFlowGraphMaker.ts";
import { ControlFlowGraphReducer } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ControlFlowGraphReducer.ts";
import { ExceptionUtil } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/ExceptionUtil.ts";
import { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { StatementMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/StatementMaker.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";
import { CreateInstructionsVisitor } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/visitor/CreateInstructionsVisitor.ts";

interface MutableDeclarationState {
  flags: number;
  statements: BaseStatement | null;
  formalParameters: BaseFormalParameter | null;
}

interface DeclarationOptions {
  readonly classFile: ClassFile;
  readonly method: Method;
  readonly flags?: number;
  readonly parameterTypes?: BaseType | null;
  readonly bodyDeclaration?: ClassFileBodyDeclaration | null;
  readonly returnedType?: Type | null;
  readonly onAccept?: (visitor: DeclarationVisitor) => void;
  readonly onSetStatements?: (statements: BaseStatement | null) => void;
  readonly onSetFormalParameters?: (
    formalParameters: BaseFormalParameter | null,
  ) => void;
  readonly onSetFlags?: (flags: number) => void;
}

function createDeclaration(
  options: DeclarationOptions,
): {
  readonly declaration: ClassFileConstructorOrMethodDeclaration;
  readonly state: MutableDeclarationState;
} {
  const state: MutableDeclarationState = {
    flags: options.flags ?? 0,
    statements: null,
    formalParameters: null,
  };

  const declaration = {
    accept(visitor: DeclarationVisitor): void {
      options.onAccept?.(visitor);
    },
    getFirstLineNumber: () => 0,
    getFlags: () => state.flags,
    setFlags(flags: number): void {
      state.flags = flags | 0;
      options.onSetFlags?.(state.flags);
    },
    getClassFile: () => options.classFile,
    getMethod: () => options.method,
    getTypeParameters: () => null as BaseTypeParameter | null,
    getParameterTypes: () => options.parameterTypes ?? null,
    getReturnedType: () => options.returnedType ?? null,
    getBodyDeclaration: () => options.bodyDeclaration ?? null,
    getBindings: () => null as Map<string | null, TypeArgument | null> | null,
    getTypeBounds: () => new Map<string | null, BaseType | null>(),
    setFormalParameters(formalParameters: BaseFormalParameter | null): void {
      state.formalParameters = formalParameters;
      options.onSetFormalParameters?.(formalParameters);
    },
    getStatements: () => state.statements,
    setStatements(statements: BaseStatement | null): void {
      state.statements = statements;
      options.onSetStatements?.(statements);
    },
    isClassDeclaration: () => false,
  } as unknown as ClassFileConstructorOrMethodDeclaration;

  return { declaration, state };
}

function createClassFile(accessFlags = 0): ClassFile {
  return new ClassFile(
    52,
    0,
    accessFlags,
    "p/Owner",
    null,
    null,
    null,
    null,
    null,
  );
}

function createTypeMaker(): TypeMaker {
  return new TypeMaker({ canLoad: () => false, load: () => null });
}

function unnamedObjectType(): BaseType {
  const type = {
    isList: () => false,
    getFirst(): Type {
      return type as unknown as Type;
    },
    getLast(): Type {
      return type as unknown as Type;
    },
    getList(): DefaultList<Type> {
      throw new Error("unused");
    },
    size: () => 1,
    iterator() {
      let hasNext = true;
      return {
        hasNext: () => hasNext,
        next: () => {
          hasNext = false;
          return type as unknown as Type;
        },
        remove: () => {
          throw new Error("unused");
        },
      };
    },
    *[Symbol.iterator](): Iterator<Type> {
      yield type as unknown as Type;
    },
    acceptTypeVisitor: () => {},
    acceptTypeArgumentVisitor: () => {},
    isGenericType: () => false,
    isInnerObjectType: () => false,
    isObjectType: () => true,
    isPrimitiveType: () => false,
    isTypes: () => false,
    getOuterType: () => type as unknown as Type,
    getInternalName: () => "p/Synthetic",
    getName: () => null,
    getDescriptor: () => "Lp/Synthetic;",
    getDimension: () => 0,
    createType: () => type as unknown as Type,
    isTypeArgumentAssignableFrom: () => false,
    isTypeArgumentList: () => false,
    getTypeArgumentFirst: () => type as unknown as TypeArgument,
    getTypeArgumentList: () => new DefaultList<TypeArgument>(),
    typeArgumentSize: () => 1,
    isGenericTypeArgument: () => false,
    isInnerObjectTypeArgument: () => false,
    isObjectTypeArgument: () => true,
    isPrimitiveTypeArgument: () => false,
    isWildcardExtendsTypeArgument: () => false,
    isWildcardSuperTypeArgument: () => false,
    isWildcardTypeArgument: () => false,
    getType: () => type as unknown as Type,
  };

  return type as unknown as BaseType;
}

interface StaticMaker {
  make(method: Method): ControlFlowGraph | null;
}

interface StaticReducer {
  reduce(cfg: ControlFlowGraph): void;
}

interface StaticBooleanReducer {
  reduce(cfg: ControlFlowGraph): boolean;
}

interface StaticWriter {
  write(prefix: string | null, method: Method): string | null;
}

interface StaticExceptionPrinter {
  printStackTrace(error: Error): boolean;
}

interface LocalVariableMakerPrototype {
  make(containsLineNumber: boolean, typeMaker: TypeMaker): void;
  getFormalParameters(): BaseFormalParameter | null;
}

interface StatementMakerPrototype {
  make(cfg: ControlFlowGraph): Statements;
}

function withPatchedPipeline(
  patch: (restore: () => void) => void,
): void {
  const maker = ControlFlowGraphMaker as unknown as StaticMaker;
  const gotoReducer = ControlFlowGraphGotoReducer as unknown as StaticReducer;
  const loopReducer = ControlFlowGraphLoopReducer as unknown as StaticReducer;
  const reducer = ControlFlowGraphReducer as unknown as StaticBooleanReducer;
  const writer = ByteCodeWriter as unknown as StaticWriter;
  const exceptionPrinter = ExceptionUtil as unknown as StaticExceptionPrinter;
  const localPrototype =
    LocalVariableMaker.prototype as unknown as LocalVariableMakerPrototype;
  const statementPrototype =
    StatementMaker.prototype as unknown as StatementMakerPrototype;

  const originals = {
    make: maker.make,
    gotoReduce: gotoReducer.reduce,
    loopReduce: loopReducer.reduce,
    reduce: reducer.reduce,
    write: writer.write,
    printStackTrace: exceptionPrinter.printStackTrace,
    localMake: localPrototype.make,
    getFormalParameters: localPrototype.getFormalParameters,
    statementMake: statementPrototype.make,
  };

  let restored = false;
  const restore = (): void => {
    if (restored) return;
    restored = true;
    maker.make = originals.make;
    gotoReducer.reduce = originals.gotoReduce;
    loopReducer.reduce = originals.loopReduce;
    reducer.reduce = originals.reduce;
    writer.write = originals.write;
    exceptionPrinter.printStackTrace = originals.printStackTrace;
    localPrototype.make = originals.localMake;
    localPrototype.getFormalParameters = originals.getFormalParameters;
    statementPrototype.make = originals.statementMake;
  };

  try {
    patch(restore);
  } finally {
    restore();
  }
}

test("CreateInstructionsVisitor visits synthetic, bridge, accessor, and unnamed-parameter methods before ordinary methods", () => {
  const classFile = createClassFile();
  const events: string[] = [];
  const method = (name: string): Method => new Method(0, name, "()V", null, null);
  const make = (
    name: string,
    flags: number,
    parameterTypes: BaseType | null = null,
  ) =>
    createDeclaration({
      classFile,
      method: method(name),
      flags,
      parameterTypes,
      onAccept: () => events.push(name),
    });

  const synthetic = make("synthetic", DeclarationFlag.SYNTHETIC);
  const ordinary = make("ordinary", 0);
  const accessor = make("access$100", DeclarationFlag.STATIC);
  const bridge = make("bridge", DeclarationFlag.BRIDGE);
  const unnamed = make("unnamed", 0, unnamedObjectType());
  const staticOrdinary = make("staticOrdinary", DeclarationFlag.STATIC);

  const body = new ClassFileBodyDeclaration(classFile, null, null, null);
  body.setMethodDeclarations(
    new DefaultList([
      synthetic.declaration,
      ordinary.declaration,
      accessor.declaration,
      bridge.declaration,
      unnamed.declaration,
      staticOrdinary.declaration,
    ]),
  );

  new CreateInstructionsVisitor(createTypeMaker()).visitBodyDeclaration(body);

  assert.deepEqual(events, [
    "synthetic",
    "access$100",
    "bridge",
    "unnamed",
    "ordinary",
    "staticOrdinary",
  ]);
  assert.equal(
    accessor.state.flags,
    DeclarationFlag.STATIC | DeclarationFlag.BRIDGE,
  );
  assert.equal(unnamed.state.flags, DeclarationFlag.SYNTHETIC);
});


test("CreateInstructionsVisitor stops the first pass after an unnamed scalar parameter", () => {
  const classFile = createClassFile();
  const events: string[] = [];
  const make = (
    name: string,
    flags: number,
    parameterTypes: BaseType | null = null,
  ) =>
    createDeclaration({
      classFile,
      method: new Method(0, name, "()V", null, null),
      flags,
      parameterTypes,
      onAccept: () => events.push(name),
    });

  const ordinaryBefore = make("ordinaryBefore", 0);
  const unnamed = make("unnamed", 0, unnamedObjectType());
  const laterBridge = make("laterBridge", DeclarationFlag.BRIDGE);
  const ordinaryAfter = make("ordinaryAfter", 0);
  const body = new ClassFileBodyDeclaration(classFile, null, null, null);
  body.setMethodDeclarations(
    new DefaultList([
      ordinaryBefore.declaration,
      unnamed.declaration,
      laterBridge.declaration,
      ordinaryAfter.declaration,
    ]),
  );

  new CreateInstructionsVisitor(createTypeMaker()).visitBodyDeclaration(body);

  assert.deepEqual(events, ["unnamed", "ordinaryBefore", "ordinaryAfter"]);
  assert.equal(unnamed.state.flags, DeclarationFlag.SYNTHETIC);
});

test("CreateInstructionsVisitor runs CFG construction and reducers in Java order before local-variable finalization", () => {
  withPatchedPipeline(() => {
    const events: string[] = [];
    const cfg = {} as ControlFlowGraph;
    const statements = new Statements();
    const formalParameters = {} as BaseFormalParameter;
    const code = new AttributeCode(
      1,
      1,
      new Uint8Array([177]),
      [],
      new Map<string | null, Attribute | null>([["LineNumberTable", {}]]),
    );
    const method = new Method(
      Constants.ACC_STATIC,
      "m",
      "()V",
      new Map<string | null, Attribute | null>([["Code", code]]),
      null,
    );
    const classFile = createClassFile();
    const body = new ClassFileBodyDeclaration(classFile, null, null, null);
    const { declaration, state } = createDeclaration({
      classFile,
      method,
      bodyDeclaration: body,
      onSetStatements: () => events.push("set-statements"),
      onSetFormalParameters: () => events.push("set-formals"),
    });

    (ControlFlowGraphMaker as unknown as StaticMaker).make = () => {
      events.push("cfg");
      return cfg;
    };
    (ControlFlowGraphGotoReducer as unknown as StaticReducer).reduce = () => {
      events.push("goto");
    };
    (ControlFlowGraphLoopReducer as unknown as StaticReducer).reduce = () => {
      events.push("loop");
    };
    (ControlFlowGraphReducer as unknown as StaticBooleanReducer).reduce = () => {
      events.push("reduce");
      return true;
    };
    (
      StatementMaker.prototype as unknown as StatementMakerPrototype
    ).make = () => {
      events.push("statement-maker");
      return statements;
    };
    (
      LocalVariableMaker.prototype as unknown as LocalVariableMakerPrototype
    ).make = (containsLineNumber, suppliedTypeMaker) => {
      events.push(`locals:${String(containsLineNumber)}`);
      assert.equal(suppliedTypeMaker, typeMaker);
    };
    (
      LocalVariableMaker.prototype as unknown as LocalVariableMakerPrototype
    ).getFormalParameters = () => {
      events.push("get-formals");
      return formalParameters;
    };

    const typeMaker = createTypeMaker();
    new CreateInstructionsVisitor(typeMaker).visitMethodDeclaration(
      declaration as unknown as MethodDeclaration,
    );

    assert.deepEqual(events, [
      "cfg",
      "goto",
      "loop",
      "reduce",
      "statement-maker",
      "set-statements",
      "locals:true",
      "get-formals",
      "set-formals",
    ]);
    assert.equal(state.statements, statements);
    assert.equal(state.formalParameters, formalParameters);
  });
});

test("CreateInstructionsVisitor uses byte-code fallback without evaluating the assertion-only stack trace", () => {
  withPatchedPipeline(() => {
    const events: string[] = [];
    const code = new AttributeCode(1, 1, new Uint8Array([255]), [], null);
    const method = new Method(
      Constants.ACC_STATIC,
      "broken",
      "()V",
      new Map<string | null, Attribute | null>([["Code", code]]),
      null,
    );
    const classFile = createClassFile();
    const { declaration, state } = createDeclaration({
      classFile,
      method,
      onSetStatements: () => events.push("set-statements"),
      onSetFormalParameters: () => events.push("set-formals"),
    });

    (ControlFlowGraphMaker as unknown as StaticMaker).make = () => {
      events.push("cfg");
      throw new Error("broken cfg");
    };
    (ExceptionUtil as unknown as StaticExceptionPrinter).printStackTrace = () => {
      events.push("print-stack");
      return true;
    };
    (ByteCodeWriter as unknown as StaticWriter).write = () => {
      events.push("byte-code-writer");
      return "// byte code";
    };
    (
      LocalVariableMaker.prototype as unknown as LocalVariableMakerPrototype
    ).make = (containsLineNumber) => {
      events.push(`locals:${String(containsLineNumber)}`);
    };
    (
      LocalVariableMaker.prototype as unknown as LocalVariableMakerPrototype
    ).getFormalParameters = () => null;

    new CreateInstructionsVisitor(createTypeMaker()).visitMethodDeclaration(
      declaration as unknown as MethodDeclaration,
    );

    assert.deepEqual(events, [
      "cfg",
      "byte-code-writer",
      "set-statements",
      "locals:false",
      "set-formals",
    ]);
    assert.ok(state.statements instanceof ByteCodeStatement);
    assert.equal(state.statements.getText(), "// byte code");
  });
});


test("CreateInstructionsVisitor uses byte-code fallback when the CFG reducer rejects the graph", () => {
  withPatchedPipeline(() => {
    const events: string[] = [];
    const cfg = {} as ControlFlowGraph;
    const code = new AttributeCode(1, 1, new Uint8Array([177]), [], null);
    const method = new Method(
      Constants.ACC_STATIC,
      "unreduced",
      "()V",
      new Map<string | null, Attribute | null>([["Code", code]]),
      null,
    );
    const classFile = createClassFile();
    const { declaration, state } = createDeclaration({
      classFile,
      method,
      onSetStatements: () => events.push("set-statements"),
      onSetFormalParameters: () => events.push("set-formals"),
    });

    (ControlFlowGraphMaker as unknown as StaticMaker).make = () => {
      events.push("cfg");
      return cfg;
    };
    (ControlFlowGraphGotoReducer as unknown as StaticReducer).reduce = () => {
      events.push("goto");
    };
    (ControlFlowGraphLoopReducer as unknown as StaticReducer).reduce = () => {
      events.push("loop");
    };
    (ControlFlowGraphReducer as unknown as StaticBooleanReducer).reduce = () => {
      events.push("reduce");
      return false;
    };
    (ByteCodeWriter as unknown as StaticWriter).write = () => {
      events.push("byte-code-writer");
      return "// unreduced";
    };
    (
      StatementMaker.prototype as unknown as StatementMakerPrototype
    ).make = () => {
      throw new Error("must not create statements when reduction fails");
    };
    (
      LocalVariableMaker.prototype as unknown as LocalVariableMakerPrototype
    ).make = (containsLineNumber) => {
      events.push(`locals:${String(containsLineNumber)}`);
    };
    (
      LocalVariableMaker.prototype as unknown as LocalVariableMakerPrototype
    ).getFormalParameters = () => null;

    new CreateInstructionsVisitor(createTypeMaker()).visitMethodDeclaration(
      declaration as unknown as MethodDeclaration,
    );

    assert.deepEqual(events, [
      "cfg",
      "goto",
      "loop",
      "reduce",
      "byte-code-writer",
      "set-statements",
      "locals:false",
      "set-formals",
    ]);
    assert.ok(state.statements instanceof ByteCodeStatement);
    assert.equal(state.statements.getText(), "// unreduced");
  });
});

test("CreateInstructionsVisitor preserves the Java ClassCastException for a non-class-file body", () => {
  const body = new BodyDeclaration("p/Owner", null as never);

  assert.throws(
    () =>
      new CreateInstructionsVisitor(createTypeMaker()).visitBodyDeclaration(
        body,
      ),
    (error: unknown) =>
      error instanceof Error && error.name === "ClassCastException",
  );
});

test("CreateInstructionsVisitor finalizes no-code methods and clears interface public/abstract flags", () => {
  withPatchedPipeline(() => {
    const events: string[] = [];
    const formalParameters = {} as BaseFormalParameter;
    const method = new Method(Constants.ACC_STATIC, "m", "()V", null, null);
    const classFile = createClassFile(Constants.ACC_INTERFACE);
    const { declaration, state } = createDeclaration({
      classFile,
      method,
      flags:
        DeclarationFlag.PUBLIC |
        DeclarationFlag.ABSTRACT |
        DeclarationFlag.FINAL,
      onSetFormalParameters: () => events.push("set-formals"),
      onSetFlags: () => events.push("set-flags"),
    });

    (
      LocalVariableMaker.prototype as unknown as LocalVariableMakerPrototype
    ).make = (containsLineNumber) => {
      events.push(`locals:${String(containsLineNumber)}`);
    };
    (
      LocalVariableMaker.prototype as unknown as LocalVariableMakerPrototype
    ).getFormalParameters = () => {
      events.push("get-formals");
      return formalParameters;
    };
    (ControlFlowGraphMaker as unknown as StaticMaker).make = () => {
      throw new Error("must not construct a CFG without Code");
    };

    new CreateInstructionsVisitor(createTypeMaker()).visitMethodDeclaration(
      declaration as unknown as MethodDeclaration,
    );

    assert.deepEqual(events, [
      "locals:false",
      "get-formals",
      "set-formals",
      "set-flags",
    ]);
    assert.equal(state.formalParameters, formalParameters);
    assert.equal(state.statements, null);
    assert.equal(state.flags, DeclarationFlag.FINAL);
  });
});
