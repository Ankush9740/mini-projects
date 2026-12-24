import { useEffect, useRef } from 'react';

const CELL_SIZE = 32;
const ILLUMINATION_RADIUS = 136;
const RADIAL_GLOW_RADIUS = 220;
const BASE_GRID_STROKE = 'rgba(185, 154, 255, 0.06)';
const ACTIVE_FILL_BASE = [145, 77, 255] as const; // #914DFF Electric Violet
const ACTIVE_FILL_ALT = [84, 37, 184] as const; // #5425B8 Primary Purple
const ACTIVE_STROKE = [185, 154, 255] as const; // #B99AFF Lavender

/**
 * Lightweight, pointer-events-none canvas overlay rendering a subtle cursor-reactive
 * square grid exclusively for the Join page background.
 * Disabled automatically on coarse-pointer (touch) devices and prefers-reduced-motion.
 */
export function CursorReactiveGrid() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const coarseQuery = window.matchMedia('(pointer: coarse)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let enabled = !coarseQuery.matches && !motionQuery.matches;
    let width = 0;
    let height = 0;
    let cols = 0;
    let rows = 0;
    let cells = new Float32Array(0);

    let pointerX = -9999;
    let pointerY = -9999;
    let pointerActive = false;
    let glowOpacity = 0;

    let rafId: number | null = null;
    let lastTime = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      cols = Math.ceil(width / CELL_SIZE) + 1;
      rows = Math.ceil(height / CELL_SIZE) + 1;
      cells = new Float32Array(cols * rows);
      drawStaticGrid();
    };

    const drawStaticGrid = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.strokeStyle = BASE_GRID_STROKE;
      ctx.lineWidth = 1;
      ctx.beginPath();

      for (let x = 0; x <= width; x += CELL_SIZE) {
        const crispX = x + 0.5;
        ctx.moveTo(crispX, 0);
        ctx.lineTo(crispX, height);
      }
      for (let y = 0; y <= height; y += CELL_SIZE) {
        const crispY = y + 0.5;
        ctx.moveTo(0, crispY);
        ctx.lineTo(width, crispY);
      }
      ctx.stroke();
    };

    const wakeLoop = () => {
      if (!enabled || rafId !== null) return;
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Exponential decay gives a smooth, restrained fade back to idle.
      const decay = Math.pow(0.08, dt);
      let anyActive = false;

      drawStaticGrid();

      // Subtle radial cursor-following highlight in muted violet.
      const targetGlow = pointerActive ? 1 : 0;
      glowOpacity += (targetGlow - glowOpacity) * Math.min(1, dt * 8);
      if (glowOpacity > 0.005) {
        anyActive = true;
        const grad = ctx.createRadialGradient(
          pointerX,
          pointerY,
          0,
          pointerX,
          pointerY,
          RADIAL_GLOW_RADIUS,
        );
        grad.addColorStop(0, `rgba(${ACTIVE_FILL_BASE[0]}, ${ACTIVE_FILL_BASE[1]}, ${ACTIVE_FILL_BASE[2]}, ${(0.095 * glowOpacity).toFixed(4)})`);
        grad.addColorStop(0.45, `rgba(${ACTIVE_FILL_ALT[0]}, ${ACTIVE_FILL_ALT[1]}, ${ACTIVE_FILL_ALT[2]}, ${(0.055 * glowOpacity).toFixed(4)})`);
        grad.addColorStop(1, 'rgba(22, 13, 45, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      } else {
        glowOpacity = 0;
      }

      // Update and render softly illuminated cells.
      for (let r = 0; r < rows; r += 1) {
        const y = r * CELL_SIZE;
        const rowOffset = r * cols;
        for (let c = 0; c < cols; c += 1) {
          const idx = rowOffset + c;
          const level = cells[idx] ?? 0;
          if (level <= 0.004) {
            if (level !== 0) cells[idx] = 0;
            continue;
          }

          anyActive = true;
          const x = c * CELL_SIZE;
          const nextLevel = level * decay;
          cells[idx] = nextLevel < 0.004 ? 0 : nextLevel;

          // Alternate subtly between Primary Purple and Electric Violet by cell parity.
          const rgb = (r + c) % 2 === 0 ? ACTIVE_FILL_BASE : ACTIVE_FILL_ALT;
          const fillAlpha = level * ((r + c) % 2 === 0 ? 0.14 : 0.18);
          const strokeAlpha = level * 0.22;

          ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${fillAlpha.toFixed(4)})`;
          ctx.fillRect(x + 1, y + 1, CELL_SIZE - 1, CELL_SIZE - 1);

          ctx.strokeStyle = `rgba(${ACTIVE_STROKE[0]}, ${ACTIVE_STROKE[1]}, ${ACTIVE_STROKE[2]}, ${strokeAlpha.toFixed(4)})`;
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 0.5, y + 0.5, CELL_SIZE, CELL_SIZE);
        }
      }

      if (anyActive) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = null;
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (!enabled || event.pointerType === 'touch') return;
      pointerX = event.clientX;
      pointerY = event.clientY;
      pointerActive = true;

      const minCol = Math.max(0, Math.floor((pointerX - ILLUMINATION_RADIUS) / CELL_SIZE));
      const maxCol = Math.min(cols - 1, Math.floor((pointerX + ILLUMINATION_RADIUS) / CELL_SIZE));
      const minRow = Math.max(0, Math.floor((pointerY - ILLUMINATION_RADIUS) / CELL_SIZE));
      const maxRow = Math.min(rows - 1, Math.floor((pointerY + ILLUMINATION_RADIUS) / CELL_SIZE));

      for (let r = minRow; r <= maxRow; r += 1) {
        const cy = r * CELL_SIZE + CELL_SIZE / 2;
        const dy = cy - pointerY;
        const rowOffset = r * cols;
        for (let c = minCol; c <= maxCol; c += 1) {
          const cx = c * CELL_SIZE + CELL_SIZE / 2;
          const dx = cx - pointerX;
          const dist = Math.hypot(dx, dy);
          if (dist < ILLUMINATION_RADIUS) {
            const strength = Math.pow(1 - dist / ILLUMINATION_RADIUS, 1.8);
            const idx = rowOffset + c;
            if (strength > (cells[idx] ?? 0)) {
              cells[idx] = strength;
            }
          }
        }
      }

      wakeLoop();
    };

    const handlePointerLeave = () => {
      pointerActive = false;
      wakeLoop();
    };

    const handleCapabilityChange = () => {
      enabled = !coarseQuery.matches && !motionQuery.matches;
      if (!enabled) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        pointerActive = false;
        glowOpacity = 0;
        cells.fill(0);
        drawStaticGrid();
      }
    };

    resize();

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('resize', resize, { passive: true });
    coarseQuery.addEventListener('change', handleCapabilityChange);
    motionQuery.addEventListener('change', handleCapabilityChange);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('resize', resize);
      coarseQuery.removeEventListener('change', handleCapabilityChange);
      motionQuery.removeEventListener('change', handleCapabilityChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
}
