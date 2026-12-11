import { ImageResponse } from "next/og";
import { BRAND, OFFER } from "@/lib/brand";
import { gfont } from "@/lib/og";

export const alt = `${BRAND.name}: ${BRAND.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const NAVY = "#0b1b3a";
const GOLD = "#d9b764";

export default async function Image() {
  const headline = "Seven steps tostronger credit.";
  const [serif, serifItalic, sans] = await Promise.all([
    gfont("Fraunces:wght@400", headline),
    gfont("Fraunces:ital,wght@1,400", headline),
    gfont("Instrument+Sans:wght@500", `7EVEN STEPS CREDIT REPAIR Founding offer $${OFFER.price}/mo · Only ${OFFER.foundingSpots} spots ${BRAND.parent}`),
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
          width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden",
          background: `radial-gradient(circle at 88% 8%, rgba(43,89,195,0.55), transparent 46%), radial-gradient(circle at 6% 104%, rgba(201,162,76,0.28), transparent 42%), ${NAVY}`,
          color: "#f4f7fc", fontFamily: "Sans",
        }}
      >
        {/* silk strands */}
        <svg width="1200" height="630" viewBox="0 0 1200 630" style={{ position: "absolute", inset: 0 }}>
          {Array.from({ length: 14 }).map((_, i) => (
            <path key={i} d={`M -40 ${470 + i * 7} C 300 ${330 + i * 9}, 640 ${600 - i * 6}, 1240 ${300 + i * 8}`} fill="none" stroke={i % 5 === 0 ? GOLD : "#6fa3ea"} strokeOpacity={0.09 + (i % 5 === 0 ? 0.08 : 0)} strokeWidth={1.2} />
          ))}
        </svg>

        {/* left column */}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "72px 0 68px 80px", width: 720 }}>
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

          <div style={{ display: "flex", flexDirection: "column", fontFamily: "Fraunces", fontSize: 92, lineHeight: 1.0, letterSpacing: -2.5 }}>
            <span>Seven steps to</span>
            <span style={{ fontStyle: "italic", color: GOLD }}>stronger credit.</span>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 21 }}>
            <span style={{ display: "flex", padding: "10px 20px", borderRadius: 999, border: "1px solid rgba(217,183,100,0.45)", color: GOLD }}>
              Founding offer ${OFFER.price}/mo · Only {OFFER.foundingSpots} spots
            </span>
          </div>
        </div>

        {/* staircase */}
        <div style={{ position: "absolute", right: 84, bottom: 0, display: "flex", alignItems: "flex-end", gap: 14 }}>
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              style={{
                width: 40, height: 96 + i * 54, borderRadius: "14px 14px 0 0",
                background: i === 6 ? `linear-gradient(180deg, ${GOLD}, #b88a33)` : `linear-gradient(180deg, rgba(255,255,255,${0.16 + i * 0.07}), rgba(255,255,255,0.03))`,
                boxShadow: i === 6 ? "0 0 60px rgba(217,183,100,0.45)" : "none",
              }}
            />
          ))}
        </div>
      </div>
    ),
    { ...size, fonts: fonts.length ? fonts : undefined },
  );
}
