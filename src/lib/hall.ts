// 명예의 전당 명단 공통 정의. 실제 명단은 DB(HallEntry)에 있고 관리자 화면(/admin/hall)에서 고친다.
// 구분 없이 한 줄로 두고, 화면에서 돌아가며 한 명씩 보여준다.
export type HallEntry = { kicker: string; headline: string; name: string };

export const HALL_ROTATE_MS = 4000;

// 화면에 맞는 글자 수 한도 (관리자 입력 검증에 쓴다)
export const HALL_LIMITS = { kicker: 16, headline: 6, name: 10 } as const;

/** 처음 설치할 때 시드로 넣는 명단. */
export const HALL_SEED: HallEntry[] = [
  { kicker: "탐구보고서 대회", headline: "금상", name: "박연우" },
  { kicker: "탐구보고서 대회", headline: "금상", name: "김은지" },
  { kicker: "2027", headline: "합격", name: "김범준" },
  { kicker: "단어", headline: "11월", name: "김은지" },
];

/** 공개할 명단이 하나도 없을 때 화면에 보여 주는 안내. */
export const HALL_PLACEHOLDER: HallEntry[] = [{ kicker: "명예의 전당", headline: "준비 중", name: "곧 채워져요" }];
