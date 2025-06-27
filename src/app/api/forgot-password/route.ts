import { db } from '@/db';
import { users } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { NextResponse } from 'next/server';
import { sendPasswordResetEmail } from '@/helpers/sendPasswordResetEmails';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email } = body;

    if (!email) {
      return NextResponse.json(
        { success: false, message: 'Email is required' },
        { status: 400 }
      );
    }

    // 🔍 Find user by email
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.email, email));

    // 🧱 Always respond with success to prevent email enumeration
    if (!user) {
      return NextResponse.json(
        {
          success: true,
          message: 'If an account with this email exists, a reset code has been sent'
        },
        { status: 200 }
      );
    }

    // 🔐 Generate a 6-digit verification code
    const verifyCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verifyCodeExpiry = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    // 🛠️ Update user with verification code
    await db
      .update(users)
      .set({
        verifyCode,
        verifyCodeExpiry
      })
      .where(eq(users.id, user.id));

    // 📧 Send email
    const emailResult = await sendPasswordResetEmail(
      email,
      user.username,
      verifyCode
    );

    if (!emailResult.success) {
      return NextResponse.json(
        { success: false, message: 'Failed to send reset email' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Password reset email sent successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('[FORGOT_PASSWORD]', error);
    return NextResponse.json(
      { success: false, message: 'An error occurred' },
      { status: 500 }
    );
  }
}
