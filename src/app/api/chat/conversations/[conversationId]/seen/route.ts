// src/app/api/conversations/[conversationId]/seen/route.ts

import { db } from "@/db";
import { messages, messageSeen, users } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import getCurrentUser from "@/app/actions/getCurrentUser";
import { pusherServer } from "@/lib/pusher";
import { NextResponse } from "next/server";

export async function POST(
  request: Request,
  { params }: { params: { conversationId: string } }
) {
  try {
    const currentUser = await getCurrentUser();
    const conversationId = params.conversationId;

    if (!currentUser?.id) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    // Get the latest message in the conversation
    const latestMessage = await db
      .select()
      .from(messages)
      .where(eq(messages.conversationId, conversationId))
      .orderBy(desc(messages.createdAt)) // get latest message
      .limit(1);

    const last = latestMessage.at(0);
    if (!last) {
      return NextResponse.json({ status: "No messages" });
    }

    // Check if already seen
    const alreadySeen = await db
      .select()
      .from(messageSeen)
      .where(
        and(
          eq(messageSeen.messageId, last.id),
          eq(messageSeen.userId, currentUser.id)
        )
      );

    if (alreadySeen.length > 0) {
      return NextResponse.json(last);
    }

    // Mark as seen
    await db.insert(messageSeen).values({
      messageId: last.id,
      userId: currentUser.id,
    });

    // Send real-time updates
    await pusherServer.trigger(currentUser.email!, "conversation:update", {
      id: conversationId,
      messages: [last],
    });

    await pusherServer.trigger(conversationId, "message:update", {
      ...last,
      seen: [{ id: currentUser.id }],
    });

    return NextResponse.json(last);
  } catch (err) {
    console.error("ERROR_MESSAGES_SEEN", err);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
