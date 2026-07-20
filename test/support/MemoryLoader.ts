import type { Loader } from "../../src/org/jd/core/v1/api/loader/Loader.ts";

/** Minimal deterministic Loader for unit and contract tests. */
export class MemoryLoader implements Loader {
  private readonly classes: ReadonlyMap<string, Uint8Array>;

  public constructor(classes: ReadonlyMap<string, Uint8Array> = new Map()) {
    this.classes = classes;
  }

  public canLoad(internalName: string): boolean {
    return this.classes.has(internalName);
  }

  public load(internalName: string): Uint8Array | null {
    return this.classes.get(internalName) ?? null;
  }
}
