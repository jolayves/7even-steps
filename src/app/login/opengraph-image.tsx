import { ImageResponse } from "next/og";
import { BRAND } from "@/lib/brand";
import { gfont } from "@/lib/og";

export const alt = `${BRAND.short} CRM: clients, disputes, bureau deadlines and letters in one place`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NAVY = "#0b1b3a";
const GOLD = "#d9b764";
const ROWS: { who: string; what: string; tag: string; color: string; ring: number }[] = [
  { who: "Marcus Reed", what: "TransUnion is 5 days late", tag: "Follow up", color: "#c2394d", ring: 1 },
  { who: "Alicia Moore", what: "3 bureaus due in 3 days", tag: "Log results", color: "#c9a24c", ring: 0.9 },
  { who: "Derrick Owens", what: "2 items ready to dispute", tag: "Round 1", color: "#2b59c3", ring: 0.35 },
];

export default async function Image() {
  const display = "Run the wholebusiness here.";
  const ui = `7EVEN STEPS CREDIT REPAIR TEAM WORKSPACE CRM Clients Disputes Bureau clocks AI letters · Action Center things need you urgent ${ROWS.map((r) => r.who + r.what + r.tag).join("")} 0123456789`;
  const [serif, serifItalic, sans] = await Promise.all([
    gfont("Fraunces:wght@400", display + "Action Center"),
    gfont("Fraunces:ital,wght@1,400", display),
    gfont("Instrument+Sans:wght@500", ui),
  ]);
  const fonts = [
    serif && { name: "Fraunces", data: serif, style: "normal" as const, weight: 400 as const },
    serifItalic && { name: "Fraunces", data: serifItalic, style: "italic" as const, weight: 400 as const },
    sans && { name: "Sans", data: sans, style: "normal" as const, weight: 500 as const },
  ].filter(Boolean) as { name: string; data: ArrayBuffer; style: "normal" | "italic"; weight: 400 | 500 }[];

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", fontFamily: "Sans", color: "#f4f7fc",
          background: `radial-gradient(circle at 92% 0%, rgba(43,89,195,0.6), transparent 48%), radial-gradient(circle at 0% 100%, rgba(201,162,76,0.22), transparent 40%), ${NAVY}`,
        }}
      >
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: 12 }).map((_, i) => (
            <path key={i} d={`M -40 ${520 + i * 6} C 320 ${400 + i * 8}, 700 ${640 - i * 5}, 1240 ${420 + i * 7}`} fill="none" stroke={i % 4 === 0 ? GOLD : "#6fa3ea"} strokeOpacity={i % 4 === 0 ? 0.16 : 0.09} strokeWidth={1.2} />
          ))}
        </svg>

        {/* left */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 0 72px 80px", width: 660 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 34 }}>
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} style={{ width: 5, height: 8 + i * 4.3, borderRadius: 2, background: i === 6 ? GOLD : `rgba(255,255,255,${0.35 + i * 0.1})` }} />
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
              <span style={{ fontSize: 22, letterSpacing: 6 }}>7EVEN STEPS</span>
              <span style={{ fontSize: 11, letterSpacing: 5.5, color: "rgba(244,247,252,0.55)", marginTop: 6 }}>CREDIT REPAIR</span>
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ display: "flex", alignSelf: "flex-start", padding: "8px 16px", borderRadius: 999, border: "1px solid rgba(217,183,100,0.45)", color: GOLD, fontSize: 15, letterSpacing: 3.5, marginBottom: 28 }}>
              TEAM WORKSPACE · CRM
            </span>
            <div style={{ display: "flex", flexDirection: "column", fontFamily: "Fraunces", fontSize: 76, lineHeight: 1.02, letterSpacing: -2.5 }}>
              <span>Run the whole</span>
              <span style={{ fontStyle: "italic", color: GOLD }}>business here.</span>
            </div>
          </div>

          <div style={{ display: "flex", gap: 22, fontSize: 20, color: "rgba(244,247,252,0.62)" }}>
            {["Clients", "Disputes", "Bureau clocks", "AI letters"].map((t, i) => (
              <span key={t} style={{ display: "flex", alignItems: "center", gap: 22 }}>
                {i > 0 && <span style={{ width: 4, height: 4, borderRadius: 4, background: GOLD }} />}
                {t}
              </span>
            ))}
          </div>
        </div>

        {/* Action Center card */}
        <div
          style={{
            position: "absolute", right: 64, top: 128, width: 450, display: "flex", flexDirection: "column", padding: "28px 28px 24px",
            borderRadius: 30, background: "#ffffff", color: NAVY, boxShadow: "0 40px 90px rgba(0,0,0,0.45)",
          }}
        >
          <div style={{ display: "flex" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontFamily: "Fraunces", fontSize: 30 }}>Action Center</span>
              <span style={{ fontSize: 14, color: "#7a869e", marginTop: 4 }}>14 things need you · 3 urgent</span>
            </div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 20 }}>
            {ROWS.map((r) => (
              <div key={r.who} style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 14px", borderRadius: 18, border: "1px solid #e6ebf4", background: "#f8faff" }}>
                <svg width="40" height="40" viewBox="0 0 40 40">
                  <circle cx="20" cy="20" r="16" fill="none" stroke="#e3e8f2" strokeWidth="4" />
                  <circle cx="20" cy="20" r="16" fill="none" stroke={r.color} strokeWidth="4" strokeLinecap="round" strokeDasharray={`${r.ring * 100.5} 100.5`} transform="rotate(-90 20 20)" />
                </svg>
                <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                  <span style={{ fontSize: 12.5, color: "#1b3d8f" }}>{r.who}</span>
                  <span style={{ fontSize: 16, marginTop: 2 }}>{r.what}</span>
                </div>
                <span style={{ display: "flex", padding: "8px 14px", borderRadius: 999, background: NAVY, color: "#fff", fontSize: 13 }}>{r.tag}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
