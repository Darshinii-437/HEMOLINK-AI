import { useEffect, useRef } from "react";
import { useAccessibility } from "../../context/AccessibilityContext";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  depth: number;
}

const PALETTE = [
  "66, 214, 176", // Mint
  "13, 139, 120", // Teal
  "30, 222, 136", // Bright Mint CTA
  "112, 144, 255", // Subtle cool blue node
  "184, 50, 69", // Rare crimson pulse node
];

/**
 * Lightweight, zero-gravity ambient molecular backdrop.
 * Particles drift weightlessly, connect softly with translucent filaments,
 * and subtly react to pointer movement (disabled under prefers-reduced-motion).
 */
export function GravityAmbientBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const { highContrast, lowDataMode } = useAccessibility();

  useEffect(() => {
    if (highContrast || lowDataMode) return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const calcParticleCount = (w: number, h: number) =>
      Math.min(48, Math.max(18, Math.floor((w * h) / 34000)));

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resizeCanvas = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resizeCanvas();

    const makeParticle = (idx: number): Particle => {
      const isCrimson = idx % 13 === 0;
      const color = isCrimson ? PALETTE[4] : PALETTE[idx % 4];
      const depth = 0.45 + Math.random() * 0.85;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.36 * depth,
        vy: -(0.12 + Math.random() * 0.28) * depth, // gentle upward zero-gravity drift
        radius: isCrimson ? 2.8 + Math.random() * 2.2 : 1.5 + Math.random() * 2.6 * depth,
        color,
        alpha: isCrimson ? 0.55 : 0.26 + Math.random() * 0.32,
        depth,
      };
    };

    const particles: Particle[] = Array.from({ length: calcParticleCount(width, height) }, (_, idx) =>
      makeParticle(idx)
    );

    const pointer = { x: -9999, y: -9999, active: false };

    const handleResize = () => {
      const prevW = width || 1;
      const prevH = height || 1;
      resizeCanvas();
      // Keep existing nodes proportionally framed when shrinking or expanding window
      const scaleX = width / prevW;
      const scaleY = height / prevH;
      for (const p of particles) {
        p.x *= scaleX;
        p.y *= scaleY;
      }
      const desired = calcParticleCount(width, height);
      while (particles.length > desired) particles.pop();
      while (particles.length < desired) particles.push(makeParticle(particles.length));
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener("resize", handleResize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);

    let rafId = 0;

    const drawFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Soft volumetric emerald nebula drifting quietly in background
      const t = performance.now() * 0.00025;
      const glowX = width * (0.72 + Math.sin(t) * 0.06);
      const glowY = height * (0.34 + Math.cos(t * 0.8) * 0.08);
      const grad = ctx.createRadialGradient(glowX, glowY, 20, glowX, glowY, Math.max(width, height) * 0.45);
      grad.addColorStop(0, "rgba(13, 139, 120, 0.22)");
      grad.addColorStop(0.5, "rgba(7, 59, 50, 0.12)");
      grad.addColorStop(1, "rgba(5, 12, 10, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Update & draw molecular nodes
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;

          // Zero-gravity soft cursor deflection
          if (pointer.active) {
            const dx = p.x - pointer.x;
            const dy = p.y - pointer.y;
            const distSq = dx * dx + dy * dy;
            if (distSq < 180 * 180 && distSq > 1) {
              const dist = Math.sqrt(distSq);
              const force = ((180 - dist) / 180) * 0.55 * p.depth;
              p.x += (dx / dist) * force;
              p.y += (dy / dist) * force;
            }
          }

          // Wrap seamlessly around viewport edges
          if (p.y < -16) p.y = height + 16;
          if (p.y > height + 16) p.y = -16;
          if (p.x < -16) p.x = width + 16;
          if (p.x > width + 16) p.x = -16;
        }

        // Draw delicate connecting filaments
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 145) {
            const lineAlpha = (1 - dist / 145) * 0.16;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(66, 214, 176, ${lineAlpha.toFixed(3)})`;
            ctx.lineWidth = 0.85;
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }

        // Outer soft halo
        ctx.beginPath();
        ctx.fillStyle = `rgba(${p.color}, ${(p.alpha * 0.25).toFixed(3)})`;
        ctx.arc(p.x, p.y, p.radius * 3.1, 0, Math.PI * 2);
        ctx.fill();

        // Core node
        ctx.beginPath();
        ctx.fillStyle = `rgba(${p.color}, ${p.alpha.toFixed(3)})`;
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      if (!prefersReduced) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
    };
  }, [highContrast, lowDataMode]);

  if (highContrast || lowDataMode) {
    return null;
  }

  return (
    <div className="ambient-backdrop" aria-hidden="true">
      <div className="ambient-photo-layer" />
      <canvas ref={canvasRef} className="ambient-canvas" />
    </div>
  );
}
