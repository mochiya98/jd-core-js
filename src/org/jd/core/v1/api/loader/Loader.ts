/**
 * Port of org.jd.core.v1.api.loader.Loader.
 *
 * The API remains synchronous because the Java API is synchronous. A missing
 * class may be represented by null, matching the behavior used by JD-Core.
 */
export interface Loader {
  canLoad(internalName: string): boolean;

  load(internalName: string): Uint8Array | null;
}
