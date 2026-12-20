// Copper, approximate resistance at 75 °C in Ω/1000 ft. Order by increasing area.
const sizes = [
  ["14", 3.14],
  ["12", 1.98],
  ["10", 1.24],
  ["8", 0.778],
  ["6", 0.491],
  ["4", 0.308],
  ["2", 0.194],
  ["1/0", 0.122],
  ["2/0", 0.0967],
  ["3/0", 0.0766],
  ["4/0", 0.0608],
] as const;

export function selectAWG(input: {
  voltage: number;
  current: number;
  distance: number;
  voltageDropPercentage: number;
  phase: "single" | "three";
}) {
  const { voltage, current, distance, voltageDropPercentage, phase } = input;
  if (
    ![voltage, current, distance, voltageDropPercentage].every(
      (n) => Number.isFinite(n) && n > 0,
    ) ||
    voltageDropPercentage >= 100
  )
    return null;
  for (const [awg, r] of sizes) {
    const actualVoltageDrop =
      ((phase === "three" ? Math.sqrt(3) : 2) * current * r * distance) / 1000;
    if (actualVoltageDrop <= (voltage * voltageDropPercentage) / 100)
      return { awg, actualVoltageDrop, voltage };
  }
  return null;
}
