import type { DecompiledSource } from "./SourcePrinter.js";

export interface DecompileProgress {
  readonly message: string;
}

export interface SerializedClassReference {
  readonly artifactId: string;
  readonly entryPath: string;
  readonly internalName: string;
  readonly displayName: string;
}

export type DecompilerWorkerRequest =
  | {
      readonly type: "configure";
      readonly requestId: number;
      readonly standardLibraryBaseUrl: string;
    }
  | {
      readonly type: "register-artifact";
      readonly requestId: number;
      readonly artifactId: string;
      readonly name: string;
      readonly blob: Blob;
    }
  | {
      readonly type: "unregister-artifact";
      readonly requestId: number;
      readonly artifactId: string;
    }
  | {
      readonly type: "clear-artifacts";
      readonly requestId: number;
    }
  | {
      readonly type: "decompile";
      readonly requestId: number;
      readonly reference: SerializedClassReference;
    };

export interface SerializedError {
  readonly name: string;
  readonly message: string;
  readonly stack: string | null;
}

export type DecompilerWorkerResponse =
  | {
      readonly type: "progress";
      readonly requestId: number;
      readonly progress: DecompileProgress;
    }
  | {
      readonly type: "acknowledged";
      readonly requestId: number;
    }
  | {
      readonly type: "decompiled";
      readonly requestId: number;
      readonly source: string;
      readonly locations: DecompiledSource["locations"];
      readonly folds: DecompiledSource["folds"];
    }
  | {
      readonly type: "failed";
      readonly requestId: number;
      readonly error: SerializedError;
    };
