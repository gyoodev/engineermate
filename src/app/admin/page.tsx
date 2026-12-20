"use client";

import { useEffect, useState } from "react";
import {
  collection,
  getCountFromServer,
  limit,
  orderBy,
  query,
  where,
} from "firebase/firestore";
import { useCollection, useFirestore, useMemoFirebase } from "@/firebase";
import { Dashboard, type Counts } from "@/components/admin/dashboard";

export default function AdminOverviewPage() {
  const db = useFirestore();
  const [counts, setCounts] = useState<Counts>([]);
  const [refresh, setRefresh] = useState(0);
  const [today, setToday] = useState(() => new Date().setHours(0, 0, 0, 0));
  useEffect(() => {
    const timer = setInterval(
      () => setToday(new Date().setHours(0, 0, 0, 0)),
      60000,
    );
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!db) return;
    let active = true;
    setCounts([]);
    const requests = [
      collection(db, "users"),
      query(collection(db, "users"), where("roleId", "==", "mate+")),
      query(
        collection(db, "sessions"),
        where("lastActivityDate", ">", new Date(Date.now() - 300000)),
      ),
      collection(db, "community_threads"),
    ];
    Promise.all(
      requests.map((q) =>
        getCountFromServer(q)
          .then((s) => s.data().count)
          .catch(() => null),
      ),
    ).then((values) => {
      if (active) setCounts(values);
    });
    return () => {
      active = false;
    };
  }, [db, refresh, today]);
  const recentQuery = useMemoFirebase(
    () =>
      db
        ? query(
            collection(db, "payments"),
            orderBy("createdDate", "desc"),
            limit(5),
          )
        : null,
    [db],
  );
  const periodQuery = useMemoFirebase(() => {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return db
      ? query(collection(db, "payments"), where("createdDate", ">=", start))
      : null;
  }, [db, today]);
  const recent = useCollection(recentQuery);
  const period = useCollection(periodQuery);
  return (
    <Dashboard
      counts={counts}
      refresh={() => setRefresh((n) => n + 1)}
      today={today}
      recent={recent.data}
      period={period.data}
      paymentError={!!(recent.error || period.error)}
    />
  );
}
