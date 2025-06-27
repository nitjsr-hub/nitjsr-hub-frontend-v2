import { NextResponse } from 'next/server';
import { db } from '@/db/index';
import { conversations } from '@/db/schema';
import { groupChatSchema } from '@/schemas/groupChatSchema';
import { eq, and } from 'drizzle-orm';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const name = searchParams.get('name');

    // Validate the group name using the schema
    const result = groupChatSchema.shape.name.safeParse(name);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: result.error.errors[0].message,
        },
        { status: 400 }
      );
    }

    // Check if the group name already exists
    const existingGroup = await db
      .select()
      .from(conversations)
      .where(
        and(
          eq(conversations.name, name as string),
          eq(conversations.isGroup, true)
        )
      )
      .limit(1);

    if (existingGroup.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message: 'Group name is already taken',
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: 'Group name is available',
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error checking group name:', error);
    return NextResponse.json(
      {
        success: false,
        message: 'Error checking group name',
      },
      { status: 500 }
    );
  }
}