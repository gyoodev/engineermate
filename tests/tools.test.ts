import { describe, it, expect } from "vitest";
import { selectAWG } from "../src/engineering/cable";
import { solvers, solve } from "../src/engineering/tools";
const input = {
  voltage: 240,
  current: 20,
  distance: 100,
  voltageDropPercentage: 3,
  phase: "single" as const,
};
describe("Voltage drop", () => {
  it("orders numeric AWG labels by increasing area", () => {
    expect(selectAWG(input)).toMatchObject({
      awg: "10",
      actualVoltageDrop: 4.96,
    });
    expect(selectAWG({ ...input, distance: 5 })?.awg).toBe("14");
    expect(selectAWG({ ...input, distance: 1200 })?.awg).toBe("1/0");
  });
  it("rejects invalid and unsupported runs", () => {
    for (const distance of [-1, 0, Infinity, 1e6])
      expect(selectAWG({ ...input, distance })).toBeNull();
  });
});
for (const s of solvers)
  it(s.title, () => {
    expect(Object.values(solve(s, s.defaults)).every(Number.isFinite)).toBe(
      true,
    );
    expect(() =>
      solve(
        s,
        s.defaults.map(() => NaN),
      ),
    ).toThrow();
  });
it("checks physical references", () => {
  const calc = (id: string, v: number[]) =>
    solve(
      solvers.find((t) => t.id === id)!,
      v,
    );
  expect(calc("rtd", [0])["PT100 Ω"]).toBe(100);
  expect(calc("rtd", [100])["PT100 Ω"]).toBeCloseTo(138.5055);
  expect(calc("cylinder", [6, 50, 20, 90])["Extend N"]).toBeCloseTo(1060.29);
  expect(calc("oee", [480, 420, 12, 2000, 1950, 2100])["OEE %"]).toBeCloseTo(
    81.25,
  );
  expect(() => calc("oee", [10, 20, 1, 1, 1, 1])).toThrow();
});
