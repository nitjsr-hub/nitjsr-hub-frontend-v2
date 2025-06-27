// src/app/api/attendance/current/route.ts
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/options";
import { db } from "@/db";
import {
  users,
  attendance,
  attendanceSubjects,
  dailyAttendance,
  dailyAttendanceSubjects,
  subjectMetrics,
} from "@/db/schema";
import { eq, gte, lte, desc , and} from "drizzle-orm";

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userId = session.user.id;
  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get("year") || "", 10);
  const month = parseInt(searchParams.get("month") || "", 10);

  if (isNaN(year) || isNaN(month)) {
    return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
  }

  // Compute date range for the month
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);

  try {
    // Fetch user info
    const [user] = await db
      .select({
        id: users.id,
        username: users.username,
        email: users.email,
        image: users.image,
        course: users.course,
        batch: users.batch,
        branch: users.branch,
        lastSeen: users.lastSeen,
        loginDays: users.loginDays,
        loginStreak: users.loginStreak,
        honorScore: users.honorScore,
        activeStatus: users.activeStatus,
      })
      .from(users)
      .where(eq(users.id, userId));
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    // Monthly attendance record
    const [monthly] = await db
      .select({
        id: attendance.id,
        date: attendance.date,
      })
      .from(attendance)
      .where(and(
        eq(attendance.userId, userId),
        gte(attendance.date, startDate),
        lte(attendance.date, endDate)
      ))
      .orderBy(desc(attendance.date))
      .limit(1);
    if (!monthly) {
      return NextResponse.json({ error: "No attendance record found" }, { status: 404 });
    }

    // Subjects for monthly record
    const subjects = await db
      .select({
        id: attendanceSubjects.id,
        slNo: attendanceSubjects.slNo,
        subjectCode: attendanceSubjects.subjectCode,
        subjectName: attendanceSubjects.subjectName,
        facultyName: attendanceSubjects.facultyName,
        presentTotal: attendanceSubjects.presentTotal,
        attendancePercentage: attendanceSubjects.attendancePercentage,
      })
      .from(attendanceSubjects)
      .where(eq(attendanceSubjects.attendanceId, monthly.id));

    // Subject metrics
    const metrics = await db
      .select()
      .from(subjectMetrics)
      .where(eq(subjectMetrics.userId, userId));

    // Recent daily attendance and their subjects
    const daily = await db
      .select({
        id: dailyAttendance.id,
        date: dailyAttendance.date,
      })
      .from(dailyAttendance)
      .where(and(
        eq(dailyAttendance.userId, userId),
        gte(dailyAttendance.date, startDate),
        lte(dailyAttendance.date, endDate)
      ))
      .orderBy(desc(dailyAttendance.date))
      .limit(10);

    const dailyDetails = await Promise.all(
      daily.map(async (r) => {
        const subs = await db
          .select({
            id: dailyAttendanceSubjects.id,
            subjectCode: dailyAttendanceSubjects.subjectCode,
            subjectName: dailyAttendanceSubjects.subjectName,
            attendedClasses: dailyAttendanceSubjects.attendedClasses,
            totalClasses: dailyAttendanceSubjects.totalClasses,
          })
          .from(dailyAttendanceSubjects)
          .where(eq(dailyAttendanceSubjects.dailyAttendanceId, r.id));
        return { date: r.date, subjects: subs };
      })
    );

    // Compute enhanced subject data
    let totalAttended = 0;
    let totalClassesCount = 0;
    let above75 = 0;
    let below75 = 0;
    const enhancedSubjects = subjects.map((s) => {
      const [att, tot] = s.presentTotal.split("/").map(Number);
      totalAttended += att;
      totalClassesCount += tot;
      const perc = parseFloat(s.attendancePercentage);
      const isAbove = perc >= 75;
      if (isAbove) above75++; else below75++;
      const need = !isAbove && tot > 0
        ? Math.max(0, Math.ceil((0.75 * tot - att) / 0.25))
        : 0;
      const canSkip = isAbove && tot > 0
        ? Math.max(0, Math.floor(att / 0.75 - tot))
        : 0;
      return { ...s, attendedClasses: att, totalClasses: tot, isAbove75: isAbove, classesNeeded: need, classesCanSkip: canSkip };
    });

    const overallPercent = totalClassesCount > 0
      ? (totalAttended / totalClassesCount) * 100
      : 0;

    const trend = dailyDetails.map((d) => {
      const attSum = d.subjects.reduce((sum, sd) => sum + sd.attendedClasses, 0);
      const totSum = d.subjects.reduce((sum, sd) => sum + sd.totalClasses, 0);
      return { date: d.date, attended: attSum, total: totSum, percentage: totSum > 0 ? (attSum / totSum) * 100 : 0 };
    });

    return NextResponse.json({
      id: monthly.id,
      user: { ...user },
      date: monthly.date,
      subjects: enhancedSubjects,
      overallMetrics: { totalAttended, totalClasses: totalClassesCount, overallPercentage: overallPercent, subjectsAbove75Percent: above75, subjectsBelow75Percent: below75 },
      subjectMetrics: metrics,
      dailyAttendance: dailyDetails,
      attendanceTrend: trend,
      lastUpdated: new Date(),
    });
  } catch (err: any) {
    console.error("Error:", err);
    return NextResponse.json({ error: "Server error", details: err.message }, { status: 500 });
  }
}
