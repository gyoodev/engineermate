"use client";
import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  Mail,
  Crown,
  CreditCard,
  MessageSquare,
  Library,
  HelpCircle,
  Wrench,
  Settings,
  ShieldCheck,
  Menu,
  X,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
} from "lucide-react";
import { useTranslation } from "@/hooks/use-translation";

const links = [
  ["/admin", "overview", LayoutDashboard],
  ["/admin/users", "users", Users],
  ["/admin/subscriptions", "subscriptions", Crown],
  ["/admin/payments", "payments", CreditCard],
  ["/admin/contact", "contact", Mail],
  ["/admin/community", "community", MessageSquare],
  ["/admin/content", "content", Library],
  ["/admin/requests", "requests", HelpCircle],
  ["/admin/tools", "tools", Wrench],
  ["/admin/settings", "settings", Settings],
] as const;

export function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { t, lang } = useTranslation("admin");
  const bg = lang === "bg";
  const [collapsed, setCollapsed] = useState(false);
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("");
  const current =
    links
      .slice(1)
      .find(([href]) => pathname === href || pathname.startsWith(href + "/")) ||
    links[0];
  const CurrentIcon = current[2];
  const label = (key: string) =>
    t(`layout.nav.${key}`) || key[0].toUpperCase() + key.slice(1);
  const matches = links.filter(([, key]) =>
    `${label(key)} ${key}`.toLowerCase().includes(filter.trim().toLowerCase()),
  );
  useEffect(() => {
    setOpen(false);
    setFilter("");
  }, [pathname]);
  return (
    <div className="adm" data-compact={collapsed} data-open={open}>
      <aside className="adm-menu">
        <div className="adm-brand">
          <ShieldCheck size={21} />
          <strong>{t("layout.adminPanel") || "Admin"}</strong>
          <button
            className="adm-toggle"
            aria-label={bg ? "Размер на менюто" : "Toggle sidebar"}
            aria-expanded={!collapsed}
            onClick={() => {
              setFilter("");
              setCollapsed(!collapsed);
            }}
          >
            {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          </button>
          <button
            className="adm-mobile"
            aria-label={bg ? "Меню" : "Menu"}
            aria-controls="admin-links"
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <nav id="admin-links" aria-label={t("layout.adminPanel")}>
          <label>
            <Search size={16} />
            <input
              type="search"
              placeholder={bg ? "Намери раздел" : "Find a section"}
              aria-label={bg ? "Намери раздел" : "Find a section"}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </label>
          {matches.map(([href, key, Icon]) => (
            <Link
              prefetch={false}
              key={href}
              href={href}
              title={label(key)}
              aria-label={label(key)}
              aria-current={current[0] === href ? "page" : undefined}
              onClick={() => {
                setOpen(false);
                setFilter("");
              }}
            >
              <Icon size={18} />
              <span>{label(key)}</span>
              {current[0] === href && <ChevronRight size={14} />}
            </Link>
          ))}
          {!matches.length && <p>{bg ? "Няма резултати" : "No results"}</p>}
        </nav>
      </aside>
      <div className="adm-body">
        <div className="adm-heading blueprint">
          <div>
            <div className="draft-label">
              <i />
              EngineerMate / {t("layout.adminPanel") || "Admin"}
            </div>
            <h1>
              {label(current[1])}
              <span>.</span>
            </h1>
          </div>
          <CurrentIcon aria-hidden size={52} strokeWidth={1.35} />
        </div>
        <div className="adm-page" key={pathname}>
          {children}
        </div>
      </div>
    </div>
  );
}
