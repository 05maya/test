"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** 학생이 보고 있는 공간을 20초마다 알린다. 화면을 닫거나 숨기면 접속 종료로 알린다. */
export default function PresenceBeat() {
  const path = usePathname();
  useEffect(() => {
    const m = path.match(/^\/rooms\/([^/]+)/);
    const location = path === "/" ? "lobby" : m ? m[1] : null;
    if (!location) return;
    const send = (loc: string) =>
      navigator.sendBeacon?.("/api/presence", new Blob([JSON.stringify({ location: loc })], { type: "application/json" })) ||
      void fetch("/api/presence", { method: "POST", body: JSON.stringify({ location: loc }), keepalive: true });
    const tick = () => document.visibilityState === "visible" && send(location);
    tick();
    const t = setInterval(tick, 20000);
    const onVis = () => (document.visibilityState === "visible" ? send(location) : undefined);
    const onHide = () => send("offline");
    document.addEventListener("visibilitychange", onVis);
    window.addEventListener("pagehide", onHide);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVis);
      window.removeEventListener("pagehide", onHide);
    };
  }, [path]);
  return null;
}
