import type { Token } from "../../src/org/jd/core/v1/model/token/Token.ts";
import type { TokenVisitor } from "../../src/org/jd/core/v1/model/token/TokenVisitor.ts";

export const tokenDispatchMethods = [
  "visitBooleanConstantToken",
  "visitCharacterConstantToken",
  "visitDeclarationToken",
  "visitEndBlockToken",
  "visitEndMarkerToken",
  "visitKeywordToken",
  "visitLineNumberToken",
  "visitNewLineToken",
  "visitNumericConstantToken",
  "visitReferenceToken",
  "visitStartBlockToken",
  "visitStartMarkerToken",
  "visitStringConstantToken",
  "visitTextToken",
] as const;

export type TokenDispatchMethod = (typeof tokenDispatchMethods)[number];

export interface TokenDispatchCall {
  readonly method: TokenDispatchMethod;
  readonly token: Token;
}

export function createRecordingTokenVisitor(): {
  readonly calls: TokenDispatchCall[];
  readonly visitor: TokenVisitor;
} {
  const calls: TokenDispatchCall[] = [];
  const visitor = Object.fromEntries(
    tokenDispatchMethods.map((method) => [
      method,
      (token: Token) => {
        calls.push({ method, token });
      },
    ]),
  ) as unknown as TokenVisitor;

  return { calls, visitor };
}

export function createTokenDispatchProbe(method: TokenDispatchMethod): Token {
  return {
    accept(visitor) {
      const methods = visitor as unknown as Record<
        TokenDispatchMethod,
        (token: Token) => void
      >;
      methods[method](this);
    },
  };
}
