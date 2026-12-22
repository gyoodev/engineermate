import { describe, it, expect } from "vitest";
import { selectAWG } from "../src/engineering/cable";
import { solvers, solve } from "../src/engineering/tools";
import { readdirSync } from "node:fs";
import { available, pageTools, planForUrl, requiredPlan, toolId, unpublishedTools } from "../src/lib/tool-catalog";
import { changesFor, exportSettings, hasConflict, managedTools, planChanges, restoreChanges } from "../src/lib/calculator-settings";
import { hasMatePlus, type ToolPlan } from "../src/lib/tool-access";
import { listingUrl, publicStoreLinks, readStoreLinks } from "../src/lib/store-links";

describe("Footer store buttons", () => {
  const play = "https://play.google.com/store/apps/details?id=app.techmate.offline&hl=bg";
  const apple = "https://apps.apple.com/bg/app/techmate/id123456789";

  it("keeps old settings hidden and publishes each store independently", () => {
    expect(publicStoreLinks()).toEqual([]);
    const links = readStoreLinks({
      googlePlay: { url: play, visible: true },
      appStore: { url: apple, visible: false },
    });
    expect(publicStoreLinks(links).map(link => link.url)).toEqual([play]);
    links.appStore.visible = true;
    expect(publicStoreLinks(links).map(link => link.url)).toEqual([play, apple]);
    links.googlePlay.visible = false;
    expect(publicStoreLinks(links).map(link => link.url)).toEqual([apple]);
    expect(links.googlePlay.url).toBe(play);
  });

  it("only accepts HTTPS listings on the matching store", () => {
    expect(listingUrl("appStore", "https://apps.apple.com/app/id123")).toBeTruthy();
    for (const url of ["", apple, "javascript:alert(1)", play.replace("https:", "http:"),
      play.replace(".com/", ".com.example/"), play.replace("id=", "other=")]) {
      expect(publicStoreLinks({ googlePlay: { url, visible: true } })).toEqual([]);
    }
    expect(listingUrl("appStore", play)).toBeNull();
    expect(listingUrl("appStore", "https://apps.apple.com/")).toBeNull();
  });
});

