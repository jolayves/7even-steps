"use client";

import { displayName, type Member } from "@/lib/team";

export function AssignSelect({ team, value, onChange, className = "" }: { team: Member[]; value: string; onChange: (email: string) => void; className?: string }) {
  return (
    <select className={`input py-2 text-[13px] ${className}`} style={className.includes("w-full") ? undefined : { width: "auto", minWidth: 170 }} value={value} onChange={(e) => onChange(e.target.value)} aria-label="Assign to">
      <option value="">{value ? "Unassign" : "Assign to…"}</option>
      {team.map((m) => <option key={m.email} value={m.email}>{displayName(m)}{m.role === "owner" ? " (owner)" : ""}</option>)}
    </select>
  );
}
