"use client";

import { useRouter } from "next/navigation";
import { convertLead, fmtDate, setState, useStore, type Lead } from "@/lib/store";
import { PageHead } from "@/components/PageHead";
import { Avatar } from "@/components/crm";

const META: Record<Lead["status"], [string, string, string]> = {
  new: ["New", "rgba(43, 89, 195,0.12)", "#1b3d8f"],
  contacted: ["Contacted", "rgba(201, 162, 76,0.18)", "#80601a"],
  converted: ["Client", "rgba(47, 158, 143,0.18)", "#17675c"],
};

export default function LeadsPage() {
  const leads = useStore((s) => s.leads);
  const router = useRouter();
  const mark = (id: string, status: Lead["status"]) => setState((s) => ({ ...s, leads: s.leads.map((l) => (l.id === id ? { ...l, status } : l)) }));

  return (
    <>
      <PageHead eyebrow="From your website intake form" title="Leads" action={<a href="/#start" target="_blank" className="btn btn-ghost">View intake form ↗</a>} />
      <div className="grid gap-3">
        {leads.length === 0 && <div className="card p-12 text-center text-[color:var(--color-ink-mute)]">No leads yet. Share your site link to fill your founding spots.</div>}
        {leads.map((l) => {
          const [label, bg, fg] = META[l.status];
          return (
            <div key={l.id} className="card-elev flex flex-wrap items-center gap-5 p-5 transition hover:-translate-y-0.5">
              <Avatar name={l.name} size={44} />
              <div className="min-w-[200px] flex-1">
                <div className="flex items-center gap-2">
                  <span className="text-[16px] font-medium">{l.name}</span>
                  <span className="pill" style={{ background: bg, color: fg }}>{label}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-x-4 text-[13px] text-[color:var(--color-ink-soft)]">
                  <a href={`mailto:${l.email}`}>{l.email}</a>
                  <a href={`tel:${l.phone}`}>{l.phone}</a>
                  <span>{fmtDate(l.createdAt)}</span>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-6 text-[13px]">
                <div><div className="label">Goal</div><div className="mt-1">{l.goal}</div></div>
                <div><div className="label">Range</div><div className="mt-1">{l.range}</div></div>
                <div><div className="label">Monitoring</div><div className="mt-1">{l.monitoring ?? "—"}</div></div>
              </div>
              <div className="flex gap-2">
                {l.status === "new" && <button className="btn btn-ghost py-2 text-[13px]" onClick={() => mark(l.id, "contacted")}>Mark contacted</button>}
                {l.status !== "converted" && <button className="btn btn-ink py-2 text-[13px]" onClick={() => router.push(`/crm/clients/${convertLead(l.id)}`)}>Convert to client →</button>}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
