import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/app/api/auth/[...nextauth]/options';
import { db } from '@/db'; // Your drizzle instance
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(req: Request) {
  try {
    const session = await getServerSession(authOptions);
    const body = await req.json();
    const { isOnline } = body;

    if (!session?.user?.email) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const now = new Date();

    // Update using Drizzle
    const updated = await db
      .update(users)
      .set({
        activeStatus: isOnline,
        lastSeen: now,
      })
      .where(eq(users.email, session.user.email))
      .returning();

    console.log('Status update:', { email: session.user.email, isOnline });

    return NextResponse.json(updated[0]);
  } catch (error) {
    console.error('Status update error:', error);
    return NextResponse.json({ error: 'Internal Error' }, { status: 500 });
  }
}
