
'use client'

import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ModeratorPage() {
    const router = useRouter();
    useEffect(() => {
        router.replace('/moderator/reports');
    }, [router]);

    return null;
}
