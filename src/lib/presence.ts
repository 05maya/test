import { ROOMS } from "./rooms";

/** 마지막 신호 후 이 시간(초)이 지나면 "접속 종료"로 본다. 하트비트는 20초마다. */
export const ONLINE_WINDOW_SEC = 60;

export const LOBBY = "lobby";

export function locationLabel(loc: string) {
  if (loc === LOBBY) return { icon: "🏫", name: "로비" };
  const r = ROOMS.find((x) => x.slug === loc);
  return r ? { icon: r.icon, name: r.name } : { icon: "❔", name: "알 수 없음" };
}

/** 주소에서 위치를 뽑는다. 알 수 없는 값은 null. (서버에서 다시 검증) */
export function isValidLocation(loc: string) {
  return loc === LOBBY || ROOMS.some((r) => r.slug === loc);
}
