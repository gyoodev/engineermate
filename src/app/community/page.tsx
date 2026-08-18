'use client';

import React, { useState, useMemo, Suspense, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';
import {
  Users,
  Zap,
  Cpu,
  Power,
  MessageSquare,
  Plus,
  Loader2,
  AlertCircle,
  Info,
  ChevronRight,
  Folder,
  Star,
  Crown,
  ShieldCheck,
  Eye,
  ThumbsUp,
  Search,
  CheckCircle2,
  Bookmark,
  TrendingUp,
  HelpCircle,
  Sparkles,
  Share2,
  Tag,
  ArrowRight,
  SlidersHorizontal
} from 'lucide-react';
import { Card, CardDescription, CardFooter, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useCollection, useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, serverTimestamp, addDoc, doc, where, orderBy } from 'firebase/firestore';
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
  tag: z.string().optional(),
});

function NewThreadForm({ categories, onFormSubmit }: { categories: any[]; onFormSubmit: () => void }) {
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
      tag: 'General',
    },
  });

  const { mainCategories, subCategoriesByParent } = useMemo(() => {
    if (!categories) return { mainCategories: [], subCategoriesByParent: new Map() };
    const main: any[] = [];
    const subByParent = new Map<string, any[]>();
    categories.forEach((cat) => {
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
      toast({
        variant: 'destructive',
        title: t('toast.authRequired'),
        description: t('toast.authRequiredDescription'),
      });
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
        tag: values.tag || 'General',
        authorId: user.uid,
        createdDate: serverTimestamp(),
        commentCount: 0,
        viewCount: 0,
        likeCount: 0,
        isSolved: false,
      };
      await addDoc(threadsCollection, newThread);
      toast({ title: t('toast.successTitle'), description: t('toast.successDescription') });
      onFormSubmit();
      form.reset();
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('toast.errorTitle'),
        description: error.message || t('toast.errorDescription'),
      });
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
        <div className="grid grid-cols-2 gap-3">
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
                    {mainCategories.map((mainCat) => (
                      <React.Fragment key={mainCat.id}>
                        {subCategoriesByParent.has(mainCat.id) && (
                          <div key={mainCat.id}>
                            <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                              {mainCat.name}
                            </div>
                            {subCategoriesByParent.get(mainCat.id)?.map((subCat: any) => (
                              <SelectItem key={subCat.id} value={subCat.id} className="pl-6">
                                {subCat.name}
                              </SelectItem>
                            ))}
                          </div>
                        )}
                      </React.Fragment>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          <FormField
            control={form.control}
            name="tag"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('form.tag') || 'Topic Tag'}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value || 'General'}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder={t('form.tagPlaceholder') || 'Select topic tag'} />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="General">General Discussion</SelectItem>
                    <SelectItem value="Troubleshooting">Troubleshooting</SelectItem>
                    <SelectItem value="Electrical">Electrical & Power</SelectItem>
                    <SelectItem value="PLC-Automation">PLC & Automation</SelectItem>
                    <SelectItem value="Mechanical">Mechanical & Pumps</SelectItem>
                    <SelectItem value="Maintenance">Predictive Maintenance</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="content"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('form.content')}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Describe your technical question, telemetry values, or maintenance scenario..."
                  rows={6}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={loading} className="w-full font-semibold">
          {loading ? <Loader2 className="animate-spin" /> : t('form.submit')}
        </Button>
      </form>
    </Form>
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
  const initials = names.map((n) => n[0]).join('');
  return initials.toUpperCase();
};

