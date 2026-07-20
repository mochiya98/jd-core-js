import type { Loader } from "jd-core-typescript-port";

import {
  OpenJdkJmodLoader,
  type JmodProgress,
  type JmodResolutionSummary,
} from "./OpenJdkJmodLoader.js";

/** Tries the dropped archive first, then the lazily hydrated OpenJDK loader. */
export class FallbackLoader implements Loader {
  private readonly primary: Loader;
  private readonly fallback: OpenJdkJmodLoader;

  public constructor(primary: Loader, fallback: OpenJdkJmodLoader) {
    this.primary = primary;
    this.fallback = fallback;
  }

  public canLoad(internalName: string): boolean {
    return (
      this.primary.canLoad(internalName) || this.fallback.canLoad(internalName)
    );
  }

  public load(internalName: string): Uint8Array | null {
    if (this.primary.canLoad(internalName)) {
      const primaryBytes = this.primary.load(internalName);
      if (primaryBytes !== null) {
        return primaryBytes;
      }
    }

    return this.fallback.load(internalName);
  }

  public resolveFallback(
    onProgress?: (progress: JmodProgress) => void,
  ): Promise<JmodResolutionSummary> {
    return this.fallback.resolvePending(onProgress);
  }
}
