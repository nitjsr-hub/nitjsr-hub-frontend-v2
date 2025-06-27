// src/app/api/conversations/[conversationId]/route.ts
import { db } from "@/db";
import { conversations, conversationUsers, users } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import { pusherServer } from "@/lib/pusher";
import { NextResponse } from "next/server";
import getCurrentUser from "@/app/actions/getCurrentUser";

export async function DELETE(
  request: Request,
  { params }: { params: { conversationId: string } }
) {
  try {
    const currentUser = await getCurrentUser();
    const { conversationId } = params;

    if (!currentUser?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Check if user is part of the conversation
    const members = await db
      .select({
        userId: conversationUsers.userId,
      })
      .from(conversationUsers)
      .where(eq(conversationUsers.conversationId, conversationId));

    const userIds = members.map((m) => m.userId);
    const isMember = userIds.includes(currentUser.id);
    if (!isMember) {
      return new NextResponse("Forbidden", { status: 403 });
    }

    // Delete from join table first
    await db
      .delete(conversationUsers)
      .where(eq(conversationUsers.conversationId, conversationId));

    // Delete the conversation itself
    const deleted = await db
      .delete(conversations)
      .where(eq(conversations.id, conversationId))
      .returning();

    // Notify all members via Pusher
    for (const uid of userIds) {
      const [user] = await db
        .select({ email: users.email })
        .from(users)
        .where(eq(users.id, uid));
      if (user?.email) {
        await pusherServer.trigger(user.email, "conversation:delete", {
          id: conversationId,
        });
      }
    }

    return NextResponse.json({ deletedConversation: deleted[0] });
  } catch (error) {
    console.error("ERROR_CONVERSATION_DELETE", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
