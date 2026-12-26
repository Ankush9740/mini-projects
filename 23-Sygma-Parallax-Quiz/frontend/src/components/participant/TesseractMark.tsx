import { useEffect, useRef } from 'react';

type Vec3 = readonly [number, number, number];
type Edge = readonly [number, number, 'outer' | 'inner' | 'link'];

// Build exact 3D vertices of an outer cube (scale 1.0) and concentric inner cube (scale 0.48).
const OUTER_VERTICES: Vec3[] = [];
const INNER_VERTICES: Vec3[] = [];
const INNER_SCALE = 0.48;

for (let i = 0; i < 8; i += 1) {
  const x = i & 1 ? 1 : -1;
  const y = i & 2 ? 1 : -1;
  const z = i & 4 ? 1 : -1;
  OUTER_VERTICES.push([x, y, z]);
  INNER_VERTICES.push([x * INNER_SCALE, y * INNER_SCALE, z * INNER_SCALE]);
}

const VERTICES: Vec3[] = [...OUTER_VERTICES, ...INNER_VERTICES];

// All 12 cube edges (vertices differing by exactly one axis bit).
const CUBE_EDGES: Array<readonly [number, number]> = [];
for (let a = 0; a < 8; a += 1) {
  for (let b = a + 1; b < 8; b += 1) {
    const diff = a ^ b;
    if (diff === 1 || diff === 2 || diff === 4) {
      CUBE_EDGES.push([a, b]);
    }
  }
}

// 12 outer edges + 12 inner edges + 8 outer-to-inner vertex connectors = 32 tesseract edges.
const EDGES: Edge[] = [
  ...CUBE_EDGES.map(([a, b]) => [a, b, 'outer'] as const),
  ...CUBE_EDGES.map(([a, b]) => [a + 8, b + 8, 'inner'] as const),
  ...Array.from({ length: 8 }, (_, i) => [i, i + 8, 'link'] as const),
];

const VIEWBOX_SIZE = 96;
const CENTER = VIEWBOX_SIZE / 2;
const PROJECTION_SCALE = 21.0;
const CAMERA_DISTANCE = 5.0;

// Balanced isometric-style angle shown immediately and statically under prefers-reduced-motion.
const INITIAL_ANGLE_X = 0.5;
const INITIAL_ANGLE_Y = 0.68;

function projectVertex([x, y, z]: Vec3, ax: number, ay: number): readonly [number, number, number] {
  // Rotate around Y axis
  const cosY = Math.cos(ay);
  const sinY = Math.sin(ay);
  const rx = x * cosY + z * sinY;
  const rz1 = -x * sinY + z * cosY;

  // Rotate around X axis
  const cosX = Math.cos(ax);
  const sinX = Math.sin(ax);
  const ry = y * cosX - rz1 * sinX;
  const rz = y * sinX + rz1 * cosX;

  const perspective = CAMERA_DISTANCE / (CAMERA_DISTANCE - rz);
  return [
    CENTER + rx * PROJECTION_SCALE * perspective,
    CENTER + ry * PROJECTION_SCALE * perspective,
    rz,
  ];
}

const EDGE_STYLE: Record<Edge[2], { stroke: string; strokeWidth: number; opacity: number }> = {
  outer: { stroke: '#A970FF', strokeWidth: 1.9, opacity: 1 },
  link: { stroke: '#914DFF', strokeWidth: 1.25, opacity: 0.78 },
  inner: { stroke: '#E4D7FF', strokeWidth: 1.65, opacity: 0.96 },
};

interface TesseractMarkProps {
  /** Optional size classes; defaults to the full Join-page prominence. */
  className?: string;
}

/**
 * Prominent, frameless 3D wireframe tesseract (hypercube) with smooth dual-axis rotation.
 * Uses direct SVG ref updates (zero React re-renders) and respects prefers-reduced-motion.
 */
