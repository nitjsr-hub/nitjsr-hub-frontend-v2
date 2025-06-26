import { db } from '@/db';
import { conversations, users, conversationUsers } from '@/db/schema';
import { eq, and } from 'drizzle-orm';
import getCurrentUser from './getCurrentUser';
import { InferSelectModel } from 'drizzle-orm';

const getConversationById = async (conversationId: string) => {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser) return null;

    const conversation = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, conversationId))
      .leftJoin(conversationUsers, eq(conversationUsers.conversationId, conversations.id))
      .leftJoin(users, eq(users.id, conversationUsers.userId))
      .then(results => {
        const conv = results[0]?.conversations;
        if (!conv) return null;
        return {
          ...conv,
          users: results
            .map(r => r.users)
            .filter((u): u is InferSelectModel<typeof users> => u !== null),
        };
      });

    return conversation;
  } catch {
    return null;
  }
};

export default getConversationById;