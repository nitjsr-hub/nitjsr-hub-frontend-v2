import { NextResponse } from 'next/server';
import { db } from '@/db';
import { users, anonymousMessages } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { uuid } from 'drizzle-orm/pg-core';

export async function POST(request: Request) {
  try {
    const { username, content } = await request.json();

    if (!username || !content) {
      return NextResponse.json(
        { error: 'Username and content required' },
        { status: 400 }
      );
    }

    // Step 1: Find the user by username
    const [user] = await db
      .select({
        id: users.id,
        isVerified: users.isVerified,
        isAcceptingAnonymousMessages: users.isAcceptingAnonymousMessages,
      })
      .from(users)
      .where(eq(users.username, username));

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (!user.isVerified) {
      return NextResponse.json({ error: 'User not verified' }, { status: 403 });
    }

    if (!user.isAcceptingAnonymousMessages) {
      return NextResponse.json(
        { error: 'User not accepting messages' },
        { status: 403 }
      );
    }

    // Step 2: Create the anonymous message
    const [inserted] = await db
      .insert(anonymousMessages)
      .values({
        content,
        userId: user.id,
      })
      .returning({ id: anonymousMessages.id });

    return NextResponse.json(
      { message: 'Message sent', messageId: inserted.id },
      { status: 201 }
    );
  } catch (error) {
    console.error('Send error:', error);
    return NextResponse.json({ error: 'Send failed' }, { status: 500 });
  }
}
