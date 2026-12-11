"use client";

import { useEffect, useRef } from "react";

/**
 * Silk — the 7even Steps ambient background.
 *
 * Three ribbons, each woven from dozens of hairline strokes that ripple
 * slowly across the page like fabric in a breeze. Navy → royal blue → gold,
 * over a soft drifting aurora of light. A few motes of light travel along the
 * ribbons. The whole field leans gently toward the pointer.
 *
 * Canvas, DPR-aware, paused when the tab is hidden, and drawn as a single
 * still frame for prefers-reduced-motion.
 */

type Ribbon = {
  y: number; // vertical center, 0–1 of height
  amp: number; // amplitude, px at 1000px height
  freq: number; // spatial frequency
  speed: number;
  lines: number;
  spread: number; // vertical spread of the strands
  twist: number; // phase offset between strands → the "silk" fold
  tilt: number; // rises left → right
  colors: [string, string, string];
  alpha: number;
};

const RIBBONS: Ribbon[] = [
  { y: 0.80, amp: 120, freq: 0.75, speed: 0.08, lines: 56, spread: 200, twist: 0.016, tilt: 0.55, colors: ["#1b3d8f", "#2b59c3", "#8db4f2"], alpha: 0.30 },
  { y: 0.92, amp: 150, freq: 0.55, speed: 0.06, lines: 44, spread: 260, twist: 0.012, tilt: 0.45, colors: ["#2b59c3", "#a9c6f5", "#c9a24c"], alpha: 0.18 },
  { y: 0.30, amp: 70, freq: 1.0, speed: 0.1, lines: 30, spread: 110, twist: 0.02, tilt: 0.18, colors: ["#c9a24c", "#e3c98a", "#6fa3ea"], alpha: 0.14 },
];

export function MotionBackground({ calm = false }: { calm?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0;
    let h = 0;
    let raf = 0;
    let running = true;
    const start = performance.now();
    const pointer = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    // Composite wave: two sines + a slow swell so it never visibly loops.
    const wave = (x: number, t: number, r: Ribbon, k: number) => {
      const p = x * r.freq * Math.PI * 2;
      return (
        Math.sin(p + t * r.speed * 6 + k * r.twist * 8) * 0.6 +
        Math.sin(p * 0.53 - t * r.speed * 4 + k * r.twist * 5) * 0.3 +
        Math.sin(p * 2.1 + t * r.speed * 9) * 0.04
      );
    };

    const ribbons = calm ? RIBBONS.slice(0, 2).map((r) => ({ ...r, lines: Math.round(r.lines * 0.6) })) : RIBBONS;
    const draw = (now: number) => {
      const t = (now - start) / 1000;
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;
      ctx.clearRect(0, 0, w, h);
      const scale = h / 1000;
      const step = w < 700 ? 22 : 16;
      const lean = (pointer.y - 0.5) * 40;

      for (const r of ribbons) {
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, r.colors[0]);
        grad.addColorStop(0.55, r.colors[1]);
        grad.addColorStop(1, r.colors[2]);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.1;

        for (let k = 0; k < r.lines; k++) {
          const f = k / (r.lines - 1); // 0..1 across the ribbon
          // Strands fade toward the ribbon's edges → soft, fabric-like body.
          const edge = Math.sin(f * Math.PI);
          ctx.globalAlpha = r.alpha * (0.25 + edge * 0.75) * (calm ? 0.7 : 1);
          ctx.beginPath();
          for (let x = -step; x <= w + step; x += step) {
            const nx = x / w;
            const breathe = 1 + Math.sin(t * 0.3 + nx * 3) * 0.25;
            const y =
              h * r.y -
              (nx - 0.5) * h * r.tilt +
              (f - 0.5) * r.spread * scale * breathe +
              wave(nx + (pointer.x - 0.5) * 0.05, t, r, k) * r.amp * scale +
              lean * (f - 0.5);
            if (x === -step) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        }

        // Motes of light gliding along the ribbon's center strand.
        if (!calm) {
          ctx.globalAlpha = 1;
          for (let m = 0; m < 3; m++) {
            const nx = ((t * 0.025 * (1 + m * 0.35) + m * 0.37 + r.y) % 1.1) - 0.05;
            const x = nx * w;
            const y = h * r.y - (nx - 0.5) * h * r.tilt + wave(nx, t, r, r.lines / 2) * r.amp * scale;
            const g = ctx.createRadialGradient(x, y, 0, x, y, 18);
            g.addColorStop(0, "rgba(255,255,255,0.95)");
            g.addColorStop(0.25, m % 2 ? "rgba(201,162,76,0.55)" : "rgba(111,163,234,0.55)");
            g.addColorStop(1, "rgba(255,255,255,0)");
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(x, y, 18, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      if (!running) return;
      draw(now);
      raf = requestAnimationFrame(loop);
    };

    const onMove = (e: PointerEvent) => {
      pointer.tx = e.clientX / w;
      pointer.ty = e.clientY / h;
    };
    const onVis = () => {
      running = !document.hidden;
      if (running && !reduce) raf = requestAnimationFrame(loop);
      else cancelAnimationFrame(raf);
    };

    resize();
    window.addEventListener("resize", resize);
    if (reduce) {
      draw(start + 4000);
    } else {
      window.addEventListener("pointermove", onMove);
      document.addEventListener("visibilitychange", onVis);
      raf = requestAnimationFrame(loop);
    }
    return () => {
      running = false;
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [calm]);

  return (
    <div className="motion-bg" aria-hidden>
      <div className="silk-aurora" />
      <div className="silk-aurora silk-aurora-2" />
      <canvas ref={ref} className="absolute inset-0" />
      <div className="silk-vignette" />
    </div>
  );
}
