import assert from "node:assert/strict";
import test from "node:test";

import { ClassFile } from "../../src/org/jd/core/v1/model/classfile/ClassFile.ts";
import { Constants } from "../../src/org/jd/core/v1/model/classfile/Constants.ts";
import { Method } from "../../src/org/jd/core/v1/model/classfile/Method.ts";
import type { DeclarationVisitor } from "../../src/org/jd/core/v1/model/javasyntax/declaration/DeclarationVisitor.ts";
import type { BaseFormalParameter } from "../../src/org/jd/core/v1/model/javasyntax/declaration/BaseFormalParameter.ts";
import type { BaseStatement } from "../../src/org/jd/core/v1/model/javasyntax/statement/BaseStatement.ts";
import { Statements } from "../../src/org/jd/core/v1/model/javasyntax/statement/Statements.ts";
import type { BaseType } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseType.ts";
import type { BaseTypeParameter } from "../../src/org/jd/core/v1/model/javasyntax/type/BaseTypeParameter.ts";
import type { TypeArgument } from "../../src/org/jd/core/v1/model/javasyntax/type/TypeArgument.ts";
import type { ClassFileBodyDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileBodyDeclaration.ts";
import type { ClassFileConstructorOrMethodDeclaration } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/javasyntax/declaration/ClassFileConstructorOrMethodDeclaration.ts";
import { Frame } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/model/localvariable/Frame.ts";
import { LocalVariableMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/LocalVariableMaker.ts";
import { TypeMaker } from "../../src/org/jd/core/v1/service/converter/classfiletojavasyntax/util/TypeMaker.ts";

class LoggingFrame extends Frame {
  private readonly log: string[];

  public constructor(parent: Frame, log: string[]) {
    super(parent, new Statements());
    this.log = log;
  }

  public override updateLocalVariableInForStatements(_typeMaker: TypeMaker): void {
    this.log.push("update");
  }

  public override createNames(_parentNames: Set<string>): void {
    this.log.push("names");
  }

  public override createDeclarations(containsLineNumber: boolean): void {
    this.log.push(`declarations:${String(containsLineNumber)}`);
  }
}

class InspectableLocalVariableMaker extends LocalVariableMaker {
  public rootFrame(): Frame {
    assert.ok(this.currentFrame !== null);
    return this.currentFrame;
  }

  public setCurrentFrame(frame: Frame): void {
    this.currentFrame = frame;
  }

  public seedName(name: string): void {
    this.names.add(name);
  }
}

class SwappingFrame extends Frame {
  private readonly maker: InspectableLocalVariableMaker;
  private readonly replacement: Frame;
  private readonly log: string[];

  public constructor(
    maker: InspectableLocalVariableMaker,
    replacement: Frame,
    log: string[],
  ) {
    super(null, new Statements());
    this.maker = maker;
    this.replacement = replacement;
    this.log = log;
  }

  public override updateLocalVariableInForStatements(_typeMaker: TypeMaker): void {
    this.log.push("update:original");
    this.maker.setCurrentFrame(this.replacement);
  }

  public override createNames(_parentNames: Set<string>): void {
    this.log.push("names:original");
  }

  public override createDeclarations(_containsLineNumber: boolean): void {
    this.log.push("declarations:original");
  }
}

function declaration(
  classFile: ClassFile,
  method: Method,
): ClassFileConstructorOrMethodDeclaration {
  let statements: BaseStatement | null = null;

  return {
    accept(_visitor: DeclarationVisitor): void {},
    getFirstLineNumber: () => 0,
    getFlags: () => 0,
    setFlags: (_value: number) => {},
    getClassFile: () => classFile,
    getMethod: () => method,
    getTypeParameters: () => null as BaseTypeParameter | null,
    getParameterTypes: () => null,
    getReturnedType: () => null,
    getBodyDeclaration: () => null as ClassFileBodyDeclaration | null,
    getBindings: () => null as Map<string | null, TypeArgument | null> | null,
    getTypeBounds: () => new Map<string | null, BaseType | null>(),
    setFormalParameters: (_value: BaseFormalParameter | null) => {},
    getStatements: () => statements,
    setStatements: (value: BaseStatement | null) => {
      statements = value;
    },
    isClassDeclaration: () => false,
  } as unknown as ClassFileConstructorOrMethodDeclaration;
}

function createMaker(): {
  readonly maker: InspectableLocalVariableMaker;
  readonly typeMaker: TypeMaker;
} {
  const typeMaker = new TypeMaker({ canLoad: () => false, load: () => null });
  const method = new Method(Constants.ACC_STATIC, "m", "()V", null, null);
  const classFile = new ClassFile(
    52,
    0,
    0,
    "p/Owner",
    "java/lang/Object",
    null,
    null,
    [method],
    null,
  );

  return {
    maker: new InspectableLocalVariableMaker(
      typeMaker,
      declaration(classFile, method),
      false,
    ),
    typeMaker,
  };
}

test("LocalVariableMaker.make delegates through the root frame in Java order", () => {
  const { maker, typeMaker } = createMaker();
  const log: string[] = [];
  const root = maker.rootFrame();
  root.addChild(new LoggingFrame(root, log));

  maker.make(true, typeMaker);

  assert.deepEqual(log, ["update", "names", "declarations:true"]);
});

test("LocalVariableMaker.containsName reports only names recorded by bootstrap", () => {
  const { maker } = createMaker();
  maker.seedName("value");

  assert.equal(maker.containsName("value"), true);
  assert.equal(maker.containsName("Value"), false);
});

test("LocalVariableMaker.make re-reads the current frame between Java calls", () => {
  const { maker, typeMaker } = createMaker();
  const log: string[] = [];
  const replacement = new LoggingFrame(maker.rootFrame(), log);
  const original = new SwappingFrame(maker, replacement, log);
  maker.setCurrentFrame(original);

  maker.make(false, typeMaker);

  assert.deepEqual(log, [
    "update:original",
    "names",
    "declarations:false",
  ]);
});
