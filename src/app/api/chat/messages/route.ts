// src/app/api/chat/messages/route.ts
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { messages, conversations, messageSeen, conversationUsers, users } from '@/db/schema';
import { eq, inArray } from 'drizzle-orm';
import getCurrentUser from '@/app/actions/getCurrentUser';
import { pusherServer } from '@/lib/pusher';
import { User } from '@/types';

export async function POST(request: Request) {
  try {
    // Get the current user
    const currentUser = await getCurrentUser();
    if (!currentUser?.id || !currentUser?.email) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    // Parse request body
    const { message, image, conversationId } = await request.json();

    if (!conversationId) {
      return new NextResponse('Conversation ID required', { status: 400 });
    }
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
      .returning({
        id: messages.id,
        body: messages.body,
        image: messages.image,
        createdAt: messages.createdAt,
        conversationId: messages.conversationId,
        senderId: messages.senderId,
      });

    // Fetch sender details separately
    const [sender] = await db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
        image: users.image,
      })
      .from(users)
      .where(eq(users.id, currentUser.id))
      .limit(1);

    // Combine message with sender data
    const messageWithSender = {
      ...newMessage,
      sender,
      seen: [sender], // Mimic Prisma's seen: [currentUser]
    };

    // Mark the message as seen by the sender
    await db.insert(messageSeen).values({
      messageId: newMessage.id,
      userId: currentUser.id,
    });

    // Update conversation's lastMessageAt
    await db
      .update(conversations)
      .set({ lastMessageAt: new Date() })
      .where(eq(conversations.id, conversationId));

    // Fetch conversation users for Pusher notifications
    const conversationUsersResult = await db
      .select({
        userId: conversationUsers.userId,
        email: users.email,
        username: users.username,
        image: users.image,
      })
      .from(conversationUsers)
      .innerJoin(users, eq(conversationUsers.userId, users.id))
      .where(eq(conversationUsers.conversationId, conversationId));

    // Trigger Pusher event for new message
    await pusherServer.trigger(conversationId, 'messages:new', messageWithSender);

    // Notify all conversation users
    for (const user of conversationUsersResult) {
      if (user.email) {
        await pusherServer.trigger(user.email, 'conversation:update', {
          id: conversationId,
          messages: [messageWithSender],
        });
      }
    }

    return NextResponse.json(messageWithSender);
  } catch (error: any) {
    console.error('ERROR_MESSAGES_POST', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}