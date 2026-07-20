function arrayIndexOutOfBounds(index: number, length: number): Error {
  const error = new Error(`Index ${index} out of bounds for length ${length}`);
  error.name = "ArrayIndexOutOfBoundsException";
  return error;
}

/** Port of org.jd.core.v1.util.DefaultStack. */
export class DefaultStack<E> {
  protected elements: Array<E | null>;
  protected head: number;

  public constructor();
  public constructor(other: DefaultStack<E>);
  public constructor(other?: DefaultStack<E>) {
    if (other === undefined) {
      this.elements = new Array<E | null>(16).fill(null);
      this.head = 0;
      return;
    }

    this.elements = other.elements.slice();
    this.head = other.head;
  }

  public clear(): void {
    this.head = 0;
  }

  public size(): number {
    return this.head;
  }

  public isEmpty(): boolean {
    return this.head === 0;
  }

  public copy(other: DefaultStack<unknown>): void {
    if (other.head < 0) {
      const error = new Error(`arraycopy: length ${other.head} is negative`);
      error.name = "ArrayIndexOutOfBoundsException";
      throw error;
    }

    if (this.elements.length < other.head) {
      this.elements = new Array<E | null>(other.head).fill(null);
    }

    for (let index = 0; index < other.head; index++) {
      this.elements[index] = other.elements[index] as E | null;
    }

    this.head = other.head;
  }

  public push(expression: E): void {
    if (this.head === this.elements.length) {
      const expanded = new Array<E | null>(this.elements.length * 2).fill(null);

      for (let index = 0; index < this.elements.length; index++) {
        expanded[index] = this.elements[index] as E | null;
      }

      this.elements = expanded;
    }

    const index = this.head++;
    this.checkArrayIndex(index);
    this.elements[index] = expression;
  }

  public pop(): E {
    const index = --this.head;
    this.checkArrayIndex(index);
    const element = this.elements[index] as E;
    this.elements[index] = null;
    return element;
  }

  public peek(): E {
    const index = this.head - 1;
    this.checkArrayIndex(index);
    return this.elements[index] as E;
  }

  public replace(old: E, nevv: E): void {
    let index = this.head - 1;

    while (index >= 0 && this.elements[index] === old) {
      this.elements[index] = nevv;
      index--;
    }
  }

  public toString(): string {
    let text = `Stack{head=${this.head}, elements=[`;

    if (this.head > 0) {
      text += String(this.elements[0]);

      for (let index = 1; index < this.head; index++) {
        text += `, ${String(this.elements[index])}`;
      }
    }

    return `${text}]}`;
  }

  private checkArrayIndex(index: number): void {
    if (index < 0 || index >= this.elements.length) {
      throw arrayIndexOutOfBounds(index, this.elements.length);
    }
  }
}
