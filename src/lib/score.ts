/** Pure score helpers — safe on server and client. */
export const scoreBand = (n: number) =>
  n >= 740 ? { label: "Excellent", color: "var(--color-sage)" }
  : n >= 670 ? { label: "Good", color: "#3fb0a0" }
  : n >= 580 ? { label: "Fair", color: "var(--color-mustard)" }
  : { label: "Needs work", color: "var(--color-terracotta)" };

