// app/api/profile/update/route.ts
import { NextResponse } from 'next/server';
import getCurrentUser from '@/app/actions/getCurrentUser';
import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';

export async function POST(request: Request) {
  try {
    const currentUser = await getCurrentUser();
    if (!currentUser?.id) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const { image, username, nitUsername, nitPassword, mobileNumber, hostel } = await request.json();

    // Build update data
    const data: Record<string, unknown> = {};
    if (image !== undefined) data.image = image;
    if (username !== undefined) data.username = username;
    if (nitUsername !== undefined) data.nitUsername = nitUsername;
    if (nitPassword !== undefined) data.nitPassword = nitPassword;
    if (mobileNumber !== undefined) data.mobileNumber = mobileNumber;
    if (hostel !== undefined) data.hostel = hostel;

    if (Object.keys(data).length === 0) {
      return new NextResponse('No changes provided', { status: 400 });
    }

    // Check username uniqueness
    if (username && username !== currentUser.username) {
      const [existing] = await db
        .select()
        .from(users)
        .where(eq(users.username, username));
      if (existing) {
        return new NextResponse('Username already taken', { status: 409 });
      }
    }

    // Perform update
    const [updatedUser] = await db
      .update(users)
      .set(data)
      .where(eq(users.id, currentUser.id))
      .returning({
        id: users.id,
        username: users.username,
        email: users.email,
        image: users.image,
        nitUsername: users.nitUsername,
        nitPassword: users.nitPassword,
        mobileNumber: users.mobileNumber,
        hostel: users.hostel,
        course: users.course,
        batch: users.batch,
        branch: users.branch,
        lastSeen: users.lastSeen,
      });

    return NextResponse.json(updatedUser);
  } catch (error: any) {
    console.error('ERROR_PROFILE_UPDATE', error);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}
