interface FloatingMote {
  left: string;
  top: string;
  size: number;
  shape: 'dot' | 'diamond';
  duration: string;
  delay: string;
  opacity: number;
}

// Sparse, margin-leaning geometric motes so portraits remain completely uncluttered.
const FLOATING_MOTES: readonly FloatingMote[] = [
  { left: '5%', top: '18%', size: 4, shape: 'dot', duration: '15s', delay: '0s', opacity: 0.45 },
  { left: '11%', top: '62%', size: 5, shape: 'diamond', duration: '19s', delay: '-4s', opacity: 0.32 },
  { left: '18%', top: '86%', size: 3, shape: 'dot', duration: '17s', delay: '-9s', opacity: 0.4 },
  { left: '26%', top: '11%', size: 5, shape: 'diamond', duration: '22s', delay: '-6s', opacity: 0.28 },
  { left: '37%', top: '91%', size: 4, shape: 'dot', duration: '18s', delay: '-2s', opacity: 0.35 },
  { left: '52%', top: '6%', size: 3, shape: 'dot', duration: '16s', delay: '-7s', opacity: 0.38 },
  { left: '66%', top: '93%', size: 5, shape: 'diamond', duration: '21s', delay: '-11s', opacity: 0.3 },
  { left: '78%', top: '10%', size: 4, shape: 'dot', duration: '20s', delay: '-3s', opacity: 0.36 },
  { left: '89%', top: '26%', size: 6, shape: 'diamond', duration: '24s', delay: '-12s', opacity: 0.28 },
  { left: '94%', top: '54%', size: 4, shape: 'dot', duration: '16s', delay: '-5s', opacity: 0.42 },
  { left: '92%', top: '80%', size: 5, shape: 'diamond', duration: '23s', delay: '-8s', opacity: 0.3 },
  { left: '7%', top: '42%', size: 3, shape: 'dot', duration: '18s', delay: '-13s', opacity: 0.34 },
  { left: '44%', top: '12%', size: 3, shape: 'dot', duration: '21s', delay: '-14s', opacity: 0.28 },
  { left: '84%', top: '88%', size: 3, shape: 'dot', duration: '17s', delay: '-1s', opacity: 0.38 },
];

/**
 * Living Deep Royal Purple backdrop for the Character Selection screen.
 * Pure CSS/SVG GPU-composited motion (ambient drifting light pools, gentle
 * grid breathing, sweeping violet sheen, counter-rotating TESSERACTINUUM
 * wireframe geometry, and sparse floating motes). Fully pauses under
 * prefers-reduced-motion.
 */
