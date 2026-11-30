import { db } from "@/lib/db";
import { HALL_LIMITS } from "@/lib/hall";
import { createHallEntry, deleteHallEntry, moveHallEntry, updateHallEntry } from "../actions";

const MESSAGES: Record<string, { ok: boolean; text: string }> = {
  created: { ok: true, text: "명단을 추가했습니다." },
  saved: { ok: true, text: "저장했습니다." },
  deleted: { ok: true, text: "삭제했습니다." },
  moved: { ok: true, text: "순서를 바꿨습니다." },
  empty: { ok: false, text: "윗줄, 가운데 글자, 이름을 모두 입력해 주세요." },
  invalid: { ok: false, text: "사용할 수 없는 문자가 들어 있습니다." },
  "long-kicker": { ok: false, text: `윗줄은 ${HALL_LIMITS.kicker}자 이하로 입력해 주세요.` },
  "long-headline": { ok: false, text: `가운데 글자는 ${HALL_LIMITS.headline}자 이하로 입력해 주세요.` },
  "long-name": { ok: false, text: `이름은 ${HALL_LIMITS.name}자 이하로 입력해 주세요.` },
  "needs-consent": { ok: false, text: "화면에 공개하려면 '학부모(보호자) 공개 동의 확인'에 체크해야 합니다. 저장되지 않았습니다." },
};

function Fields({ e }: { e?: { kicker: string; headline: string; name: string; visible: boolean; consent: boolean } }) {
  return (
    <>
      <div className="row">
        <div><label>윗줄 (최대 {HALL_LIMITS.kicker}자)</label><input name="kicker" defaultValue={e?.kicker} maxLength={HALL_LIMITS.kicker} required placeholder="예: 탐구보고서 대회" /></div>
        <div><label>가운데 글자 (최대 {HALL_LIMITS.headline}자)</label><input name="headline" defaultValue={e?.headline} maxLength={HALL_LIMITS.headline} required placeholder="예: 금상" /></div>
        <div><label>이름 (최대 {HALL_LIMITS.name}자)</label><input name="name" defaultValue={e?.name} maxLength={HALL_LIMITS.name} required placeholder="예: 박연우" /></div>
      </div>
      <p>
        <label style={{ display: "block" }}><input type="checkbox" name="consent" defaultChecked={e?.consent} style={{ width: "auto" }} /> 학부모(보호자) 공개 동의 확인</label>
        <label style={{ display: "block" }}><input type="checkbox" name="visible" defaultChecked={e ? e.visible : true} style={{ width: "auto" }} /> 화면에 공개 (동의 확인이 있어야 공개됩니다)</label>
      </p>
    </>
  );
}

export default async function HallAdminPage({ searchParams }: { searchParams: Promise<{ msg?: string }> }) {
  const { msg } = await searchParams;
  const note = msg ? MESSAGES[msg] : undefined;
  const entries = await db.hallEntry.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
  return (
    <>
      {note && <p className={note.ok ? "card" : "card err"} role={note.ok ? "status" : "alert"}>{note.text}</p>}

      <section className="card">
        <h3>명단 추가</h3>
        <p className="muted">로비 3층 현판과 명예의 전당 방에 4초마다 돌아가며 나옵니다. 학생 이름은 보호자 동의를 확인한 뒤에만 공개하세요.</p>
        <form action={createHallEntry}>
          <Fields />
          <p><button>추가</button></p>
        </form>
      </section>

      <section className="card">
        <h3>등록된 명단 ({entries.length})</h3>
        {entries.length === 0 && <p className="muted">등록된 명단이 없습니다. 화면에는 “준비 중” 안내가 나옵니다.</p>}
        {entries.map((e, i) => {
          const shown = e.visible && e.consent;
          return (
            <details key={e.id}>
              <summary>
                <span className="badge">{i + 1}</span>
                <strong>{e.kicker} · {e.headline} · {e.name}</strong>{" "}
                <span className="badge">{shown ? "화면에 보임" : "화면에 안 보임"}</span>
                {!e.consent && <span className="badge">동의 미확인</span>}
                {e.consent && !e.visible && <span className="badge">비공개</span>}
              </summary>
              <form action={updateHallEntry}>
                <input type="hidden" name="id" value={e.id} />
                <Fields e={e} />
                <p><button>저장</button></p>
              </form>
              <div className="tchat-actions">
                <form action={moveHallEntry}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="dir" value="up" /><button className="ghost" disabled={i === 0}>위로</button></form>
                <form action={moveHallEntry}><input type="hidden" name="id" value={e.id} /><input type="hidden" name="dir" value="down" /><button className="ghost" disabled={i === entries.length - 1}>아래로</button></form>
              </div>
              <details>
                <summary className="muted">삭제…</summary>
                <form action={deleteHallEntry}>
                  <input type="hidden" name="id" value={e.id} />
                  <p>“{e.kicker} {e.headline} {e.name}”을(를) 삭제합니다. 되돌릴 수 없습니다. <button className="danger">삭제 확인</button></p>
                </form>
              </details>
            </details>
          );
        })}
      </section>
    </>
  );
}
