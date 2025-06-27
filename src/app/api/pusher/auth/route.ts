import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import bcrypt from 'bcryptjs';
import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, verifyCode, password } = body;

    if (!email || !verifyCode || !password) {
      return NextResponse.json(
        { success: false, message: 'Email, verification code and password are required' },
        { status: 400 }
      );
    }

    // Find user by email
    const foundUsers = await db
      .select()
      .from(users)
      .where(eq(users.email, email));
    
    const user = foundUsers[0];

    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404 }
      );
    }

    // Check verification code match
    if (user.verifyCode !== verifyCode) {
      return NextResponse.json(
        { success: false, message: 'Invalid verification code' },
        { status: 400 }
      );
    }

    // Check code expiry
    if (!user.verifyCodeExpiry || new Date() > user.verifyCodeExpiry) {
      return NextResponse.json(
        { success: false, message: 'Verification code has expired' },
        { status: 400 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate dummy code & long expiry instead of null
    const randomCode = Math.random().toString(36).substring(2, 8);
    const farFutureDate = new Date(2099, 0, 1);

    // Update user with new password and dummy code
    await db
      .update(users)
      .set({
        hashedPassword,
        verifyCode: randomCode,
        verifyCodeExpiry: farFutureDate,
      })
      .where(eq(users.id, user.id));

    return NextResponse.json(
      { success: true, message: 'Password reset successfully' },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error in reset password:', error);
    return NextResponse.json(
      { success: false, message: 'An error occurred' },
      { status: 500 }
    );
  }
}