export function CharacterBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-deep"
    >
      {/* Base deep royal purple vertical depth gradient */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(180deg, #160d2d 0%, #110924 52%, #160d2d 100%)',
        }}
      />

      {/* Slowly drifting ambient purple & electric violet light pools */}
      <div
        className="char-ambient-orb-a absolute -top-[18%] -left-[10%] h-[68vmax] w-[68vmax] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(114, 58, 224, 0.24) 0%, rgba(84, 37, 184, 0.1) 38%, rgba(22, 13, 45, 0) 68%)',
        }}
      />
      <div
        className="char-ambient-orb-b absolute -right-[14%] -bottom-[22%] h-[72vmax] w-[72vmax] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(145, 77, 255, 0.22) 0%, rgba(84, 37, 184, 0.09) 40%, rgba(22, 13, 45, 0) 70%)',
        }}
      />

      {/* Occasional soft sweeping violet light band across the virtual stage */}
      <div className="char-light-sweep absolute inset-y-0 -left-1/3 w-2/3" />

      {/* Base fine dimensional grid */}
      <div
        className="absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(185, 154, 255, 0.055) 1px, transparent 1px), linear-gradient(to bottom, rgba(185, 154, 255, 0.055) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          maskImage:
            'radial-gradient(ellipse 92% 86% at 54% 48%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 62%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(ellipse 92% 86% at 54% 48%, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.45) 62%, transparent 100%)',
        }}
      />

      {/* Illuminated animated grid pulse moving gently behind the layout */}
      <div
        className="char-grid-pulse absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(185, 154, 255, 0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(185, 154, 255, 0.14) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
          maskImage:
            'radial-gradient(circle 340px at 66% 42%, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.28) 52%, transparent 100%)',
          WebkitMaskImage:
            'radial-gradient(circle 340px at 66% 42%, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.28) 52%, transparent 100%)',
        }}
      />

      {/* Slowly counter-rotating TESSERACTINUUM wireframe (top-right margin) */}
      <div className="absolute -top-20 -right-16 h-[300px] w-[300px] lg:h-[380px] lg:w-[380px]">
        <svg viewBox="0 0 280 280" fill="none" className="h-full w-full opacity-[0.2]">
          <g className="char-geo-outer" stroke="#B99AFF" strokeWidth="1" strokeOpacity="0.7">
            <polygon points="140,34 234,88 234,194 140,248 46,194 46,88" />
            <line x1="140" y1="34" x2="140" y2="140" strokeOpacity="0.45" />
            <line x1="234" y1="88" x2="140" y2="140" strokeOpacity="0.45" />
            <line x1="46" y1="88" x2="140" y2="140" strokeOpacity="0.45" />
            <line x1="140" y1="140" x2="140" y2="248" strokeOpacity="0.3" />
          </g>
          <g className="char-geo-inner" stroke="#914DFF" strokeWidth="1.15" strokeOpacity="0.9">
            <polygon points="140,84 190,113 190,170 140,198 90,170 90,113" />
            <line x1="140" y1="84" x2="140" y2="140" strokeOpacity="0.55" />
            <line x1="190" y1="113" x2="140" y2="140" strokeOpacity="0.55" />
            <line x1="90" y1="113" x2="140" y2="140" strokeOpacity="0.55" />
          </g>
          <g stroke="#CFB6FF" strokeWidth="0.75" strokeOpacity="0.42" strokeDasharray="3 5">
            <line x1="140" y1="34" x2="140" y2="84" />
            <line x1="234" y1="88" x2="190" y2="113" />
            <line x1="234" y1="194" x2="190" y2="170" />
            <line x1="140" y1="248" x2="140" y2="198" />
            <line x1="46" y1="194" x2="90" y2="170" />
            <line x1="46" y1="88" x2="90" y2="113" />
          </g>
        </svg>
      </div>

      {/* Slowly drifting nested wireframe (bottom-left margin) */}
      <div className="absolute -bottom-24 -left-20 hidden h-[300px] w-[300px] sm:block">
        <svg viewBox="0 0 240 240" fill="none" className="h-full w-full opacity-[0.16]">
          <g className="char-geo-inner" stroke="#B99AFF" strokeWidth="0.95">
            <rect x="44" y="44" width="152" height="152" transform="rotate(18 120 120)" />
          </g>
          <g className="char-geo-outer" stroke="#914DFF" strokeWidth="1.05">
            <rect x="78" y="78" width="84" height="84" transform="rotate(18 120 120)" />
          </g>
          <g stroke="#CFB6FF" strokeWidth="0.7" strokeOpacity="0.45">
            <line x1="56" y1="90" x2="88" y2="100" />
            <line x1="184" y1="150" x2="152" y2="140" />
            <line x1="150" y1="56" x2="140" y2="88" />
            <line x1="90" y1="184" x2="100" y2="152" />
          </g>
        </svg>
      </div>

      {/* Sparse floating geometric motes along the stage perimeter */}
      {FLOATING_MOTES.map((mote, idx) => (
        <span
          key={idx}
          className={`char-mote absolute ${
            mote.shape === 'diamond' ? 'rotate-45 rounded-[1px]' : 'rounded-full'
          }`}
          style={{
            left: mote.left,
            top: mote.top,
            width: `${mote.size}px`,
            height: `${mote.size}px`,
            opacity: mote.opacity,
            backgroundColor: mote.shape === 'diamond' ? '#B99AFF' : '#CBB2FF',
            boxShadow: '0 0 8px rgba(145, 77, 255, 0.55)',
            animationDuration: mote.duration,
            animationDelay: mote.delay,
          }}
        />
      ))}

      {/* Soft top edge light bar */}
      <div
        className="absolute inset-x-0 top-0 h-px"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, rgba(185, 154, 255, 0.28) 28%, rgba(145, 77, 255, 0.45) 50%, rgba(185, 154, 255, 0.28) 72%, transparent 100%)',
        }}
      />
    </div>
  );
}
