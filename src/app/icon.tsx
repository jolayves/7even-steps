import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 4, padding: "0 0 14px", borderRadius: 16, background: "linear-gradient(160deg, #1b3d8f, #0b1b3a)" }}>
        {[14, 22, 30, 38].map((h, i) => (
          <div key={i} style={{ width: 7, height: h, borderRadius: 2, background: i === 3 ? "#d9b764" : `rgba(255,255,255,${0.5 + i * 0.15})` }} />
        ))}
      </div>
    ),
    size,
  );
}
