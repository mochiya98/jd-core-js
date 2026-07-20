/*
 * Copyright (c) 2008-2019 Emmanuel Dupuy.
 * This project is distributed under the GPLv3 license.
 * This is a Copyleft license that gives the user the right to use,
 * copy and modify the code freely for non-commercial purposes.
 */

import type {
  Decompiler,
  DecompilerConfiguration,
} from "./api/Decompiler.ts";
import type { Loader } from "./api/loader/Loader.ts";
import type { Printer } from "./api/printer/Printer.ts";
import { Message } from "./model/message/Message.ts";
import { ClassFileToJavaSyntaxProcessor } from "./service/converter/classfiletojavasyntax/ClassFileToJavaSyntaxProcessor.ts";
import { DeserializeClassFileProcessor } from "./service/deserializer/classfile/DeserializeClassFileProcessor.ts";
import { JavaSyntaxToJavaFragmentProcessor } from "./service/fragmenter/javasyntaxtojavafragment/JavaSyntaxToJavaFragmentProcessor.ts";
import { LayoutFragmentProcessor } from "./service/layouter/LayoutFragmentProcessor.ts";
import { JavaFragmentToTokenProcessor } from "./service/tokenizer/javafragmenttotoken/JavaFragmentToTokenProcessor.ts";
import { WriteTokenProcessor } from "./service/writer/WriteTokenProcessor.ts";

/** Port of org.jd.core.v1.ClassFileToJavaSourceDecompiler. */
export class ClassFileToJavaSourceDecompiler implements Decompiler {
  protected deserializer = new DeserializeClassFileProcessor();
  protected converter = new ClassFileToJavaSyntaxProcessor();
  protected fragmenter = new JavaSyntaxToJavaFragmentProcessor();
  protected layouter = new LayoutFragmentProcessor();
  protected tokenizer = new JavaFragmentToTokenProcessor();
  protected writer = new WriteTokenProcessor();

  public decompile(loader: Loader, printer: Printer, internalName: string): void;
  public decompile(
    loader: Loader,
    printer: Printer,
    internalName: string,
    configuration: DecompilerConfiguration,
  ): void;
  public decompile(
    loader: Loader,
    printer: Printer,
    internalName: string,
    configuration?: DecompilerConfiguration,
  ): void {
    const message = new Message();

    message.setHeader("mainInternalTypeName", internalName);

    if (arguments.length >= 4) {
      message.setHeader("configuration", configuration);
    }

    message.setHeader("loader", loader);
    message.setHeader("printer", printer);

    this.decompileMessage(message);
  }

  protected decompileMessage(message: Message): void {
    this.deserializer.process(message);
    this.converter.process(message);
    this.fragmenter.process(message);
    this.layouter.process(message);
    this.tokenizer.process(message);
    this.writer.process(message);
  }
}
