const identityTokens = new WeakMap<readonly unknown[], number>();
let nextIdentityToken = 1;

/** Reproduces the observable shape of Java String[] Object.toString(). */
export function javaStringArrayObjectToString(value: readonly unknown[]): string {
  let token = identityTokens.get(value);

  if (token === undefined) {
    token = nextIdentityToken;
    nextIdentityToken = (nextIdentityToken + 1) >>> 0;
    if (nextIdentityToken === 0) {
      nextIdentityToken = 1;
    }
    identityTokens.set(value, token);
  }

  return `[Ljava.lang.String;@${token.toString(16)}`;
}
