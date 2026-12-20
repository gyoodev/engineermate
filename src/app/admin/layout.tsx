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
  const [verified, setVerified] = useState<{ uid: string; admin: boolean; code?:string }>();
  const [attempt,setAttempt]=useState(0);
  const adminProfile = !!user && userProfile?.id === user.uid && userProfile?.roleId === "admin";
  useEffect(() => {
    let active = true;
    setVerified(undefined);
    if (!user || !adminProfile) return;
    const account = user;
    async function check() {
      let token = await account.getIdTokenResult(true);
      if (!active) return;
      if (token.claims.admin !== true) {
        const res = await fetch("/api/admin/restore-access",{
          method:"POST",headers:{Authorization:`Bearer ${token.token}`},redirect:"error",
        });
        if (!res.ok) {
          const {code} = await res.json().catch(()=>({code:"server"}));
          if(active)setVerified({uid:account.uid,admin:false,code});
          return;
        }
        token = await account.getIdTokenResult(true);
      }
      if(active)setVerified({uid:account.uid,admin:token.claims.admin===true});
    }
    check().catch(()=>{if(active)setVerified({uid:account.uid,admin:false,code:"session"})});
    return () => {
      active = false;
    };
  }, [user,adminProfile,attempt]);
  if (isUserLoading || isLoading || (user && adminProfile && verified?.uid !== user.uid))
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
          {adminProfile && !verified?.admin
            ? verified?.code==="unlisted"
              ? lang==="bg"?"Липсва право admin. Собственикът на проекта трябва да потвърди този UID в TRUSTED_ADMINS във Vercel.":"Missing admin claim. The project owner must verify this UID in TRUSTED_ADMINS on Vercel."
              : verified?.code==="session"
                ? lang==="bg"?"Сесията не може да бъде обновена. Влезте отново.":"Could not refresh the session. Sign in again."
                : lang==="bg"?"Проверете конфигурацията и правата на Firebase Admin на сървъра.":"Check the server's Firebase Admin configuration and permissions."
            : t("layout.accessDeniedDescription")}
        </p>
        {adminProfile && <div className="space-y-3">
          <code className="block text-xs break-all select-all">UID: {user?.uid}</code>
          <button type="button" className="rounded-lg bg-primary px-4 py-2 text-primary-foreground" onClick={()=>setAttempt(n=>n+1)}>
            {lang==="bg"?"Провери отново":"Retry verification"}
          </button>
        </div>}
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
