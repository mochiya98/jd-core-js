/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { Loader } from "../../../api/loader/Loader.ts";
import type { Message } from "../../../model/message/Message.ts";
import type { Processor } from "../../../model/processor/Processor.ts";
import { ConvertClassFileProcessor } from "./processor/ConvertClassFileProcessor.ts";
import { UpdateJavaSyntaxTreeProcessor } from "./processor/UpdateJavaSyntaxTreeProcessor.ts";
import { TypeMaker } from "./util/TypeMaker.ts";

function classCastException(): Error {
  const error = new Error();
  error.name = "ClassCastException";
  return error;
}

function configurationMap(value: unknown): Map<string, unknown> {
  if (!(value instanceof Map)) {
    throw classCastException();
  }
  return value as Map<string, unknown>;
}

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.ClassFileToJavaSyntaxProcessor. */
export class ClassFileToJavaSyntaxProcessor implements Processor {
  protected static readonly CONVERT_CLASS_FILE_PROCESSOR =
    new ConvertClassFileProcessor();
  protected static readonly UPDATE_JAVA_SYNTAX_TREE_PROCESSOR =
    new UpdateJavaSyntaxTreeProcessor();

  public process(message: Message): void {
    const loader = message.getHeader<Loader>("loader") as Loader;
    const configurationValue = message.getHeader<unknown>("configuration");

    if (configurationValue === null) {
      message.setHeader("typeMaker", new TypeMaker(loader));
    } else {
      const configuration = configurationMap(configurationValue);
      let typeMaker: TypeMaker | null = null;

      try {
        const configuredTypeMaker = configuration.get("typeMaker") ?? null;
        if (
          configuredTypeMaker !== null &&
          !(configuredTypeMaker instanceof TypeMaker)
        ) {
          throw classCastException();
        }

        typeMaker = configuredTypeMaker;

        if (typeMaker === null) {
          typeMaker = new TypeMaker(loader);
          configuration.set("typeMaker", typeMaker);
        }
      } catch (_error) {
        if (typeMaker === null) {
          typeMaker = new TypeMaker(loader);
        }
      }

      message.setHeader("typeMaker", typeMaker);
    }

    ClassFileToJavaSyntaxProcessor.CONVERT_CLASS_FILE_PROCESSOR.process(message);
    ClassFileToJavaSyntaxProcessor.UPDATE_JAVA_SYNTAX_TREE_PROCESSOR.process(
      message,
    );
  }
}
