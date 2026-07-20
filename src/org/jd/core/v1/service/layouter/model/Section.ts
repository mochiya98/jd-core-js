/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { FixedFragment } from "../../../model/fragment/FixedFragment.ts";
import type { FlexibleFragment } from "../../../model/fragment/FlexibleFragment.ts";
import { DefaultList } from "../../../util/DefaultList.ts";
import type { VisitorsHolder } from "../util/VisitorsHolder.ts";
import type { AbstractSearchMovableBlockFragmentVisitor } from "../visitor/AbstractSearchMovableBlockFragmentVisitor.ts";
import type { AbstractStoreMovableBlockFragmentIndexVisitorAbstract } from "../visitor/AbstractStoreMovableBlockFragmentIndexVisitorAbstract.ts";

function javaError(name: string, message?: string): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

class AutoGrowthList implements Iterable<DefaultList<FlexibleFragment>> {
  private elements: Array<DefaultList<FlexibleFragment> | undefined> =
    new Array<DefaultList<FlexibleFragment> | undefined>(21);

  private readonly bucketCapacity: () => number;

  public constructor(bucketCapacity: () => number) {
    this.bucketCapacity = bucketCapacity;
  }

  public get(index: number): DefaultList<FlexibleFragment> {
    this.ensureCapacity(index);

    if (index < 0) {
      throw javaError(
        "ArrayIndexOutOfBoundsException",
        `Index ${index} out of bounds for length ${this.elements.length}`,
      );
    }

    let element = this.elements[index];

    if (element === undefined) {
      element = new DefaultList<FlexibleFragment>(this.bucketCapacity());
      this.elements[index] = element;
    }

    return element;
  }

  public *[Symbol.iterator](): Iterator<DefaultList<FlexibleFragment>> {
    for (const element of this.elements) {
      if (element !== undefined) {
        yield element;
      }
    }
  }

  private ensureCapacity(minCapacity: number): void {
    if (this.elements.length <= minCapacity) {
      const newLength = (minCapacity + 10) | 0;

      if (newLength < 0) {
        throw javaError("NegativeArraySizeException", String(newLength));
      }

      const elements = new Array<DefaultList<FlexibleFragment> | undefined>(
        newLength,
      );

      for (let index = 0; index < this.elements.length; index++) {
        elements[index] = this.elements[index];
      }

      this.elements = elements;
    }
  }
}

export class Section {
  protected readonly flexibleFragments: DefaultList<FlexibleFragment>;
  protected readonly fixedFragment: FixedFragment | null;
  protected readonly previousSection: Section | null;
  protected nextSection: Section | null = null;
  protected readonly targetLineCount: number;
  protected rate = 0;

  // Used by layout.
  protected lastLineCount = -1;
  protected delta = 0;

  public constructor(
    flexibleFragments: DefaultList<FlexibleFragment>,
    fixedFragment: FixedFragment | null,
    previousSection: Section | null,
  ) {
    this.flexibleFragments = flexibleFragments;
    this.fixedFragment = fixedFragment;
    this.previousSection = previousSection;

    let previousLineNumber: number;

    if (previousSection === null) {
      previousLineNumber = 1;
    } else {
      previousSection.nextSection = this;
      previousLineNumber = previousSection.fixedFragment!.getLastLineNumber();
    }

    if (fixedFragment === null) {
      this.targetLineCount = 0;
    } else {
      this.targetLineCount =
        (fixedFragment.getFirstLineNumber() - previousLineNumber) | 0;
    }
  }

  public getFlexibleFragments(): DefaultList<FlexibleFragment> {
    return this.flexibleFragments;
  }

  public getFixedFragment(): FixedFragment | null {
    return this.fixedFragment;
  }

  public getPreviousSection(): Section | null {
    return this.previousSection;
  }

  public getNextSection(): Section | null {
    return this.nextSection;
  }

  public getRate(): number {
    return this.rate;
  }

