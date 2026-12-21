"use client";
import { useUiText } from '@/hooks/use-translation';
import { useToolAvailability } from "@/components/tool-availability";
import { useState, useEffect, FormEvent } from "react";
import Link from "next/link";
import {
  collection,
  doc,
  runTransaction,
  addDoc,
  Firestore,
} from "firebase/firestore";
import {
  useUser,
  useCollection,
  useFirestore,
  useMemoFirebase,
} from "@/firebase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import {
  CalendarDays,
  Activity,
  Boxes,
  ClipboardCheck,
  BrainCircuit,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { authFetch } from "@/lib/auth-fetch";
import { format, addDays, parseISO } from "date-fns";

type Asset = {
  name: string;
  model: string;
  serialNumber: string;
  ratings: string;
};
type Job = {
  asset: string;
  title: string;
  due: string;
  repeat: number;
  technician: string;
  checklist: string;
  done: string;
  cost: number;
  hours: number;
  notes: string;
  part: string;
};
type Part = {
  name: string;
  sku: string;
  location: string;
  qty: number;
  min: number;
  price: number;
  supplier: string;
};
type Reading = {
  asset: string;
  time: string;
  temperature: number;
  vibration: number;
  current: number;
  limit: number;
};
function useRecords<T>(db: Firestore, root: string, group: string) {
  const ref = useMemoFirebase(
    () => collection(db, root, group),
    [db, root, group],
  );
  const { data } = useCollection<T>(ref);
  return data || [];
}
const pages = [
  ["Schedule", CalendarDays],
  ["Inventory", Boxes],
  ["Readings", Activity],
  ["History", ClipboardCheck],
  ["AI review", BrainCircuit],
] as const;
const selectClass =
  "rounded-lg bg-background border border-input min-h-11 w-full px-3";
