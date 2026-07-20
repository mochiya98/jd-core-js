import bat from "@shikijs/langs/bat";
import csv from "@shikijs/langs/csv";
import css from "@shikijs/langs/css";
import html from "@shikijs/langs/html";
import java from "@shikijs/langs/java";
import javascript from "@shikijs/langs/javascript";
import json from "@shikijs/langs/json";
import markdown from "@shikijs/langs/markdown";
import shellscript from "@shikijs/langs/shellscript";
import sql from "@shikijs/langs/sql";
import typescript from "@shikijs/langs/typescript";
import xml from "@shikijs/langs/xml";
import yaml from "@shikijs/langs/yaml";
import darkPlus from "@shikijs/themes/dark-plus";
import type { ShikiTransformer } from "shiki";
import { createHighlighterCore } from "shiki/core";
import { createJavaScriptRegexEngine } from "shiki/engine/javascript";

import type {
  SerializedSyntaxHighlightError,
  SyntaxHighlightWorkerRequest,
  SyntaxHighlightWorkerResponse,
} from "./SyntaxHighlightProtocol.js";

interface WorkerEndpoint {
  onmessage: ((event: MessageEvent<SyntaxHighlightWorkerRequest>) => void) | null;
  postMessage(message: SyntaxHighlightWorkerResponse): void;
}

const endpoint = globalThis as unknown as WorkerEndpoint;

const lineTargetsTransformer: ShikiTransformer = {
  name: "jd-core-line-targets",
  pre(node) {
    delete node.properties.tabindex;
  },
  code(node) {
    node.children = node.children.filter(
      (child) => !(child.type === "text" && child.value === "\n"),
    );
  },
  line(node, line) {
    node.properties["data-line"] = line;
  },
};

const highlighter = createHighlighterCore({
  engine: createJavaScriptRegexEngine(),
  themes: [darkPlus],
  langs: [
    bat,
    csv,
    css,
    html,
    java,
    javascript,
    json,
    markdown,
    shellscript,
    sql,
    typescript,
    xml,
    yaml,
  ],
});

function serializeError(error: unknown): SerializedSyntaxHighlightError {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack ?? null,
    };
  }
  return {
    name: "Error",
    message: String(error),
    stack: null,
  };
}

async function highlight(
  request: SyntaxHighlightWorkerRequest,
): Promise<string> {
  const instance = await highlighter;
  try {
    return instance.codeToHtml(request.source, {
      lang: request.language,
      theme: "dark-plus",
      transformers: [lineTargetsTransformer],
    });
  } catch {
    return instance.codeToHtml(request.source, {
      lang: "text",
      theme: "dark-plus",
      transformers: [lineTargetsTransformer],
    });
  }
}

endpoint.onmessage = (event): void => {
  const request = event.data;
  void highlight(request).then(
    (htmlValue) => {
      endpoint.postMessage({
        type: "highlighted",
        requestId: request.requestId,
        html: htmlValue,
      });
    },
    (error: unknown) => {
      endpoint.postMessage({
        type: "failed",
        requestId: request.requestId,
        error: serializeError(error),
      });
    },
  );
};
