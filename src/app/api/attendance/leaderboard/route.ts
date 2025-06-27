// File: app/api/attendance/leaderboard/route.ts
import { NextResponse } from 'next/server';
import { db } from '@/db';
import { users, subjectMetrics as subjectMetricsTable } from '@/db/schema';
import { and, eq, inArray } from 'drizzle-orm';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const batchFilter = searchParams.get('batch');
    const branchFilter = searchParams.get('branch');
    const subjectFilter = searchParams.get('subject');

    // Build dynamic conditions
    const conditions = [eq(users.isVerified, true)];
    if (batchFilter) conditions.push(eq(users.batch, batchFilter));
    if (branchFilter) conditions.push(eq(users.branch, branchFilter));

    // Fetch users and their subject metrics
    const rawUsers = await db
      .select()
      .from(users)
      .where(and(...conditions));

    const userIds = rawUsers.map((u) => u.id);
    const rawMetrics = await db
      .select()
      .from(subjectMetricsTable)
      .where(inArray(subjectMetricsTable.userId, userIds));

    // Map metrics to users
    const userMap = new Map();
    rawUsers.forEach((u) => {
      userMap.set(u.id, {
        ...u,
        subjects: [],
      });
    });

    rawMetrics.forEach((m) => {
      if (!subjectFilter || m.subjectCode === subjectFilter) {
        const user = userMap.get(m.userId);
        if (user) {
          user.subjects.push(m);
        }
      }
    });

    const filteredUsers = Array.from(userMap.values()).filter((u) =>
      u.subjects.length > 0
    );

    // Sort by overall percentage
    const sorted = filteredUsers.sort(
      (a, b) => (b.overallPercentage ?? 0) - (a.overallPercentage ?? 0)
    );

    // Add rank
    const ranked = sorted.map((u, i) => ({ ...u, rank: i + 1 }));

    // Metadata for filters
    const batches = [...new Set(rawUsers.map((u) => u.batch).filter(Boolean))];
    const branches = [...new Set(rawUsers.map((u) => u.branch).filter(Boolean))];
    const subjectSet = new Set();
    rawMetrics.forEach((m) => subjectSet.add(m.subjectCode));
    const subjects = Array.from(subjectSet);

    return NextResponse.json({
      users: ranked,
      metadata: {
        total: ranked.length,
        batches,
        branches,
        subjects,
      },
    });
  } catch (err: any) {
    console.error('Leaderboard error:', err);
    return NextResponse.json({ error: 'Failed to fetch leaderboard data' }, { status: 500 });
  }
}
