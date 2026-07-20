/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

function nullPointerException(): Error {
  const error = new Error(
    'Cannot invoke "String.length()" because "<parameter1>" is null',
  );
  error.name = "NullPointerException";
  return error;
}

export class StringUtil {
  public static escapeString(s: string): string {
    if (s === null || s === undefined) {
      throw nullPointerException();
    }

    const length = s.length;

    for (let i = 0; i < length; i++) {
      let c = s.charCodeAt(i);

      if (c === 0x5c || c === 0x22 || c < 0x20) {
        let result = s.substring(0, i);

        for (; i < length; i++) {
          c = s.charCodeAt(i);

          switch (c) {
            case 0x5c:
              result += "\\\\";
              break;
            case 0x08:
              result += "\\b";
              break;
            case 0x0c:
              result += "\\f";
              break;
            case 0x0a:
              result += "\\n";
              break;
            case 0x0d:
              result += "\\r";
              break;
            case 0x09:
              result += "\\t";
              break;
            case 0x22:
              result += '\\"';
              break;
            default:
              if (c < 0x20) {
                result +=
                  "\\0" +
                  String.fromCharCode(0x30 + (c >> 3)) +
                  String.fromCharCode(0x30 + (c & 7));
              } else {
                result += s.charAt(i);
              }
          }
        }

        return result;
      }
    }

    return s;
  }
}