  public updateRate(): void {
    this.rate = 0;

    for (const flexibleFragment of this.flexibleFragments) {
      if (
        flexibleFragment.getInitialLineCount() >
        flexibleFragment.getLineCount()
      ) {
        const deficit =
          (flexibleFragment.getInitialLineCount() -
            flexibleFragment.getLineCount()) |
          0;
        this.rate = (this.rate + deficit) | 0;
      }
    }
  }

  public layout(force: boolean): boolean {
    if (this.fixedFragment !== null) {
      let currentLineCount = 0;

      for (const flexibleFragment of this.flexibleFragments) {
        currentLineCount =
          (currentLineCount + flexibleFragment.getLineCount()) | 0;
      }

      if (force || this.lastLineCount !== currentLineCount) {
        this.lastLineCount = currentLineCount;

        if (this.targetLineCount !== currentLineCount) {
          const filteredFlexibleFragments = new AutoGrowthList(() =>
            this.flexibleFragments.size(),
          );
          const constrainedFlexibleFragments =
            new DefaultList<FlexibleFragment>(this.flexibleFragments.size());

          if (this.targetLineCount > currentLineCount) {
            const oldDelta = (this.targetLineCount - currentLineCount) | 0;
            this.delta = oldDelta;

            for (const flexibleFragment of this.flexibleFragments) {
              if (
                flexibleFragment.getLineCount() <
                flexibleFragment.getMaximalLineCount()
              ) {
                filteredFlexibleFragments
                  .get(flexibleFragment.getWeight())
                  .add(flexibleFragment);
              }
            }

            for (const flexibleFragments of filteredFlexibleFragments) {
              constrainedFlexibleFragments.clear();

              for (const flexibleFragment of flexibleFragments) {
                if (
                  flexibleFragment.getLineCount() <
                  flexibleFragment.getInitialLineCount()
                ) {
                  constrainedFlexibleFragments.add(flexibleFragment);
                }
              }

              this.expand(constrainedFlexibleFragments, force);
              if (this.delta === 0) {
                break;
              }
            }

            if (this.delta > 0) {
              for (const flexibleFragments of filteredFlexibleFragments) {
                this.expand(flexibleFragments, force);
                if (this.delta === 0) {
                  break;
                }
              }
            }

            return oldDelta !== this.delta;
          }

          const oldDelta = (currentLineCount - this.targetLineCount) | 0;
          this.delta = oldDelta;

          for (const flexibleFragment of this.flexibleFragments) {
            if (
              flexibleFragment.getMinimalLineCount() <
              flexibleFragment.getLineCount()
            ) {
              filteredFlexibleFragments
                .get(flexibleFragment.getWeight())
                .add(flexibleFragment);
            }
          }

          for (const flexibleFragments of filteredFlexibleFragments) {
            constrainedFlexibleFragments.clear();

            for (const flexibleFragment of flexibleFragments) {
              if (
                flexibleFragment.getLineCount() >
                flexibleFragment.getInitialLineCount()
              ) {
                constrainedFlexibleFragments.add(flexibleFragment);
              }
            }

            this.compact(constrainedFlexibleFragments, force);
            if (this.delta === 0) {
              break;
            }
          }

          if (this.delta > 0) {
            for (const flexibleFragments of filteredFlexibleFragments) {
              this.compact(flexibleFragments, force);
              if (this.delta === 0) {
                break;
              }
            }
          }

          return oldDelta !== this.delta;
        }
      }
    }

    return false;
  }

  protected expand(
    flexibleFragments: DefaultList<FlexibleFragment>,
    force: boolean,
  ): void {
    let oldDelta = 0x7fff_ffff;

    while (this.delta > 0 && this.delta < oldDelta) {
      oldDelta = this.delta;

      for (const flexibleFragment of flexibleFragments) {
        if (flexibleFragment.incLineCount(force)) {
          this.delta = (this.delta - 1) | 0;
          if (this.delta === 0) {
            break;
          }
        }
      }
    }
  }

