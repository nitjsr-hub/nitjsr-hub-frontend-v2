// app/api/pusher/auth/route.ts
import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { pusherServer } from '@/lib/pusher';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: Request) {
  try {
    // Check if the user is authenticated
    const session = await getServerSession();
    
    if (!session?.user?.email) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    // Extract socket_id and channel_name from the request
    const formData = await request.formData();
    const socket_id = formData.get('socket_id');
    const channel_name = formData.get('channel_name');

    if (!socket_id || !channel_name) {
      return new NextResponse('Invalid request data', { status: 400 });
    }

    // Fetch the current user with their lastSeen data using Drizzle ORM
    const userResult = await db
      .select({
        id: users.id,
        email: users.email,
        username: users.username,
        image: users.image,
        activeStatus: users.activeStatus,
        lastSeen: users.lastSeen
      })
      .from(users)
      .where(eq(users.email, session.user.email));

    const user = userResult[0];

    if (!user) {
      return new NextResponse('User not found', { status: 404 });
    }

    // Create the auth response for Pusher
    const authResponse = pusherServer.authorizeChannel(
      socket_id.toString(),
      channel_name.toString(),
      {
        user_id: user.email,
        user_info: {
          email: user.email,
          name: user.username,
          image: user.image,
          activeStatus: true, // Hardcoded to true as in the original
          lastSeen: user.lastSeen?.toISOString() // Convert Date to ISO string
        }
      }
    );

    // Log the authentication details
    console.log('Pusher auth response:', {
      channelName: channel_name,
      userId: user.email,
      lastSeen: user.lastSeen,
      timestamp: new Date().toISOString()
    });

    // Return the Pusher auth response
    return NextResponse.json(authResponse);
  } catch (error) {
    console.error('Pusher auth error:', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}