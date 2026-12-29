import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getUser } from "@/lib/auth";
import { isValidLocation } from "@/lib/presence";

export const dynamic = "force-dynamic";

/** 학생 브라우저가 20초마다 현재 위치를 알린다. 학생 계정만 기록하고 게스트·그 외는 무시한다. */
export async function POST(req: Request) {
  const user = await getUser();
  if (!user || user.role !== "STUDENT") return new NextResponse(null, { status: 204 });
  let body: { location?: unknown } = {};
  try {
    body = await req.json();
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const loc = typeof body.location === "string" ? body.location : "";
  if (loc === "offline") {
    await db.presence.deleteMany({ where: { userId: user.id } });
    return new NextResponse(null, { status: 204 });
  }
  if (!isValidLocation(loc)) return new NextResponse(null, { status: 400 });
  await db.presence.upsert({
    where: { userId: user.id },
    create: { userId: user.id, location: loc, lastSeen: new Date() },
    update: { location: loc, lastSeen: new Date() },
  });
  return new NextResponse(null, { status: 204 });
}
