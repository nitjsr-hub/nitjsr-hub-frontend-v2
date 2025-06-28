// src/app/api/conversations/[conversationId]/messages/route.ts
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { messages, conversations, messageSeen, conversationUsers, users } from '@/db/schema';
import { eq, inArray } from 'drizzle-orm';
import getCurrentUser from '@/app/actions/getCurrentUser';
import { pusherServer } from '@/lib/pusher';

export async function POST(
  request: Request,
  { params }: { params: { conversationId: string } }
) {
  try {
    const { conversationId } = await params;
    const currentUser = await getCurrentUser();
    if (!currentUser?.id) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const { message, image } = await request.json();
    if (!message && !image) {
      return new NextResponse('Message or image required', { status: 400 });
    }

    // Create new message
    const [newMessage] = await db
      .insert(messages)
      .values({
        body: message ?? null,
        image: image ?? null,
        conversationId,
        senderId: currentUser.id,
        createdAt: new Date(),
      })
      .returning();

    // Mark as seen by sender
    await db.insert(messageSeen).values([
      { messageId: newMessage.id, userId: currentUser.id }
    ]);

    // Update conversation lastMessageAt
    await db
      .update(conversations)
      .set({ lastMessageAt: new Date() })
      .where(eq(conversations.id, conversationId));

    // Trigger pusher for new message
    await pusherServer.trigger(conversationId, 'messages:new', newMessage);

    // Notify all conversation users of update
    const memberRows = await db
      .select({ userId: conversationUsers.userId })
      .from(conversationUsers)
      .where(eq(conversationUsers.conversationId, conversationId));
    const memberIds = memberRows.map(r => r.userId);

    const notifyUsers = await db
      .select({ email: users.email })
      .from(users)
      .where(inArray(users.id, memberIds));

    for (const u of notifyUsers) {
      if (u.email) {
        await pusherServer.trigger(u.email, 'conversation:update', {
          id: conversationId,
          messages: [newMessage],
        });
      }
    }

    return NextResponse.json(newMessage);
  } catch (error: any) {
    console.error('ERROR_MESSAGES_POST', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
