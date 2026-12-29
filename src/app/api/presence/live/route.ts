import { NextResponse } from "next/server";
import { getUser } from "@/lib/auth";
import { getLiveBoard } from "@/lib/liveBoard";

export const dynamic = "force-dynamic";

/** 현황판 데이터. 관리자·교사만 볼 수 있다. */
export async function GET() {
  const user = await getUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "TEACHER")) return new NextResponse(null, { status: 403 });
  return NextResponse.json(await getLiveBoard(), { headers: { "Cache-Control": "no-store" } });
}