function Field({
  label,
  id,
  initial,
  type = "text",
  optional = false,
}: {
  label: string;
  id: string;
  initial?: string | number;
  type?: string;
  optional?: boolean;
}) {
  return (
    <label className="space-y-2 block">
      {label}
      <Input
        required={!optional}
        type={type}
        name={id}
        min={type === "number" && id !== "temperature" ? 0 : undefined}
        step={type === "number" ? "any" : undefined}
        defaultValue={initial}
      />
    </label>
  );
}
export default function Operations() {
  const ui = useUiText();
  const { enabled } = useToolAvailability();
  const { user, isUserLoading } = useUser();
  const db = useFirestore();
  if (isUserLoading) return <p className="p-8">{ui("Loading…")}</p>;
  if (!user || !db)
    return (
      <section className="max-w-3xl mx-auto p-10 space-y-5">
        <h1 className="text-4xl font-headline font-bold">
          {ui("Maintenance operations")}
        </h1>
        <p className="text-muted-foreground">
          {ui("Manage your service calendar, stock and equipment readings in one place.")}
        </p>
        {db ? (
          <Button asChild>
            <Link href="/login">{ui("Sign in to open your register")}</Link>
          </Button>
        ) : (
          <p>{ui("Equipment sync requires a configured Firebase project.")}</p>
        )}
        <div>
          {enabled('/workbench#oee') && <Link className="text-primary" href="/workbench#oee">
            {ui("Open production calculators →")}
          </Link>}
        </div>
      </section>
    );
  return <Register key={user.uid} root={`users/${user.uid}`} db={db} />;
}
function Register({ root, db }: { root: string; db: Firestore }) {
  const ui = useUiText();
  const assets = useRecords<Asset>(db, root, "equipment");
  const jobs = useRecords<Job>(db, root, "workOrders");
  const parts = useRecords<Part>(db, root, "parts");
  const readings = useRecords<Reading>(db, root, "measurements");
  const [selected, select] = useState(""),
    [page, tab] = useState(0),
    [busy, wait] = useState(false),
    [message, notify] = useState(""),
    [report, review] = useState("");
  const [query, filter] = useState(""),
    [draft, setDraft] = useState("");
  useEffect(() => {
    select(location.hash.slice(1));
  }, []);
  const asset = assets.find((a) => a.id === selected) || assets[0];
  const today = format(new Date(), "yyyy-MM-dd");
  const open = jobs
    .filter((j) => !j.done)
    .sort((a, b) => a.due.localeCompare(b.due));
  const done = jobs
    .filter((j) => j.done && j.asset === asset?.id)
    .sort((a, b) => b.done.localeCompare(a.done));
  const log = readings
    .filter((r) => r.asset === asset?.id)
    .sort((a, b) => b.time.localeCompare(a.time));
  const stats = [
    [ui("Open orders"), open.length],
    [ui("Overdue"), open.filter((j) => j.due < today).length],
    [ui("Low stock"), parts.filter((p) => p.qty <= p.min).length],
    [ui("Equipment"), assets.length],
  ];
  function form(
    action: (
      s: (key: string) => string,
      n: (key: string) => number,
    ) => Promise<void>,
  ) {
    return async (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (busy) return;
      const target = e.currentTarget,
        fields = new FormData(target);
      const s = (key: string) => String(fields.get(key) ?? "").trim();
      const n = (key: string) => Number(s(key));
      wait(true);
      notify("");
      try {
        await action(s, n);
        target.reset();
        notify(ui("Saved."));
      } catch (error) {
        notify(ui(error instanceof Error ? error.message : "Could not save."));
      } finally {
        wait(false);
      }
    };
  }
  return (
    <div className="max-w-7xl mx-auto space-y-6 p-5 md:p-8 text-sm">
      <div className="flex flex-wrap gap-3 justify-between items-center">
        <h1 className="text-3xl font-headline font-bold">
          {ui("Maintenance operations")}
        </h1>
        <Button asChild variant="outline">
          <Link href="/equipment">{ui("Equipment register →")}</Link>
        </Button>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {stats.map(([label, count]) => (
          <Card key={label} className="p-4">
            <div className="text-muted-foreground">{label}</div>
            <b className="text-3xl">{count}</b>
          </Card>
        ))}
      </div>
      <div className="flex gap-2 flex-wrap print:hidden">
        {pages.map(([label, Icon], i) => (
          <Button
            key={label}
            onClick={() => {
              tab(i);
              notify("");
            }}
            variant={i === page ? "default" : "outline"}
          >
            <Icon size={16} className="mr-2" />
            {label}
          </Button>
        ))}
      </div>
      {page !== 1 && (
        <select
          className={selectClass}
          value={asset?.id || ""}
          aria-label={ui("Equipment")}
          onChange={(e) => {
            select(e.target.value);
            location.hash = e.target.value;
            review("");
            setDraft("");
          }}
        >
          {!assets.length && (
            <option>{ui("Add equipment in the register first")}</option>
          )}
          {assets.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} · {a.serialNumber || a.id}
            </option>
          ))}
        </select>
      )}
      <p role="status" className="text-primary">
        {busy ? ui("Saving…") : message}
      </p>
      {page === 0 && asset && (
        <div className="grid lg:grid-cols-[2fr_3fr] gap-5 items-start">
          <Card className="p-5">
            <form
              className="space-y-4"
              onSubmit={form(async (s, n) => {
                if (!Number.isInteger(n("repeat")) || n("repeat") > 3650)
                  throw Error("Use whole days up to 3650");
                await addDoc(collection(db, root, "workOrders"), {
                  asset: asset.id,
                  title: s("title"),
                  due: s("due"),
                  technician: s("technician"),
                  repeat: n("repeat"),
                  checklist: s("checklist"),
                  done: "",
                });
                setDraft("");
              })}
            >
              <h2 className="text-lg font-semibold">{ui("New work order")}</h2>
              <Field label={ui("Task")} id="title" />
              <Field label={ui("Technician")} id="technician" />
              <Field label={ui("Due on")} id="due" type="date" initial={today} />
              <Field
                label={ui("Repeat every N days · 0 for one-off")}
                id="repeat"
                type="number"
                initial={0}
              />
              <label className="block">
                {ui("Checklist · one item per line")}
                <Textarea name="checklist" defaultValue={draft} />
              </label>
              <Button disabled={busy}>{ui("Schedule")}</Button>
            </form>
          </Card>
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">{ui("Upcoming · all equipment")}</h2>
            {open.length === 0 && <p>{ui("No open tasks.")}</p>}
            {open.map((job) => (
              <Card key={job.id} className="p-4">
                <details>
                  <summary className="cursor-pointer">
                    <strong className={job.due <= today ? "text-primary" : ""}>
                      {job.due}{" "}
                      {job.due < today
                        ? ui("· Overdue")
                        : job.due === today
                          ? ui("· Today")
                          : ""}
                    </strong>{" "}
                    · {job.title}
                    <p className="text-muted-foreground mt-1">
                      {assets.find((a) => a.id === job.asset)?.name ||
                        job.asset}{" "}
                      / {job.technician}
                    </p>
                  </summary>
                  <form
                    className="grid gap-3 pt-4"
                    onSubmit={form(async (s, n) => {
                      const ref = doc(db, root, "workOrders", job.id);
                      const partId = s("part"),
                        qty = n("qty");
                      if (partId && (!Number.isInteger(qty) || qty < 1))
                        throw Error("Enter quantity used.");
                      await runTransaction(db, async (tx) => {
                        const current = (await tx.get(ref)).data();
                        if (!current || current.done)
                          throw Error("Order already closed.");
                        let cost = n("cost"),
                          part = "";
                        if (partId) {
                          const stock = doc(db, root, "parts", partId),
                            p = (await tx.get(stock)).data();
                          if (!p || p.qty < qty)
                            throw Error("Insufficient stock.");
                          cost += qty * p.price;
                          part = `${qty} × ${p.name} (${p.sku})`;
                          tx.update(stock, { qty: p.qty - qty });
                        }
                        tx.update(ref, {
                          done: today,
                          notes: s("notes"),
                          hours: n("hours"),
                          cost,
                          part,
                        });
                        if (job.repeat) {
                          const { id, ...next } = job;
                          tx.set(doc(collection(db, root, "workOrders")), {
                            ...next,
                            due: format(
                              addDays(parseISO(today), job.repeat),
                              "yyyy-MM-dd",
                            ),
                          });
                        }
                      });
                    })}
                  >
                    {job.checklist
                      .split("\n")
                      .filter(Boolean)
                      .map((text, i) => (
                        <label key={i}>
                          <input type="checkbox" required /> {text}
                        </label>
                      ))}
                    <Field
                      id="cost"
                      type="number"
                      initial={0}
                      label={ui("Labour & other costs €")}
                    />
                    <Field
                      id="hours"
                      type="number"
                      initial={0}
                      label={ui("Downtime h")}
                    />
                    <select
                      className={selectClass}
                      name="part"
                      aria-label={ui("Part used")}
                    >
                      <option value="">{ui("No part used")}</option>
                      {parts.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.sku} · {p.name} ({p.qty})
                        </option>
                      ))}
                    </select>
                    <Field
                      id="qty"
                      label={ui("Parts used")}
                      type="number"
                      initial={1}
                    />
                    <Textarea
                      name="notes"
                      placeholder={ui("Findings, root cause, corrective action")}
                      required
                    />
                    <Button disabled={busy}>{ui("Complete order")}</Button>
                  </form>
                </details>
              </Card>
            ))}
          </div>
        </div>
      )}
      {page === 1 && (
        <>
          <Card className="p-5">
            <form
              className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 items-end"
              onSubmit={form(async (s, n) => {
                const sku = s("sku");
                if (
                  !sku ||
                  sku.includes("/") ||
                  !Number.isInteger(n("qty")) ||
                  !Number.isInteger(n("min"))
                )
                  throw Error("Enter a valid SKU and whole quantities.");
                const ref = doc(db, root, "parts", encodeURIComponent(sku));
                await runTransaction(db, async (tx) => {
                  const existing = (await tx.get(ref)).data();
                  tx.set(ref, {
                    sku,
                    name: s("name"),
                    location: s("location"),
                    supplier: s("supplier"),
                    qty: (existing?.qty || 0) + n("qty"),
                    min: n("min"),
                    price: n("price"),
                  });
                });
              })}
            >
              <Field id="sku" label={ui("SKU / barcode")} />
              <Field id="name" label={ui("Part")} />
              <Field id="location" label={ui("Bin")} />
              <Field id="supplier" label={ui("Supplier")} />
              <Field id="qty" type="number" label={ui("Quantity to add")} />
              <Field id="min" type="number" label={ui("Minimum")} />
              <Field id="price" type="number" label={ui("Unit price €")} />
              <Button disabled={busy}>{ui("Add / restock by SKU")}</Button>
            </form>
          </Card>
          <Input
            placeholder={ui("Search parts, codes, bins")}
            value={query}
            onChange={(e) => filter(e.target.value)}
          />
          <div className="grid sm:grid-cols-2 gap-3">
            {parts
              .filter((p) =>
                [p.name, p.sku, p.location]
                  .join(" ")
                  .toLowerCase()
                  .includes(query.toLowerCase()),
              )
              .map((p) => (
                <Card key={p.id} className="flex justify-between p-4 gap-3">
                  <div>
                    <h2 className="font-semibold">
                      {p.name} · {p.sku}
                    </h2>
                    <p>
                      {p.location} / {p.supplier}
                    </p>
                    <strong className={p.qty <= p.min ? "text-primary" : ""}>
                      {p.qty} {ui("in stock · €")}{p.price} {ui("each")}{" "}
                      {p.qty <= p.min ? ui("· Reorder") : ""}
                    </strong>
                  </div>
                  <QRCodeSVG value={p.sku} size={80} marginSize={4} />
                </Card>
              ))}
          </div>
        </>
      )}
      {page === 2 && asset && (
        <>
          <Card className="p-5">
            <form
              className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end"
              onSubmit={form(async (_, n) => {
                if (n("limit") <= 0)
                  throw Error("Enter a positive warning threshold.");
                await addDoc(collection(db, root, "measurements"), {
                  asset: asset.id,
                  time: new Date().toISOString(),
                  temperature: n("temperature"),
                  vibration: n("vibration"),
                  current: n("current"),
                  limit: n("limit"),
                });
              })}
            >
              <Field id="temperature" label={ui("Temperature °C")} type="number" />
              <Field id="vibration" label={ui("Vibration mm/s RMS")} type="number" />
              <Field id="current" label={ui("Current A")} type="number" />
              <Field
                key={asset.id}
                id="limit"
                label={ui("Vibration warning mm/s")}
                type="number"
                initial={log[0]?.limit}
              />
              <Button disabled={busy}>{ui("Log reading")}</Button>
            </form>
          </Card>
          <Card className="p-5 space-y-4">
            <h2>{ui("Vibration trend · latest 30 readings")}</h2>
            {!log.length ? (
              <p>{ui("No measurements yet.")}</p>
            ) : (
              <div className="flex items-end gap-1 h-32">
                {log
                  .slice(0, 30)
                  .reverse()
                  .map((r) => (
                    <div
                      key={r.id}
                      title={`${r.time}: ${r.vibration} mm/s`}
                      className={`flex-1 rounded-t ${r.vibration >= r.limit ? "bg-primary" : "bg-teal-400"}`}
                      style={{
                        height: `${Math.max(1, (100 * r.vibration) / Math.max(0.01, ...log.slice(0, 30).map((v) => v.vibration)))}%`,
                      }}
                    />
                  ))}
              </div>
            )}
            {log.map((r) => (
              <p key={r.id}>
                {new Date(r.time).toLocaleString()} · {r.temperature} °C ·{" "}
                {r.current} A · {r.vibration} mm/s{" "}
                {r.vibration >= r.limit && (
                  <b className="text-primary">{ui("Warning ≥")} {r.limit}</b>
                )}
              </p>
            ))}
          </Card>
        </>
      )}
      {page === 3 && asset && (
        <Card className="p-6 space-y-4">
          <QRCodeSVG value={"EM:" + asset.id} marginSize={4} />
          <h2 className="font-bold text-lg">
            {asset.name} / {asset.model} · {asset.serialNumber}
          </h2>
          <p>{asset.ratings}</p>
          <p>
            {done.length} {ui("orders ·")} {done.reduce((sum, j) => sum + j.hours, 0)} {ui("h downtime · €")}{done.reduce((sum, j) => sum + j.cost, 0).toFixed(2)}
          </p>
          {done.map((j) => (
            <article key={j.id} className="pt-4 border-t">
              <b>
                {j.done} · {j.title} · {j.technician}
              </b>
              <p>{j.notes}</p>
              <p>
                {j.part} · {j.hours} h · €{j.cost.toFixed(2)}
              </p>
            </article>
          ))}
          <Button className="print:hidden" onClick={() => window.print()}>
            {ui("Print passport / PDF")}
          </Button>
        </Card>
      )}
      {page === 4 && asset && (
        <Card className="p-5 space-y-4">
          <p>
            {ui("Send the model, ratings, last ten readings and five repair notes to Gemini. Remove sensitive details first. Review with a qualified engineer.")}
          </p>
          <form
            className="space-y-3"
            onSubmit={form(async (s) => {
              const context = JSON.stringify({
                model: asset.model,
                ratings: asset.ratings,
                readings: log.slice(0, 10),
                repairs: done.slice(0, 5).map((j) => [j.done, j.notes]),
                question: s("question"),
              });
              const res = await authFetch("/api/engineering", {
                method: "POST",
                body: JSON.stringify({ context }),
              });
              if (!res.ok)
                throw Error(
                  "Analysis unavailable. Check your connection and quota.",
                );
              review((await res.json()).text);
            })}
          >
            <Textarea
              name="question"
              placeholder={ui("What changed since the last inspection?")}
              required
            />
            <Button disabled={busy}>{ui("Send for analysis")}</Button>
          </form>
          {report && (
            <>
              <p className="whitespace-pre-wrap">{report}</p>
              <Button
                variant="outline"
                onClick={() => {
                  setDraft(report);
                  tab(0);
                }}
              >
                {ui("Review as draft checklist")}
              </Button>
            </>
          )}
        </Card>
      )}
    </div>
  );
}
