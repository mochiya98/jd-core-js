function arrayIndexOutOfBounds(index: number, length: number): Error {
  const error = new Error(`Index ${index} out of bounds for length ${length}`);
  error.name = "ArrayIndexOutOfBoundsException";
  return error;
}

function arraycopySourceIndexOutOfBounds(index: number, length: number): Error {
  const error = new Error(
    `arraycopy: source index ${index} out of bounds for byte[${length}]`,
  );
  error.name = "ArrayIndexOutOfBoundsException";
  return error;
}

function arraycopyLastSourceIndexOutOfBounds(
  index: number,
  length: number,
): Error {
  const error = new Error(
    `arraycopy: last source index ${index} out of bounds for byte[${length}]`,
  );
  error.name = "ArrayIndexOutOfBoundsException";
  return error;
}

function utfDataFormatException(message: string): Error {
  const error = new Error(message);
  error.name = "UTFDataFormatException";
  return error;
}

const asciiDecoder = new TextDecoder("utf-8");

/** Port of org.jd.core.v1.service.deserializer.classfile.ClassFileReader. */
export class ClassFileReader {
  public static readonly JAVA_MAGIC_NUMBER = 0xcafebabe | 0;

  protected data: Uint8Array;
  protected offset = 0;
  private readonly view: DataView;

  public constructor(data: Uint8Array) {
    this.data = data;
    this.view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  }

  public skip(length: number): void {
    this.offset += length;
  }

  public readByte(): number {
    const value = this.readUnsignedByteValue();
    return value >= 0x80 ? value - 0x100 : value;
  }

  public readUnsignedByte(): number {
    return this.readUnsignedByteValue();
  }

  public readUnsignedShort(): number {
    return (this.readUnsignedByteValue() << 8) | this.readUnsignedByteValue();
  }

  public readInt(): number {
    return (
      (this.readUnsignedByteValue() << 24) |
      (this.readUnsignedByteValue() << 16) |
      (this.readUnsignedByteValue() << 8) |
      this.readUnsignedByteValue()
    );
  }

  public readFloat(): number {
    const index = this.requireReadableBytes(4);
    return this.view.getFloat32(index, false);
  }

  public readLong(): bigint {
    const high =
      (BigInt(this.readUnsignedByteValue()) << 24n) |
      (BigInt(this.readUnsignedByteValue()) << 16n) |
      (BigInt(this.readUnsignedByteValue()) << 8n) |
      BigInt(this.readUnsignedByteValue());
    const low =
      (BigInt(this.readUnsignedByteValue()) << 24n) |
      (BigInt(this.readUnsignedByteValue()) << 16n) |
      (BigInt(this.readUnsignedByteValue()) << 8n) |
      BigInt(this.readUnsignedByteValue());

    return BigInt.asIntN(64, (high << 32n) | low);
  }

  public readDouble(): number {
    const index = this.requireReadableBytes(8);
    return this.view.getFloat64(index, false);
  }

  public readFully(target: Uint8Array): void {
    const sourceIndex = this.offset;
    const lastSourceIndex = sourceIndex + target.length;

    if (sourceIndex < 0) {
      throw arraycopySourceIndexOutOfBounds(sourceIndex, this.data.length);
    }
    if (lastSourceIndex > this.data.length) {
      throw arraycopyLastSourceIndexOutOfBounds(
        lastSourceIndex,
        this.data.length,
      );
    }

    target.set(this.data.subarray(sourceIndex, lastSourceIndex));
    this.offset = lastSourceIndex;
  }

  public readUTF8(): string {
    const utfLength = this.readUnsignedShort();
    const maxOffset = this.offset + utfLength;

    if (maxOffset <= this.data.length) {
      let index = this.offset;

      while (index < maxOffset && (this.data[index] as number) < 0x80) {
        index++;
      }

      if (index === maxOffset) {
        const result = asciiDecoder.decode(
          this.data.subarray(this.offset, maxOffset),
        );
        this.offset = maxOffset;
        return result;
      }
    }

    const characters = new Uint16Array(utfLength);
    let characterOffset = 0;

    while (this.offset < maxOffset) {
      const first = this.readUnsignedByteValue();

      switch (first >> 4) {
        case 0:
        case 1:
        case 2:
        case 3:
        case 4:
        case 5:
        case 6:
        case 7:
          characters[characterOffset++] = first;
          break;
        case 12:
        case 13: {
          if (this.offset + 1 > maxOffset) {
            throw utfDataFormatException(
              "malformed input: partial character at end",
            );
          }

          const second = this.readUnsignedByteValue();
          if ((second & 0xc0) !== 0x80) {
            throw utfDataFormatException(
              `malformed input around byte ${this.offset}`,
            );
          }

          characters[characterOffset++] =
            ((first & 0x1f) << 6) | (second & 0x3f);
          break;
        }
        case 14: {
          if (this.offset + 2 > maxOffset) {
            throw utfDataFormatException(
              "malformed input: partial character at end",
            );
          }

          const second = this.readUnsignedByteValue();
          const third = this.readUnsignedByteValue();
          if ((second & 0xc0) !== 0x80 || (third & 0xc0) !== 0x80) {
            throw utfDataFormatException(
              `malformed input around byte ${this.offset - 1}`,
            );
          }

          characters[characterOffset++] =
            ((first & 0x0f) << 12) |
            ((second & 0x3f) << 6) |
            (third & 0x3f);
          break;
        }
        default:
          throw utfDataFormatException(
            `malformed input around byte ${this.offset}`,
          );
      }
    }

    let result = "";
    for (let index = 0; index < characterOffset; index++) {
      result += String.fromCharCode(characters[index] as number);
    }
    return result;
  }

  private requireReadableBytes(length: number): number {
    const index = this.offset;
    const lastIndex = index + length;

    if (index < 0 || index >= this.data.length) {
      this.offset = index + 1;
      throw arrayIndexOutOfBounds(index, this.data.length);
    }
    if (lastIndex > this.data.length) {
      this.offset = this.data.length + 1;
      throw arrayIndexOutOfBounds(this.data.length, this.data.length);
    }

    this.offset = lastIndex;
    return index;
  }

  private readUnsignedByteValue(): number {
    const index = this.offset++;

    if (index < 0 || index >= this.data.length) {
      throw arrayIndexOutOfBounds(index, this.data.length);
    }

    return this.data[index] as number;
  }
}
