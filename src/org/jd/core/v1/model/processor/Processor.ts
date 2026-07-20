import type { Message } from "../message/Message.ts";

/** Port of org.jd.core.v1.model.processor.Processor. */
export interface Processor {
  process(message: Message): void;
}
