"use client";

import { useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { Loader2, ShieldAlert } from "lucide-react";
import { useUser } from "@/firebase";
import { useUserRole } from "@/hooks/useUserRole";
import { useTranslation } from "@/hooks/use-translation";
import { AdminShell } from "@/components/admin/shell";
import "./admin.css";

export default function AdminLayout({ children }: { children: ReactNode }) {
  const { user, isUserLoading } = useUser();
  const { userProfile, isLoading } = useUserRole();
  const { t, lang } = useTranslation("admin");
  const [verified, setVerified] = useState<{ uid: string; admin: boolean }>();
  useEffect(() => {
    let active = true;
    if (user)
      user
        .getIdTokenResult()
        .then(({ claims }) => {
          if (active)
            setVerified({ uid: user.uid, admin: claims.admin === true });
        })
        .catch(() => {
          if (active) setVerified({ uid: user.uid, admin: false });
        });
    return () => {
      active = false;
    };
  }, [user]);
  if (isUserLoading || isLoading || (user && verified?.uid !== user.uid))
    return (
      <div className="grid place-items-center min-h-[50vh]">
        <Loader2 className="animate-spin text-primary" />
      </div>
    );
  if (
    !user ||
    !verified?.admin ||
    userProfile?.roleId !== "admin" ||
    userProfile.id !== user.uid
  ) {
    const moderator = userProfile?.roleId === "moderator";
    return (
      <section className="mx-auto my-16 max-w-md text-center rounded-2xl bg-card border p-8 space-y-4">
        <ShieldAlert className="mx-auto text-primary" size={38} />
        <h1 className="font-bold text-2xl">
          {t("layout.accessDenied") || "Access denied"}
        </h1>
        <p className="text-muted-foreground text-sm">
          {userProfile?.roleId === "admin" && !verified?.admin
            ? lang === "bg"
              ? "Влезте отново. Ако проблемът остане, проверете правото admin във Firebase Authentication."
              : "Sign in again. If access is still denied, check the admin claim in Firebase Authentication."
            : t("layout.accessDeniedDescription")}
        </p>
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
