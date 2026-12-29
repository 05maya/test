import { db } from "./db";
import { ONLINE_WINDOW_SEC } from "./presence";

export type LiveRow = {
  id: number;
  name: string;
  username: string;
  grade: string | null;
  classGroup: string | null;
  location: string | null; // null = 접속 안 함
  secondsAgo: number | null;
};

/** 활성 학생 전원의 현재 위치. 오래된 신호는 접속 종료로 처리한다. */
export async function getLiveBoard(): Promise<LiveRow[]> {
  const students = await db.user.findMany({
    where: { role: "STUDENT", active: true },
    orderBy: { name: "asc" },
    include: { presence: true },
  });
  const now = Date.now();
  return students.map((s) => {
    const ago = s.presence ? Math.round((now - s.presence.lastSeen.getTime()) / 1000) : null;
    const online = ago !== null && ago <= ONLINE_WINDOW_SEC;
    return {
      id: s.id,
      name: s.name,
      username: s.username,
      grade: s.grade,
      classGroup: s.classGroup,
      location: online ? s.presence!.location : null,
      secondsAgo: online ? ago : null,
    };
  });
}
