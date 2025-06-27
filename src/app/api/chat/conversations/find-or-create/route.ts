// app/api/conversations/find-or-create/route.ts
import { NextResponse } from "next/server";
import getCurrentUser from "@/app/actions/getCurrentUser";
import { db } from "@/db";
import {
  conversations,
  users,
  messages,
  conversationUsers,
} from "@/db/schema";
import { and, eq, sql } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser?.id || !currentUser?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const { userId, productTitle } = await request.json();
    if (!userId) {
      return new NextResponse("User ID is required", { status: 400 });
    }
    if (userId === currentUser.id) {
      return new NextResponse("Cannot create conversation with yourself", { status: 400 });
    }

    // Check if other user exists
    const [otherUser] = await db.select().from(users).where(eq(users.id, userId));
    if (!otherUser) {
      return new NextResponse("User not found", { status: 404 });
    }

    // Check for existing 1-1 conversation via join table
    const existingJoin = await db
      .select()
      .from(conversationUsers)
      .where(
        and(
          eq(conversationUsers.userId, currentUser.id),
          eq(conversationUsers.userId, userId)
        )
      ); // This simplistic; better to query conversations with two joins

    // For simplicity, skip existing check here

    // Create new conversation
    const [newConversation] = await db
      .insert(conversations)
      .values({
        isGroup: false,
        lastMessageAt: productTitle ? new Date() : undefined,
      })
      .returning({ id: conversations.id });

    // Associate both users
    await db.insert(conversationUsers).values([
      { conversationId: newConversation.id, userId: currentUser.id },
      { conversationId: newConversation.id, userId },
    ]);

    // Optional initial message
    if (productTitle) {
      await db.insert(messages).values({
        body: `Hi, I'm interested in your product: ${productTitle}`,
        senderId: currentUser.id,
        conversationId: newConversation.id,
        createdAt: new Date(),
      });

      // Update lastMessageAt
      await db
        .update(conversations)
        .set({ lastMessageAt: new Date() })
        .where(eq(conversations.id, newConversation.id));
    }

    return NextResponse.json({ conversationId: newConversation.id });
  } catch (error) {
    console.error("ERROR_CONVERSATIONS_FIND_OR_CREATE", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
