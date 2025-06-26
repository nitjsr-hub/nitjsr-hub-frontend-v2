import { db } from '@/db';
import { conversations, messages, users, conversationUsers, messageSeen } from '@/db/schema';
import {  alias } from 'drizzle-orm/pg-core'; // Fixed import
import getCurrentUser from './getCurrentUser';
import { InferSelectModel , asc, desc, eq} from 'drizzle-orm';

const senderUsers = alias(users, 'senderUsers');
const seenUsers = alias(users, 'seenUsers');

const getConversations = async () => {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser?.id) return [];

    // Fetch conversations with users
    const convList = await db
      .select()
      .from(conversations)
      .innerJoin(conversationUsers, eq(conversationUsers.conversationId, conversations.id))
      .leftJoin(users, eq(users.id, conversationUsers.userId))
      .where(eq(conversationUsers.userId, currentUser.id))
      .orderBy(desc(conversations.lastMessageAt))
      .then(results => {
        const grouped = new Map<string, { conversation: typeof conversations.$inferSelect; users: (typeof users.$inferSelect)[] }>();
        for (const r of results) {
          const conv = r.conversations;
          if (!grouped.has(conv.id)) {
            grouped.set(conv.id, { conversation: conv, users: [] });
          }
          if (r.users) grouped.get(conv.id)!.users.push(r.users);
        }
        return Array.from(grouped.values()).map(g => ({ ...g.conversation, users: g.users }));
      });

    // Enhance with messages
    const enhancedConversations = await Promise.all(
      convList.map(async (conversation) => {
        try {
          const messageList = await db
            .select()
            .from(messages)
            .where(eq(messages.conversationId, conversation.id))
            .leftJoin(senderUsers, eq(senderUsers.id, messages.senderId))
            .leftJoin(messageSeen, eq(messageSeen.messageId, messages.id))
            .leftJoin(seenUsers, eq(seenUsers.id, messageSeen.userId))
            .orderBy(desc(messages.createdAt))
            .then(results => {
              const groupedMessages = new Map<string, { message: typeof messages.$inferSelect; sender: typeof users.$inferSelect | null; seen: (typeof users.$inferSelect)[] }>();
              for (const r of results) {
                const msg = r.messages;
                if (!groupedMessages.has(msg.id)) {
                  groupedMessages.set(msg.id, { message: msg, sender: r.senderUsers, seen: [] });
                }
                if (r.seenUsers) groupedMessages.get(msg.id)!.seen.push(r.seenUsers);
              }
              return Array.from(groupedMessages.values()).map(g => ({
                ...g.message,
                sender: g.sender,
                seen: g.seen,
              }));
            });

          return { ...conversation, messages: messageList };
        } catch (error) {
          console.error(`Error fetching messages for conversation ${conversation.id}:`, error);
          return { ...conversation, messages: [] };
        }
      })
    );

    return enhancedConversations;
  } catch (error) {
    console.error('Error fetching conversations:', error);
    return [];
  }
};

export default getConversations;