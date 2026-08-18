'use client';

import { useState, useMemo, Suspense } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';
import { Users, Zap, Cpu, Power, MessageSquare, Plus, Loader2, AlertCircle, Info, ChevronRight, Folder, Star, Crown, ShieldCheck, Eye, ThumbsUp } from 'lucide-react';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useCollection, useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, serverTimestamp, addDoc, doc, where } from 'firebase/firestore';
import Link from 'next/link';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { useSearchParams } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { useTranslation } from '@/hooks/use-translation';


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
  const { t } = useTranslation('community');

  const form = useForm<z.infer<typeof newThreadSchema>>({
    resolver: zodResolver(newThreadSchema),
    defaultValues: {
      title: '',
      content: '',
    },
  });

  const { mainCategories, subCategoriesByParent } = useMemo(() => {
      if (!categories) return { mainCategories: [], subCategoriesByParent: new Map() };
      const main: any[] = [];
      const subByParent = new Map<string, any[]>();
      categories.forEach(cat => {
          if (cat.parentId) {
              const parentSubs = subByParent.get(cat.parentId) || [];
              parentSubs.push(cat);
              subByParent.set(cat.parentId, parentSubs);
          } else {
              main.push(cat);
          }
      });
      return { mainCategories: main, subCategoriesByParent: subByParent };
  }, [categories]);

  async function onSubmit(values: z.infer<typeof newThreadSchema>) {
    if (!user) {
      toast({ variant: 'destructive', title: t('toast.authRequired'), description: t('toast.authRequiredDescription') });
      return;
    }
    setLoading(true);
    try {
      const threadsCollection = collection(firestore, 'community_threads');
      const newThread = {
        numericId: Date.now(),
        title: values.title,
        content: values.content,
        categoryId: values.categoryId,
        authorId: user.uid,
        createdDate: serverTimestamp(),
        commentCount: 0,
        viewCount: 0,
        likeCount: 0,
      };
      await addDoc(threadsCollection, newThread);
      toast({ title: t('toast.successTitle'), description: t('toast.successDescription') });
      onFormSubmit();
      form.reset();
    } catch (error: any) {
      toast({ variant: 'destructive', title: t('toast.errorTitle'), description: error.message || t('toast.errorDescription') });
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
              <FormLabel>{t('form.title')}</FormLabel>
              <FormControl>
                <Input placeholder={t('form.titlePlaceholder')} {...field} />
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
              <FormLabel>{t('form.category')}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={t('form.categoryPlaceholder')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {mainCategories.map(mainCat => (
                    subCategoriesByParent.has(mainCat.id) && (
                      <div key={mainCat.id}>
                        <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground">{mainCat.name}</div>
                        {subCategoriesByParent.get(mainCat.id)?.map((subCat: any) => (
                          <SelectItem key={subCat.id} value={subCat.id} className="pl-8">{subCat.name}</SelectItem>
                        ))}
                      </div>
                    )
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
              <FormLabel>{t('form.content')}</FormLabel>
              <FormControl>
                <Textarea placeholder={t('form.contentPlaceholder')} rows={6} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : t('form.submit')}
        </Button>
      </form>
    </Form>
  );
}

const CategoryIcon = ({ categoryId }: { categoryId: string }) => {
    switch (categoryId) {
        case 'motors': return <Zap className="w-5 h-5" />;
        case 'plcs': return <Cpu className="w-5 h-5" />;
        case 'power-systems': return <Power className="w-5 h-5" />;
        default: return <Folder className="w-5 h-5" />;
    }
};

function isToday(date: Date) {
    const today = new Date();
    return date.getDate() === today.getDate() &&
           date.getMonth() === today.getMonth() &&
           date.getFullYear() === today.getFullYear();
}

function CategoryCard({ category, subCategories, threads, threadCounts }: { category: any, subCategories: any[], threads: any[], threadCounts: Map<string, number> }) {
    const { t } = useTranslation('community');
    const latestThread = useMemo(() => {
        if (!threads || !subCategories) return null;
        
        const subCategoryIds = new Set(subCategories.map(sub => sub.id));

        const latest = threads
            .filter(thread => subCategoryIds.has(thread.categoryId) && thread.createdDate && isToday(thread.createdDate.toDate()))
            .sort((a, b) => b.createdDate.seconds - a.createdDate.seconds)[0];

        return latest;
    }, [subCategories, threads]);

    const totalThreads = useMemo(() => {
        return subCategories.reduce((acc, sub) => acc + (threadCounts.get(sub.id) || 0), 0);
    }, [subCategories, threadCounts]);


    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <CategoryIcon categoryId={category.id} />
                        <span className="text-xl">{category.name}</span>
                    </div>
                    <Badge variant="outline">{totalThreads} {totalThreads === 1 ? t('threadCount.one') : t('threadCount.other')}</Badge>
                </CardTitle>
                <CardDescription>{category.description}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <div className="space-y-2">
                    {subCategories.map(sub => (
                        <Link href={`/community?category=${sub.id}`} key={sub.id} className="flex items-center justify-between p-2 -mx-2 rounded-md hover:bg-muted">
                            <div className="flex items-center gap-3">
                                <ChevronRight className="w-4 h-4 text-muted-foreground" />
                                <span className="font-medium">{sub.name}</span>
                            </div>
                            <Badge variant="secondary">{threadCounts.get(sub.id) || 0}</Badge>
                        </Link>
                    ))}
                </div>
                {latestThread && (
                    <>
                        <Separator />
                        <Link href={`/community/${latestThread.numericId}`} className="flex items-center justify-between p-2 -mx-2 rounded-md hover:bg-muted">
                            <div className="flex items-center truncate">
                                <span className="text-sm text-muted-foreground mr-2 shrink-0">{t('latestPost')}</span>
                                <span className="truncate text-sm font-medium">{latestThread.title}</span>
                            </div>
                            <Badge variant="destructive">{t('newPost')}</Badge>
                        </Link>
                    </>
                )}
                 {!latestThread && subCategories.length > 0 && (
                     <p className="text-sm text-muted-foreground text-center pt-2">{t('noNewPosts')}</p>
                )}
            </CardContent>
        </Card>
    );
}

const roleColorMap: { [key: string]: string } = {
  'mate+': 'text-role-mateplus',
  moderator: 'text-primary',
  admin: 'text-destructive',
};

const roleIconMap: { [key: string]: React.ElementType } = {
  user: Star,
  'mate+': Crown,
  moderator: ShieldCheck,
  admin: ShieldCheck,
};

const getInitials = (name: string) => {
    const names = name.split(' ');
    const initials = names.map(n => n[0]).join('');
    return initials.toUpperCase();
}

function ThreadListItem({ thread }: { thread: any }) {
  const { user } = useUser();
  const firestore = useFirestore();
  const authorRef = useMemoFirebase(() => (firestore && user) ? doc(firestore, 'users', thread.authorId) : null, [firestore, thread.authorId, user]);
  const { data: author } = useDoc(authorRef);
  
  const authorName = user && author ? (author.name || 'Loading...') : 'EngineerMate_User';
  const RoleIcon = user && author ? roleIconMap[author.roleId] || Star : null;
  const roleColorClass = user && author ? roleColorMap[author.roleId] : '';

  return (
    <Link href={`/community/${thread.numericId}`} key={thread.id}>
      <Card className="hover:border-primary/80 transition-colors cursor-pointer">
        <CardHeader>
          <CardTitle className="text-lg">{thread.title}</CardTitle>
          <CardDescription className="flex items-center gap-2 pt-1">
            <Avatar className="h-5 w-5">
              {author?.photoURL && <AvatarImage src={author.photoURL} />}
              <AvatarFallback className="text-xs">
                {author?.name ? getInitials(author.name) : 'EM'}
              </AvatarFallback>
            </Avatar>
            <div className="flex items-center gap-1">
                {RoleIcon && <RoleIcon className={cn("w-3.5 h-3.5", roleColorClass)} />}
                <span className={cn(roleColorClass, 'font-semibold')}>{authorName}</span>
            </div>
          </CardDescription>
        </CardHeader>
        <CardFooter className="text-sm text-muted-foreground flex justify-between">
          <div className="flex gap-4">
            <span className="flex items-center gap-1"><MessageSquare className="inline w-4 h-4" />{thread.commentCount || 0}</span>
            <span className="flex items-center gap-1"><ThumbsUp className="inline w-4 h-4" />{thread.likeCount || 0}</span>
            <span className="flex items-center gap-1"><Eye className="inline w-4 h-4" />{thread.viewCount || 0}</span>
          </div>
          <span>{thread.createdDate ? new Date(thread.createdDate.seconds * 1000).toLocaleDateString() : 'Just now'}</span>
        </CardFooter>
      </Card>
    </Link>
  )
}

function ThreadList({ categoryId }: { categoryId: string | null }) {
    const firestore = useFirestore();
    const { t } = useTranslation('community');
    const threadsQuery = useMemoFirebase(() => {
        if (!firestore || !categoryId) return null;
        return query(collection(firestore, 'community_threads'), where('categoryId', '==', categoryId));
    }, [firestore, categoryId]);

    const { data: threads, isLoading } = useCollection(threadsQuery);

    if (isLoading) {
        return <div className="flex justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>;
    }

    if (!threads || threads.length === 0) {
        return <p className="text-muted-foreground text-center py-8">{t('noThreads')}</p>;
    }
  return (
    <div className="space-y-4">
      {threads.map((thread) => <ThreadListItem key={thread.id} thread={thread} />)}
    </div>
  );
}


function CommunityPageContent() {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category');
  
  const firestore = useFirestore();
  const { user } = useUser();
  const [openNewThread, setOpenNewThread] = useState(false);
  const { t } = useTranslation('community');

  const categoriesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'thread_categories') : null, [firestore]);
  const { data: categories, isLoading: categoriesLoading } = useCollection(categoriesQuery);
  
  const allThreadsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'community_threads')) : null, [firestore]);
  const { data: threads, isLoading: threadsLoading } = useCollection(allThreadsQuery);
  
  const { mainCategories, subCategoriesByParent, allCategoriesById, threadCounts } = useMemo(() => {
      if (!categories || !threads) return { mainCategories: [], subCategoriesByParent: new Map(), allCategoriesById: new Map(), threadCounts: new Map() };
      
      const main: any[] = [];
      const subByParent = new Map<string, any[]>();
      const byId = new Map<string, any>();
      const counts = new Map<string, number>();

      threads.forEach(thread => {
          if (thread.categoryId) {
              counts.set(thread.categoryId, (counts.get(thread.categoryId) || 0) + 1);
          }
      });

      categories.forEach(cat => {
          byId.set(cat.id, cat);
          if (cat.parentId) {
              const parentSubs = subByParent.get(cat.parentId) || [];
              parentSubs.push(cat);
              subByParent.set(cat.parentId, parentSubs);
          } else {
              main.push(cat);
          }
      });
      return { mainCategories: main, subCategoriesByParent: subByParent, allCategoriesById: byId, threadCounts: counts };
  }, [categories, threads]);

  const handleFormSubmit = () => {
    setOpenNewThread(false);
  }

  const selectedCategory = categoryParam ? allCategoriesById.get(categoryParam) : null;
  const parentCategory = selectedCategory?.parentId ? allCategoriesById.get(selectedCategory.parentId) : null;

  const renderContent = () => {
    if (categoriesLoading || (threadsLoading && !categoryParam)) { // Only show main loader if not viewing a specific category
      return <div className="flex justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>;
    }
    
    if (!categories || categories.length === 0) {
      return (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription>
            {t('noCategories')}
          </AlertDescription>
        </Alert>
      );
    }

    if (categoryParam) {
        return (
            <div>
                 <Breadcrumb className="mb-4">
                    <BreadcrumbList>
                        <BreadcrumbItem>
                            <BreadcrumbLink asChild>
                                <Link href="/community">{t('backToForum')}</Link>
                            </BreadcrumbLink>
                        </BreadcrumbItem>
                        {parentCategory && (
                            <>
                                <BreadcrumbSeparator />
                                <BreadcrumbItem>
                                     <BreadcrumbLink asChild>
                                        <Link href="/community">{parentCategory.name}</Link>
                                    </BreadcrumbLink>
                                </BreadcrumbItem>
                            </>
                        )}
                         <BreadcrumbSeparator />
                        <BreadcrumbItem>
                            <BreadcrumbPage>{selectedCategory?.name}</BreadcrumbPage>
                        </BreadcrumbItem>
                    </BreadcrumbList>
                </Breadcrumb>
                <h2 className="text-2xl font-bold mb-4">{t('categoryThreadsTitle', { categoryName: selectedCategory?.name })}</h2>
                <ThreadList categoryId={categoryParam || null} />
            </div>
        )
    }

    return (
        <div className="grid md:grid-cols-2 gap-6">
            {mainCategories.map(cat => (
                <CategoryCard key={cat.id} category={cat} subCategories={subCategoriesByParent.get(cat.id) || []} threads={threads || []} threadCounts={threadCounts}/>
            ))}
        </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Users className="w-8 h-8 mr-2 inline-block" />
          {t('title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('description')}</PageHeaderDescription>
      </PageHeader>
      
      <div className="flex justify-end mb-4">
        {user ? (
          <Dialog open={openNewThread} onOpenChange={setOpenNewThread}>
            <DialogTrigger asChild>
              <Button disabled={!categories || categories.length === 0}>
                <Plus className="mr-2" /> {t('startDiscussion')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t('startDiscussion')}</DialogTitle>
                <DialogDescription>
                  {t('startDiscussionDescription')}
                </DialogDescription>
              </DialogHeader>
              {categories && <NewThreadForm categories={categories} onFormSubmit={handleFormSubmit} />}
            </DialogContent>
          </Dialog>
        ) : (
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>{t('startDiscussionGuestTitle')}</AlertTitle>
            <AlertDescription>
              {t('startDiscussionGuestDescription')}{' '}
              <Link href="/login" className="font-semibold text-primary hover:underline">{t('loginLink')}</Link> {t('or')} <Link href="/register" className="font-semibold text-primary hover:underline">{t('registerLink')}</Link>.
            </AlertDescription>
          </Alert>
        )}
      </div>
      
      {renderContent()}

    </div>
  );
}

export default function CommunityPage() {
  return (
    <Suspense fallback={<div className="container mx-auto px-4 py-8 flex justify-center"><Loader2 className="animate-spin h-8 w-8" /></div>}>
      <CommunityPageContent />
    </Suspense>
  )
}
