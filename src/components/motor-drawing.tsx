import { useEffect, useState, type ReactNode } from 'react';
import { useLanguage, useUiText } from '@/hooks/use-translation';

// Axial projection. The repeated ribs and fasteners share the same end-face ellipse.
const polar = (i: number, n: number, r: number) => [
  r * 0.71 * Math.cos((2 * Math.PI * i) / n),
  r * Math.sin((2 * Math.PI * i) / n),
];
const series = (n: number) => Array.from({ length: n }, (_, i) => i);

// Back-to-front paint order. Pin coordinates use the motor's local axis;
// label coordinates stay fixed on the drawing as the assembly moves.
const pins = {
  frame: [235, 93, 616, 343],
  terminal: [137, -123, 364, 33],
  stator: [-16, -104, 100, 83],
  windings: [-34, -71, 17, 152],
  rotor: [-21, 33, 302, 383],
  bearing: [-83, 24, 152, 415],
  shaft: [-136, 8, 15, 377],
} as const;
type Part = keyof typeof pins;
const parts = Object.keys(pins) as Part[];
const angle = (-17 * Math.PI) / 180;
const duration = 4850;

function Assembly({ layers }: { layers: Record<Part, ReactNode> }) {
  const ui = useUiText();
  const { lang } = useLanguage();
  const [time, setTime] = useState(0);
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    let frame: number;
    const start = performance.now();
    function tick(now: number) {
      const elapsed = motion.matches ? duration : Math.max(0, now - start);
      setTime(elapsed);
      if (elapsed < duration) frame = requestAnimationFrame(tick);
    }
    const change = () => {
      cancelAnimationFrame(frame);
      tick(performance.now());
    };
    change();
    motion.addEventListener('change', change);
    return () => {
      cancelAnimationFrame(frame);
      motion.removeEventListener('change', change);
    };
  }, []);

  // Close one gap at a time. Already joined parts travel together.
  function gap(step: number, distance: number) {
    const t = Math.min(1, Math.max(0, (time - 650 - step * 700) / 700));
    return distance * (1 - t * t * (3 - 2 * t));
  }
  const stator = gap(4, 180);
  const windings = stator + gap(3, 160);
  const rotor = windings + gap(2, 110);
  const bearing = rotor + gap(1, 60);
  const shaft = bearing + gap(0, 54);
  const offsets: Record<Part, number> = { frame: 0, terminal: 0, stator, windings, rotor, bearing, shaft };
  const lift = gap(5, 58);
  const scale = 675 / (675 + shaft);
  const cx = 207 + 460 * (1 - scale);
  const cy = 245 - 140 * (1 - scale);
  const labels = {
    frame: ui('FRAME'),
    stator: ui('STATOR'),
    windings: ui('WINDINGS'),
    rotor: ui('ROTOR'),
    bearing: ui('BEARING'),
    shaft: ui('SHAFT'),
    terminal: ui('TERMINAL BOX'),
  };
  return (
    <>
      <g
        transform={`translate(${cx} ${cy}) rotate(-17) scale(${scale})`}
        stroke="#9eb5c9"
        strokeWidth="1.25"
        strokeLinejoin="round"
      >
        {parts.map((part) => (
          <g
            key={part}
            data-part={part}
            transform={`translate(${-offsets[part]} ${part === 'terminal' ? -lift : 0})`}
          >
            {layers[part]}
          </g>
        ))}
      </g>
      <g className="motor-labels" direction={lang === 'ar' ? 'rtl' : 'ltr'}>
        {parts.map((part) => {
          const [px, py, x, y] = pins[part];
          const u = px - offsets[part];
          const v = py - (part === 'terminal' ? lift : 0);
          const tx = cx + scale * (u * Math.cos(angle) - v * Math.sin(angle));
          const ty = cy + scale * (u * Math.sin(angle) + v * Math.cos(angle));
          const right = part === 'frame' || part === 'rotor';
          const elbow = x + (right ? -72 : part === 'terminal' ? 4 : 72);
          return (
            <g key={part}>
              <path d={`M${x} ${y}H${elbow}L${tx} ${ty}`} stroke="#f79853" strokeWidth="1.15" />
              <circle cx={tx} cy={ty} r="3.3" fill="#ff9138" stroke="#38271d" />
              <text x={x} y={y - 7} textAnchor={right !== (lang === 'ar') ? 'end' : 'start'}>
                {labels[part]}
              </text>
            </g>
          );
        })}
      </g>
    </>
  );
}

