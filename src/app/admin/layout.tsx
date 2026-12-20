"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Loader2, ShieldAlert } from "lucide-react";
import { useUser, useFirestore } from "@/firebase";
import { doc, onSnapshot, type Firestore } from "firebase/firestore";
import { useTranslation } from "@/hooks/use-translation";
import { AdminShell } from "@/components/admin/shell";
import "./admin.css";

type Access = {
  uid: string;
  roleId: string;
  allowed: boolean;
  error?: "unavailable";
};

// The private Firestore profile is the source of truth for the administrator
// role. It is readable only by its owner (and staff) and users cannot change
// their own roleId according to firestore.rules.
export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore() as Firestore | null;
  const { t, lang } = useTranslation("admin");
  const [access, setAccess] = useState<Access | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setAccess(null);
    if (!user || !firestore) return;
    const unsubscribe = onSnapshot(
      doc(firestore, "users", user.uid),
      (snapshot) => {
        if (!active) return;
        const data = snapshot.data();
        setAccess({
          uid: user.uid,
          roleId: data ? String(data.roleId || "user") : "",
          allowed: data?.roleId === "admin",
        });
      },
      () => {
        if (!active) return;
        setAccess({
          uid: user.uid,
          roleId: "",
          allowed: false,
          error: "unavailable",
        });
      },
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [user, firestore, attempt]);

  const pending = !!user && !!firestore && access?.uid !== user.uid;
  if (isUserLoading || pending)
    return (
      <div className="grid place-items-center min-h-[50vh]">
        <Loader2 className="animate-spin text-primary" />
      </div>
    );

  if (!user || !access?.allowed) {
    const moderator = access?.roleId === "moderator";
    return (
      <section className="mx-auto my-16 max-w-md text-center rounded-2xl bg-card border p-8 space-y-4">
        <ShieldAlert className="mx-auto text-primary" size={38} />
        <h1 className="font-bold text-2xl">
          {t("layout.accessDenied") || "Access denied"}
        </h1>
        <p className="text-muted-foreground text-sm">
          {access?.error === "unavailable"
            ? lang === "bg"
              ? "Профилът не можа да бъде зареден от базата данни. Проверете връзката и опитайте отново."
              : "Your profile could not be loaded from the database. Check your connection and try again."
            : t("layout.accessDeniedDescription")}
        </p>
        {access?.error && user && (
          <button
            type="button"
            className="rounded-lg bg-primary px-4 py-2 text-primary-foreground"
            onClick={() => setAttempt((n) => n + 1)}
          >
            {lang === "bg" ? "Опитай отново" : "Retry"}
          </button>
        )}
        <Link
          className="inline-block text-primary hover:underline"
          href={moderator ? "/moderator" : user ? "/" : "/login"}
        >
          {moderator
            ? t("layout.moderatorPanel")
            : user
              ? t("layout.goToDashboard")
              : lang === "bg"
                ? "Вход"
                : "Sign in"}
        </Link>
      </section>
    );
  }
  return <AdminShell>{children}</AdminShell>;
}
