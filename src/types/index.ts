import { InferSelectModel } from 'drizzle-orm';
import { conversations, messages, users } from '@/db/schema';

export type User = InferSelectModel<typeof users>;
export type Message = InferSelectModel<typeof messages>;
export type Conversation = InferSelectModel<typeof conversations>;
export type FullMessageType = InferSelectModel<typeof messages> & {
  sender: InferSelectModel<typeof users> | null;
  seen: InferSelectModel<typeof users>[];
};

export type FullConversationType = InferSelectModel<typeof conversations> & {
  users: InferSelectModel<typeof users>[];
  messages: FullMessageType[];
};