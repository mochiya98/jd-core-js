import { readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "rolldown";

const projectRoot = dirname(fileURLToPath(import.meta.url));
const licenseBanner = `/*! JD-Core TypeScript Port | Copyright (c) 2008-2019 Emmanuel Dupuy. | SPDX-License-Identifier: GPL-3.0-only | See LICENSE and NOTICE for complete terms and attribution. */`;
const manifest = JSON.parse(
  readFileSync(join(projectRoot, "package-surface.json"), "utf8"),
);

function artifactPair(consumerForm) {
  const pair = manifest.javascriptArtifactMatrix.find(
    (candidate) => candidate.consumerForm === consumerForm,
  );

  if (pair === undefined) {
    throw new Error(`Missing JavaScript artifact pair: ${consumerForm}`);
  }

  return pair;
}

function outputPath(path) {
  return resolve(projectRoot, path.replace(/\/$/u, ""));
}

const input = resolve(projectRoot, manifest.packageIdentity.sourceEntryPoint);
const tsconfig = join(projectRoot, "tsconfig.json");
const preserveModulesRoot = join(projectRoot, "src");
const esmTree = artifactPair("esm-module-tree");
const esmBundle = artifactPair("esm-single-file");
const commonJsBundle = artifactPair("commonjs-single-file");
const umdBundle = artifactPair("umd-single-file");

rmSync(join(projectRoot, "dist"), { recursive: true, force: true });

export default defineConfig([
  {
    input,
    tsconfig,
    output: {
      banner: licenseBanner,
      dir: outputPath(esmTree.regular),
      format: "es",
      minify: false,
      preserveModules: true,
      preserveModulesRoot,
    },
  },
  {
    input,
    tsconfig,
    output: {
      banner: licenseBanner,
      dir: outputPath(esmTree.minified),
      format: "es",
      minify: true,
      preserveModules: true,
      preserveModulesRoot,
    },
  },
  {
    input,
    tsconfig,
    output: {
      banner: licenseBanner,
      file: outputPath(esmBundle.regular),
      codeSplitting: false,
      format: "es",
      minify: false,
    },
  },
  {
    input,
    tsconfig,
    output: {
      banner: licenseBanner,
      file: outputPath(esmBundle.minified),
      codeSplitting: false,
      format: "es",
      minify: true,
    },
  },
  {
    input,
    tsconfig,
    output: {
      banner: licenseBanner,
      file: outputPath(commonJsBundle.regular),
      codeSplitting: false,
      format: "cjs",
      minify: false,
    },
  },
  {
    input,
    tsconfig,
    output: {
      banner: licenseBanner,
      file: outputPath(commonJsBundle.minified),
      codeSplitting: false,
      format: "cjs",
      minify: true,
    },
  },
  {
    input,
    tsconfig,
    output: {
      banner: licenseBanner,
      file: outputPath(umdBundle.regular),
      codeSplitting: false,
      format: "umd",
      minify: false,
      name: manifest.packageIdentity.umdGlobalName,
    },
  },
  {
    input,
    tsconfig,
    output: {
      banner: licenseBanner,
      file: outputPath(umdBundle.minified),
      codeSplitting: false,
      format: "umd",
      minify: true,
      name: manifest.packageIdentity.umdGlobalName,
    },
  },
]);
