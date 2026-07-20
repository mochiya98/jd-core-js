/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import { UNKNOWN_LINE_NUMBER } from "../../api/printer/Printer.ts";
import type { Fragment } from "../../model/fragment/Fragment.ts";
import type { Message } from "../../model/message/Message.ts";
import type { Processor } from "../../model/processor/Processor.ts";
import { DefaultList } from "../../util/DefaultList.ts";
import type { Section } from "./model/Section.ts";
import { VisitorsHolder } from "./util/VisitorsHolder.ts";
import { BuildSectionsVisitor } from "./visitor/BuildSectionsVisitor.ts";
import { UpdateSpacerBetweenMovableBlocksVisitor } from "./visitor/UpdateSpacerBetweenMovableBlocksVisitor.ts";

function javaException(name: string): Error {
  const error = new Error();
  error.name = name;
  return error;
}

function classCastException(): Error {
  return javaException("ClassCastException");
}

function numberHeader(value: unknown): number {
  if (typeof value !== "number") {
    throw classCastException();
  }
  return value;
}

function booleanHeader(value: unknown): boolean {
  if (typeof value !== "boolean") {
    throw classCastException();
  }
  return value;
}

function configurationMap(value: unknown): Map<string, unknown> {
  if (!(value instanceof Map)) {
    throw classCastException();
  }
  return value as Map<string, unknown>;
}

function fragmentList(value: unknown): DefaultList<Fragment> | null {
  if (value !== null && !(value instanceof DefaultList)) {
    throw classCastException();
  }
  return value as DefaultList<Fragment> | null;
}

/** Port of org.jd.core.v1.service.layouter.LayoutFragmentProcessor. */
export class LayoutFragmentProcessor implements Processor {
  public process(message: Message): void {
    const maxLineNumber = numberHeader(
      message.getHeader("maxLineNumber", UNKNOWN_LINE_NUMBER),
    );
    const containsByteCode = booleanHeader(
      message.getHeader("containsByteCode", false),
    );
    const showBridgeAndSynthetic = booleanHeader(
      message.getHeader("showBridgeAndSynthetic", false),
    );
    const configurationValue = message.getHeader<unknown>("configuration");
    const configuration =
      configurationValue === null
        ? null
        : configurationMap(configurationValue);
    const realignLineNumbersConfiguration =
      configuration === null
        ? "false"
        : (configuration.get("realignLineNumbers") ?? null);
    const realignLineNumbers =
      realignLineNumbersConfiguration !== null &&
      (realignLineNumbersConfiguration as { toString(): string }).toString() ===
        "true";

    const fragments = fragmentList(message.getBody<unknown>());

    if (
      maxLineNumber !== UNKNOWN_LINE_NUMBER &&
      !containsByteCode &&
      !showBridgeAndSynthetic &&
      realignLineNumbers
    ) {
      if (fragments === null) {
        throw javaException("NullPointerException");
      }
      this.layoutFragments(fragments);
    }
  }

  protected layoutFragments(fragments: DefaultList<Fragment>): void {
    const buildSectionsVisitor = new BuildSectionsVisitor();

    for (const fragment of fragments) {
      fragment.accept(buildSectionsVisitor);
    }

    const sections = buildSectionsVisitor.getSections();
    this.layoutSections(sections, fragments);
  }

  protected layoutSections(
    sections: DefaultList<Section>,
    fragments: DefaultList<Fragment>,
  ): void {
    const holder = new VisitorsHolder();
    const visitor = new UpdateSpacerBetweenMovableBlocksVisitor();

    let sumOfRates = 0x7fff_ffff;
    let max = (sections.size() * 2) | 0;

    if (max > 20) {
      max = 20;
    }

    for (let loop = 0; loop < max; loop = (loop + 1) | 0) {
      visitor.reset();

      for (const section of sections) {
        for (const fragment of section.getFlexibleFragments()) {
          fragment.accept(visitor);
        }

        if (section.getFixedFragment() !== null) {
          section.getFixedFragment()!.accept(visitor);
        }
      }

      for (let redo = 0; redo < 10; redo = (redo + 1) | 0) {
        let changed = false;

        for (const section of sections) {
          const sectionChanged = section.layout(false);
          changed = changed || sectionChanged;
        }

        if (changed === false) {
          break;
        }
      }

      let newSumOfRates = 0;
      let mostConstrainedSection = sections.get(0);

      for (const section of sections) {
        section.updateRate();

        if (mostConstrainedSection.getRate() < section.getRate()) {
          mostConstrainedSection = section;
        }

        newSumOfRates = (newSumOfRates + section.getRate()) | 0;
      }

      if (mostConstrainedSection.getRate() === 0) {
        break;
      }

      if (sumOfRates > newSumOfRates) {
        sumOfRates = newSumOfRates;
      } else {
        break;
      }

      if (!mostConstrainedSection.releaseConstraints(holder)) {
        break;
      }
    }

    for (const section of sections) {
      section.layout(true);
    }

    fragments.clear();

    for (const section of sections) {
      fragments.addAll(section.getFlexibleFragments());

      const fixedFragment = section.getFixedFragment();
      if (fixedFragment !== null) {
        fragments.add(fixedFragment);
      }
    }
  }
}
