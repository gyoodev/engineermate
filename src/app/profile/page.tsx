'use client'

import { useState } from "react";
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { User, Loader2, KeyRound, Star, ShieldCheck, Crown } from "lucide-react";
import { useUser, useFirestore, useDoc, useAuth, useMemoFirebase } from "@/firebase";
import { doc } from "firebase/firestore";
import { sendPasswordResetEmail } from "firebase/auth";
import { useToast } from "@/hooks/use-toast";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";

const roleIconMap: { [key: string]: React.ElementType } = {
  user: Star,
  'mate+': Crown,
  admin: ShieldCheck,
};

const roleNameMap: { [key: string]: string } = {
  user: 'User',
  'mate+': 'Mate+',
  admin: 'Admin',
};


export default function ProfilePage() {
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const auth = useAuth();
  const { toast } = useToast();
  const [language, setLanguage] = useState("en");

  const userProfileRef = useMemoFirebase(() => user ? doc(firestore, "users", user.uid) : null, [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const handlePasswordReset = async () => {
    if (user?.email) {
      try {
        await sendPasswordResetEmail(auth, user.email);
        toast({
          title: "Password Reset Email Sent",
          description: "Check your inbox for a link to reset your password.",
        });
      } catch (error: any) {
        toast({
          variant: "destructive",
          title: "Error Sending Reset Email",
          description: error.message,
        });
      }
    }
  };

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  if (!user || !userProfile) {
    return (
       <div className="container mx-auto px-4 py-8 text-center">
        <p className="mb-4">You need to be logged in to view this page.</p>
        <Link href="/login">
            <Button>Login</Button>
        </Link>
      </div>
    );
  }
  
  const RoleIcon = roleIconMap[userProfile.roleId] || Star;

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>User Profile</PageHeaderTitle>
        <PageHeaderDescription>Manage your account settings and see your contributions.</PageHeaderDescription>
      </PageHeader>
      
      <div className="grid lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1 space-y-8">
          <Card>
            <CardContent className="pt-6 flex flex-col items-center text-center">
              <Avatar className="h-24 w-24 mb-4">
                <AvatarImage src={user.photoURL || `https://picsum.photos/seed/${user.uid}/200/200`} alt={userProfile.name} />
                <AvatarFallback>
                  <User className="h-12 w-12" />
                </AvatarFallback>
              </Avatar>
              <h2 className="text-2xl font-bold font-headline">{userProfile.name}</h2>
              <p className="text-muted-foreground">{userProfile.email}</p>
              <Badge className="mt-2">
                <RoleIcon className="w-3 h-3 mr-1" />
                {roleNameMap[userProfile.roleId] || 'User'}
              </Badge>
            </CardContent>
             <CardContent>
                <div className="text-sm space-y-2 text-left">
                    <p><strong>Job Type:</strong> {userProfile.jobType}</p>
                    <p><strong>Area of Expertise:</strong> {userProfile.area}</p>
                    <p><strong>Country:</strong> {userProfile.country}</p>
                </div>
            </CardContent>
          </Card>
           <Card>
            <CardHeader>
              <CardTitle>Subscription</CardTitle>
            </CardHeader>
            <CardContent>
                <p className="text-muted-foreground mb-4 text-sm">You are currently on the <span className="font-semibold text-primary">{roleNameMap[userProfile.roleId] || 'User'}</span> plan.</p>
                {userProfile.roleId !== 'mate+' && userProfile.roleId !== 'admin' && (
                    <Button className="w-full">
                        <Crown className="mr-2"/>
                        Upgrade to Mate+
                    </Button>
                )}
                 {userProfile.roleId === 'mate+' && (
                    <Button variant="outline" className="w-full">Manage Subscription</Button>
                )}
            </CardContent>
          </Card>
        </div>
        <div className="lg:col-span-2 space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Settings</CardTitle>
              <CardDescription>Adjust your application preferences.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
               <div className="space-y-2">
                <Button variant="outline">Edit Profile</Button>
                 <p className="text-sm text-muted-foreground">
                  Update your name, job type, and other profile information.
                </p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="language">Language</Label>
                <Select value={language} onValueChange={setLanguage}>
                  <SelectTrigger className="w-[280px]">
                    <SelectValue placeholder="Select a language" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="en">English</SelectItem>
                    <SelectItem value="bg">Български (Bulgarian)</SelectItem>
                  </SelectContent>
                </Select>
                 <p className="text-sm text-muted-foreground">
                  Change the display language of the application.
                </p>
              </div>
            </CardContent>
          </Card>
           <Card>
            <CardHeader>
                <CardTitle className="flex items-center"><KeyRound className="mr-2"/> Security</CardTitle>
                <CardDescription>Manage your account security settings.</CardDescription>
            </CardHeader>
            <CardContent>
                 <Button variant="outline" onClick={handlePasswordReset}>Request Password Reset</Button>
                 <p className="text-sm text-muted-foreground mt-2">
                  A password reset link will be sent to your registered email address.
                </p>
            </CardContent>
           </Card>
        </div>
      </div>
    </div>
  );
}
