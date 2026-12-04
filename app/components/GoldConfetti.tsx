import { useEffect, useRef } from "react";

interface ConfettiPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  angle: number;
  spin: number;
  tilt: number;
  tiltSpeed: number;
  color: string;
  alpha: number;
}

const COLORS = ["#ffd700", "#f5c84c", "#fff3b0", "#e2a72e", "#d4d8e1", "#ffffff"];

/**
 * Full-viewport canvas gold & silver foil confetti celebration.
 * Cleans up its animation frame on unmount and respects reduced-motion preferences.
 */
export function GoldConfetti() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let frame = 0;
    let last = performance.now();

    const resize = () => {
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const pieces: ConfettiPiece[] = [];
    const spawnBurst = (originX: number, originY: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const spread = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.15;
        const speed = 260 + Math.random() * 520;
        pieces.push({
          x: originX,
          y: originY,
          vx: Math.cos(spread) * speed,
          vy: Math.sin(spread) * speed - 120,
          w: 6 + Math.random() * 7,
          h: 3 + Math.random() * 5,
          angle: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 10,
          tilt: Math.random() * Math.PI * 2,
          tiltSpeed: 4 + Math.random() * 6,
          color: COLORS[Math.floor(Math.random() * COLORS.length)],
          alpha: 1,
        });
      }
    };

    const w = window.innerWidth;
    const h = window.innerHeight;
    spawnBurst(w * 0.25, h * 0.55, 70);
    spawnBurst(w * 0.5, h * 0.45, 95);
    spawnBurst(w * 0.75, h * 0.55, 70);

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      let alive = 0;
      for (const p of pieces) {
        if (p.alpha <= 0.01) continue;
        p.vy += 420 * dt;
        p.vx *= 1 - 0.55 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;
        p.tilt += p.tiltSpeed * dt;
        if (p.y > window.innerHeight * 0.78) {
          p.alpha = Math.max(0, p.alpha - dt * 1.1);
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle);
        ctx.scale(1, Math.cos(p.tilt));
        ctx.globalAlpha = p.alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
        alive++;
      }

      if (alive > 0) {
        frame = requestAnimationFrame(tick);
      }
    };

    window.addEventListener("resize", resize);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return <canvas ref={canvasRef} className="announce-confetti" aria-hidden="true" />;
}
