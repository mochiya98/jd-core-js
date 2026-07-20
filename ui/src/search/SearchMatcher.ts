import type { SearchMatchRange } from "./SearchIndexProtocol.js";

export interface SymbolMatch {
  readonly ranges: readonly SearchMatchRange[];
  readonly rank: number;
  readonly start: number;
  readonly span: number;
}

export interface CompiledSearchMatcher {
  readonly normalizedQuery: string;
  match(symbol: string): SymbolMatch | null;
}

function escapeRegularExpression(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, "\\$&");
}

function isSymbolBoundary(symbol: string, offset: number): boolean {
  if (offset <= 0) {
    return true;
  }
  return /[.$/#:\s(\[]/u.test(symbol[offset - 1]!);
}

export function compileSearchMatcher(query: string): CompiledSearchMatcher {
  const normalizedQuery = query.toLowerCase();
  const expression = new RegExp(escapeRegularExpression(query), "isu");

  return {
    normalizedQuery,
    match(symbol): SymbolMatch | null {
      const match = expression.exec(symbol);
      if (match === null) {
        return null;
      }

      const start = match.index;
      const end = start + match[0].length;
      const exact = start === 0 && end === symbol.length;
      const prefix = start === 0;
      return {
        ranges: [{ start, end }],
        rank: exact ? 0 : prefix ? 1 : isSymbolBoundary(symbol, start) ? 2 : 3,
        start,
        span: match[0].length,
      };
    },
  };
}
