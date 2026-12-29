import Link from "next/link";
import { logout } from "@/app/actions";
import PresenceBeat from "./PresenceBeat";
import { ROLE_LABEL, isGuest, type SessionUser } from "@/lib/auth";

export default function Header({ user }: { user: SessionUser }) {
  const guest = isGuest(user);
  return (
    <>
    {user.role === "STUDENT" && <PresenceBeat />}
    <header className="top">
      <Link href="/" className="brand">🏫 EST Virtual Academy</Link>
      <nav>
        <Link href="/">로비</Link>
        {user.role === "ADMIN" && <Link href="/admin">관리자</Link>}
        <span className="muted">{guest ? "게스트" : `${user.name} (${ROLE_LABEL[user.role]})`}</span>
        <form action={logout}><button className="ghost">{guest ? "나가기" : "로그아웃"}</button></form>
      </nav>
    </header>
    {guest && (
      <div className="guest-bar" role="status">
        게스트로 둘러보는 중이에요. 기록은 저장되지 않고, 상담 신청·EBS 지문 학습실은 로그인 후 이용할 수 있어요. <Link href="/login">로그인하기</Link>
      </div>
    )}
    </>
  );
}
