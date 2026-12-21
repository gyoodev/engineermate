import { useUiText } from '@/hooks/use-translation';

// Axial projection. The repeated ribs and fasteners share the same end-face ellipse.
const polar = (i: number, n: number, r: number) => [
  r * 0.71 * Math.cos((2 * Math.PI * i) / n),
  r * Math.sin((2 * Math.PI * i) / n),
];
const series = (n: number) => Array.from({ length: n }, (_, i) => i);

export default function MotorDrawing() {
  const ui = useUiText();
  return (
    <svg className="motor" viewBox="0 0 640 430" fill="none" aria-hidden="true">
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
        <pattern
          id="hatch"
          width="5"
          height="5"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(32)"
        >
          <path d="M0 0V5" stroke="#c1d9e8" strokeOpacity=".35" />
        </pattern>
        <g id="bolt">
          <ellipse rx="6" ry="8" fill="#121d28" />
          <path d="M-4-3 0-6 4-3V3L0 6-4 3Z" fill="url(#steel)" />
        </g>
      </defs>
      <g stroke="#66839b" strokeOpacity=".52" strokeWidth=".8">
        <path
          d="M82 378H553M107 369v18m421-18v18M171 59V355M534 38V331"
          strokeDasharray="5 6"
        />
        <circle cx="340" cy="210" r="189" strokeDasharray="2 7" />
        <path d="M91 46h24m-12-12v24M573 333h24m-12-12v24" />
      </g>
      <g
        transform="translate(207 245) rotate(-17)"
        stroke="#9eb5c9"
        strokeWidth="1.25"
        strokeLinejoin="round"
      >
        <path
          d="M-180 0H415"
          strokeDasharray="18 5 3 5"
          stroke="#f5914c"
          strokeOpacity=".8"
        />
        <path
          d="M-93-126H342M-93 126H342M-100-137V137M335-137V137"
          strokeWidth=".8"
          opacity=".58"
        />
        <g fill="#91acc1" stroke="none">
          <path d="M-100-126l10-3v6ZM335-126l-10-3v6Z" />
        </g>
        <ellipse rx="91" ry="128" stroke="#678397" strokeDasharray="5 4" />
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
        <path
          d="M30 115H282M42 128v-13l18-26m30 26L70 79m152 36-16-37m51 37-30-42"
          strokeWidth="2"
        />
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
        <g fill="url(#steel)">
          <path d="M88-80v-54l80-1 24 20v40l-78 12Z" />
          <path d="M88-134l26 22 78-3-24-20ZM114-112v49" />
          <path d="M83-132v-8l86-2 29 24v8l-85 4Z" />
          <path d="M83-140l30 25 85-3M113-115v9" />
          <path d="M129-92l14-6v8l-14 6Z" fill="#ff9138" stroke="#ff9138" />
        </g>
        <g transform="translate(143 -18)">
          <rect width="83" height="45" rx="3" fill="#17212c" />
          <path
            d="M7 6H76V39H7ZM7 18H76M7 25H76M7 32H76M34 18V39M58 18V39"
            strokeWidth=".85"
          />
          <path d="M11 12H42" stroke="#ff9138" strokeWidth="3" />
        </g>
        <path d="M0-114h26a81 114 0 0 1 0 228H0Z" fill="url(#steel)" />
        <ellipse rx="81" ry="114" fill="#263544" strokeWidth="2" />
        <ellipse rx="77" ry="109" fill="url(#hatch)" />
        <ellipse rx="67" ry="95" fill="#0c1721" strokeWidth="2" />
        {series(8).map((i) => {
          const [x, y] = polar(i + 0.5, 8, 102);
          return <use key={i} href="#bolt" x={x} y={y} />;
        })}
        <g stroke="#ff9b50" fill="url(#copper)" strokeWidth="1.4">
          {series(36).map((i) => (
            <path
              key={i}
              transform={`scale(.71 1) rotate(${10 * i})`}
              d="M-5-91Q0-97 5-91L3-59Q0-54-3-59Z"
            />
          ))}
          <ellipse rx="42" ry="59" fill="#172130" />
        </g>
        <g className="rotor">
          <path d="M-63-51H0A36 51 0 0 1 0 51H-63Z" fill="url(#steel)" />
          {series(13).map((i) => (
            <path
              key={i}
              d={`M${-62 + i * 4.8}-51a36 51 0 0 1 0 102`}
              strokeWidth=".9"
            />
          ))}
          <ellipse cx="-63" rx="36" ry="51" fill="#24394c" />
          <ellipse cx="-63" rx="31" ry="44" fill="url(#hatch)" />
          <path
            d="M-78-32h16a23 32 0 0 1 0 64H-78Z"
            fill="url(#copper)"
            stroke="#ffa656"
          />
          <ellipse cx="-78" rx="23" ry="32" fill="#562a15" stroke="#ffad6e" />
          <path d="M-148-18h71a13 18 0 0 1 0 36H-148Z" fill="url(#shaft)" />
          <path d="M-143-12h46l5-5h-46Z" fill="#162435" />
          <ellipse cx="-148" rx="13" ry="18" fill="#34495d" />
          <ellipse cx="-148" rx="5" ry="7" fill="#111922" />
        </g>
      </g>
      <g stroke="#f79853" strokeWidth="1.15">
        <path d="M171 184 90 106H26M436 272l60 60h105" />
        <circle cx="171" cy="184" r="3" fill="#ff9138" />
        <circle cx="436" cy="272" r="3" fill="#ff9138" />
      </g>
      <g fontSize="11" fill="#fcb17d" fontFamily="monospace" letterSpacing="1" direction="ltr">
        <text x="26" y="96">
          {ui("STATOR")}
        </text>
        <text x="527" y="322">
          {ui("FRAME")}
        </text>
      </g>
    </svg>
  );
}
