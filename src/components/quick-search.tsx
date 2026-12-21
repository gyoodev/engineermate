"use client";
import { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogTitle } from "./ui/dialog";
import { Input } from "./ui/input";
import { useRouter } from "next/navigation";
import { pageTools } from "@/lib/tool-catalog";
import { useToolAvailability } from "./tool-availability";

const pages = [
  "equipment",
  "operations",
  "reference",
  "community",
  "electrical",
  "maintenance",
  "mateplus",
  "workbench",
  "profile",
  "subscription",
];
const initial = [
  ...pages.map((s) => [s, "/" + s]),
  ...pageTools.map(({ title, href }) => [title, href]),
];
export function QuickSearch() {
  const { enabled, planFor } = useToolAvailability();
  const [links, setLinks] = useState(initial);
  const [open, toggle] = useState(false),
    [filter, set] = useState("");
  useEffect(() => {
    if (open)
      void import("@/engineering/tools").then(({ solvers }) =>
        setLinks([
          ...initial,
          ...solvers.map((t) => [t.title, "/workbench#" + t.id]),
        ]),
      );
  }, [open]);
  const router = useRouter();
  useEffect(() => {
    const show = () => {
      set("");
      toggle(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener("em-search", show);
    document.documentElement.dataset.searchReady = "true";
    window.addEventListener("keydown", onKey);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker.register("/sw.js").catch(console.warn);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("em-search", show);
      delete document.documentElement.dataset.searchReady;
    };
  }, []);
  return (
    <Dialog open={open} onOpenChange={toggle}>
      <DialogContent
        aria-describedby={undefined}
        className="w-[94vw] rounded-2xl"
      >
        <DialogTitle>Search EngineerMate</DialogTitle>
        <Input
          autoFocus
          value={filter}
          placeholder="Search pages and tools"
          onChange={(e) => set(e.target.value)}
        />
        <div className="max-h-[55vh] overflow-auto empty:before:content-['No_matches']">
          {links
            .filter(([s, url]) => enabled(url) &&
              `${s} ${url}`
                .replaceAll("-", " ")
                .toLowerCase()
                .includes(filter.toLowerCase().trim()),
            )
            .map(([s, url]) => (
              <button
                className="block w-full text-left capitalize p-3 hover:bg-muted"
                key={url}
                onClick={() => {
                  toggle(false);
                  if (url.includes("#")) location.href = url;
                  else router.push(url);
                }}
              >
                {s.replaceAll("-", " ")}
                {planFor(url) === 'mate+' && <span className="ml-2 text-xs text-primary">Mate+</span>}
              </button>
            ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
