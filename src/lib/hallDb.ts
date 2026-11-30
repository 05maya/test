import { db } from "./db";
import { HALL_PLACEHOLDER, type HallEntry } from "./hall";

/** 화면에 보여 줄 명단: 공개(visible)이고 동의(consent)를 확인한 항목만, 정렬 순서대로. */
export async function getHallEntries(): Promise<HallEntry[]> {
  const rows = await db.hallEntry.findMany({
    where: { visible: true, consent: true },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: { kicker: true, headline: true, name: true },
  });
  return rows.length ? rows : HALL_PLACEHOLDER;
}
