/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { DefaultList, JavaIterator } from "../../../util/DefaultList.ts";
import { AnnotationReference } from "./AnnotationReference.ts";
import type { BaseElementValuePair } from "./BaseElementValuePair.ts";
import type { ElementValue } from "./ElementValue.ts";
import type { ReferenceVisitor } from "./ReferenceVisitor.ts";
import type { ObjectType } from "../type/ObjectType.ts";

function javaError(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function requireAnnotationReference(
  annotationReference: AnnotationReference | null | undefined,
): AnnotationReference {
  if (annotationReference === null || annotationReference === undefined) {
    throw javaError("NullPointerException");
  }

  return annotationReference;
}

function copyType(
  annotationReference: AnnotationReference | null | undefined,
): ObjectType | null {
  return requireAnnotationReference(annotationReference).getType();
}

function copyElementValue(
  annotationReference: AnnotationReference | null | undefined,
): ElementValue | null {
  return requireAnnotationReference(annotationReference).getElementValue();
}

function copyElementValuePairs(
  annotationReference: AnnotationReference | null | undefined,
): BaseElementValuePair | null {
  return requireAnnotationReference(annotationReference).getElementValuePairs();
}

export class AnnotationElementValue
  extends AnnotationReference
  implements ElementValue
{
  public constructor(annotationReference: AnnotationReference) {
    super(
      copyType(annotationReference),
      copyElementValue(annotationReference),
      copyElementValuePairs(annotationReference),
      AnnotationElementValue.copyConstructorToken,
    );
  }

  public isList(): boolean {
    return false;
  }

  public getFirst(): ElementValue {
    return this;
  }

  public getLast(): ElementValue {
    return this;
  }

  public getList(): DefaultList<ElementValue> {
    throw javaError("UnsupportedOperationException");
  }

  public size(): number {
    return 1;
  }

  public iterator(): JavaIterator<ElementValue> {
    let hasNext = true;
    const value: ElementValue = this;

    return {
      hasNext: (): boolean => hasNext,
      next: (): ElementValue => {
        if (hasNext) {
          hasNext = false;
          return value;
        }

        throw javaError("NoSuchElementException");
      },
      remove: (): void => {
        throw javaError("UnsupportedOperationException");
      },
    };
  }

  public [Symbol.iterator](): Iterator<ElementValue> {
    const iterator = this.iterator();

    return {
      next: (): IteratorResult<ElementValue> => {
        if (!iterator.hasNext()) {
          return { done: true, value: undefined };
        }

        return { done: false, value: iterator.next() };
      },
    };
  }

  public override accept(visitor: ReferenceVisitor): void {
    visitor.visitAnnotationElementValue(this);
  }

  public override toString(): string {
    return `AnnotationElementValue{type=${String(this.type)}, elementValue=${String(this.elementValue)}, elementValuePairs=${String(this.elementValuePairs)}}`;
  }
}
