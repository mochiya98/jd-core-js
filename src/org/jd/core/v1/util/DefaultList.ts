/** Java-style iterator contract used by JD-Core collection ports. */
export interface JavaIterator<E> {
  hasNext(): boolean;
  next(): E;
  remove(): void;
}

/** Java-style bidirectional list iterator contract. */
export interface JavaListIterator<E> extends JavaIterator<E> {
  hasPrevious(): boolean;
  previous(): E;
  nextIndex(): number;
  previousIndex(): number;
  set(element: E): void;
  add(element: E): void;
}

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function isCollectionLike(value: unknown): value is Iterable<unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    Symbol.iterator in value &&
    typeof value[Symbol.iterator] === "function"
  );
}

function valuesEqual(left: unknown, right: unknown): boolean {
  if (
    left !== null &&
    (typeof left === "object" || typeof left === "function")
  ) {
    const equals = (left as { equals?: unknown }).equals;
    if (typeof equals === "function") {
      return Boolean(equals.call(left, right));
    }
  }

  return Object.is(left, right);
}

/** Port of org.jd.core.v1.util.DefaultList. */
export class DefaultList<E> implements Iterable<E> {
  private static emptyListInstance: DefaultList<unknown> | null = null;

  protected elements: E[] = [];
  protected modCount = 0;

  public constructor();
  public constructor(capacity: number);
  public constructor(collection: Iterable<E>);
  public constructor(elements: readonly E[] | null);
  public constructor(element: E, ...elements: E[]);
  public constructor(
    first?: number | Iterable<E> | readonly E[] | E | null,
    ...remaining: E[]
  ) {
    if (arguments.length === 0) {
      return;
    }

    if (arguments.length > 1) {
      this.elements.push(first as E, ...remaining);
      return;
    }

    if (typeof first === "number") {
      if (first < 0) {
        throw javaError(
          "IllegalArgumentException",
          `Illegal Capacity: ${first}`,
        );
      }
      return;
    }

    if (first === null) {
      return;
    }

    if (Array.isArray(first)) {
      this.elements.push(...(first as readonly E[]));
      return;
    }

    if (isCollectionLike(first)) {
      this.elements.push(...(first as Iterable<E>));
      return;
    }

    this.elements.push(first as E);
  }

  public size(): number {
    return this.elements.length;
  }

  public isEmpty(): boolean {
    return this.elements.length === 0;
  }

  public contains(element: E): boolean {
    return this.indexOf(element) >= 0;
  }

  public indexOf(element: E): number {
    for (let index = 0; index < this.elements.length; index++) {
      if (valuesEqual(element, this.elements[index])) {
        return index;
      }
    }

    return -1;
  }

  public lastIndexOf(element: E): number {
    for (let index = this.elements.length - 1; index >= 0; index--) {
      if (valuesEqual(element, this.elements[index])) {
        return index;
      }
    }

    return -1;
  }

  public get(index: number): E {
    this.checkElementIndex(index);
    return this.elements[index] as E;
  }

  public set(index: number, element: E): E {
    this.checkElementIndex(index);
    const previous = this.elements[index] as E;
    this.elements[index] = element;
    return previous;
  }

  public add(element: E): boolean;
  public add(index: number, element: E): void;
  public add(indexOrElement: number | E, element?: E): boolean | void {
    if (arguments.length === 1) {
      this.elements.push(indexOrElement as E);
      this.modCount++;
      return true;
    }

    const index = indexOrElement as number;
    this.checkPositionIndex(index);
    this.elements.splice(index, 0, element as E);
    this.modCount++;
  }

  public addAll(collection: Iterable<E>): boolean;
  public addAll(index: number, collection: Iterable<E>): boolean;
  public addAll(
    indexOrCollection: number | Iterable<E>,
    collection?: Iterable<E>,
  ): boolean {
    const index =
      arguments.length === 1 ? this.elements.length : (indexOrCollection as number);
    const source =
      arguments.length === 1 ? (indexOrCollection as Iterable<E>) : collection;

    this.checkPositionIndex(index);

    if (source == null) {
      throw javaError("NullPointerException");
    }

    const values = Array.from(source);
    this.modCount++;

    if (values.length === 0) {
      return false;
    }

    this.elements.splice(index, 0, ...values);
    return true;
  }

  public remove(index: number): E {
    this.checkElementIndex(index);
    const [removed] = this.elements.splice(index, 1);
    this.modCount++;
    return removed as E;
  }

  public removeElement(element: E): boolean {
    const index = this.indexOf(element);
    if (index < 0) {
      return false;
    }

    this.elements.splice(index, 1);
    this.modCount++;
    return true;
  }

  public clear(): void {
    this.modCount++;
    this.elements.length = 0;
  }

  public getFirst(): E {
    return this.get(0);
  }

  public getLast(): E {
    return this.get(this.size() - 1);
  }

  public removeFirst(): E {
    return this.remove(0);
  }

  public removeLast(): E {
    return this.remove(this.size() - 1);
  }

  public isList(): boolean {
    return true;
  }

  public getList(): DefaultList<E> {
    return this;
  }

  public equals(other: unknown): boolean {
    if (this === other) {
      return true;
    }

    if (!(other instanceof DefaultList) || this.size() !== other.size()) {
      return false;
    }

    for (let index = 0; index < this.elements.length; index++) {
      if (!valuesEqual(this.elements[index], other.elements[index])) {
        return false;
      }
    }

    return true;
  }

