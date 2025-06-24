import { NextResponse } from 'next/server';
import { db } from '@/db/index';
import { usersTable } from '@/db/schema';

export async function GET() {
  try {
    const users = await db.select().from(usersTable);
    return NextResponse.json({ message: 'Database connected', users });
  } catch (error) {
    return NextResponse.json({ message: 'Database connection failed', error });
  }
}