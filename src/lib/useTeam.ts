"use client";

import { useEffect, useState } from "react";
import { useSync } from "./live";
import { DEMO_TEAM, type Member } from "./team";

let cache: Member[] | null = null;

/** The team roster and who is signed in. Live: from Settings → Team. Demo: a sample roster. */
export function useTeam(): { team: Member[]; me: Member | null; live: boolean; reload: () => void } {
  const { status, info } = useSync();
  const live = status !== "demo" && status !== "checking";
  const [team, setTeam] = useState<Member[]>(cache ?? []);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    if (!live) return;
    let off = false;
    fetch("/api/crm/team", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { members: [] }))
      .then((j: { members?: Member[] }) => {
        if (off) return;
        cache = (j.members ?? []).map((m) => ({ email: m.email, name: m.name ?? "", role: m.role === "owner" ? "owner" : "staff" }));
        setTeam(cache);
      })
      .catch(() => {});
    return () => { off = true; };
  }, [live, tick]);

  const roster = live ? team : DEMO_TEAM;
  const myEmail = live ? info?.team?.email : DEMO_TEAM[0].email;
  const me = roster.find((m) => m.email.toLowerCase() === (myEmail ?? "").toLowerCase()) ?? (live && info?.team ? { email: info.team.email, name: "", role: info.team.role } : live ? null : DEMO_TEAM[0]);
  return { team: roster, me, live, reload: () => setTick((t) => t + 1) };
}
