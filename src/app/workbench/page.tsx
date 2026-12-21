"use client";
import { useLanguage, useUiText } from '@/hooks/use-translation';
import { useState, useEffect, useMemo } from "react";
import { solvers as allSolvers, solve, Solver } from "@/engineering/tools";
import { ToolStatus, useToolAvailability } from "@/components/tool-availability";
import { PremiumFeatureGuard } from "@/components/premium-feature-guard";
import { useUserRole } from "@/hooks/useUserRole";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Star,
  Calculator,
  Maximize2,
  Search,
  ChevronDown,
  Copy,
  Link2,
  Printer,
  BookmarkPlus,
  History,
} from "lucide-react";

type Snapshot = { id: string; name: string; values: number[]; time: string };
function describe(tool: Solver, values: number[], ui: (text: string) => string) {
  return Object.entries(solve(tool, values))
    .map(([key, v]) => `${ui(key)}: ${Number(v.toPrecision(7))}`)
    .join(" · ");
}
function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem("em:" + key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export default function Workbench() {
  const { enabled } = useToolAvailability();
  const solvers = useMemo(() => allSolvers.filter(s => enabled(`/workbench#${s.id}`)), [enabled]);
  return solvers.length ? <ActiveWorkbench solvers={solvers} /> : <ToolStatus />;
}

function ActiveWorkbench({ solvers }: { solvers: Solver[] }) {
  const ui = useUiText();
  const { lang } = useLanguage();
  const { planFor } = useToolAvailability();
  const { isPremium, isLoading } = useUserRole();
  const locked = (solver: Solver) => !isPremium && planFor(`/workbench#${solver.id}`) === 'mate+';
  const firstFree = solvers.find(s => !locked(s));
  const first = firstFree ?? solvers[0];
  const [tool, choose] = useState(first),
    [inputs, edit] = useState(tool.defaults.map(String));
  const [query, filter] = useState(""),
    [group, select] = useState("All"),
    [message, say] = useState("");
  const [stars, star] = useState<string[]>([]),
    [history, save] = useState<Snapshot[]>([]),
    [large, resize] = useState(false);
  const [name, label] = useState("");
  const [expanded, expand] = useState(false);
  function persist(key: string, data: unknown) {
    try {
      localStorage.setItem("em:" + key, JSON.stringify(data));
    } catch {
      say(ui("Device storage unavailable"));
    }
  }
  useEffect(() => {
    star(read("stars", []));
    save(read("history", []));
    resize(read("large", false));
    function load() {
      const [id, params] = location.hash.slice(1).split("?");
      const item = allSolvers.find((s) => s.id === id) || first;
      const values = params?.split(",").map(Number);
      choose(item);
      edit(
        item.id === id && values?.length === item.labels.length && values.every(Number.isFinite)
          ? values.map(String)
          : item.defaults.map(String),
      );
      say("");
      label("");
    }
    load();
    window.addEventListener("hashchange", load);
    return () => window.removeEventListener("hashchange", load);
  }, [first]);
  if (!solvers.includes(tool) || locked(tool)) return (
    <div className="p-6 text-center">
      {!solvers.includes(tool) ? <ToolStatus /> : <PremiumFeatureGuard title={ui(tool.title)}>{null}</PremiumFeatureGuard>}
      {firstFree && !isLoading && <a className="underline" href={`#${firstFree.id}`}>{ui("Open workbench")}</a>}
    </div>
  );
  const values = inputs.map((s) => (s === "" ? NaN : Number(s)));
  let result = "",
    error = "";
  try {
    result = describe(tool, values, ui);
  } catch (e) {
    error = ui((e as Error).message);
  }
  const pinned = stars.includes(tool.id);
  const listed = solvers.filter(
    (s) =>
      (group === "All" ||
        group === s.group ||
        (group === "Favorites" && stars.includes(s.id))) &&
      `${s.title} ${ui(s.title)} ${s.labels.join(" ")} ${s.labels.map(ui).join(" ")}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      say(ui("Copied"));
    } catch {
      say(ui("Clipboard unavailable"));
    }
  }
  return (
    <div
      className={
        "max-w-7xl mx-auto p-4 md:p-8 space-y-5 " +
        (large ? "[&_button]:min-h-14 [&_input]:min-h-14 text-lg" : "text-sm")
      }
    >
      <div className="flex justify-between gap-3 items-center">
        <div>
          <p className="uppercase tracking-widest text-primary text-xs">
            EngineerMate / {solvers.length} {ui("tools")}
          </p>
          <h1 className="page-title text-2xl md:text-4xl font-headline font-bold mt-1 tracking-tight">
            {ui("Engineering workbench")}
          </h1>
        </div>
        <Button
          variant={large ? "default" : "outline"}
          title={ui("Large controls")}
          aria-label={ui("Large controls")}
          aria-pressed={large}
          className="print:hidden"
          onClick={() => {
            resize(!large);
            persist("large", !large);
          }}
        >
          <Maximize2 />
          <span className="hidden sm:inline">{ui("Large controls")}</span>
        </Button>
      </div>
      <div className="grid gap-5 md:grid-cols-[17rem_1fr] items-start">
        <Button
          className="md:hidden print:hidden w-full justify-between"
          variant="outline"
          aria-expanded={expanded}
          onClick={() => expand(!expanded)}
        >
          <Search />
          {ui("Browse all tools")}
          <ChevronDown />
        </Button>
        <Card
          className={`p-3 space-y-3 md:block print:hidden ${expanded ? "" : "hidden"}`}
        >
          <Input
            placeholder={ui("Search tools or units")}
            value={query}
            onChange={(e) => filter(e.target.value)}
          />
          <select
            aria-label={ui("Category")}
            className="bg-background p-2 w-full border rounded"
            value={group}
            onChange={(e) => select(e.target.value)}
          >
            {[
              "All",
              "Favorites",
              ...Array.from(new Set(solvers.map((s) => s.group))),
            ].map((g) => (
              <option key={g} value={g}>{ui(g)}</option>
            ))}
          </select>
          <div className="max-h-40 md:max-h-[60vh] overflow-auto">
            {listed.map((s) => (
              <button
                key={s.id}
                className={
                  "w-full text-left rounded-md p-3 hover:bg-muted " +
                  (s === tool ? "bg-primary/15 text-primary" : "")
                }
                onClick={() => {
                  location.hash = s.id;
                  expand(false);
                }}
              >
                {stars.includes(s.id) ? "★ " : ""}
                {ui(s.title)}
                {locked(s) && <span className="ml-2 text-xs text-primary">Mate+</span>}
              </button>
            ))}
            {!listed.length && <p>{ui("No tools match.")}</p>}
          </div>
        </Card>
        <div className="space-y-4 min-w-0">
          <Card className="p-5 space-y-5">
            <div className="flex justify-between items-center gap-2">
              <Calculator className="text-primary shrink-0" />
              <h2 className="text-xl font-semibold flex-1">{ui(tool.title)}</h2>
              <Button
                variant="outline"
                aria-label={ui("Favorite")}
                aria-pressed={pinned}
                onClick={() => {
                  const next = pinned
                    ? stars.filter((id) => id !== tool.id)
                    : [...stars, tool.id];
                  star(next);
                  persist("stars", next);
                }}
              >
                <Star className={pinned ? "fill-primary text-primary" : ""} />
              </Button>
            </div>
            <p className="text-muted-foreground" dir="auto">{ui(tool.formula)}</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {tool.labels.map((field, i) => (
                <label key={field} className="space-y-1">
                  {ui(field)}
                  <Input
                    type="number"
                    step="any"
                    value={inputs[i] ?? ""}
                    onChange={(e) => {
                      edit(
                        inputs.map((n, j) => (i === j ? e.target.value : n)),
                      );
                      say("");
                    }}
                  />
                </label>
              ))}
            </div>
            <output className="block p-4 rounded-lg bg-primary/10 text-lg font-semibold">
              {result || error}
            </output>
            <p className="text-xs text-muted-foreground">
              {ui("Preliminary estimates. Verify units, assumptions and manufacturer data before use.")}
            </p>
            <div className="flex gap-2 flex-wrap print:hidden">
              <Input
                placeholder={ui("Optional template name")}
                value={name}
                onChange={(e) => label(e.target.value)}
              />
              <Button
                disabled={!result}
                onClick={() => {
                  const next = [
                    {
                      id: tool.id,
                      name,
                      values,
                      time: new Date().toISOString(),
                    },
                    ...history,
                  ].slice(0, 100);
                  save(next);
                  persist("history", next);
                }}
              >
                <BookmarkPlus />
                {ui("Save on device")}
              </Button>
              <Button
                variant="outline"
                onClick={() => edit(tool.defaults.map(String))}
              >
                {ui("Example")}
              </Button>
              <Button
                variant="outline"
                disabled={!result}
                onClick={() => copy(ui(tool.title) + " · " + result)}
              >
                <Copy />
                {ui("Copy result")}
              </Button>
              <Button
                variant="outline"
                disabled={!result}
                onClick={() =>
                  copy(
                    `${location.origin}/workbench#${tool.id}?${values.join(",")}`,
                  )
                }
              >
                <Link2 />
                {ui("Share inputs")}
              </Button>
              <Button variant="outline" onClick={() => window.print()}>
                <Printer />
                {ui("Print / PDF")}
              </Button>
              <span role="status">{message}</span>
            </div>
          </Card>
          <Card className="p-5 space-y-3 print:hidden">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <History size={20} className="text-primary" />
              {ui("Saved comparisons · this browser")}
            </h2>
            {!history.length && (
              <p>{ui("Save a result to compare runs or reuse inputs.")}</p>
            )}
            {history.map((h) => {
              const s = solvers.find((t) => t.id === h.id);
              if (!s || locked(s)) return null;
              let summary;
              try {
                summary = describe(s, h.values, ui);
              } catch {
                return null;
              }
              return (
                <div
                  key={h.time}
                  className="flex gap-2 justify-between border-t pt-3"
                >
                  <button
                    className="text-left"
                    onClick={() => {
                      location.hash = h.id + "?" + h.values.join(",");
                      choose(s);
                      edit(h.values.map(String));
                    }}
                  >
                    <strong>{h.name || ui(s.title)}</strong> ·{" "}
                    {new Date(h.time).toLocaleString(lang)}
                    <p>{summary}</p>
                  </button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      const next = history.filter((row) => row !== h);
                      save(next);
                      persist("history", next);
                    }}
                  >
                    {ui("Remove")}
                  </Button>
                </div>
              );
            })}
          </Card>
        </div>
      </div>
    </div>
  );
}
