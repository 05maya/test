"use server";

import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { ROOMS } from "@/lib/rooms";
import { HALL_LIMITS } from "@/lib/hall";

const s = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const opt = (f: FormData, k: string) => s(f, k) || null;
const ints = (f: FormData, k: string) =>
  f.getAll(k).map(Number).filter((n) => Number.isInteger(n) && n > 0);

function safeUrl(raw: string) {
  try {
    const u = new URL(raw);
    return u.protocol === "http:" || u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

// ---- 사용자 ----
export async function createUser(form: FormData) {
  await requireAdmin();
  const username = s(form, "username");
  const password = s(form, "password");
  const role = s(form, "role");
  if (!username || !/^[A-Za-z0-9_.-]{3,30}$/.test(username) || password.length < 6 || !["STUDENT", "PARENT", "TEACHER", "ADMIN"].includes(role)) return;
  if (await db.user.findUnique({ where: { username } })) return;
  await db.user.create({
    data: {
      username,
      name: s(form, "name") || username,
      role,
      grade: opt(form, "grade"),
      school: opt(form, "school"),
      classGroup: opt(form, "classGroup"),
      passwordHash: await bcrypt.hash(password, 10),
    },
  });
  revalidatePath("/admin/users");
}

/**
 * 학생 계정 일괄 등록. 한 줄에 한 명: 아이디,이름,비밀번호[,학년,학교,수업반]
 * 아이디는 관리자가 직접 부여한다(영문 소문자·숫자·_ · 3~20자). 결과는 ?msg= 로 알려준다.
 */
export async function createStudentsBulk(form: FormData) {
  await requireAdmin();
  const lines = String(form.get("lines") ?? "").split(/\r?\n/).map((l) => l.trim()).filter(Boolean).slice(0, 200);
  let ok = 0;
  const bad: string[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const [username, name, password, grade, school, classGroup] = line.split(",").map((x) => x.trim());
    const validId = !!username && /^[a-z0-9_]{3,20}$/.test(username);
    if (!validId || !name || !password || password.length < 6 || seen.has(username) || (await db.user.findUnique({ where: { username } }))) {
      bad.push(username || line.slice(0, 12));
      continue;
    }
    seen.add(username);
    await db.user.create({
      data: { username, name, role: "STUDENT", grade: grade || null, school: school || null, classGroup: classGroup || null, passwordHash: await bcrypt.hash(password, 10) },
    });
    ok++;
  }
  revalidatePath("/admin/users");
  const q = new URLSearchParams({ ok: String(ok) });
  if (bad.length) q.set("bad", bad.slice(0, 20).join(", "));
  redirect(`/admin/users?${q}`);
}

export async function updateUser(form: FormData) {
  const me = await requireAdmin();
  const id = Number(form.get("id"));
  const password = s(form, "password");
  await db.user.update({
    where: { id },
    data: {
      name: s(form, "name"),
      grade: opt(form, "grade"),
      school: opt(form, "school"),
      classGroup: opt(form, "classGroup"),
      // 본인 계정은 비활성화할 수 없음
      active: id === me.id ? true : form.get("active") === "on",
      ...(password.length >= 6 ? { passwordHash: await bcrypt.hash(password, 10) } : {}),
    },
  });
  revalidatePath("/admin/users");
}

export async function linkParent(form: FormData) {
  await requireAdmin();
  const parentId = Number(form.get("parentId"));
  const childId = Number(form.get("childId"));
  if (!parentId || !childId) return;
  const [p, c] = await Promise.all([db.user.findUnique({ where: { id: parentId } }), db.user.findUnique({ where: { id: childId } })]);
  if (p?.role !== "PARENT" || c?.role !== "STUDENT") return;
  await db.parentChild.upsert({
    where: { parentId_childId: { parentId, childId } },
    create: { parentId, childId },
    update: {},
  });
  revalidatePath("/admin/users");
}

export async function unlinkParent(form: FormData) {
  await requireAdmin();
  await db.parentChild.delete({ where: { id: Number(form.get("id")) } }).catch(() => {});
  revalidatePath("/admin/users");
}

// ---- 자료 ----
export async function createResource(form: FormData) {
  await requireAdmin();
  const url = safeUrl(s(form, "url"));
  const room = s(form, "room");
  const scope = s(form, "scope");
  const title = s(form, "title");
  if (!url || !title || !ROOMS.some((r) => r.slug === room) || !["COMMON", "GROUP", "PERSONAL"].includes(scope)) return;

  const groupType = scope === "GROUP" ? s(form, "groupType") : null;
  const groupValue = scope === "GROUP" ? s(form, "groupValue") : null;
  if (scope === "GROUP" && (!["GRADE", "SCHOOL", "CLASS"].includes(groupType ?? "") || !groupValue)) return;

  const resource = await db.resource.create({
    data: { title, url, room, scope, groupType, groupValue, description: opt(form, "description") },
  });

  // 개인 자료: 선택한 여러 학생에게 일괄 배정
  if (scope === "PERSONAL") {
    const userIds = ints(form, "userIds");
    if (userIds.length)
      await db.resourceAssignment.createMany({ data: userIds.map((userId) => ({ resourceId: resource.id, userId })) });
  }
  revalidatePath("/admin/resources");
}

export async function deleteResource(form: FormData) {
  await requireAdmin();
  await db.resource.delete({ where: { id: Number(form.get("id")) } }).catch(() => {});
  revalidatePath("/admin/resources");
}

/** 기존 자료를 여러 학생에게 일괄 배정 (개인 자료로 전환하지 않고 추가 배정). */
export async function bulkAssign(form: FormData) {
  await requireAdmin();
  const resourceId = Number(form.get("resourceId"));
  const userIds = ints(form, "userIds");
  const note = opt(form, "note");
  if (!resourceId || !userIds.length) return;
  for (const userId of userIds) {
    await db.resourceAssignment.upsert({
      where: { resourceId_userId: { resourceId, userId } },
      create: { resourceId, userId, note },
      update: { note },
    });
  }
  revalidatePath("/admin/resources");
}

export async function unassign(form: FormData) {
  await requireAdmin();
  await db.resourceAssignment.delete({ where: { id: Number(form.get("id")) } }).catch(() => {});
  revalidatePath("/admin/resources");
}

// ---- 공지 ----
export async function createNotice(form: FormData) {
  await requireAdmin();
  const title = s(form, "title");
  const body = s(form, "body");
  const audience = s(form, "audience");
  if (!title || !body || !["ALL", "STUDENT", "PARENT"].includes(audience)) return;
  await db.notice.create({ data: { title, body, audience } });
  revalidatePath("/admin/notices");
  revalidatePath("/");
}

export async function deleteNotice(form: FormData) {
  await requireAdmin();
  await db.notice.delete({ where: { id: Number(form.get("id")) } }).catch(() => {});
  revalidatePath("/admin/notices");
  revalidatePath("/");
}

// ---- 상담 ----
export async function updateConsultation(form: FormData) {
  await requireAdmin();
  const status = s(form, "status");
  if (!["REQUESTED", "CONFIRMED", "DONE", "CANCELED"].includes(status)) return;
  await db.consultation.update({
    where: { id: Number(form.get("id")) },
    data: { status, scheduledAt: opt(form, "scheduledAt"), adminNote: opt(form, "adminNote") },
  });
  revalidatePath("/admin/consultations");
}

// ---- 명예의 전당 ----
// 결과는 /admin/hall?msg=코드 로 돌려보내 화면에 안내한다.
const hallDone = (code: string): never => {
  revalidatePath("/");
  revalidatePath("/rooms/hall");
  revalidatePath("/admin/hall");
  redirect(`/admin/hall?msg=${code}`);
};

function readHall(form: FormData) {
  const kicker = s(form, "kicker");
  const headline = s(form, "headline");
  const name = s(form, "name");
  const visible = form.get("visible") === "on";
  const consent = form.get("consent") === "on";
  // eslint-disable-next-line no-control-regex
  const bad = (t: string) => /[\u0000-\u001f\u007f]/.test(t);
  if (!kicker || !headline || !name) return { err: "empty" as const };
  if ([kicker, headline, name].some(bad)) return { err: "invalid" as const };
  if (kicker.length > HALL_LIMITS.kicker) return { err: "long-kicker" as const };
  if (headline.length > HALL_LIMITS.headline) return { err: "long-headline" as const };
  if (name.length > HALL_LIMITS.name) return { err: "long-name" as const };
  // 학생 이름을 공개하려면 보호자 동의 확인이 필요하다.
  if (visible && !consent) return { err: "needs-consent" as const };
  return { data: { kicker, headline, name, visible, consent } };
}

export async function createHallEntry(form: FormData) {
  await requireAdmin();
  const r = readHall(form);
  if (!r.data) return hallDone(r.err);
  const last = await db.hallEntry.aggregate({ _max: { sortOrder: true } });
  await db.hallEntry.create({ data: { ...r.data, sortOrder: (last._max.sortOrder ?? 0) + 10 } });
  return hallDone("created");
}

export async function updateHallEntry(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const r = readHall(form);
  if (!r.data) return hallDone(r.err);
  await db.hallEntry.update({ where: { id }, data: r.data }).catch(() => {});
  return hallDone("saved");
}

export async function deleteHallEntry(form: FormData) {
  await requireAdmin();
  await db.hallEntry.delete({ where: { id: Number(form.get("id")) } }).catch(() => {});
  return hallDone("deleted");
}

export async function moveHallEntry(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const dir = s(form, "dir") === "up" ? -1 : 1;
  const rows = await db.hallEntry.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }], select: { id: true } });
  const i = rows.findIndex((r) => r.id === id);
  const j = i + dir;
  if (i < 0 || j < 0 || j >= rows.length) return hallDone("moved");
  [rows[i], rows[j]] = [rows[j], rows[i]];
  await db.$transaction(rows.map((r, k) => db.hallEntry.update({ where: { id: r.id }, data: { sortOrder: (k + 1) * 10 } })));
  return hallDone("moved");
}
