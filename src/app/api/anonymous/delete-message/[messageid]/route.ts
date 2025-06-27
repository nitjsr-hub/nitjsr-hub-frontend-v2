import { getServerSession } from 'next-auth/next';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';

interface SessionUser {
  id: string;
  email: string;
  name?: string;
}

// POST /api/anonymous/accept-messages — Set Preference
export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as SessionUser | undefined;

    if (!user?.id) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const acceptAnonymousMessages: boolean = body.acceptAnonymousMessages;

    const [updatedUser] = await db
      .update(users)
      .set({ isAcceptingAnonymousMessages: acceptAnonymousMessages })
      .where(eq(users.id, user.id))
      .returning({ isAcceptingAnonymousMessages: users.isAcceptingAnonymousMessages });

    return NextResponse.json({
      success: true,
      message: `Anonymous messages ${acceptAnonymousMessages ? 'enabled' : 'disabled'} successfully`,
      isAcceptingAnonymousMessages: updatedUser?.isAcceptingAnonymousMessages
    });
  } catch (error) {
    console.error('[ACCEPT_MESSAGES_POST]', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update message settings' },
      { status: 500 }
    );
  }
}

// GET /api/anonymous/accept-messages — Fetch Preference
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    const user = session?.user as SessionUser | undefined;

    if (!user?.id) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401 }
      );
    }

    const [foundUser] = await db
      .select({ isAcceptingAnonymousMessages: users.isAcceptingAnonymousMessages })
      .from(users)
      .where(eq(users.id, user.id));

    if (!foundUser) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      isAcceptingAnonymousMessages: foundUser.isAcceptingAnonymousMessages
    });
  } catch (error) {
    console.error('[ACCEPT_MESSAGES_GET]', error);
    return NextResponse.json(
      { success: false, message: 'Failed to fetch message settings' },
      { status: 500 }
    );
  }
}
