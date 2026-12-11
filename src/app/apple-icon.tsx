import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "flex-end", justifyContent: "center", gap: 11, padding: "0 0 40px", borderRadius: 0, background: "linear-gradient(160deg, #1b3d8f, #0b1b3a)" }}>
        {[40, 62, 84, 106].map((h, i) => (
          <div key={i} style={{ width: 20, height: h, borderRadius: 5, background: i === 3 ? "#d9b764" : `rgba(255,255,255,${0.5 + i * 0.15})` }} />
        ))}
      </div>
    ),
    size,
  );
}