describe("Calculator management", () => {
  it("preserves the prior gates and applies overrides to direct and shared links", () => {
    const plans = new Map<string, ToolPlan>();
    for (const id of ["ai-copilot", "predictive-maintenance", "part-recognizer", "cableSizing", "bearingLife", "maintenance-sop-builder"]) {
      expect(requiredPlan(id)).toBe("mate+");
    }
    for (const id of ["ohmsLaw", "beltAndPulley", "workbench-rtd"]) expect(requiredPlan(id)).toBe("free");
    plans.set("cableSizing", "free");
    plans.set("workbench-rtd", "mate+");
    plans.set("reliability-mtbf-mttr", "free");
    expect(planForUrl("/tools/cable-sizing", plans)).toBe("free");
    expect(planForUrl("/workbench#rtd?100,100", plans)).toBe("mate+");
    expect(planForUrl("/workbench#metric", plans)).toBe("free");
    expect(planForUrl("/tools/reliability-mtbf-mttr?tab=mission&focus=lambda", plans)).toBe("free");
    expect(available("/tools/cable-sizing", new Set(["cableSizing"]))).toBe(false);
    expect(requiredPlan("ohmsLaw", "invalid")).toBe("mate+");
  });
  it("uses active subscriptions and the existing staff and lifetime exceptions", () => {
    expect(hasMatePlus(null)).toBe(false);
    expect(hasMatePlus({roleId:"user"})).toBe(false);
    expect(hasMatePlus({roleId:"mate+",subscriptionEndDate:{seconds:10}},10000)).toBe(false);
    expect(hasMatePlus({isMatePlus:true,subscriptionEndDate:{seconds:10}},9999)).toBe(true);
    expect(hasMatePlus({roleId:"mate+",subscriptionEndDate:"invalid"})).toBe(false);
    for (const roleId of ["admin", "moderator", "mate+"]) expect(hasMatePlus({roleId})).toBe(true);
  });
  it("reviews plan changes independently from enabled state and detects concurrent edits", () => {
    const tools = managedTools.filter(tool => ["ohmsLaw", "cableSizing"].includes(tool.id));
    const changes = planChanges(tools, new Map(), "mate+");
    expect(changes).toEqual([{id:"ohmsLaw",requiredPlan:"mate+"}]);
    expect(hasConflict(changes[0], {enabled:false})).toBe(false);
    expect(hasConflict(changes[0], {requiredPlan:"mate+"})).toBe(true);
    expect(hasConflict({id:"ohmsLaw", enabled:false}, {requiredPlan:"mate+"})).toBe(false);
  });
  it("restores both fields and keeps current plans on legacy imports", () => {
    const plans = new Map<string, ToolPlan>([["ohmsLaw", "mate+"], ["bearingLife", "free"]]);
    const off = new Set(["ohmsLaw"]);
    const text = exportSettings(off, plans);
    expect(restoreChanges(text, off, plans)).toEqual([]);
    expect(restoreChanges(text, new Set())).toEqual([
      {id:"ohmsLaw", enabled:false, requiredPlan:"mate+"}, {id:"bearingLife", requiredPlan:"free"},
    ]);
    const data = JSON.parse(text);
    data.settings.ohmsLaw.requiredPlan = "staff";
    expect(() => restoreChanges(JSON.stringify(data), off)).toThrow();
    const legacy = {version:"engineermate.calculators.v1", settings:Object.fromEntries(managedTools.map(tool=>[tool.id,true]))};
    expect(restoreChanges(JSON.stringify(legacy), off, plans)).toEqual([{id:"ohmsLaw",enabled:true}]);
  });
  it("covers every tool page and workbench calculator with unique settings", () => {
    const pages = readdirSync("src/app/tools", { withFileTypes: true })
      .filter(entry => entry.isDirectory()).map(entry => "/tools/" + entry.name);
    expect(pageTools.map(tool => tool.href).sort()).toEqual([...pages, "/predictive-maintenance"].sort());
    expect(new Set(managedTools.map(tool => tool.id)).size).toBe(pages.length + 1 + solvers.length);
    for (const tool of managedTools) {
      expect(toolId(tool.href)).toBe(tool.id);
      expect(available(tool.href, null)).toBe(false);
      expect(available(tool.href, new Set())).toBe(true);
      expect(available(tool.href, new Set([tool.id]))).toBe(false);
    }
    for (const tool of unpublishedTools) expect(available(tool.href, new Set())).toBe(false);
  });
  it("preserves old IDs and covers fragments, queries and RAMS shortcuts", () => {
    const off = new Set(["ohmsLaw", "bearingLife", "reliability-mtbf-mttr", "workbench-rtd"]);
    for (const href of ["/tools/ohms-law/", "/tools/bearing-life#result",
      "/tools/reliability-mtbf-mttr?tab=mission&focus=lambda", "/workbench#rtd?100,100"]) {
      expect(available(href, off)).toBe(false);
    }
    expect(available("/workbench#metric", off)).toBe(true);
    expect(available("/admin/tools/calculators", null)).toBe(true);
  });
  it("only updates matching rows that change state", () => {
    const off = new Set(["ohmsLaw", "workbench-rtd"]);
    const selected = managedTools.filter(tool => ["ohmsLaw", "cableSizing"].includes(tool.id));
    expect(changesFor(selected, off, true)).toEqual([{ id: "ohmsLaw", enabled: true }]);
    expect(changesFor(selected, off, false)).toEqual([{ id: "cableSizing", enabled: false }]);
  });
  it("round trips a backup with a minimal change set and rejects invalid imports", () => {
    const off = new Set(["ohmsLaw", "unknown"]);
    const text = exportSettings(off);
    expect(text).not.toContain("unknown");
    expect(restoreChanges(text, off)).toEqual([]);
    expect(restoreChanges(text, new Set(["workbench-rtd"]))).toEqual([
      { id: "ohmsLaw", enabled: false }, { id: "workbench-rtd", enabled: true },
    ]);
    const data = JSON.parse(text);
    for (const settings of [null, {}, { ...data.settings, ohmsLaw: "false" }, { ...data.settings, unknown: false }]) {
      expect(() => restoreChanges(JSON.stringify({ ...data, settings }), off)).toThrow();
    }
    expect(() => restoreChanges("invalid", off)).toThrow();
  });
});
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
