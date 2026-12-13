"use client";

import { useActionState } from "react";
import { enterGuest, login } from "../actions";

export default function LoginPage() {
  const [error, action, pending] = useActionState(login, null);
  return (
    <div className="wrap" style={{ maxWidth: 400, paddingTop: 80 }}>
      <div className="card">
        <h2>🏫 EST Virtual Academy</h2>
        <p className="muted">가상 학원에 입장하려면 로그인하세요.</p>
        <form action={action}>
          <label htmlFor="u">아이디</label>
          <input id="u" name="username" autoComplete="username" required />
          <label htmlFor="p">비밀번호</label>
          <input id="p" name="password" type="password" autoComplete="current-password" required />
          {error && <p className="err">{error}</p>}
          <p><button disabled={pending}>{pending ? "입장 중…" : "입장하기"}</button></p>
        </form>
        <hr style={{ border: 0, borderTop: "1px solid var(--line)", margin: "12px 0" }} />
        <form action={enterGuest}>
          <button className="ghost" style={{ width: "100%" }}>게스트로 둘러보기</button>
        </form>
        <p className="muted" style={{ marginBottom: 0 }}>계정 없이 학원 공간을 구경할 수 있어요. 기록은 저장되지 않고 상담 신청 등은 로그인 후 쓸 수 있어요.</p>
      </div>
    </div>
  );
}
