'use client';

import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';
import { Users, Zap, Cpu, Power, MessageSquare, Plus, Loader2, AlertCircle, Info } from 'lucide-react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useCollection, useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, where, serverTimestamp, addDoc } from 'firebase/firestore';
import Link from 'next/link';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useRouter } from 'next/navigation';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { Alert, AlertDescription } from '@/components/ui/alert';

const newThreadSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters long.'),
  content: z.string().min(10, 'Content must be at least 10 characters long.'),
  categoryId: z.string({ required_error: 'Please select a category.' }),
});

function NewThreadForm({ categories, onFormSubmit }: { categories: any[], onFormSubmit: () => void }) {
  const [loading, setLoading] = useState(false);
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const router = useRouter();

  const form = useForm<z.infer<typeof newThreadSchema>>({
    resolver: zodResolver(newThreadSchema),
    defaultValues: {
      title: '',
      content: '',
    },
  });

  async function onSubmit(values: z.infer<typeof newThreadSchema>) {
    if (!user) {
      toast({ variant: 'destructive', title: 'Authentication required', description: 'You must be logged in to create a thread.' });
      return;
    }
    setLoading(true);
    try {
      const threadsCollection = collection(firestore, 'community_threads');
      const newThread = {
        title: values.title,
        content: values.content,
        categoryId: values.categoryId,
        authorId: user.uid,
        createdDate: serverTimestamp(),
      };
      await addDocumentNonBlocking(threadsCollection, newThread);
      toast({ title: 'Success!', description: 'Your discussion has been posted.' });
      onFormSubmit();
      form.reset();
      // router.refresh(); // This might not be needed with realtime updates
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message || 'Could not post your discussion.' });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input placeholder="Enter a descriptive title for your discussion" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="categoryId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Category</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a category" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Content</FormLabel>
              <FormControl>
                <Textarea placeholder="Explain your topic in detail..." rows={6} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : 'Post Discussion'}
        </Button>
      </form>
    </Form>
  );
}

function ThreadList({ threads, users }: { threads: any[], users: any[] }) {
    if (threads.length === 0) {
        return <p className="text-muted-foreground text-center py-8">No discussions in this category yet.</p>;
    }
  return (
    <div className="space-y-4">
      {threads.map((thread) => {
        const author = users.find(u => u.id === thread.authorId);
        return (
          <Link href={`/community/${thread.id}`} key={thread.id}>
            <Card className="hover:border-primary/80 transition-colors cursor-pointer">
              <CardHeader>
                <CardTitle className="text-lg">{thread.title}</CardTitle>
                <CardDescription className="flex items-center gap-2 pt-1">
                  <Avatar className="h-5 w-5">
                    <AvatarImage src={`https://picsum.photos/seed/${author?.id}/40/40`} />
                    <AvatarFallback>{author?.name?.charAt(0) || 'U'}</AvatarFallback>
                  </Avatar>
                  {author?.name || 'Unknown User'}
                </CardDescription>
              </CardHeader>
              <CardFooter className="text-sm text-muted-foreground flex justify-between">
                <span><MessageSquare className="inline w-4 h-4 mr-1" />{thread.commentCount || 0} comments</span>
                <span>{thread.createdDate ? new Date(thread.createdDate.seconds * 1000).toLocaleDateString() : 'Just now'}</span>
              </CardFooter>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}

const CategoryIcon = ({ categoryId }: { categoryId: string }) => {
    switch (categoryId) {
        case 'motors': return <Zap className="mr-2" />;
        case 'plcs': return <Cpu className="mr-2" />;
        case 'power-systems': return <Power className="mr-2" />;
        default: return <Users className="mr-2" />;
    }
};

export default function CommunityPage() {
  const { user } = useUser();
  const firestore = useFirestore();
  const [openNewThread, setOpenNewThread] = useState(false);

  const categoriesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'thread_categories') : null, [firestore]);
  const { data: categories, isLoading: categoriesLoading } = useCollection(categoriesQuery);

  const threadsQuery = useMemoFirebase(() => firestore ? collection(firestore, 'community_threads') : null, [firestore]);
  const { data: threads, isLoading: threadsLoading } = useCollection(threadsQuery);

  const usersQuery = useMemoFirebase(() => (firestore && user) ? collection(firestore, 'users') : null, [firestore, user]);
  const { data: users, isLoading: usersLoading } = useCollection(usersQuery);

  const [activeTab, setActiveTab] = useState<string | undefined>(undefined);

  if (categories && !activeTab && categories.length > 0) {
    setActiveTab(categories[0]?.id);
  }

  const filteredThreads = useMemo(() => {
    if (!threads) return [];
    if (!activeTab && categories && categories.length > 0) {
      return threads.filter(thread => thread.categoryId === categories[0].id);
    }
    return threads.filter(thread => thread.categoryId === activeTab);
  }, [threads, activeTab, categories]);

  const handleFormSubmit = () => {
    setOpenNewThread(false);
  }

  const renderContent = () => {
    if (categoriesLoading) {
      return <div className="flex justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>;
    }
    
    if (!categories || categories.length === 0) {
      return (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            No community categories found. An administrator needs to create them before discussions can be started.
          </AlertDescription>
        </Alert>
      );
    }

    return (
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-1 sm:grid-cols-3">
           {categories?.map(cat => (
              <TabsTrigger key={cat.id} value={cat.id}>
                  <CategoryIcon categoryId={cat.id} /> {cat.name}
              </TabsTrigger>
           ))}
        </TabsList>
        {categories?.map(cat => (
           <TabsContent key={cat.id} value={cat.id} className="mt-6">
              {threadsLoading || usersLoading ? <div className="flex justify-center"><Loader2 className="animate-spin h-8 w-8" /></div> : <ThreadList threads={filteredThreads} users={users || []} />}
           </TabsContent>
        ))}
      </Tabs>
    );
  }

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
        {user ? (
          <Dialog open={openNewThread} onOpenChange={setOpenNewThread}>
            <DialogTrigger asChild>
              <Button disabled={!categories || categories.length === 0}>
                <Plus className="mr-2" /> Start New Discussion
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Start a New Discussion</DialogTitle>
                <DialogDescription>
                  Share your knowledge or ask a question to the community.
                </DialogDescription>
              </DialogHeader>
              {categories && <NewThreadForm categories={categories} onFormSubmit={handleFormSubmit} />}
            </DialogContent>
          </Dialog>
        ) : (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              If you want to start a discussion, please <Link href="/login" className="font-semibold text-primary hover:underline">login</Link> or <Link href="/register" className="font-semibold text-primary hover:underline">register</Link>.
            </AlertDescription>
          </Alert>
        )}
      </div>
      
      {renderContent()}

    </div>
  );
}
