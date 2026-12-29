"use client";
import { useEffect, useState } from "react";
import { locationLabel } from "@/lib/presence";
import type { LiveRow } from "@/lib/liveBoard";

export default function LiveBoard({ initial }: { initial: LiveRow[] }) {
  const [rows, setRows] = useState(initial);
  const [err, setErr] = useState(false);
  const [at, setAt] = useState<Date | null>(null);
  useEffect(() => {
    let stop = false;
    const load = async () => {
      try {
        const r = await fetch("/api/presence/live", { cache: "no-store" });
        if (!r.ok) throw new Error();
        const d = (await r.json()) as LiveRow[];
        if (!stop) { setRows(d); setErr(false); setAt(new Date()); }
      } catch {
        if (!stop) setErr(true);
      }
    };
    const t = setInterval(load, 5000);
    return () => { stop = true; clearInterval(t); };
  }, []);

  const online = rows.filter((r) => r.location);
  const offline = rows.filter((r) => !r.location);
  const groups = new Map<string, LiveRow[]>();
  online.forEach((r) => groups.set(r.location!, [...(groups.get(r.location!) ?? []), r]));
  const sub = (r: LiveRow) => [r.grade, r.classGroup].filter(Boolean).join(" · ");

  return (
    <>
      <p className="muted" role="status">
        지금 접속 중 <strong>{online.length}</strong>명 / 전체 {rows.length}명 · 5초마다 자동 갱신
        {at ? ` · 마지막 갱신 ${at.toLocaleTimeString("ko-KR")}` : ""}
        {err ? " · ⚠ 갱신에 실패했어요. 다시 시도 중입니다." : ""}
      </p>
      {online.length === 0 && <section className="card"><p className="muted">지금 접속 중인 학생이 없습니다.</p></section>}
      <div className="row">
        {[...groups.entries()].map(([loc, list]) => {
          const l = locationLabel(loc);
          return (
            <section key={loc} className="card" style={{ flex: "1 1 220px" }}>
              <h3 style={{ marginTop: 0 }}>{l.icon} {l.name} <span className="badge">{list.length}</span></h3>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {list.map((r) => (
                  <li key={r.id}>{r.name} <span className="muted">{sub(r)}</span></li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
      <section className="card">
        <h3 style={{ marginTop: 0 }}>접속 안 함 <span className="badge">{offline.length}</span></h3>
        <p className="muted" style={{ margin: 0 }}>{offline.length ? offline.map((r) => r.name).join(", ") : "모두 접속 중이에요."}</p>
      </section>
    </>
  );
}
