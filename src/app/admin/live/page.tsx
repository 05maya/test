import { getLiveBoard } from "@/lib/liveBoard";
import LiveBoard from "@/components/LiveBoard";

export const dynamic = "force-dynamic";

export default async function LivePage() {
  return (
    <>
      <p className="muted">학생이 지금 어느 공간(로비·교실)을 보고 있는지 보여줍니다. 학생 계정만 표시되고 게스트는 기록되지 않아요. 화면을 닫거나 다른 탭으로 가면 1분 안에 “접속 안 함”으로 바뀝니다.</p>
      <LiveBoard initial={await getLiveBoard()} />
    </>
  );
}
