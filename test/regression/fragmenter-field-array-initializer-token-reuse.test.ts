import assert from "node:assert/strict";
import test from "node:test";

import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";
import type { Fragment } from "../../src/org/jd/core/v1/model/fragment/Fragment.ts";
import { ImportsFragment } from "../../src/org/jd/core/v1/model/javafragment/ImportsFragment.ts";
import { TokensFragment } from "../../src/org/jd/core/v1/model/javafragment/TokensFragment.ts";
import { ArrayVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ArrayVariableInitializer.ts";
import { ExpressionVariableInitializer } from "../../src/org/jd/core/v1/model/javasyntax/declaration/ExpressionVariableInitializer.ts";
import { FieldDeclaration } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclaration.ts";
import { FieldDeclarator } from "../../src/org/jd/core/v1/model/javasyntax/declaration/FieldDeclarator.ts";
import { StringConstantExpression } from "../../src/org/jd/core/v1/model/javasyntax/expression/StringConstantExpression.ts";
import { ObjectType } from "../../src/org/jd/core/v1/model/javasyntax/type/ObjectType.ts";
import { DeclarationToken } from "../../src/org/jd/core/v1/model/token/DeclarationToken.ts";
import { CompilationUnitVisitor } from "../../src/org/jd/core/v1/service/fragmenter/javasyntaxtojavafragment/visitor/CompilationUnitVisitor.ts";

class EmptyLoader implements Loader {
  public canLoad(_internalName: string): boolean {
    return false;
  }

  public load(_internalName: string): Uint8Array | null {
    return null;
  }
}

class ExposedCompilationUnitVisitor extends CompilationUnitVisitor {
  public constructor() {
    super(new EmptyLoader(), "sample/Owner", 51, new ImportsFragment(0));
  }

  public emit(declaration: FieldDeclaration): readonly Fragment[] {
    declaration.accept(this);
    return Array.from(this.fragments);
  }
}

test("field array initializers do not re-emit the pre-initializer token list", () => {
  const initializer = new ArrayVariableInitializer(ObjectType.TYPE_STRING);
  initializer.add(
    new ExpressionVariableInitializer(new StringConstantExpression("0")),
  );
  const declaration = new FieldDeclaration(
    0,
    ObjectType.TYPE_STRING.createType(1),
    new FieldDeclarator("values", initializer),
  );

  const fragments = new ExposedCompilationUnitVisitor().emit(declaration);
  const declarationTokens = fragments
    .filter((fragment): fragment is TokensFragment => fragment instanceof TokensFragment)
    .flatMap((fragment) => Array.from(fragment.getTokens()))
    .filter(
      (token): token is DeclarationToken =>
        token instanceof DeclarationToken &&
        token.getType() === DeclarationToken.FIELD,
    );

  assert.deepEqual(
    declarationTokens.map((token) => token.getName()),
    ["values"],
  );
});