export default function MotorDrawing() {
  const ui = useUiText();
  return (
    <svg className="motor" viewBox="0 0 640 430" fill="none" role="img" aria-labelledby="motor-title">
      <title id="motor-title">
        {[
          ui('INDUCTION MOTOR'),
          ui('FRAME'),
          ui('STATOR'),
          ui('WINDINGS'),
          ui('ROTOR'),
          ui('BEARING'),
          ui('SHAFT'),
          ui('TERMINAL BOX'),
        ].join(', ')}
      </title>
      <defs>
        <linearGradient id="steel" x2="0" y2="1">
          <stop stopColor="#526379" />
          <stop offset=".22" stopColor="#223447" />
          <stop offset=".54" stopColor="#18232f" />
          <stop offset="1" stopColor="#0d131e" />
        </linearGradient>
        <linearGradient id="shaft" x2="0" y2="1">
          <stop stopColor="#829cb2" />
          <stop offset=".27" stopColor="#d1e5ef" />
          <stop offset=".35" stopColor="#698097" />
          <stop offset=".7" stopColor="#233647" />
          <stop offset="1" stopColor="#587189" />
        </linearGradient>
        <linearGradient id="copper" x2="0" y2="1">
          <stop stopColor="#ffba72" />
          <stop offset=".24" stopColor="#f07e35" />
          <stop offset=".61" stopColor="#a64716" />
          <stop offset="1" stopColor="#482314" />
        </linearGradient>
        <pattern id="hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <path d="M0 0V5" stroke="#c1d9e8" strokeOpacity=".35" />
        </pattern>
        <g id="bolt">
          <ellipse rx="6" ry="8" fill="#121d28" />
          <path d="M-4-3 0-6 4-3V3L0 6-4 3Z" fill="url(#steel)" />
        </g>
      </defs>
      <g stroke="#66839b" strokeOpacity=".52" strokeWidth=".8">
        <path d="M82 378H553M107 369v18m421-18v18M171 59V355M534 38V331" strokeDasharray="5 6" />
        <circle cx="340" cy="210" r="189" strokeDasharray="2 7" />
        <path d="M91 46h24m-12-12v24M573 333h24m-12-12v24" />
      </g>
      <g
        transform="translate(207 245) rotate(-17)"
        stroke="#9eb5c9"
        strokeWidth="1.25"
        strokeLinejoin="round"
      >
        <path d="M-180 0H415" strokeDasharray="18 5 3 5" stroke="#f5914c" strokeOpacity=".8" />
        <path d="M-93-126H342M-93 126H342M-100-137V137M335-137V137" strokeWidth=".8" opacity=".58" />
        <g fill="#91acc1" stroke="none">
          <path d="M-100-126l10-3v6ZM335-126l-10-3v6Z" />
        </g>
        <ellipse rx="91" ry="128" stroke="#678397" strokeDasharray="5 4" />
      </g>
      <Assembly
        layers={{
          frame: (
            <>
              <path fill="url(#steel)" d="M211-98H277a69.5 98 0 0 1 0 196H211Z" />
              {series(5).map((i) => (
                <path
                  key={i}
                  d={`M${241 + i * 7}-97 a69 97 0 0 1 0 194`}
                  stroke="#8098ac"
                  strokeWidth="1.6"
                />
              ))}
              <path fill="url(#steel)" d="M0-108H225a77 108 0 0 1 0 216H0Z" />
              <path fill="url(#steel)" d="M32 72H247l35 44v12H42l-13-13Z" />
              <path d="M30 115H282M42 128v-13l18-26m30 26L70 79m152 36-16-37m51 37-30-42" strokeWidth="2" />
              {series(21).map((i) => {
                const a = 1.6 - i * 0.16,
                  x = Math.cos(a) * 76,
                  y = Math.sin(a) * 106;
                return (
                  <path
                    key={i}
                    transform={`translate(${x} ${y})`}
                    d="M-18 0H222l-5 5H-18Z"
                    stroke="#8ba1b7"
                    fill="#111d29"
                    strokeWidth="1"
                  />
                );
              })}
              <ellipse rx="76" ry="108" fill="url(#steel)" />
              <ellipse rx="68" ry="97" fill="#0b141f" />
              <path d="M0-96a68 96 0 0 1 0 192Q88 0 0-96Z" fill="url(#hatch)" />
              <g transform="translate(143 -18)">
                <rect width="83" height="45" rx="3" fill="#17212c" />
                <path d="M7 6H76V39H7ZM7 18H76M7 25H76M7 32H76M34 18V39M58 18V39" strokeWidth=".85" />
                <path d="M11 12H42" stroke="#ff9138" strokeWidth="3" />
              </g>
            </>
          ),
          terminal: (
            <g fill="url(#steel)">
              <path d="M88-80v-54l80-1 24 20v40l-78 12Z" />
              <path d="M88-134l26 22 78-3-24-20ZM114-112v49" />
              <path d="M83-132v-8l86-2 29 24v8l-85 4Z" />
              <path d="M83-140l30 25 85-3M113-115v9" />
              <path d="M129-92l14-6v8l-14 6Z" fill="#ff9138" stroke="#ff9138" />
            </g>
          ),
          stator: (
            <>
              <path d="M0-114h26a81 114 0 0 1 0 228H0a81 114 0 0 0 0-228Z" fill="url(#steel)" />
              <path
                fillRule="evenodd"
                fill="#263544"
                strokeWidth="2"
                d="M0-114a81 114 0 1 1 0 228a81 114 0 1 1 0-228Z M0-95a67 95 0 1 1 0 190a67 95 0 1 1 0-190Z"
              />
              <path
                fillRule="evenodd"
                fill="url(#hatch)"
                d="M0-109a77 109 0 1 1 0 218a77 109 0 1 1 0-218Z M0-95a67 95 0 1 1 0 190a67 95 0 1 1 0-190Z"
              />
              {series(8).map((i) => {
                const [x, y] = polar(i + 0.5, 8, 102);
                return <use key={i} href="#bolt" x={x} y={y} />;
              })}
            </>
          ),
          windings: (
            <g stroke="#ff9b50" fill="url(#copper)" strokeWidth="1.4">
              {series(36).map((i) => (
                <path
                  key={i}
                  transform={`scale(.71 1) rotate(${10 * i})`}
                  d="M-5-91Q0-97 5-91L3-59Q0-54-3-59Z"
                />
              ))}
              <ellipse rx="42" ry="59" fill="none" />
            </g>
          ),
          rotor: (
            <>
              <path d="M-63-51H0A36 51 0 0 1 0 51H-63Z" fill="url(#steel)" />
              {series(13).map((i) => (
                <path key={i} d={`M${-62 + i * 4.8}-51a36 51 0 0 1 0 102`} strokeWidth=".9" />
              ))}
              <ellipse cx="-63" rx="36" ry="51" fill="#24394c" />
              <ellipse cx="-63" rx="31" ry="44" fill="url(#hatch)" />
              <ellipse cx="-63" rx="13" ry="18" fill="#0c1721" />
            </>
          ),
          bearing: (
            <>
              <path d="M-78-32h16a23 32 0 0 1 0 64H-78Z" fill="url(#copper)" stroke="#ffa656" />
              <ellipse cx="-78" rx="23" ry="32" fill="#18232f" stroke="#ffad6e" />
              {series(12).map((i) => {
                const [x, y] = polar(i, 12, 25);
                return (
                  <ellipse key={i} cx={x - 78} cy={y} rx="3" ry="4" fill="url(#shaft)" strokeWidth=".6" />
                );
              })}
              <ellipse cx="-78" rx="14" ry="19" fill="#0b141f" strokeWidth="2" />
            </>
          ),
          shaft: (
            <>
              <path d="M-148-18h71a13 18 0 0 1 0 36H-148Z" fill="url(#shaft)" />
              <path d="M-143-12h46l5-5h-46Z" fill="#162435" />
              <ellipse cx="-148" rx="13" ry="18" fill="#34495d" />
              <ellipse cx="-148" rx="5" ry="7" fill="#111922" />
            </>
          ),
        }}
      />
    </svg>
  );
}