  public iterator(): JavaIterator<E> {
    let cursor = 0;
    let lastReturnedIndex = -1;
    let expectedModCount = this.modCount;

    return {
      hasNext: (): boolean => cursor !== this.size(),
      next: (): E => {
        this.checkForComodification(expectedModCount);

        if (cursor >= this.size()) {
          throw javaError("NoSuchElementException");
        }

        const value = this.elements[cursor] as E;
        lastReturnedIndex = cursor;
        cursor++;
        return value;
      },
      remove: (): void => {
        if (lastReturnedIndex < 0) {
          throw javaError("IllegalStateException");
        }

        this.checkForComodification(expectedModCount);
        this.remove(lastReturnedIndex);
        cursor = lastReturnedIndex;
        lastReturnedIndex = -1;
        expectedModCount = this.modCount;
      },
    };
  }

  public listIterator(index = 0): JavaListIterator<E> {
    this.checkPositionIndex(index);

    let cursor = index;
    let lastReturnedIndex = -1;
    let expectedModCount = this.modCount;

    return {
      hasNext: (): boolean => cursor !== this.size(),
      next: (): E => {
        this.checkForComodification(expectedModCount);

        if (cursor >= this.size()) {
          throw javaError("NoSuchElementException");
        }

        const value = this.elements[cursor] as E;
        lastReturnedIndex = cursor;
        cursor++;
        return value;
      },
      hasPrevious: (): boolean => cursor !== 0,
      previous: (): E => {
        this.checkForComodification(expectedModCount);
        const previousIndex = cursor - 1;

        if (previousIndex < 0) {
          throw javaError("NoSuchElementException");
        }

        cursor = previousIndex;
        lastReturnedIndex = previousIndex;
        return this.elements[previousIndex] as E;
      },
      nextIndex: (): number => cursor,
      previousIndex: (): number => cursor - 1,
      remove: (): void => {
        if (lastReturnedIndex < 0) {
          throw javaError("IllegalStateException");
        }

        this.checkForComodification(expectedModCount);
        this.remove(lastReturnedIndex);
        if (lastReturnedIndex < cursor) {
          cursor--;
        }
        lastReturnedIndex = -1;
        expectedModCount = this.modCount;
      },
      set: (element: E): void => {
        if (lastReturnedIndex < 0) {
          throw javaError("IllegalStateException");
        }

        this.checkForComodification(expectedModCount);
        this.set(lastReturnedIndex, element);
      },
      add: (element: E): void => {
        this.checkForComodification(expectedModCount);
        this.add(cursor, element);
        cursor++;
        lastReturnedIndex = -1;
        expectedModCount = this.modCount;
      },
    };
  }

  public toArray(): E[] {
    return this.elements.slice();
  }

  public sort(comparator: (left: E, right: E) => number): void {
    this.elements.sort(comparator);
    this.modCount++;
  }

  public toString(): string {
    const values: string[] = [];

    for (const element of this) {
      if ((element as unknown) === this) {
        values.push("(this Collection)");
      } else if (element === null) {
        values.push("null");
      } else {
        values.push(String(element));
      }
    }

    return `[${values.join(", ")}]`;
  }

  public [Symbol.iterator](): Iterator<E> {
    let cursor = 0;
    const expectedModCount = this.modCount;

    return {
      next: (): IteratorResult<E> => {
        this.checkForComodification(expectedModCount);
        if (cursor >= this.elements.length) {
          return { done: true, value: undefined };
        }
        return { done: false, value: this.elements[cursor++] as E };
      },
    };
  }

  public static emptyList<T>(): DefaultList<T> {
    if (DefaultList.emptyListInstance === null) {
      DefaultList.emptyListInstance = new EmptyList<unknown>();
    }

    return DefaultList.emptyListInstance as DefaultList<T>;
  }

  protected checkElementIndex(index: number): void {
    if (!Number.isInteger(index) || index < 0 || index >= this.elements.length) {
      throw javaError(
        "IndexOutOfBoundsException",
        `Index ${index} out of bounds for length ${this.elements.length}`,
      );
    }
  }

  protected checkPositionIndex(index: number): void {
    if (!Number.isInteger(index) || index < 0 || index > this.elements.length) {
      throw javaError(
        "IndexOutOfBoundsException",
        `Index ${index} out of bounds for length ${this.elements.length}`,
      );
    }
  }

  protected checkForComodification(expectedModCount: number): void {
    if (this.modCount !== expectedModCount) {
      throw javaError("ConcurrentModificationException");
    }
  }
}

class EmptyList<E> extends DefaultList<E> {
  public constructor() {
    super(0);
  }

  public override set(_index: number, _element: E): E {
    throw javaError("UnsupportedOperationException");
  }

  public override add(element: E): boolean;
  public override add(index: number, element: E): void;
  public override add(indexOrElement: number | E, element?: E): boolean | void {
    if (arguments.length === 2) {
      throw javaError("UnsupportedOperationException");
    }

    return super.add(indexOrElement as E);
  }

  public override remove(_index: number): E {
    throw javaError("UnsupportedOperationException");
  }

  public override iterator(): JavaIterator<E> {
    return this as unknown as JavaIterator<E>;
  }

  public override [Symbol.iterator](): Iterator<E> {
    return [][Symbol.iterator]();
  }

  public hasNext(): boolean {
    return false;
  }

  public next(): E {
    throw javaError("NoSuchElementException");
  }
}
