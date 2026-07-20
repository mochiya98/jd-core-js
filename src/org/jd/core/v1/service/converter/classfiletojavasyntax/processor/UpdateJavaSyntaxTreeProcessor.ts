/*
 * Copyright (c) 2008, 2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type { CompilationUnit } from "../../../../model/javasyntax/CompilationUnit.ts";
import type { Message } from "../../../../model/message/Message.ts";
import type { Processor } from "../../../../model/processor/Processor.ts";
import type { TypeMaker } from "../util/TypeMaker.ts";
import { UpdateJavaSyntaxTreeStep0Visitor } from "../visitor/UpdateJavaSyntaxTreeStep0Visitor.ts";
import { UpdateJavaSyntaxTreeStep1Visitor } from "../visitor/UpdateJavaSyntaxTreeStep1Visitor.ts";
import { UpdateJavaSyntaxTreeStep2Visitor } from "../visitor/UpdateJavaSyntaxTreeStep2Visitor.ts";

/** Port of org.jd.core.v1.service.converter.classfiletojavasyntax.processor.UpdateJavaSyntaxTreeProcessor. */
export class UpdateJavaSyntaxTreeProcessor implements Processor {
  public process(message: Message): void {
    const typeMaker = message.getHeader<TypeMaker>("typeMaker") as TypeMaker;
    const compilationUnit = message.getBody<CompilationUnit>() as CompilationUnit;

    new UpdateJavaSyntaxTreeStep0Visitor(typeMaker).visitCompilationUnit(compilationUnit);
    new UpdateJavaSyntaxTreeStep1Visitor(typeMaker).visitCompilationUnit(compilationUnit);
    new UpdateJavaSyntaxTreeStep2Visitor(typeMaker).visitCompilationUnit(compilationUnit);
  }
}
