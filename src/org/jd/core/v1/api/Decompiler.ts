import type { Loader } from "./loader/Loader.ts";
import type { Printer } from "./printer/Printer.ts";

/** Java Map<String, Object> equivalent used by the original public API. */
export type DecompilerConfiguration = Map<string, unknown>;

/** Port of org.jd.core.v1.api.Decompiler. */
export interface Decompiler {
  decompile(loader: Loader, printer: Printer, internalName: string): void;

  decompile(
    loader: Loader,
    printer: Printer,
    internalName: string,
    configuration: DecompilerConfiguration,
  ): void;
}
