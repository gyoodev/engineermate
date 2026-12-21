"use client";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CircuitBoard,
  Search,
  Wrench,
  ScanLine,
  BrainCircuit,
  Users,
  ChevronRight,
  Activity,
  Calculator,
  Repeat2,
  Zap,
} from "lucide-react";
import { useUiText, useTranslation } from "@/hooks/use-translation";
import MotorDrawing from "@/components/motor-drawing";
import { useToolAvailability } from "@/components/tool-availability";

export default function Home() {
  const ui = useUiText();
  const { lang, t } = useTranslation("home");
  const { enabled } = useToolAvailability();
  const bg = lang === "bg";
  const modules = [
    {
      path: "/electrical",
      title: ui("Electrical"),
      text: ui("Power, wiring, motor and PLC calculators."),
      icon: CircuitBoard,
      color: "#ff964c",
    },
    {
      path: "/maintenance",
      title: ui("Maintenance"),
      text: ui("Vibration, bearing life and alignment tools."),
      icon: Wrench,
      color: "#58cabb",
    },
    {
      path: "/mateplus",
      title: ui("AI diagnostics"),
      text: ui("Identify parts and investigate failure modes."),
      icon: BrainCircuit,
      color: "#ad98ff",
    },
    {
      path: "/operations",
      title: ui("Operations"),
      text: ui("Work orders, spare parts and readings."),
      icon: Activity,
      color: "#72afff",
    },
    {
      path: "/reference",
      title: ui("Reference library"),
      text: ui("Schematics, datasheets and field guides."),
      icon: BookOpen,
      color: "#eabb64",
    },
    {
      path: "/community",
      title: ui("Community"),
      text: ui("Troubleshoot with other engineers."),
      icon: Users,
      color: "#ef90a2",
    },
  ];
  const links = [
    { path: "ohms-law", title: ui("Ohm’s law"), icon: Zap },
    {
      path: "motor-current",
      title: ui("Motor current"),
      icon: Calculator,
    },
    {
      path: "unit-converter",
      title: ui("Unit converter"),
      icon: Repeat2,
    },
    {
      path: "barcode-scanner",
      title: ui("Scan a code"),
      icon: ScanLine,
    },
  ].filter(({ path }) => enabled("/tools/" + path));
  return (
    <div className="landing">
      <section className="blueprint">
        <div className="landing-width intro">
          <div className="intro-copy">
            <p className="draft-label">
              <i />
              {ui("Industrial engineering suite")}
            </p>
            <h1>
              {ui("Engineering")}
              <br />
              <span>{ui("toolkit.")}</span>
            </h1>
            <p className="intro-summary">
              {ui("Run calculations, diagnose faults and manage equipment from one engineering workspace.")}
            </p>
            <div className="intro-actions">
              <Link href="/workbench" prefetch={false}>
                {ui("Open workbench")}
                <ArrowRight size={18} />
              </Link>
              <button
                onClick={() => window.dispatchEvent(new Event("em-search"))}
              >
                <Search size={17} />
                {ui("Find a tool")}
                <kbd>Ctrl K</kbd>
              </button>
            </div>
          </div>
          <div className="draft">
            <MotorDrawing />
            <span>
              {ui("FIG.")} 01 &nbsp; / &nbsp;{" "}
              {ui("INDUCTION MOTOR")}
            </span>
          </div>
        </div>
      </section>
      <div className="landing-width">
        {links.length > 0 && <section className="fast-links">
          <strong>{ui("Quick access")}</strong>
          {links.map(({ path, title, icon: Icon }) => (
            <Link key={path} href={"/tools/" + path} prefetch={false}>
              <Icon size={17} />
              {title}
              <ChevronRight size={14} />
            </Link>
          ))}
        </section>}
        <section className="modules">
          <div className="flex items-center justify-between gap-3 mb-5">
            <h2>{ui("Explore workspace")}</h2>
            <Link href="/equipment" prefetch={false}>
              {ui("My equipment")} <ArrowRight size={16} />
            </Link>
          </div>
          <div className="module-grid">
            {modules.map(({ path, title, icon: Icon, text, color }, i) => {
              const key = [
                "calculators",
                "maintenance",
                "mateplus",
                "",
                "reference",
                "community",
              ][i];
              const local = key && lang !== "en" && !bg;
              return (
                <Link
                  key={path}
                  href={path}
                  prefetch={false}
                  style={{ "--tone": color } as React.CSSProperties}
                >
                  <span className="module-symbol">
                    <Icon size={25} strokeWidth={1.7} />
                  </span>
                  <ArrowUpRight size={20} />
                  <h3>{local ? t(`features.${key}.name`) || title : title}</h3>
                  <p>
                    {local ? t(`features.${key}.description`) || text : text}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