  protected compact(
    flexibleFragments: DefaultList<FlexibleFragment>,
    force: boolean,
  ): void {
    let oldDelta = 0x7fff_ffff;

    while (this.delta > 0 && this.delta < oldDelta) {
      oldDelta = this.delta;

      for (const flexibleFragment of flexibleFragments) {
        if (flexibleFragment.decLineCount(force)) {
          this.delta = (this.delta - 1) | 0;
          if (this.delta === 0) {
            break;
          }
        }
      }
    }
  }

  public releaseConstraints(holder: VisitorsHolder): boolean {
    const flexibleCount = this.flexibleFragments.size();
    const backwardSearchStartIndexesVisitor =
      holder.getBackwardSearchStartIndexesVisitor();
    const forwardSearchEndIndexesVisitor =
      holder.getForwardSearchEndIndexesVisitor();
    const forwardSearchVisitor = holder.getForwardSearchVisitor();
    const backwardSearchVisitor = holder.getBackwardSearchVisitor();
    const iterator = this.flexibleFragments.listIterator(flexibleCount);

    backwardSearchStartIndexesVisitor.reset();
    forwardSearchEndIndexesVisitor.reset();

    while (
      iterator.hasPrevious() && backwardSearchStartIndexesVisitor.isEnabled()
    ) {
      iterator.previous().accept(backwardSearchStartIndexesVisitor);
    }

    for (const flexibleFragment of this.flexibleFragments) {
      flexibleFragment.accept(forwardSearchEndIndexesVisitor);
      if (!forwardSearchEndIndexesVisitor.isEnabled()) {
        break;
      }
    }

    let size = backwardSearchStartIndexesVisitor.getSize();
    const nextSection = this.searchNextSection(forwardSearchVisitor);

    if (size > 1 && nextSection !== null) {
      const index1 =
        (flexibleCount -
          1 -
          backwardSearchStartIndexesVisitor.getIndex(Math.trunc(size / 2))) |
        0;
      const index2 =
        (flexibleCount -
          1 -
          backwardSearchStartIndexesVisitor.getIndex(0)) |
        0;
      const nextIndex = forwardSearchVisitor.getIndex();

      size = forwardSearchEndIndexesVisitor.getSize();

      if (size > 1) {
        const index3 = (forwardSearchEndIndexesVisitor.getIndex(0) + 1) | 0;
        const index4 =
          (forwardSearchEndIndexesVisitor.getIndex(Math.trunc(size / 2)) + 1) |
          0;
        const previousSection =
          this.searchPreviousSection(backwardSearchVisitor);

        if (nextSection.getRate() > previousSection!.getRate()) {
          const index =
            (previousSection!.getFlexibleFragments().size() -
              backwardSearchVisitor.getIndex()) |
            0;
          previousSection!.addFragmentsAtEnd(
            holder,
            index,
            this.extract(index3, index4),
          );
        } else {
          nextSection.addFragmentsAtBeginning(
            holder,
            nextIndex,
            this.extract(index1, index2),
          );
        }
      } else {
        nextSection.addFragmentsAtBeginning(
          holder,
          nextIndex,
          this.extract(index1, index2),
        );
      }

      return true;
    }

    size = forwardSearchEndIndexesVisitor.getSize();

    if (size > 1) {
      const index3 = (forwardSearchEndIndexesVisitor.getIndex(0) + 1) | 0;
      const index4 =
        (forwardSearchEndIndexesVisitor.getIndex(Math.trunc(size / 2)) + 1) |
        0;
      const previousSection = this.searchPreviousSection(backwardSearchVisitor);

      if (size > 1 && previousSection !== null) {
        const index =
          (previousSection.getFlexibleFragments().size() -
            backwardSearchVisitor.getIndex()) |
          0;
        previousSection.addFragmentsAtEnd(
          holder,
          index,
          this.extract(index3, index4),
        );
        return true;
      }
    }

    return false;
  }

