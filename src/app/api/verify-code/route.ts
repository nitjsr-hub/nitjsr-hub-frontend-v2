import { db } from '@/db/index';
import { users } from '@/db/schema';
import { verifySchema } from '@/schemas/verifySchema';
import { eq } from 'drizzle-orm';

export async function POST(request: Request) {
  try {
    const { email, code } = await request.json();
    const result = verifySchema.safeParse({ email, code });

    if (!result.success) {
      return Response.json(
        {
          success: false,
          message: result.error.format().code?._errors[0],
        },
        { status: 400 }
      );
    }

    const decodedEmail = decodeURIComponent(email);
    const user = await db
      .select()
      .from(users)
      .where(eq(users.email, decodedEmail))
      .limit(1);

    if (user.length === 0) {
      return Response.json(
        {
          success: false,
          message: 'User not found',
        },
        { status: 404 }
      );
    }

    const isCodeValid = user[0].verifyCode === code;
    const isCodeNotExpired = new Date(user[0].verifyCodeExpiry) > new Date();

    if (isCodeValid && isCodeNotExpired) {
      await db
        .update(users)
        .set({
          isVerified: true,
          verifyCode: '', // Set to empty string instead of null
          verifyCodeExpiry: new Date(), // Set to current date
        })
        .where(eq(users.email, decodedEmail));

      return Response.json(
        {
          success: true,
          message: 'Account verified successfully',
        },
        { status: 200 }
      );
    }

    if (!isCodeNotExpired) {
      return Response.json(
        {
          success: false,
          message: 'Verification code has expired. Please sign up again to get a new code.',
        },
        { status: 400 }
      );
    }

    return Response.json(
      {
        success: false,
        message: 'Incorrect verification code',
      },
      { status: 400 }
    );
  } catch (error) {
    console.error('Error verifying user:', error);
    return Response.json(
      {
        success: false,
        message: 'Error verifying user',
      },
      { status: 500 }
    );
  }
}