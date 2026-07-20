import assert from "node:assert/strict";
import test from "node:test";

import { TokensFragment } from "../../src/org/jd/core/v1/model/javafragment/TokensFragment.ts";
import { TextToken } from "../../src/org/jd/core/v1/model/token/TextToken.ts";
import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import { TokenizeJavaFragmentVisitor } from "../../src/org/jd/core/v1/service/tokenizer/javafragmenttotoken/visitor/TokenizeJavaFragmentVisitor.ts";
import { DefaultList } from "../../src/org/jd/core/v1/util/DefaultList.ts";

class ExplicitTokensFragment extends TokensFragment {
  public constructor(tokens: DefaultList<Token>) {
    super(0, tokens);
  }
}

test("tokenizer reports Java NullPointerException after prior token output", () => {
  const fragment = new ExplicitTokensFragment(new DefaultList<Token>([
    TextToken.COMMA,
    null as unknown as Token,
  ]));
  const visitor = new TokenizeJavaFragmentVisitor(0);

  assert.throws(
    () => fragment.accept(visitor),
    (error: unknown) =>
      error instanceof Error && error.name === "NullPointerException",
  );
  assert.deepEqual(visitor.getTokens().toArray(), [TextToken.COMMA]);
});
