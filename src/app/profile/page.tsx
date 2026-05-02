'use client'

import { useState, useMemo } from "react";
import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { PageHeader } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, User, Copy } from "lucide-react";
import { useUser, useFirestore, useCollection } from "@/firebase";
import { collection, query, where, orderBy } from "firebase/firestore";
import { useToast } from "@/hooks/use-toast";
import { useUserRole } from "@/hooks/useUserRole";

const EditProfileDialog = dynamic(() =>
    import('@/components/profile/edit-profile-dialog').then(mod => mod.EditProfileDialog),
    { loading: () => <Loader2 className="animate-spin" /> }
);

function ProfilePageContent() {
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const { userProfile, isLoading: isRoleLoading } = useUserRole();

    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);

    // ✅ HARD GUARD — nothing runs before auth is ready
    if (isUserLoading || isRoleLoading) {
        return (
            <div className="flex justify-center items-center h-96">
                <Loader2 className="animate-spin h-10 w-10" />
            </div>
        );
    }

    if (!user) {
        return <p className="text-center mt-10">Not logged in</p>;
    }

    // ✅ SAFE QUERIES (only run when user exists)
    const userThreadsQuery = useMemo(() => {
        if (!firestore) return null;
        return query(
            collection(firestore, 'community_threads'),
            where('authorId', '==', user.uid),
            orderBy('createdDate', 'desc')
        );
    }, [firestore, user.uid]);

    const userPaymentsQuery = useMemo(() => {
        if (!firestore) return null;
        return query(
            collection(firestore, 'payments'),
            where('userId', '==', user.uid),
            orderBy('createdDate', 'desc')
        );
    }, [firestore, user.uid]);

    const userSubscriptionsQuery = useMemo(() => {
        if (!firestore) return null;
        return query(
            collection(firestore, 'subscriptions'),
            where('userId', '==', user.uid),
            orderBy('endDate', 'desc')
        );
    }, [firestore, user.uid]);

    // ✅ SAFE HOOK USAGE
    const { data: userThreads } = useCollection(userThreadsQuery);
    const { data: userPayments } = useCollection(userPaymentsQuery);
    const { data: userSubscriptions } = useCollection(userSubscriptionsQuery);

    const handleCopyUid = () => {
        navigator.clipboard.writeText(user.uid);
        toast({ title: "UID copied" });
    };

    return (
        <div className="container mx-auto py-8 space-y-6">

            <Card>
                <CardContent className="flex flex-col items-center pt-6">
                    <Avatar className="h-24 w-24 mb-4">
                        {user.photoURL && <AvatarImage src={user.photoURL} />}
                        <AvatarFallback>
                            <User />
                        </AvatarFallback>
                    </Avatar>

                    <h2 className="text-2xl font-bold">
                        {userProfile?.name || "No Name"}
                    </h2>

                    <p className="text-muted-foreground">
                        {user.email}
                    </p>

                    <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs font-mono">
                            {user.uid.slice(0, 10)}...
                        </span>
                        <Button size="icon" variant="ghost" onClick={handleCopyUid}>
                            <Copy className="h-4 w-4" />
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* THREADS */}
            <Card>
                <CardHeader>
                    <CardTitle>My Posts</CardTitle>
                </CardHeader>
                <CardContent>
                    {userThreads?.map(thread => (
                        <div key={thread.id}>{thread.title}</div>
                    ))}
                </CardContent>
            </Card>

            {/* PAYMENTS */}
            <Card>
                <CardHeader>
                    <CardTitle>Payments</CardTitle>
                </CardHeader>
                <CardContent>
                    {userPayments?.map(p => (
                        <div key={p.id}>
                            {p.amount} {p.currency}
                        </div>
                    ))}
                </CardContent>
            </Card>

            {/* SUBSCRIPTIONS */}
            <Card>
                <CardHeader>
                    <CardTitle>Subscriptions</CardTitle>
                </CardHeader>
                <CardContent>
                    {userSubscriptions?.map(s => (
                        <div key={s.id}>
                            {s.status}
                        </div>
                    ))}
                </CardContent>
            </Card>
        </div>
    );
}

export default function ProfilePage() {
    return (
        <Suspense fallback={<Loader2 className="animate-spin" />}>
            <ProfilePageContent />
        </Suspense>
    );
}