  protected searchNextSection(
    visitor: AbstractSearchMovableBlockFragmentVisitor,
  ): Section | null {
    let section = this.getNextSection();

    visitor.reset();

    while (section !== null) {
      visitor.resetIndex();

      for (const flexibleFragment of section.getFlexibleFragments()) {
        flexibleFragment.accept(visitor);
        if (visitor.getDepth() === 0) {
          return section;
        }
      }

      section = section.getNextSection();
    }

    return null;
  }

  protected searchPreviousSection(
    visitor: AbstractSearchMovableBlockFragmentVisitor,
  ): Section | null {
    let section = this.getPreviousSection();

    visitor.reset();

    while (section !== null) {
      const flexibleFragments = section.getFlexibleFragments();
      const iterator = flexibleFragments.listIterator(flexibleFragments.size());

      visitor.resetIndex();

      while (iterator.hasPrevious()) {
        iterator.previous().accept(visitor);
        if (visitor.getDepth() === 0) {
          return section;
        }
      }

      section = section.getPreviousSection();
    }

    return null;
  }

  protected addFragmentsAtBeginning(
    holder: VisitorsHolder,
    index: number,
    flexibleFragments: DefaultList<FlexibleFragment>,
  ): void {
    const visitor = holder.getForwardSearchVisitor();
    const iterator = flexibleFragments.listIterator(flexibleFragments.size());

    visitor.reset();

    while (iterator.hasPrevious()) {
      iterator.previous().accept(visitor);
      if (visitor.getDepth() === 0) {
        break;
      }
    }

    const index1 = (flexibleFragments.size() + 1 - visitor.getIndex()) | 0;
    const fragments = flexibleFragments.toArray();

    this.flexibleFragments.addAll(index, fragments.slice(0, index1));
    this.flexibleFragments.addAll(index, fragments.slice(index1));

    this.resetLineCount();
  }

  protected addFragmentsAtEnd(
    holder: VisitorsHolder,
    index: number,
    flexibleFragments: DefaultList<FlexibleFragment>,
  ): void {
    const visitor = holder.getForwardSearchVisitor();

    visitor.reset();

    for (const flexibleFragment of flexibleFragments) {
      flexibleFragment.accept(visitor);
      if (visitor.getDepth() === 2) {
        break;
      }
    }

    const index1 = (visitor.getIndex() - 1) | 0;
    const fragments = flexibleFragments.toArray();

    this.flexibleFragments.addAll(index, fragments.slice(0, index1));
    this.flexibleFragments.addAll(index, fragments.slice(index1));

    this.resetLineCount();
  }

  protected extract(index1: number, index2: number): DefaultList<FlexibleFragment> {
    this.resetLineCount();
    this.checkSubListRange(index1, index2);

    const fragmentsToMove = new DefaultList<FlexibleFragment>(
      this.flexibleFragments.toArray().slice(index1, index2),
    );

    for (let index = index1; index < index2; index++) {
      this.flexibleFragments.remove(index1);
    }

    return fragmentsToMove;
  }

  protected resetLineCount(): void {
    for (const flexibleFragment of this.flexibleFragments) {
      flexibleFragment.resetLineCount();
    }
  }

  private checkSubListRange(index1: number, index2: number): void {
    const size = this.flexibleFragments.size();

    if (index1 < 0) {
      throw javaError("IndexOutOfBoundsException", `fromIndex = ${index1}`);
    }
    if (index2 > size) {
      throw javaError("IndexOutOfBoundsException", `toIndex = ${index2}`);
    }
    if (index1 > index2) {
      throw javaError(
        "IllegalArgumentException",
        `fromIndex(${index1}) > toIndex(${index2})`,
      );
    }
  }

  public toString(): string {
    return (
      `Section{flexibleFragments.size=${this.flexibleFragments.size()}` +
      ", fixedFragment.firstLineNumber=" +
      (this.fixedFragment === null
        ? "undefined"
        : this.fixedFragment.getFirstLineNumber()) +
      `, rate=${this.rate}}`
    );
  }
}
