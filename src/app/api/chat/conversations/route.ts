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
import { and, eq, inArray } from "drizzle-orm";
import { pusherServer } from "@/lib/pusher";

export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser?.id || !currentUser?.email) {
      return new NextResponse("Unauthorized", { status: 401 });
    }

    const body = await request.json();
    const { name, members, isAnonymous, isGroup, userId, productTitle } = body;

    if (isGroup && (!members || !name || members.length < 2)) {
      return new NextResponse("Group should at least have 3 members", { status: 400 });
    }

    if (isGroup) {
      const [newGroup] = await db
        .insert(conversations)
        .values({
          name,
          isGroup,
          isAnonymous: isAnonymous ?? false,
          createdAt: new Date(),
        })
        .returning();

      const memberInserts = [
        { conversationId: newGroup.id, userId: currentUser.id },
        ...members.map((m: { value: string }) => ({
          conversationId: newGroup.id,
          userId: m.value,
        })),
      ];

      await db.insert(conversationUsers).values(memberInserts);

      const allUserIds = memberInserts.map(m => m.userId);
      const groupMembers = await db.select().from(users).where(inArray(users.id, allUserIds));

      for (const user of groupMembers) {
        if (user.email) {
          await pusherServer.trigger(user.email, "conversation:new", newGroup);
        }
      }

      return NextResponse.json(newGroup);
    }

    if (!userId || userId === currentUser.id) {
      return new NextResponse("Invalid user", { status: 400 });
    }

    // Create 1-on-1 conversation
    const [conversation] = await db
      .insert(conversations)
      .values({
        isGroup: false,
        isAnonymous: isAnonymous ?? false,
        lastMessageAt: productTitle ? new Date() : null,
        createdAt: new Date(),
      })
      .returning();

    await db.insert(conversationUsers).values([
      { conversationId: conversation.id, userId: currentUser.id },
      { conversationId: conversation.id, userId },
    ]);

    if (productTitle) {
      await db.insert(messages).values({
        conversationId: conversation.id,
        senderId: currentUser.id,
        body: `Hi, I'm interested in your product: ${productTitle}`,
        createdAt: new Date(),
      });
    }

    const convoUsers = await db.select().from(users).where(inArray(users.id, [currentUser.id, userId]));
    for (const user of convoUsers) {
      if (user.email) {
        await pusherServer.trigger(user.email, "conversation:new", conversation);
      }
    }

    return NextResponse.json(conversation);
  } catch (error) {
    console.error("ERROR_CONVERSATIONS_CREATE", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
