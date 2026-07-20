import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = join(dirname(fileURLToPath(import.meta.url)), "..", "..");
const typeDirectoryUrl = pathToFileURL(
  join(projectRoot, "src/org/jd/core/v1/model/javasyntax/type/"),
).href;

const firstImports = [
  "PrimitiveType.ts",
  "ObjectType.ts",
  "InnerObjectType.ts",
  "GenericType.ts",
  "WildcardTypeArgument.ts",
];

test("each core type public module can initialize the runtime first", () => {
  for (const firstImport of firstImports) {
    const script = `
      const base = ${JSON.stringify(typeDirectoryUrl)};
      await import(base + ${JSON.stringify(firstImport)});
      const { PrimitiveType } = await import(base + "PrimitiveType.ts");
      const { ObjectType } = await import(base + "ObjectType.ts");
      const { InnerObjectType } = await import(base + "InnerObjectType.ts");
      const { GenericType } = await import(base + "GenericType.ts");
      const { WildcardTypeArgument } = await import(base + "WildcardTypeArgument.ts");

      const outer = ObjectType.TYPE_OBJECT;
      const inner = new InnerObjectType("example/I", "example.I", "I", outer);
      const observations = {
        intIdentity: PrimitiveType.getPrimitiveType("I") === PrimitiveType.TYPE_INT,
        intArray: PrimitiveType.TYPE_INT.createType(2).getDescriptor(),
        classWildcardIdentity:
          ObjectType.TYPE_CLASS_WILDCARD.getTypeArguments() ===
          WildcardTypeArgument.WILDCARD_TYPE_ARGUMENT,
        innerOuterIdentity: inner.getOuterType() === outer,
        generic: new GenericType("T", 1).toString(),
      };
      process.stdout.write(JSON.stringify(observations));
    `;
    const execution = spawnSync(
      process.execPath,
      ["--experimental-strip-types", "--input-type=module", "--eval", script],
      { encoding: "utf8" },
    );

    assert.equal(
      execution.status,
      0,
      `${firstImport} failed to initialize first:\n${execution.stdout}${execution.stderr}`,
    );
    assert.deepEqual(JSON.parse(execution.stdout), {
      intIdentity: true,
      intArray: "[[I",
      classWildcardIdentity: true,
      innerOuterIdentity: true,
      generic: "GenericType{T, dimension=1}",
    });
  }
});
