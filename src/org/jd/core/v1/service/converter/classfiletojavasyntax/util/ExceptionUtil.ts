/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

function javaError(name: string, message: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.util.ExceptionUtil. */
export class ExceptionUtil {
  public static printStackTrace(throwable: Error): boolean {
    if (throwable === null) {
      throw javaError(
        "NullPointerException",
        'Cannot invoke "java.lang.Throwable.printStackTrace()" because "<parameter1>" is null',
      );
    }
    if (!(throwable instanceof Error)) {
      throw new TypeError("ExceptionUtil.printStackTrace requires an Error");
    }

    const stack =
      typeof throwable.stack === "string"
        ? throwable.stack
        : throwable.toString();
    process.stderr.write(stack.endsWith("\n") ? stack : `${stack}\n`);
    return true;
  }
}
