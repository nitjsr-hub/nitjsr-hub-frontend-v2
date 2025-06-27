// src/app/api/conversations/[conversationId]/members/route.ts

import { NextResponse } from "next/server";
import { db } from "@/db";
import { and, eq } from "drizzle-orm";
import { conversations, users, conversationUsers } from "@/db/schema";
import getCurrentUser from "@/app/actions/getCurrentUser";

export async function POST(
  request: Request,
  { params }: { params: { conversationId: string } }
) {
  try {
    const body = await request.json();
    const { userId } = body;
    const conversationId = params.conversationId;

    if (!userId || !conversationId) {
      return new NextResponse("Invalid request data", { status: 400 });
    }

    const currentUser = await getCurrentUser();
    if (!currentUser?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const [conversation] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, conversationId))
      .limit(1);

    if (!conversation) {
      return new NextResponse("Invalid conversation ID", { status: 404 });
    }

    if (!conversation.isGroup || conversation.isAnonymous) {
      return new NextResponse("Operation not allowed", { status: 403 });
    }

    const [existing] = await db
      .select()
      .from(conversationUsers)
      .where(
        and(
          eq(conversationUsers.conversationId, conversationId),
          eq(conversationUsers.userId, userId)
        )
      );

    if (existing) {
      return new NextResponse("User is already a member", { status: 400 });
    }

    await db.insert(conversationUsers).values({
      conversationId,
      userId,
    });

    const usersInConversation = await db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
      })
      .from(users)
      .innerJoin(conversationUsers, eq(users.id, conversationUsers.userId))
      .where(eq(conversationUsers.conversationId, conversationId));

    return NextResponse.json({
      id: conversationId,
      users: usersInConversation,
    });
  } catch (error) {
    console.error("ERROR_ADDING_USER_TO_CONVERSATION", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { conversationId: string } }
) {
  try {
    const currentUser = await getCurrentUser();
    const conversationId = params.conversationId;

    if (!currentUser?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const [conversation] = await db
      .select()
      .from(conversations)
      .where(eq(conversations.id, conversationId))
      .limit(1);

    if (!conversation) {
      return new NextResponse("Invalid conversation ID", { status: 404 });
    }

    if (!conversation.isGroup || conversation.isAnonymous) {
      return new NextResponse("Operation not allowed", { status: 403 });
    }

    await db
      .delete(conversationUsers)
      .where(
        and(
          eq(conversationUsers.conversationId, conversationId),
          eq(conversationUsers.userId, currentUser.id)
        )
      );

    const updatedUsers = await db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
      })
      .from(users)
      .innerJoin(conversationUsers, eq(users.id, conversationUsers.userId))
      .where(eq(conversationUsers.conversationId, conversationId));

    return NextResponse.json({
      id: conversationId,
      users: updatedUsers,
    });
  } catch (error) {
    console.error("ERROR_REMOVING_USER_FROM_CONVERSATION", error);
    return new NextResponse("Internal error", { status: 500 });
  }
}
