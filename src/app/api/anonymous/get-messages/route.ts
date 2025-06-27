import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import { db } from '@/db';
import { anonymousMessages } from '@/db/schema';
import { eq, desc  } from 'drizzle-orm';

interface SessionUser {
  id: string;
  email: string;
}

export async function GET(request: Request) {
  const session = await getServerSession(authOptions);
  const user = session?.user as SessionUser | undefined;

  if (!user?.id) {
    return NextResponse.json(
      { success: false, message: 'Not authenticated' },
      { status: 401 }
    );
  }

  try {
    const messages = await db
      .select({
        id: anonymousMessages.id,
        content: anonymousMessages.content,
        createdAt: anonymousMessages.createdAt
      })
      .from(anonymousMessages)
      .where(eq(anonymousMessages.userId, user.id))
      .orderBy(desc(anonymousMessages.createdAt));

    if (!messages.length) {
      return NextResponse.json(
        { message: 'You have no messages yet 😒', success: false },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        anonymousMessages: messages
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('[GET_ANONYMOUS_MESSAGES]', error);
    return NextResponse.json(
      { message: 'Internal server error', success: false },
      { status: 500 }
    );
  }
}
