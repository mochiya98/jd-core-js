import assert from "node:assert/strict";
import test from "node:test";

import { AbstractJavaSyntaxVisitor } from "../../src/org/jd/core/v1/model/javasyntax/AbstractJavaSyntaxVisitor.ts";
import { CompilationUnit } from "../../src/org/jd/core/v1/model/javasyntax/CompilationUnit.ts";
import { ClassDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ClassDeclaration.ts";
import { TypeDeclarations } from "../../src/org/jd/core/v1/model/javasyntax/declaration/TypeDeclarations.ts";

class RecordingVisitor extends AbstractJavaSyntaxVisitor {
  public readonly events: string[] = [];

  public override visitCompilationUnit(compilationUnit: CompilationUnit): void {
    this.events.push("compilationUnit");
    super.visitCompilationUnit(compilationUnit);
  }

  public override visitTypeDeclarations(declarations: TypeDeclarations): void {
    this.events.push("typeDeclarations");
    super.visitTypeDeclarations(declarations);
  }

  public override visitClassDeclaration(declaration: ClassDeclaration): void {
    this.events.push(`class:${String(declaration.getName())}`);
    super.visitClassDeclaration(declaration);
  }
}

test("CompilationUnit retains the root declaration and aggregate traversal preserves order", () => {
  const first = new ClassDeclaration(0, "sample/First", "First", null);
  const second = new ClassDeclaration(0, "sample/Second", "Second", null);
  const declarations = new TypeDeclarations([first, second]);
  const compilationUnit = new CompilationUnit(declarations);
  const visitor = new RecordingVisitor();

  assert.equal(compilationUnit.getTypeDeclarations(), declarations);

  visitor.visitCompilationUnit(compilationUnit);

  assert.deepEqual(visitor.events, [
    "compilationUnit",
    "typeDeclarations",
    "class:First",
    "class:Second",
  ]);
});
