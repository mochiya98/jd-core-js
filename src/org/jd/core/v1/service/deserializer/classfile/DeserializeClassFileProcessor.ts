import type { Loader } from "../../../api/loader/Loader.ts";
import type { Message } from "../../../model/message/Message.ts";
import type { Processor } from "../../../model/processor/Processor.ts";
import { ClassFileDeserializer } from "./ClassFileDeserializer.ts";

/** Port of org.jd.core.v1.service.deserializer.classfile.DeserializeClassFileProcessor. */
export class DeserializeClassFileProcessor
  extends ClassFileDeserializer
  implements Processor
{
  public process(message: Message): void {
    const loader = message.getHeader<Loader>("loader")!;
    const internalTypeName = message.getHeader<string>("mainInternalTypeName")!;
    const classFile = this.loadClassFile(loader, internalTypeName);

    message.setBody(classFile);
  }
}
