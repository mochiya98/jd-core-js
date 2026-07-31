import type { Loader } from "jd-core-typescript-port";

import type { ClassFileMetadata } from "../archive/ClassFileMetadata.js";
import type { SourceFold } from "../decompiler/SourcePrinter.js";

export type TreeNodeKind =
  | "artifact"
  | "directory"
  | "file"
  | "class"
  | "field"
  | "constructor"
  | "method"
  | "error";

export type CodeLanguage =
  | "bat"
  | "csv"
  | "css"
  | "html"
  | "java"
  | "javascript"
  | "json"
  | "markdown"
  | "shellscript"
  | "sql"
  | "text"
  | "typescript"
  | "xml"
  | "yaml";

export type SourceTarget =
  | {
      readonly kind: "class";
      readonly internalName: string;
    }
  | {
      readonly kind: "field";
      readonly internalName: string;
      readonly name: string;
      readonly descriptor: string;
    }
  | {
      readonly kind: "constructor";
      readonly internalName: string;
      readonly descriptor: string;
    }
  | {
      readonly kind: "method";
      readonly internalName: string;
      readonly name: string;
      readonly descriptor: string;
    };

export interface ClassReference {
  readonly id: string;
  readonly artifactId: string;
  readonly entryPath: string;
  readonly internalName: string;
  readonly displayName: string;
  createLoader(): Loader;
  loadMetadata(): ClassFileMetadata;
}

export interface FileReference {
  readonly id: string;
  readonly artifactId: string;
  readonly entryPath: string;
  readonly displayName: string;
  readonly byteLength: number;
  readBytes(): Uint8Array;
}

export interface TreeNode {
  readonly id: string;
  readonly label: string;
  readonly kind: TreeNodeKind;
  readonly relativePath?: string;
  readonly details?: string;
  readonly defaultExpanded?: boolean;
  readonly children?: readonly TreeNode[];
  readonly loadChildren?: () => Promise<readonly TreeNode[]>;
  readonly classReference?: ClassReference;
  readonly fileReference?: FileReference;
  readonly sourceTarget?: SourceTarget;
}

export interface ClassEntryResolution {
  readonly reference: ClassReference;
  readonly target: SourceTarget;
}

export interface LoadedArtifact {
  readonly id: string;
  readonly name: string;
  readonly byteLength: number;
  readonly root: TreeNode;
  readonly classCount: number;
  readonly classes: readonly ClassReference[];
  resolveClassEntry(entryPath: string): ClassEntryResolution | null;
}

export type SourceTabStatus = "loading" | "ready" | "error";
export type SourceTabContentKind = "text" | "binary";

export interface SourceTab {
  readonly id: string;
  readonly artifactId: string;
  readonly classReference: ClassReference | null;
  readonly title: string;
  readonly subtitle: string;
  readonly relativePath: string;
  readonly status: SourceTabStatus;
  readonly statusText: string;
  readonly contentKind: SourceTabContentKind;
  readonly language: CodeLanguage;
  readonly text: string;
  readonly highlightedHtml: string | null;
  readonly bytes: Uint8Array | null;
  readonly error: string | null;
  readonly locations: Readonly<Record<string, number>>;
  readonly folds: readonly SourceFold[];
  readonly revealTarget: SourceTarget | null;
  readonly revealLine: number | null;
  readonly revealRequestId: number;
}
