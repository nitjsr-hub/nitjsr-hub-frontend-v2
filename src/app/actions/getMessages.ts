import { db } from '@/db';
import { messages, users, messageSeen } from '@/db/schema';
import { eq, asc } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core'; // Correct import

// Define aliases
const senderUsers = alias(users, 'senderUsers');
const seenUsers = alias(users, 'seenUsers');

const getMessages = async (conversationId: string) => {
  try {
    const messageList = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .leftJoin(senderUsers, eq(senderUsers.id, messages.senderId))
      .leftJoin(messageSeen, eq(messageSeen.messageId, messages.id))
      .leftJoin(seenUsers, eq(seenUsers.id, messageSeen.userId))
      .orderBy(asc(messages.createdAt));
    return messageList;
  } catch (error) {
    console.error('Error fetching messages:', error);
    return [];
  }
};

export default getMessages;