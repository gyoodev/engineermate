import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Users, Zap, Cpu, Power } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { communityThreads } from "@/lib/placeholder-data";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type Thread = {
  id: number;
  title: string;
  author: string;
  replies: number;
  lastPost: string;
};

function ThreadList({ threads }: { threads: Thread[] }) {
  return (
    <div className="space-y-4">
      {threads.map((thread) => (
        <Card key={thread.id} className="hover:border-primary/80 transition-colors">
          <CardHeader>
            <CardTitle className="text-lg">{thread.title}</CardTitle>
            <CardDescription className="flex items-center gap-2 pt-1">
              <Avatar className="h-5 w-5">
                <AvatarImage src={`https://picsum.photos/seed/${thread.author}/40/40`} />
                <AvatarFallback>{thread.author.charAt(0)}</AvatarFallback>
              </Avatar>
              {thread.author}
            </CardDescription>
          </CardHeader>
          <CardFooter className="text-sm text-muted-foreground flex justify-between">
            <span>{thread.replies} replies</span>
            <span>Last post: {thread.lastPost}</span>
          </CardFooter>
        </Card>
      ))}
    </div>
  );
}

export default function CommunityPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Users className="w-8 h-8 mr-2 inline-block" />
          Community Forum
        </PageHeaderTitle>
        <PageHeaderDescription>Connect with fellow engineers, share diagrams, and solve problems together.</PageHeaderDescription>
      </PageHeader>
      
      <div className="flex justify-end mb-4">
        <Button>Start New Discussion</Button>
      </div>
      
      <Tabs defaultValue="motors" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="motors"><Zap className="mr-2" /> Motors</TabsTrigger>
          <TabsTrigger value="plcs"><Cpu className="mr-2" /> PLCs</TabsTrigger>
          <TabsTrigger value="powerSystems"><Power className="mr-2" /> Power Systems</TabsTrigger>
        </TabsList>
        <TabsContent value="motors" className="mt-6">
          <ThreadList threads={communityThreads.motors} />
        </TabsContent>
        <TabsContent value="plcs" className="mt-6">
          <ThreadList threads={communityThreads.plcs} />
        </TabsContent>
        <TabsContent value="powerSystems" className="mt-6">
          <ThreadList threads={communityThreads.powerSystems} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
