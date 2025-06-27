// src/app/api/messages/[messageId]/route.ts
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { messages, messageSeen, users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import getCurrentUser from '@/app/actions/getCurrentUser';
import { pusherServer } from '@/lib/pusher';

export async function GET(
  request: Request,
  { params }: { params: { messageId: string } }
) {
  try {
    const { messageId } = params;
    if (!messageId) {
      return new NextResponse('Message ID is required', { status: 400 });
    }

    const [message] = await db
      .select({
        id: messages.id,
        body: messages.body,
        conversationId: messages.conversationId,
        senderId: messages.senderId,
        createdAt: messages.createdAt,
      })
      .from(messages)
      .where(eq(messages.id, messageId));

    if (!message) {
      return new NextResponse('Message not found', { status: 404 });
    }

    // Fetch seen users
    const seenUsers = await db
      .select({ id: users.id, username: users.username })
      .from(messageSeen)
      .innerJoin(users, eq(messageSeen.userId, users.id))
      .where(eq(messageSeen.messageId, messageId));

    return NextResponse.json({ ...message, seen: seenUsers });
  } catch (error) {
    console.error('ERROR_MESSAGE_GET', error);
    return new NextResponse('Internal Error', { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { messageId: string } }
) {
  try {
    const currentUser = await getCurrentUser();
    const { messageId } = params;

    if (!currentUser?.id) {
      return new NextResponse('Unauthorized', { status: 401 });
    }
    if (!messageId) {
      return new NextResponse('Message ID is required', { status: 400 });
    }

    const [existing] = await db
      .select({ senderId: messages.senderId, conversationId: messages.conversationId })
      .from(messages)
      .where(eq(messages.id, messageId));

    if (!existing) {
      return new NextResponse('Message not found', { status: 404 });
    }

    if (existing.senderId !== currentUser.id) {
      return new NextResponse('Unauthorized', { status: 403 });
    }

    // Delete message and cleanup seen
    await db.delete(messageSeen).where(eq(messageSeen.messageId, messageId));
    const [deleted] = await db
      .delete(messages)
      .where(eq(messages.id, messageId))
      .returning();

    // Notify via Pusher
    await pusherServer.trigger(
      existing.conversationId,
      'message:delete',
      { id: messageId, conversationId: existing.conversationId }
    );

    return NextResponse.json(deleted);
  } catch (error) {
    console.error('ERROR_MESSAGE_DELETE', error);
    return new NextResponse('Internal Error', { status: 500 });
  }
}
