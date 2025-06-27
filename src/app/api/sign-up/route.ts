import { db } from '@/db';
import { users } from '@/db/schema';
import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { sendVerificationEmail } from '@/helpers/sendVerificationEmails';

// Email pattern to extract info
const EMAIL_PATTERN = /^(\d{4})(ug|pg)([a-z]+)\d+@nitjsr\.ac\.in$/i;

const branchMap = {
  ug: 'Undergraduate',
  pg: 'Postgraduate',
};

const courseMap = {
  cs: 'Computer Science and Engineering',
  ec: 'Electronics and Communication Engineering',
  ee: 'Electrical Engineering',
  ce: 'Civil Engineering',
  me: 'Mechanical Engineering',
  mm: 'Metallurgical and Materials Engineering',
  pi: 'Production and Industrial Engineering',
  csca: 'Master in Computer Applications',
  phd: 'PhD',
};

export async function POST(request: Request) {
  try {
    const body = await request.json();

    if (!body) {
      return Response.json(
        { success: false, message: 'No request body provided' },
        { status: 400 }
      );
    }

    const { username, email, password, NITUsername, NITPassword } = body;

    if (!username || !email || !password || !NITUsername || !NITPassword) {
      return Response.json(
        { success: false, message: 'Missing required fields.' },
        { status: 400 }
      );
    }

    // Parse NIT email
    const emailMatch = email.match(EMAIL_PATTERN);
    let batch: string | null = null;
    let branch: string | null = null;
    let course: string | null = null;

    if (emailMatch) {
      const [, batchValue, branchCode, courseCode] = emailMatch;
      batch = batchValue;
      branch = branchMap[branchCode.toLowerCase() as keyof typeof branchMap] || branchCode.toUpperCase();
      course = courseMap[courseCode.toLowerCase() as keyof typeof courseMap] || courseCode.toUpperCase();
    }

    // Check if verified user exists with this username
    const verifiedUser = await db
      .select()
      .from(users)
      .where(eq(users.username, username))
      .then(res => res.find(u => u.isVerified === true));

    if (verifiedUser) {
      return Response.json(
        { success: false, message: 'Username already exists.' },
        { status: 400 }
      );
    }

    const verifyCode = Math.floor(100000 + Math.random() * 900000).toString();
    const hashedPassword = await bcrypt.hash(password, 10);
    const expiryDate = new Date(Date.now() + 3600000); // 1 hour expiry
    let userId: string;

    const existingUserByEmail = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .then(res => res[0]);

    if (existingUserByEmail) {
      if (existingUserByEmail.isVerified) {
        return Response.json(
          { success: false, message: 'An account with this email already exists.' },
          { status: 400 }
        );
      }

      const [updatedUser] = await db
        .update(users)
        .set({
          username,
          email,
          hashedPassword,
          nitUsername: NITUsername,
          nitPassword: NITPassword,
          verifyCode,
          verifyCodeExpiry: expiryDate,
          isVerified: false,
          isAcceptingAnonymousMessages: true,
          batch,
          branch,
          course,
        })
        .where(eq(users.email, email))
        .returning();

      userId = updatedUser.id;
    } else {
      const [newUser] = await db
        .insert(users)
        .values({
          username,
          email,
          hashedPassword,
          nitUsername: NITUsername,
          nitPassword: NITPassword,
          verifyCode,
          verifyCodeExpiry: expiryDate,
          isVerified: false,
          isAcceptingAnonymousMessages: true,
          batch,
          branch,
          course,
        })
        .returning();

      userId = newUser.id;
    }

    // Send verification email
    try {
      const emailResponse = await sendVerificationEmail(email, username, verifyCode);
      if (!emailResponse.success) {
        console.error('Verification email failed:', emailResponse.message);
      }
    } catch (emailError) {
      console.error('Email send error:', emailError);
      return Response.json(
        {
          success: false,
          message: 'Email verification error. Please try again later.',
        },
        { status: 500 }
      );
    }

    // Trigger attendance processing (non-blocking)
    setTimeout(async () => {
      try {
        await fetch('https://testserver-hrna.onrender.com/userSpecific', {
          method: 'GET',
          headers: { 'Content-Type': 'application/json' },
        });
        console.log('Attendance triggered for:', email);
      } catch (err) {
        console.error('Attendance process error:', err);
      }
    }, 0);

    return Response.json(
      {
        success: true,
        message: 'Account created. Please check your email for verification.',
        userId,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Registration error:', err);
    return Response.json(
      {
        success: false,
        message: 'Unexpected registration error.',
      },
      { status: 500 }
    );
  }
}
