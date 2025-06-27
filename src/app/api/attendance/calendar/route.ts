import { getServerSession } from "next-auth";
import { NextResponse } from "next/server";
import { authOptions } from "@/app/api/auth/[...nextauth]/options";
import { db } from "@/db";
import {
  attendance,
  dailyAttendance,
  attendanceSubjects,
  dailyAttendanceSubjects,
} from "@/db/schema";
import { and, eq, gte, lte } from "drizzle-orm";

export async function GET(req: Request) {
  console.log("GETTING from /api/attendance/calendar");

  const session = await getServerSession(authOptions);
  if (!session || !session.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const year = parseInt(searchParams.get("year") || "");
  const month = parseInt(searchParams.get("month") || "");

  if (isNaN(year) || isNaN(month)) {
    return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
  }

  try {
    const userId = session.user.id;

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0);

    // Attendance (monthly)
    const attendanceRecords = await db
      .select()
      .from(attendance)
      .where(
        and(
          eq(attendance.userId, userId),
          gte(attendance.date, startDate),
          lte(attendance.date, endDate)
        )
      );

    // Daily Attendance
    const dailyAttendanceRecords = await db
      .select()
      .from(dailyAttendance)
      .where(
        and(
          eq(dailyAttendance.userId, userId),
          gte(dailyAttendance.date, startDate),
          lte(dailyAttendance.date, endDate)
        )
      );

    return NextResponse.json({
      attendanceRecords,
      dailyAttendanceRecords,
    });
  } catch (error) {
    console.error("Error fetching attendance:", error);
    return NextResponse.json(
      { error: "Failed to fetch attendance" },
      { status: 500 }
    );
  }
}
