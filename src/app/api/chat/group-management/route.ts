// app/api/group-management/route.ts
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { users, conversations, conversationUsers } from '@/db/schema';
import { eq, inArray, and } from 'drizzle-orm';

async function ensureGroup({ year, level, course, isAnonymous }: any) {
  const name = `${isAnonymous ? '##' : '#'}${year}${level}${course}`;
  const [existing] = await db
    .select()
    .from(conversations)
    .where(eq(conversations.name, name));
  if (existing) return existing;
  const [newGroup] = await db.insert(conversations).values({
    name,
    isGroup: true,
    isAnonymous,
    createdAt: new Date(),
  }).returning();
  await db.insert(conversationUsers).values([
    { conversationId: newGroup.id, userId: '' }, // placeholder, will push later
  ]);
  return newGroup;
}

async function addUserToGroups(email: string, userId: string) {
  const pattern = /^(20\d{2})?(ug|pg)?([a-z]+)?/i;
  const match = email.match(pattern);
  const [_, yearRaw, levelRaw, courseRaw] = match || [];
  const year = yearRaw || 'common';
  const level = levelRaw || 'all';
  const course = courseRaw || 'general';
  const configs = [
    { year, level, course, isAnonymous: false },
    { year, level, course, isAnonymous: true },
  ];
  const groups = await Promise.all(
    configs.map(cfg => ensureGroup(cfg))
  );
  // Associate user to each
  await Promise.all(groups.map(g =>
    db.insert(conversationUsers).values({ conversationId: g.id, userId })
  ));
  // Also push to user's array if needed (use separate table instead)
  return groups;
}

export async function POST(request: Request) {
  try {
    const { email } = await request.json();
    if (!email) {
      return NextResponse.json({ success: false, message: 'Email required' }, { status: 400 });
    }
    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (!user) {
      return NextResponse.json({ success: false, message: 'User not found' }, { status: 404 });
    }
    const groups = await addUserToGroups(email, user.id);
    return NextResponse.json({ success: true, groups });
  } catch (err: any) {
    console.error('Group mgmt error:', err);
    return NextResponse.json({ success: false, message: err.message }, { status: 500 });
  }
}