function ThreadListItem({
  thread,
  isBookmarked,
  onToggleBookmark,
}: {
  thread: any;
  isBookmarked: boolean;
  onToggleBookmark: (id: string, e: React.MouseEvent) => void;
}) {
  const { user } = useUser();
  const firestore = useFirestore();
  const authorRef = useMemoFirebase(
    () => (firestore && user ? doc(firestore, 'users', thread.authorId) : null),
    [firestore, thread.authorId, user]
  );
  const { data: author } = useDoc(authorRef);

  const authorName = user && author ? author.name || 'Engineer' : 'EngineerMate_User';
  const RoleIcon = user && author ? roleIconMap[author.roleId] || Star : null;
  const roleColorClass = user && author ? roleColorMap[author.roleId] : '';

  return (
    <Link href={`/community/${thread.numericId}`} key={thread.id} className="block group">
      <Card className="glass-card hover:border-primary/60 transition-all duration-200 cursor-pointer">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1.5 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                {thread.isSolved && (
                  <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> Solved
                  </Badge>
                )}
                {thread.tag && (
                  <Badge variant="secondary" className="text-[10px] font-mono">
                    #{thread.tag}
                  </Badge>
                )}
                {thread.likeCount >= 5 && (
                  <Badge variant="outline" className="text-primary border-primary/30 text-[10px] flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> Trending
                  </Badge>
                )}
              </div>
              <CardTitle className="text-base font-semibold group-hover:text-primary transition-colors leading-snug">
                {thread.title}
              </CardTitle>
            </div>
            <Button
              variant="ghost"
              size="icon"
              className={cn(
                "h-8 w-8 text-muted-foreground hover:text-primary transition-colors flex-shrink-0",
                isBookmarked && "text-primary fill-primary"
              )}
              onClick={(e) => onToggleBookmark(String(thread.numericId || thread.id), e)}
              title={isBookmarked ? "Remove Bookmark" : "Save Thread"}
            >
              <Bookmark className={cn("w-4 h-4", isBookmarked && "fill-current")} />
            </Button>
          </div>
          <CardDescription className="flex items-center gap-2 pt-1">
            <Avatar className="h-5 w-5">
              {author?.photoURL && <AvatarImage src={author.photoURL} />}
              <AvatarFallback className="text-[10px]">{author?.name ? getInitials(author.name) : 'EM'}</AvatarFallback>
            </Avatar>
            <div className="flex items-center gap-1.5 text-xs">
              {RoleIcon && <RoleIcon className={cn("w-3 h-3", roleColorClass)} />}
              <span className={cn(roleColorClass, 'font-medium')}>{authorName}</span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">
                {thread.createdDate ? new Date(thread.createdDate.seconds * 1000).toLocaleDateString() : 'Just now'}
              </span>
            </div>
          </CardDescription>
        </CardHeader>
        <CardFooter className="text-xs text-muted-foreground flex justify-between pt-0 pb-3 border-t border-border/40 mt-1 pt-2.5">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5 text-primary" />
              <strong className="text-foreground font-semibold">{thread.commentCount || 0}</strong> replies
            </span>
            <span className="flex items-center gap-1">
              <ThumbsUp className="w-3.5 h-3.5" />
              <span>{thread.likeCount || 0}</span>
            </span>
            <span className="flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" />
              <span>{thread.viewCount || 0}</span>
            </span>
          </div>
          <span className="text-primary font-medium flex items-center group-hover:translate-x-0.5 transition-transform text-[11px]">
            Join Discussion <ArrowRight className="w-3 h-3 ml-1" />
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}

function CommunityPageContent() {
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category');

  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const [openNewThread, setOpenNewThread] = useState(false);
  const { t } = useTranslation('community');

  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'trending' | 'solved' | 'unanswered' | 'saved'>('all');
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem('em_bookmarked_threads');
      if (saved) setBookmarkedIds(JSON.parse(saved));
    } catch {
      // Ignore localStorage errors
    }
  }, []);

  const handleToggleBookmark = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setBookmarkedIds((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem('em_bookmarked_threads', JSON.stringify(next));
      } catch {}
      toast({
        title: exists ? 'Bookmark Removed' : 'Thread Bookmarked',
        description: exists ? 'Thread removed from your saved list.' : 'Thread saved for quick reference.',
      });
      return next;
    });
  };

  const categoriesQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'thread_categories') : null),
    [firestore]
  );
  const { data: categories, isLoading: categoriesLoading } = useCollection(categoriesQuery);

  const allThreadsQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'community_threads')) : null),
    [firestore]
  );
  const { data: threads, isLoading: threadsLoading } = useCollection(allThreadsQuery);

  const { mainCategories, subCategoriesByParent, allCategoriesById, threadCounts } = useMemo(() => {
    if (!categories || !threads)
      return {
        mainCategories: [],
        subCategoriesByParent: new Map(),
        allCategoriesById: new Map(),
        threadCounts: new Map(),
      };

    const main: any[] = [];
    const subByParent = new Map<string, any[]>();
    const byId = new Map<string, any>();
    const counts = new Map<string, number>();

    threads.forEach((thread) => {
      if (thread.categoryId) {
        counts.set(thread.categoryId, (counts.get(thread.categoryId) || 0) + 1);
      }
    });

    categories.forEach((cat) => {
      byId.set(cat.id, cat);
      if (cat.parentId) {
        const parentSubs = subByParent.get(cat.parentId) || [];
        parentSubs.push(cat);
        subByParent.set(cat.parentId, parentSubs);
      } else {
        main.push(cat);
      }
    });
    return {
      mainCategories: main,
      subCategoriesByParent: subByParent,
      allCategoriesById: byId,
      threadCounts: counts,
    };
  }, [categories, threads]);

  const filteredThreads = useMemo(() => {
    if (!threads) return [];
    return threads
      .filter((thread) => {
        // Category match
        if (categoryParam && thread.categoryId !== categoryParam) return false;

        // Search match
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchesTitle = thread.title?.toLowerCase().includes(q);
          const matchesContent = thread.content?.toLowerCase().includes(q);
          const matchesTag = thread.tag?.toLowerCase().includes(q);
          if (!matchesTitle && !matchesContent && !matchesTag) return false;
        }

        // Tab match
        if (activeTab === 'solved' && !thread.isSolved) return false;
        if (activeTab === 'unanswered' && (thread.commentCount || 0) > 0) return false;
        if (activeTab === 'saved') {
          const threadIdStr = String(thread.numericId || thread.id);
          if (!bookmarkedIds.includes(threadIdStr)) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (activeTab === 'trending') {
          const scoreA = (a.commentCount || 0) * 2 + (a.likeCount || 0) + (a.viewCount || 0) * 0.1;
          const scoreB = (b.commentCount || 0) * 2 + (b.likeCount || 0) + (b.viewCount || 0) * 0.1;
          return scoreB - scoreA;
        }
        return (b.createdDate?.seconds || 0) - (a.createdDate?.seconds || 0);
      });
  }, [threads, categoryParam, searchQuery, activeTab, bookmarkedIds]);

  const selectedCategory = categoryParam ? allCategoriesById.get(categoryParam) : null;
  const parentCategory = selectedCategory?.parentId ? allCategoriesById.get(selectedCategory.parentId) : null;

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 sm:pb-6 border-b">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Badge className="bg-primary/15 text-primary border-primary/30 font-semibold text-xs px-2.5 py-0.5">
              <Users className="w-3.5 h-3.5 mr-1 inline" /> Engineering Forum
            </Badge>
          </div>
          <PageHeaderTitle className="text-xl sm:text-3xl font-bold tracking-tight">
            {t('title') || 'EngineerMate Community'}
          </PageHeaderTitle>
          <PageHeaderDescription className="text-xs sm:text-sm text-muted-foreground">
            {t('description') || 'Collaborate with fellow engineers, troubleshoot hardware & software issues, and share solutions.'}
          </PageHeaderDescription>
        </div>

        {user ? (
          <Dialog open={openNewThread} onOpenChange={setOpenNewThread}>
            <DialogTrigger asChild>
              <Button size="sm" className="font-semibold gap-1.5 shadow-md h-9 text-xs" disabled={!categories || categories.length === 0}>
                <Plus className="w-4 h-4" /> {t('startDiscussion')}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg w-[95vw] max-h-[85vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>{t('startDiscussion')}</DialogTitle>
                <DialogDescription>{t('startDiscussionDescription')}</DialogDescription>
              </DialogHeader>
              {categories && <NewThreadForm categories={categories} onFormSubmit={() => setOpenNewThread(false)} />}
            </DialogContent>
          </Dialog>
        ) : (
          <Button asChild size="lg" className="font-semibold shadow-lg">
            <Link href="/login">
              <Plus className="w-4 h-4 mr-2" /> Log In to Post
            </Link>
          </Button>
        )}
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-8">
        {/* Left / Main Discussion Feed */}
        <div className="lg:col-span-8 space-y-6">
          {/* Breadcrumbs if filtered by category */}
          {categoryParam && (
            <Breadcrumb>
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
                  <BreadcrumbPage>{selectedCategory?.name || categoryParam}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          )}

          {/* Search and Discovery Filters */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search topics, questions, or keywords..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 h-10 text-xs rounded-full bg-card/60"
              />
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {[
                { id: 'all', label: 'All' },
                { id: 'trending', label: '🔥 Trending' },
                { id: 'solved', label: '✅ Solved' },
                { id: 'unanswered', label: 'Unanswered' },
                { id: 'saved', label: '🔖 Saved' },
              ].map((tab) => (
                <Button
                  key={tab.id}
                  variant={activeTab === tab.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setActiveTab(tab.id as any)}
                  className="rounded-full text-xs font-medium px-3 h-8 whitespace-nowrap"
                >
                  {tab.label}
                </Button>
              ))}
            </div>
          </div>

          {/* Thread List Feed */}
          {categoriesLoading || threadsLoading ? (
            <div className="flex justify-center py-16">
              <Loader2 className="animate-spin h-8 w-8 text-primary" />
            </div>
          ) : filteredThreads.length > 0 ? (
            <div className="space-y-4">
              {filteredThreads.map((thread) => (
                <ThreadListItem
                  key={thread.id}
                  thread={thread}
                  isBookmarked={bookmarkedIds.includes(String(thread.numericId || thread.id))}
                  onToggleBookmark={handleToggleBookmark}
                />
              ))}
            </div>
          ) : (
            <Card className="glass-panel text-center py-16 text-muted-foreground">
              <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-30 text-primary" />
              <CardTitle className="text-base text-foreground">No discussions found</CardTitle>
              <CardDescription className="text-xs mt-1 max-w-sm mx-auto">
                {searchQuery
                  ? 'No results matched your search criteria. Try a different query.'
                  : 'There are currently no discussions in this filter category.'}
              </CardDescription>
            </Card>
          )}
        </div>

        {/* Right Sidebar: Categories & Community Guidelines */}
        <div className="lg:col-span-4 space-y-6">
          {/* Categories Widget */}
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Folder className="w-4 h-4 text-primary" /> Categories
                </span>
                {categoryParam && (
                  <Button asChild variant="ghost" size="sm" className="h-7 text-xs text-primary">
                    <Link href="/community">View All</Link>
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs">
              {mainCategories.map((mainCat) => {
                const subCats = subCategoriesByParent.get(mainCat.id) || [];
                return (
                  <div key={mainCat.id} className="space-y-1">
                    <div className="font-semibold text-foreground/80 px-2 py-1 flex items-center justify-between">
                      <span>{mainCat.name}</span>
                    </div>
                    {subCats.map((sub: any) => (
                      <Link
                        key={sub.id}
                        href={`/community?category=${sub.id}`}
                        className={cn(
                          "flex items-center justify-between px-3 py-1.5 rounded-md hover:bg-muted/70 transition-colors",
                          categoryParam === sub.id && "bg-primary/10 text-primary font-medium"
                        )}
                      >
                        <span className="truncate">{sub.name}</span>
                        <Badge variant="secondary" className="text-[10px] h-5 px-1.5">
                          {threadCounts.get(sub.id) || 0}
                        </Badge>
                      </Link>
                    ))}
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Mate+ Community Priority Banner */}
          <Card className="border-role-mateplus/30 bg-role-mateplus/5">
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center gap-2 text-role-mateplus font-semibold text-sm">
                <Crown className="w-4 h-4" />
                <span>Mate+ Priority Q&amp;A</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Mate+ subscribers receive verified answer badges and expedited peer review from certified mechanical and electrical engineers.
              </p>
              <Button asChild variant="outline" size="sm" className="w-full text-xs mt-2 border-role-mateplus/40 hover:bg-role-mateplus/10">
                <Link href="/subscription">
                  Learn about Mate+ Access <ArrowRight className="w-3 h-3 ml-1" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Community Tags Cloud */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs uppercase font-mono text-muted-foreground flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-primary" /> Popular Topics
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-wrap gap-1.5 pt-1">
              {[
                '#PLC-Automation',
                '#Vibration',
                '#ShaftAlignment',
                '#VFD-Drives',
                '#Bearings',
                '#Hydraulics',
                '#PredictiveMaintenance',
                '#ThermalExpansion',
                '#SafetyLOTO',
              ].map((tag) => (
                <button
                  key={tag}
                  onClick={() => setSearchQuery(tag.replace('#', ''))}
                  className="px-2.5 py-1 rounded-full text-[11px] bg-card border hover:border-primary/50 hover:text-primary transition-all"
                >
                  {tag}
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function CommunityPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto px-4 py-8 flex justify-center">
          <Loader2 className="animate-spin h-8 w-8 text-primary" />
        </div>
      }
    >
      <CommunityPageContent />
    </Suspense>
  );
}
