import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createHmac, timingSafeEqual } from "node:crypto";
import { db } from "./db";

const COOKIE = "est_session";
const MAX_AGE = 60 * 60 * 24 * 7;
const GUEST_MAX_AGE = 60 * 60 * 2; // 게스트 세션은 2시간

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s) throw new Error("SESSION_SECRET is not set");
  return s;
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export async function createSession(userId: number) {
  const exp = Math.floor(Date.now() / 1000) + MAX_AGE;
  const payload = `${userId}.${exp}`;
  const jar = await cookies();
  jar.set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE,
  });
}

/** 게스트: DB 계정이 없는 임시 사용자. 쿠키는 "guest.<만료>.<서명>" 형태다. */
export const GUEST_USER = {
  id: -1,
  username: "guest",
  passwordHash: "",
  name: "게스트",
  role: "GUEST",
  grade: null,
  school: null,
  classGroup: null,
  active: true,
  createdAt: new Date(0),
} satisfies Awaited<ReturnType<typeof db.user.findFirstOrThrow>>;

export async function createGuestSession() {
  const exp = Math.floor(Date.now() / 1000) + GUEST_MAX_AGE;
  const payload = `guest.${exp}`;
  (await cookies()).set(COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: GUEST_MAX_AGE,
  });
}

export async function destroySession() {
  (await cookies()).delete(COOKIE);
}

export async function getUser() {
  const raw = (await cookies()).get(COOKIE)?.value;
  if (!raw) return null;
  const [id, exp, sig] = raw.split(".");
  if (!id || !exp || !sig) return null;
  const expected = sign(`${id}.${exp}`);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  if (Number(exp) < Date.now() / 1000) return null;
  if (id === "guest") return GUEST_USER;
  const user = await db.user.findUnique({ where: { id: Number(id) } });
  return user && user.active ? user : null;
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getUser>>>;

export async function requireUser(): Promise<SessionUser> {
  const user = await getUser();
  if (!user) redirect("/login");
  return user;
}

export const isGuest = (user: { role: string }) => user.role === "GUEST";

/** 개인 계정이 필요한 동작(상담 신청 등)은 게스트를 로그인 화면으로 보낸다. */
export async function requireMember(): Promise<SessionUser> {
  const user = await requireUser();
  if (isGuest(user)) redirect("/login");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/");
  return user;
}

export const ROLE_LABEL: Record<string, string> = {
  STUDENT: "학생",
  PARENT: "학부모",
  TEACHER: "교사",
  ADMIN: "관리자",
  GUEST: "게스트",
};
