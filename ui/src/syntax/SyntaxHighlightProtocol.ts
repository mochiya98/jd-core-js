import type { CodeLanguage } from "../model/types.js";

export interface SerializedSyntaxHighlightError {
  readonly name: string;
  readonly message: string;
  readonly stack: string | null;
}

export interface SyntaxHighlightWorkerRequest {
  readonly type: "highlight";
  readonly requestId: number;
  readonly source: string;
  readonly language: CodeLanguage;
}

export type SyntaxHighlightWorkerResponse =
  | {
      readonly type: "highlighted";
      readonly requestId: number;
      readonly html: string;
    }
  | {
      readonly type: "failed";
      readonly requestId: number;
      readonly error: SerializedSyntaxHighlightError;
    };
