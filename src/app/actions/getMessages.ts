import { db } from '@/db';
import { messages, users, messageSeen } from '@/db/schema';
import { eq, asc } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { FullMessageType } from '@/types';

// Define table aliases
const senderUsers = alias(users, 'senderUsers');
const seenUsers = alias(users, 'seenUsers');

const getMessages = async (conversationId: string): Promise<FullMessageType[]> => {
  try {
    // Query all fields from messages, senderUsers, and seenUsers
    const rawResults = await db
      .select({
        messages: messages,       // Full messages schema
        senderUsers: senderUsers, // Full users schema for sender
        messageSeen: messageSeen,
        seenUsers: seenUsers,     // Full users schema for seen users
      })
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .leftJoin(senderUsers, eq(senderUsers.id, messages.senderId))
      .leftJoin(messageSeen, eq(messageSeen.messageId, messages.id))
      .leftJoin(seenUsers, eq(seenUsers.id, messageSeen.userId))
      .orderBy(asc(messages.createdAt));

    // Map raw results to FullMessageType
    const messageMap = new Map<string, FullMessageType>();

    rawResults.forEach((row) => {
      const message = row.messages;
      const sender = row.senderUsers;
      const seenUser = row.seenUsers;

      // Initialize message if not already in map
      if (!messageMap.has(message.id)) {
        messageMap.set(message.id, {
          ...message,
          sender: sender ? { ...sender } : null, // Full sender object or null
          seen: [],                              // Initialize seen array
        });
      }

      // Add seen user if present
      if (seenUser) {
        messageMap.get(message.id)!.seen.push({ ...seenUser }); // Full seen user object
      }
    });

    return Array.from(messageMap.values());
  } catch (error) {
    console.error('Error fetching messages:', error);
    return [];
  }
};

export default getMessages;