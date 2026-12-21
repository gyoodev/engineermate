"use client";
import { useState } from "react";
import Link from "next/link";
import {
  Crown,
  Users,
  Radio,
  MessageSquare,
  ArrowUpRight,
  RefreshCw,
  CreditCard,
  Library,
  Settings,
  BarChart3,
  ArrowRight,
} from "lucide-react";
import { useUiText, useTranslation } from "@/hooks/use-translation";

export type Counts = (number | null)[];
type Payment = {
  id: string;
  amount?: number;
  currency?: string;
  status?: string;
  createdDate?: { seconds: number };
  email?: string;
  userId?: string;
};
type Props = {
  counts: Counts;
  refresh: () => void;
  today: number;
  period: Payment[] | null;
  recent: Payment[] | null;
  paymentError: boolean;
};
const currencyOf = (p: Payment) => p.currency?.toUpperCase() || "—";

export function Dashboard({
  counts,
  refresh,
  today,
  period,
  recent,
  paymentError,
}: Props) {
  const ui = useUiText();
  const { lang, t } = useTranslation("admin");

  const [days, setDays] = useState(7);
  const [highlight, setHighlight] = useState<number>();
  const shortcuts = [
    [
      Crown,
      ui("Grant Mate+"),
      "/admin/subscriptions?grant=1",
    ],
    [
      CreditCard,
      ui("Check PayPal"),
      "/admin/settings#paypal",
    ],
    [Library, ui("Review library"), "/admin/content"],
    [MessageSquare, ui("Moderation"), "/admin/community"],
    [Settings, ui("Site banners"), "/admin/settings#banners"],
  ] as const;
  const cards = [
    [Users, t("layout.nav.users") || "Users", "users"],
    [Crown, ui("Mate+ accounts"), "subscriptions"],
    [Radio, ui("Active in 5 min"), "users"],
    [MessageSquare, ui("Discussions"), "community"],
  ] as const;
  const formatMoney = (cents: number, currency: string) =>
    new Intl.NumberFormat(lang, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(cents / 100) +
    " " +
    currency;
  const series = Array.from({ length: days }, (_, index) => {
    const date = new Date(today);
    date.setDate(date.getDate() + 1 - days + index);
    return { date, amount: 0 };
  });
  const byDay = new Map(series.map((d) => [d.date.getTime(), d]));
  for (const p of period || []) {
    if (
      !p.createdDate ||
      p.status !== "succeeded" ||
      currencyOf(p) !== "EUR" ||
      !Number.isFinite(p.amount)
    )
      continue;
    const entry = byDay.get(
      new Date(p.createdDate.seconds * 1000).setHours(0, 0, 0, 0),
    );
    if (entry) entry.amount += Number(p.amount);
  }
  const max = Math.max(1, ...series.map((d) => d.amount));
  const focus = highlight === undefined ? undefined : series[highlight];
  const dateLabel = (date: Date) =>
    date.toLocaleDateString(lang, { day: "numeric", month: "short" });
  const empty = ui("No payments yet");
  return (
    <div className="adm-dashboard">
      <div className="adm-row">
        <h2>{ui("Platform activity")}</h2>
        <button onClick={refresh} disabled={!counts.length}>
          <RefreshCw
            size={15}
            className={!counts.length ? "animate-spin" : ""}
          />
          {ui("Refresh counts")}
        </button>
      </div>
      <div className="adm-stats">
        {cards.map(([Icon, title, slug], index) => (
          <Link prefetch={false} key={title} href={`/admin/${slug}`}>
            <Icon size={20} />
            <ArrowUpRight size={17} />
            <strong>
              {counts[index]?.toLocaleString(lang) ??
                (counts.length ? "—" : "…")}
            </strong>
            <span>{title}</span>
          </Link>
        ))}
      </div>
      {counts.includes(null) && (
        <p role="status">
          {ui("Some counts are unavailable.")}
        </p>
      )}
      {paymentError && (
        <p role="alert">
          {ui("Unable to load payment data.")}
        </p>
      )}
      <div className="adm-analysis">
        <section>
          <div className="adm-row">
            <h2>
              <BarChart3 />
              {ui("Revenue")}
            </h2>
            <div className="adm-range">
              {[7, 30].map((n) => (
                <button
                  key={n}
                  aria-pressed={days === n}
                  onClick={() => {
                    setDays(n);
                    setHighlight(undefined);
                  }}
                >
                  {n} {ui("days")}
                </button>
              ))}
            </div>
          </div>
          <strong className="adm-total">
            {period
              ? formatMoney(
                  focus?.amount ?? series.reduce((sum, d) => sum + d.amount, 0),
                  "EUR",
                )
              : "—"}
          </strong>
          <p>
            {focus
              ? dateLabel(focus.date)
              : `${dateLabel(series[0].date)} – ${dateLabel(series[days - 1].date)}`}{" "}
            · {ui("Successful EUR payments")}
          </p>
          <div className="adm-bars">
            {series.map(({ date, amount }, i) => (
              <button
                key={date.getTime()}
                aria-label={`${dateLabel(date)}: ${formatMoney(amount, "EUR")}`}
                aria-pressed={highlight === i}
                onClick={() => setHighlight(highlight === i ? undefined : i)}
                onPointerEnter={(e) => {
                  if (e.pointerType === "mouse") setHighlight(i);
                }}
                onPointerLeave={(e) => {
                  if (e.pointerType === "mouse") setHighlight(undefined);
                }}
                onBlur={() => setHighlight(undefined)}
              >
                <i
                  data-empty={!amount}
                  style={{ height: `${(amount / max) * 100}%` }}
                />
                {(days === 7 || i % 6 === 0 || i === 29) && (
                  <span>{date.getDate()}</span>
                )}
              </button>
            ))}
          </div>
        </section>
        <section className="adm-actions">
          <h2>{ui("Quick actions")}</h2>
          {shortcuts.map(([Icon, label, href]) => (
            <Link key={href} href={href} prefetch={false}>
              <Icon size={17} />
              {label}
              <ArrowRight size={15} />
            </Link>
          ))}
        </section>
      </div>
      <section className="adm-recent">
        <div className="adm-row">
          <h2>
            <CreditCard />
            {ui("Recent payments")}
          </h2>
          <Link href="/admin/payments">
            {ui("View all")} <ArrowRight size={15} />
          </Link>
        </div>
        {!recent?.length && (
          <p className="py-7 text-center">{recent ? empty : "—"}</p>
        )}
        {recent?.map((p) => (
          <div key={p.id} className="adm-payment">
            <div>
              <strong>{p.email || p.userId}</strong>
              <p>{p.id}</p>
            </div>
            <span>
              {p.createdDate &&
                dateLabel(new Date(p.createdDate.seconds * 1000))}
            </span>
            <small data-paid={p.status === "succeeded"}>
              {p.status || "—"}
            </small>
            <b>
              {typeof p.amount === "number"
                ? formatMoney(p.amount, currencyOf(p))
                : "—"}
            </b>
          </div>
        ))}
      </section>
    </div>
  );
}