export function TesseractMark({
  className = 'h-[68px] w-[68px] sm:h-[82px] sm:w-[82px] lg:h-[94px] lg:w-[94px]',
}: TesseractMarkProps = {}) {
  const lineRefs = useRef<Array<SVGLineElement | null>>([]);
  const nodeRefs = useRef<Array<SVGCircleElement | null>>([]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let rafId: number | null = null;
    let angleX = INITIAL_ANGLE_X;
    let angleY = INITIAL_ANGLE_Y;
    let lastTime = performance.now();

    const applyProjection = (ax: number, ay: number) => {
      const projected = VERTICES.map((vertex) => projectVertex(vertex, ax, ay));

      for (let i = 0; i < EDGES.length; i += 1) {
        const line = lineRefs.current[i];
        const edge = EDGES[i];
        if (!line || !edge) continue;
        const p1 = projected[edge[0]];
        const p2 = projected[edge[1]];
        if (!p1 || !p2) continue;
        line.setAttribute('x1', p1[0].toFixed(2));
        line.setAttribute('y1', p1[1].toFixed(2));
        line.setAttribute('x2', p2[0].toFixed(2));
        line.setAttribute('y2', p2[1].toFixed(2));
      }

      for (let i = 0; i < VERTICES.length; i += 1) {
        const node = nodeRefs.current[i];
        const p = projected[i];
        if (!node || !p) continue;
        node.setAttribute('cx', p[0].toFixed(2));
        node.setAttribute('cy', p[1].toFixed(2));
      }
    };

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      // Smooth, clearly perceptible dual-axis rotation without feeling rushed.
      angleY += dt * 0.56;
      angleX += dt * 0.27;
      applyProjection(angleX, angleY);
      rafId = window.requestAnimationFrame(tick);
    };

    const syncMotion = () => {
      if (motionQuery.matches) {
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
          rafId = null;
        }
        applyProjection(INITIAL_ANGLE_X, INITIAL_ANGLE_Y);
      } else if (rafId === null) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    applyProjection(INITIAL_ANGLE_X, INITIAL_ANGLE_Y);
    syncMotion();

    motionQuery.addEventListener('change', syncMotion);
    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      motionQuery.removeEventListener('change', syncMotion);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className={`relative flex shrink-0 items-center justify-center ${className}`}
    >
      {/* Controlled ambient purple halo behind the wireframe */}
      <span
        className="pointer-events-none absolute inset-0 rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(145, 77, 255, 0.24) 0%, rgba(84, 37, 184, 0.12) 45%, rgba(22, 13, 45, 0) 74%)',
        }}
      />

      <svg
        viewBox={`0 0 ${VIEWBOX_SIZE} ${VIEWBOX_SIZE}`}
        fill="none"
        className="relative block h-full w-full overflow-visible"
        style={{
          filter:
            'drop-shadow(0 0 7px rgba(145, 77, 255, 0.52)) drop-shadow(0 0 18px rgba(84, 37, 184, 0.32))',
        }}
      >
        {/* Draw links first, then outer cube, then inner luminous cube for crisp layering */}
        {EDGES.map((edge, idx) => {
          if (edge[2] !== 'link') return null;
          const style = EDGE_STYLE.link;
          return (
            <line
              key={idx}
              ref={(el) => {
                lineRefs.current[idx] = el;
              }}
              stroke={style.stroke}
              strokeWidth={style.strokeWidth}
              strokeOpacity={style.opacity}
              strokeLinecap="round"
            />
          );
        })}

        {EDGES.map((edge, idx) => {
          if (edge[2] !== 'outer') return null;
          const style = EDGE_STYLE.outer;
          return (
            <line
              key={idx}
              ref={(el) => {
                lineRefs.current[idx] = el;
              }}
              stroke={style.stroke}
              strokeWidth={style.strokeWidth}
              strokeOpacity={style.opacity}
              strokeLinecap="round"
            />
          );
        })}

        {EDGES.map((edge, idx) => {
          if (edge[2] !== 'inner') return null;
          const style = EDGE_STYLE.inner;
          return (
            <line
              key={idx}
              ref={(el) => {
                lineRefs.current[idx] = el;
              }}
              stroke={style.stroke}
              strokeWidth={style.strokeWidth}
              strokeOpacity={style.opacity}
              strokeLinecap="round"
            />
          );
        })}

        {VERTICES.map((_, idx) => {
          const isInner = idx >= 8;
          return (
            <circle
              key={idx}
              ref={(el) => {
                nodeRefs.current[idx] = el;
              }}
              r={isInner ? 1.5 : 1.9}
              fill={isInner ? '#F5F0FF' : '#C9B0FF'}
            />
          );
        })}
      </svg>
    </div>
  );
}
