export type Solver = {
  id: string;
  title: string;
  group: string;
  labels: string[];
  defaults: number[];
  formula: string;
  run: (...n: number[]) => Record<string, number>;
};
export const solvers: Solver[] = [];
let group = "Electrical";
function add(
  id: string,
  title: string,
  fields: Record<string, number>,
  formula: string,
  run: Solver["run"],
) {
  solvers.push({
    id,
    title,
    group,
    labels: Object.keys(fields),
    defaults: Object.values(fields),
    formula,
    run,
  });
}
function check(ok: boolean) {
  if (!ok) throw Error("Check the input range and units.");
}
export function solve(tool: Solver, values: number[]) {
  check(values.length === tool.labels.length && values.every(Number.isFinite));
  values.forEach((v, i) => {
    const field = tool.labels[i];
    if (!field.includes("±")) check(field.startsWith("≥0") ? v >= 0 : v > 0);
    if (field.endsWith("%")) check(v <= 100);
    if (field.includes("0/1")) check(v === 0 || v === 1);
  });
  const result = tool.run(...values);
  check(Object.values(result).every(Number.isFinite));
  return result;
}
const k = Math.sqrt(3);
const rated = { "Power kVA": 100, "Line V": 400 };
add(
  "metric",
  "Metric conductor · voltage drop",
  {
    "Line V": 400,
    "Load A": 20,
    "Length m": 50,
    "Max drop %": 3,
    "≥0 Al 1 / Cu 0 (0/1)": 0,
    "Conductor °C ±": 70,
    "≥0 Three phase 0/1": 1,
  },
  "ΔU = k·I·ρ₂₀·[1+α(T−20)]·L/S. Ideal resistive estimate, unity PF; standard nominal areas only. Check thermal and fault limits separately.",
  (u, i, l, p, al, t, three) => {
    check(t >= -50 && t <= 250 && p < 100);
    const loss =
      (three ? k : 2) *
      i *
      (al ? 0.028264 : 0.017241) *
      (1 + (al ? 0.00403 : 0.00393) * (t - 20)) *
      l;
    const min = (100 * loss) / (u * p);
    const area = [
      1.5, 2.5, 4, 6, 10, 16, 25, 35, 50, 70, 95, 120, 150, 185, 240, 300, 400,
      500, 630,
    ].find((a) => a >= min);
    if (!area) throw Error("No listed area meets this limit.");
    return {
      "Minimum theoretical mm²": min,
      "Next nominal mm²": area,
      "Drop V": loss / area,
      "Drop %": (loss / area / u) * 100,
    };
  },
);
add(
  "protection",
  "Breaker & ampacity check",
  {
    "Load A": 20,
    "Breaker A": 25,
    "Tabulated A for installation method": 36,
    "Temperature factor": 0.94,
    "Grouping factor": 0.85,
    "Trip current I₂ A": 36.25,
  },
  "IEC 60364 overload conditions only: Ib ≤ In ≤ Iz and I₂ ≤ 1.45 Iz. Supply verified table data for the cable and installation. Check breaking capacity, disconnection time and local code separately.",
  (ib, n, table, t, g, i2) => {
    check(g <= 1 && i2 >= n);
    const iz = table * t * g;
    return {
      "Derated A": iz,
      "Overload criteria met (1=yes)": +(ib <= n && n <= iz && i2 <= 1.45 * iz),
    };
  },
);
add(
  "fault",
  "Three-phase transformer fault",
  { ...rated, "Impedance %": 4 },
  "Ik = Sn/(√3 U uk). Infinite upstream supply; excludes cable, motors and voltage factor.",
  (s, u, z) => ({ "Terminal kA": ((s / k / u) * 100) / z }),
);
add(
  "transformer",
  "Transformer current",
  { ...rated, "Primary V": 11000 },
  "Balanced ideal transformer: I = S/(√3 U)",
  (s, u, v) => ({
    "Primary A": (1000 * s) / k / v,
    "Secondary A": (1000 * s) / k / u,
  }),
);
add(
  "delta",
  "Star / delta & starting current",
  { "Line V": 400, "Rated A": 15, "Locked rotor multiple": 6 },
  "Same windings at same line voltage. Star starting torque and current ≈ ⅓ of delta. Verify nameplate connection.",
  (u, i, m) => ({
    "Star winding V": u / k,
    "Delta start A": i * m,
    "Star start A": (i * m) / 3,
  }),
);
add(
  "vfd",
  "VFD speed",
  { "Frequency Hz": 50, Poles: 4, "≥0 Slip %": 3 },
  "n = 120f(1−s)/p. Estimate only; obey drive and motor speed limits.",
  (f, p, s) => {
    check(p % 2 === 0);
    return {
      "Synchronous rpm": (120 * f) / p,
      "Rotor rpm": ((120 * f) / p) * (1 - s / 100),
    };
  },
);
add(
  "energy",
  "Energy & cost",
  { "Input kW": 7.5, Hours: 160, "Rate €/kWh": 0.18 },
  "E = Pt, constant input power",
  (p, h, r) => ({ kWh: p * h, "€": p * h * r }),
);
add(
  "earth",
  "Single earth rod",
  { "Soil Ω·m": 100, "Length m": 3, "Diameter mm": 16 },
  "R ≈ ρ[ln(4L/d)−1]/(2πL). Slender isolated rod in uniform soil; field testing required.",
  (r, l, d) => {
    check(l * 1000 > d * 20);
    return {
      "Estimate Ω": (r * (Math.log((4000 * l) / d) - 1)) / (2 * Math.PI * l),
    };
  },
);
add(
  "ups",
  "UPS runtime",
  {
    "Bank V": 48,
    "Capacity Ah": 100,
    "Efficiency %": 90,
    "Usable %": 80,
    "Load W": 800,
  },
  "Ideal stored energy / load. Excludes discharge-rate and ageing effects.",
  (v, c, e, d, w) => ({ Minutes: (60 * v * c * e * d) / 10000 / w }),
);
add(
  "ct",
  "CT / VT ratio",
  { Primary: 500, Secondary: 5, "Measured secondary": 3 },
  "Use matching units. Primary = measured × ratio.",
  (p, s, m) => ({ Ratio: p / s, "Primary reading": (m * p) / s }),
);
add(
  "thd",
  "Harmonic distortion",
  {
    "Fundamental RMS": 230,
    "≥0 H2": 2,
    "≥0 H3": 4,
    "≥0 H4": 0,
    "≥0 H5": 6,
    "≥0 Other harmonics RSS": 0,
  },
  "THD = RMS of harmonics / fundamental. Excludes DC.",
  (f, ...h) => ({ "THD %": (Math.hypot(...h) / f) * 100 }),
);
group = "Mechanical";
add(
  "grease",
  "Bearing relubrication",
  { "Outside diameter mm": 100, "Width mm": 25 },
  "G ≈ 0.005 DB, side replenishment estimate. Follow OEM quantity and intervals.",
  (d, b) => ({ "Grease g": 0.005 * d * b }),
);
add(
  "gear",
  "Gearbox & sprockets",
  {
    "Input rpm": 1450,
    "Driver teeth": 20,
    "Driven teeth": 60,
    "Chain pitch mm": 12.7,
  },
  "i = Z₂/Z₁; mean chain speed = p Z₁ n/60",
  (n, a, b, p) => {
    check(Number.isInteger(a) && Number.isInteger(b));
    return {
      Ratio: b / a,
      "Output rpm": (n * a) / b,
      "Chain m/s": (n * a * p) / 60000,
    };
  },
);
add(
  "bolt",
  "Bolt torque estimate",
  { "Preload kN": 20, "Diameter mm": 12, "Nut factor": 0.2 },
  "T ≈ KFd. Use verified friction and manufacturer limits; excludes joint scatter.",
  (f, d, k) => ({ "Torque N·m": k * f * d }),
);
add(
  "cylinder",
  "Pneumatic / hydraulic cylinder",
  { "Pressure bar gauge": 6, "Bore mm": 50, "Rod mm": 20, "Efficiency %": 90 },
  "F = p A η. No opposing pressure.",
  (p, d, r, e) => {
    check(r < d);
    const c = (p * Math.PI * e) / 4000;
    return { "Extend N": c * d * d, "Retract N": c * (d * d - r * r) };
  },
);
add(
  "air",
  "Compressed air demand",
  {
    "Gauge bar": 6,
    "Bore mm": 50,
    "Rod mm": 20,
    "Stroke mm": 200,
    "Cycles/min": 10,
  },
  "Double acting, 1 bar ambient, isothermal. Ignores dead volumes and leakage.",
  (p, d, r, l, n) => {
    check(r < d);
    return {
      "Free L/min": ((p + 1) * Math.PI * (2 * d * d - r * r) * l * n) / 4e6,
    };
  },
);
add(
  "conveyor",
  "Conveyor capacity",
  { "Loaded area m²": 0.1, "Belt m/s": 1, "Density kg/m³": 800 },
  "Q = A v ρ",
  (a, v, d) => ({ "t/h": 3.6 * a * v * d }),
);
add(
  "pipe",
  "Pipe pressure loss",
  {
    "Darcy friction factor": 0.02,
    "Length m": 100,
    "Diameter mm": 50,
    "Density kg/m³": 1000,
    "Velocity m/s": 2,
    "≥0 Minor loss K": 0,
  },
  "Darcy–Weisbach: Δp = (fL/D + ΣK)ρv²/2. Steady incompressible flow.",
  (f, l, d, r, v, m) => ({
    kPa: (((f * l * 1000) / d + m) * r * v * v) / 2000,
  }),
);
add(
  "spring",
  "Spring force",
  { "Rate N/mm": 5, "Deflection mm": 10, "≥0 Preload N": 2 },
  "F = F₀ + kx. Linear region only.",
  (k, x, p) => ({ N: p + k * x }),
);
add(
  "fits",
  "Fits & tolerances",
  {
    "Nominal mm": 25,
    "Hole lower µm ±": 0,
    "Hole upper µm ±": 21,
    "Shaft lower µm ±": -13,
    "Shaft upper µm ±": 0,
  },
  "Enter verified ISO 286 deviations. Negative clearance indicates interference.",
  (d, a, b, c, e) => {
    check(a <= b && c <= e && d * 1000 + Math.min(a, c) > 0);
    return {
      "Min bore mm": d + a / 1000,
      "Max shaft mm": d + e / 1000,
      "Min clearance µm": a - e,
      "Max clearance µm": b - c,
    };
  },
);
group = "Automation";
add(
  "rtd",
  "PT100 / PT1000",
  { "Temperature °C ±": 100 },
  "IEC 60751 nominal Callendar–Van Dusen curve, −200 to 850°C. Excludes lead resistance.",
  (t) => {
    check(t >= -200 && t <= 850);
    const r =
      1 +
      3.9083e-3 * t -
      5.775e-7 * t * t +
      (t < 0 ? -4.183e-12 * (t - 100) * t ** 3 : 0);
    return { "PT100 Ω": 100 * r, "PT1000 Ω": 1000 * r };
  },
);
add(
  "loop",
  "4–20 mA loop",
  {
    "Supply V": 24,
    "Transmitter minimum V": 12,
    "≥0 Wire Ω": 20,
    "Receiver Ω": 250,
  },
  "Voltage budget at 20 mA. Negative headroom indicates insufficient supply.",
  (u, v, w, r) => ({
    "Maximum receiver Ω": (u - v) / 0.02 - w,
    "Headroom V": u - v - 0.02 * (w + r),
  }),
);
add(
  "encoder",
  "Encoder resolution",
  {
    "Pulses/rev": 1024,
    "Count multiplier": 4,
    "Travel mm/rev": 10,
    "Speed rpm": 600,
  },
  "Counts = PPR × multiplier",
  (p, m, d, n) => {
    check([1, 2, 4].includes(m) && Number.isInteger(p));
    return {
      "Degrees/count": 360 / p / m,
      "µm/count": (1000 * d) / p / m,
      "Counts/s": (p * m * n) / 60,
    };
  },
);
add(
  "s7",
  "S7 byte.bit address",
  { "≥0 Start byte": 0, "≥0 Start bit": 0, "≥0 Channel offset": 18 },
  "Sequential packed BOOLs. Check actual hardware mapping.",
  (a, b, c) => {
    check([a, b, c].every(Number.isSafeInteger) && b < 8);
    return { Byte: a + Math.floor((b + c) / 8), Bit: (b + c) % 8 };
  },
);
add(
  "pid",
  "PID tuning study",
  { "Ultimate gain": 4, "Period s": 10 },
  "Ziegler–Nichols ideal PID: Kp=0.6Ku, Ti=Tu/2, Td=Tu/8. Offline model study only; do not apply directly to equipment.",
  (g, t) => ({ Kp: 0.6 * g, "Ti s": t / 2, "Td s": t / 8 }),
);
add(
  "logic",
  "Boolean / ladder rung",
  { "≥0 Start 0/1": 1, "≥0 Seal contact 0/1": 0, "≥0 Stop request 0/1": 0 },
  "Q = (Start OR Seal) AND NOT Stop. Single scan logic exercise only.",
  (a, b, c) => ({ Coil: (a | b) & (1 - c), "XOR inputs": a ^ b }),
);
add(
  "word",
  "PLC WORD conversion",
  { "Integer ±": -1 },
  "16-bit two’s complement. High byte first.",
  (n) => {
    check(Number.isInteger(n) && n >= -32768 && n <= 65535);
    return {
      WORD: n & 65535,
      INT: (n << 16) >> 16,
      "High byte": (n >> 8) & 255,
      "Low byte": n & 255,
    };
  },
);
add(
  "network",
  "IPv4 subnet capacity",
  { "Prefix length": 24, Devices: 60, "Reserved addresses": 2 },
  "Conventional /1–/30 subnet. Excludes network and broadcast.",
  (p, d, r) => {
    check([p, d, r].every(Number.isInteger) && p <= 30);
    return { Usable: 2 ** (32 - p) - 2, Spare: 2 ** (32 - p) - 2 - d - r };
  },
);
group = "Production";
add(
  "oee",
  "OEE & production capacity",
  {
    "Planned min": 480,
    "Running min": 420,
    "Ideal seconds/unit": 12,
    "Total units": 2000,
    "≥0 Good units": 1950,
    Demand: 2100,
  },
  "OEE = availability × performance × quality. Takt = planned time / demand.",
  (p, r, c, n, g, d) => {
    check(
      r <= p && g <= n && c * n <= r * 60 && [n, g, d].every(Number.isInteger),
    );
    return {
      "Availability %": (100 * r) / p,
      "Performance %": (100 * c * n) / r / 60,
      "Quality %": (100 * g) / n,
      "OEE %": (100 * c * g) / p / 60,
      "Takt s": (60 * p) / d,
      "Ideal units": Math.floor((p * 60) / c),
    };
  },
);
add(
  "downtime",
  "Downtime cost",
  { Hours: 3, "Lost margin €/h": 800, "≥0 Labour €": 200, "≥0 Parts €": 150 },
  "Lost margin + direct repair costs",
  (h, m, l, p) => ({ "Total €": h * m + l + p }),
);
add(
  "fmea",
  "FMEA risk priority",
  { Severity: 8, Occurrence: 3, Detection: 5 },
  "RPN = S × O × D (1–10). Review severity independently.",
  (...scores) => {
    check(scores.every((n) => n <= 10 && Number.isInteger(n)));
    return { RPN: scores.reduce((a, b) => a * b, 1) };
  },
);
add(
  "weibull",
  "Weibull reliability",
  { "Time h": 1000, "Scale η h": 5000, "Shape β": 2 },
  "R(t) = exp[−(t/η)^β]. Assumes validated two-parameter model.",
  (t, e, b) => ({
    "Survival %": 100 * Math.exp(-((t / e) ** b)),
    "B10 h": e * (-Math.log(0.9)) ** (1 / b),
  }),
);
