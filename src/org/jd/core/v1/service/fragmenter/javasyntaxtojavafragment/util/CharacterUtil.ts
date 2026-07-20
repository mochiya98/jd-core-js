/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

export class CharacterUtil {
  public static escapeChar(c: number): string {
    const value = c | 0;

    switch (value) {
      case 0x5c:
        return "\\\\";
      case 0x08:
        return "\\b";
      case 0x0c:
        return "\\f";
      case 0x0a:
        return "\\n";
      case 0x0d:
        return "\\r";
      case 0x09:
        return "\\t";
      case 0x27:
        return "\\'";
      case 173:
        return CharacterUtil.unicode(value);
      default:
        if (value < 0x20) {
          return (
            "\\0" +
            String.fromCharCode(0x30 + (value >> 3)) +
            String.fromCharCode(0x30 + (value & 7))
          );
        }
        if (value < 127) {
          return String.fromCharCode(value);
        }
        if (value < 161) {
          return CharacterUtil.unicode(value);
        }
        return String.fromCharCode(value);
    }
  }

  private static unicode(c: number): string {
    const buffer = new Array<string>(6);

    buffer[0] = "\\";
    buffer[1] = "u";

    let h = c >> 12;

    buffer[2] = String.fromCharCode(h <= 9 ? h + 0x30 : h + (0x41 - 10));
    h = (c >> 8) & 15;
    buffer[3] = String.fromCharCode(h <= 9 ? h + 0x30 : h + (0x41 - 10));
    h = (c >> 4) & 15;
    buffer[4] = String.fromCharCode(h <= 9 ? h + 0x30 : h + (0x41 - 10));
    h = c & 15;
    buffer[5] = String.fromCharCode(h <= 9 ? h + 0x30 : h + (0x41 - 10));

    return buffer.join("");
  }
}
