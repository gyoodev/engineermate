
'use client';

import { useState, useEffect, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { useCollection, useUser, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { doc, collection, addDoc, serverTimestamp, query, orderBy, where, getDocs, runTransaction, increment, onSnapshot } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';
import { Loader2, MessageSquare, Send, AlertCircle, User as UserIcon, ShieldCheck, Crown, Star, Flag, Eye, ThumbsUp, Quote } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { WithId } from '@/firebase/firestore/use-collection';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { useTranslation } from '@/hooks/use-translation';
import { Separator } from '@/components/ui/separator';


const ReportFormSchema = z.object({
  reason: z.string().min(1, 'Please select a reason.'),
});

function ReportDialog({ contentId, threadId, contentType, onOpenChange }: { contentId: string, threadId: string, contentType: 'thread' | 'comment', onOpenChange: (open: boolean) => void }) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const { t } = useTranslation('community');

  const form = useForm<z.infer<typeof ReportFormSchema>>({
    resolver: zodResolver(ReportFormSchema),
  });

  async function onSubmit(values: z.infer<typeof ReportFormSchema>) {
    if (!user || !firestore) {
      toast({ variant: 'destructive', title: t('thread.reportToast.errorTitle'), description: t('thread.reportToast.loginError') });
      return;
    }
    setLoading(true);
    try {
      const report = {
        type: contentType,
        contentId,
        threadId,
        reporterId: user.uid,
        reason: values.reason,
        createdDate: serverTimestamp(),
        status: 'pending',
      };
      await addDoc(collection(firestore, 'reports'), report);
      toast({ title: t('thread.reportToast.successTitle'), description: t('thread.reportToast.successDescription') });
      onOpenChange(false);
    } catch (error: any) {
      toast({ variant: 'destructive', title: t('thread.reportToast.errorTitle'), description: error.message || t('thread.reportToast.errorDescription') });
    } finally {
      setLoading(false);
    }
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{t('thread.reportDialog.title')}</DialogTitle>
        <DialogDescription>
          {t('thread.reportDialog.description', {contentType: contentType})}
        </DialogDescription>
      </DialogHeader>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
          <FormField
            control={form.control}
            name="reason"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('thread.reportDialog.reasonLabel')}</FormLabel>
                <Select onValueChange={field.onChange} defaultValue={field.value}>
                  <FormControl>
                    <SelectTrigger><SelectValue placeholder={t('thread.reportDialog.reasonPlaceholder')} /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem value="spam">{t('thread.reportDialog.reasons.spam')}</SelectItem>
                    <SelectItem value="hateful_conduct">{t('thread.reportDialog.reasons.hateful')}</SelectItem>
                    <SelectItem value="inappropriate_content">{t('thread.reportDialog.reasons.inappropriate')}</SelectItem>
                    <SelectItem value="other">{t('thread.reportDialog.reasons.other')}</SelectItem>
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? <Loader2 className="animate-spin" /> : t('thread.reportDialog.submit')}
          </Button>
        </form>
      </Form>
    </DialogContent>
  );
}


const roleColorMap: { [key: string]: string } = {
  'mate+': 'text-role-mateplus',
  moderator: 'text-primary',
  admin: 'text-destructive',
};

const roleNameMap: { [key: string]: string } = {
    user: 'User',
    'mate+': 'Mate+',
    moderator: 'Moderator',
    admin: 'Admin',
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

function CommentItem({ comment, threadId, onQuote }: { comment: any, threadId: string, onQuote: (text: string, author: string) => void }) {
    const { user } = useUser();
    const firestore = useFirestore();
    const [openReport, setOpenReport] = useState(false);
    const { t } = useTranslation('community');

    const authorRef = useMemoFirebase(() => (firestore) ? doc(firestore, 'users', comment.authorId) : null, [firestore, comment.authorId]);
    const { data: author, isLoading } = useDoc(authorRef);
    
    const authorName = user && author ? (author.name || t('thread.loadingUser')) : 'EngineerMate_User';
    const RoleIcon = user && author ? roleIconMap[author.roleId] || Star : UserIcon;
    const roleColorClass = user && author ? roleColorMap[author.roleId] : '';
    const roleName = user && author ? t(`thread.${author.roleId.replace('+', '')}Role`) : t('thread.memberRole');

    const handleQuote = () => {
        onQuote(comment.content, authorName);
    };

    if (isLoading && user) {
        return (
             <Card className="bg-muted/30">
                <CardHeader className="flex-row gap-4 items-center">
                    <div className="w-10 h-10 rounded-full bg-muted animate-pulse"></div>
                    <div className="space-y-2">
                        <div className="h-4 w-24 bg-muted animate-pulse rounded"></div>
                        <div className="h-3 w-32 bg-muted animate-pulse rounded"></div>
                    </div>
                </CardHeader>
                <CardContent>
                    <div className="h-4 w-full bg-muted animate-pulse rounded mb-2"></div>
                     <div className="h-4 w-2/3 bg-muted animate-pulse rounded"></div>
                </CardContent>
            </Card>
        )
    }

    return (
        <Card className="bg-muted/30">
            <CardHeader className="flex-row gap-4 items-start justify-between">
                <div className='flex items-center gap-4'>
                    <Avatar>
                        {author?.photoURL && <AvatarImage src={author.photoURL} />}
                        <AvatarFallback>
                            {author?.name ? getInitials(author.name) : 'EM'}
                        </AvatarFallback>
                    </Avatar>
                    <div>
                        <p className={cn("font-semibold", roleColorClass)}>{authorName}</p>
                        <p className={cn("text-xs font-medium flex items-center gap-1", roleColorClass)}>
                            <RoleIcon className="w-3 h-3" />
                            {roleName}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">{comment.createdDate ? new Date(comment.createdDate.seconds * 1000).toLocaleString() : t('thread.replying')}</p>
                    </div>
                </div>
                 {user && (
                    <Dialog open={openReport} onOpenChange={setOpenReport}>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon"><MoreHorizontal className="w-4 h-4"/></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent>
                                <DropdownMenuItem onSelect={handleQuote}>
                                    <Quote className="mr-2 h-4 w-4"/> {t('thread.quote')}
                                </DropdownMenuItem>
                                <DialogTrigger asChild>
                                    <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                        <Flag className="mr-2 h-4 w-4"/> {t('thread.reportComment')}
                                    </DropdownMenuItem>
                                </DialogTrigger>
                            </DropdownMenuContent>
                        </DropdownMenu>
                        <ReportDialog contentId={comment.id} threadId={threadId} contentType="comment" onOpenChange={setOpenReport} />
                    </Dialog>
                )}
            </CardHeader>
            <CardContent>
                <p className="whitespace-pre-wrap">{comment.content}</p>
            </CardContent>
        </Card>
    );
}

function CommentList({ comments, threadId, onQuote }: { comments: any[], threadId: string, onQuote: (text: string, author: string) => void }) {
    const { t } = useTranslation('community');
    if (!comments || comments.length === 0) {
        return <p className="text-muted-foreground text-center py-8">{t('thread.noComments')}</p>
    }
    return (
        <div className="space-y-6 mt-8">
            {comments.map(comment => <CommentItem key={comment.id} comment={comment} threadId={threadId} onQuote={onQuote}/>)}
        </div>
    )
}

export default function ThreadDetailPage() {
    const { numericId } = useParams();
    const { user, isUserLoading } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();
    const [openReport, setOpenReport] = useState(false);
    const { t } = useTranslation('community');

    const [thread, setThread] = useState<WithId<any> | null>(null);
    const [threadLoading, setThreadLoading] = useState(true);
    
    const threadQuery = useMemoFirebase(() => {
      if (!firestore || !numericId) return null;
      return query(collection(firestore, 'community_threads'), where('numericId', '==', Number(numericId)));
    }, [firestore, numericId]);

    // Use a separate state for the live thread data to avoid re-running view count transaction
    const [liveThread, setLiveThread] = useState<WithId<any> | null>(null);

    useEffect(() => {
        if (!threadQuery) {
            setThreadLoading(false);
            return;
        };

        const unsubscribe = onSnapshot(threadQuery, (snapshot) => {
            if (!snapshot.empty) {
                const threadData = { ...snapshot.docs[0].data(), id: snapshot.docs[0].id } as WithId<any>;
                
                // This logic runs only once when the component mounts and gets the thread
                if (!thread) { 
                    setThread(threadData);
                    if (firestore) {
                        const threadRef = doc(firestore, 'community_threads', threadData.id);
                        runTransaction(firestore, async (transaction) => {
                            transaction.update(threadRef, { viewCount: increment(1) });
                        }).catch(err => console.error("Failed to increment view count:", err));
                    }
                }
                setLiveThread(threadData); // Always update live thread data
            } else {
                setThread(null);
                setLiveThread(null);
            }
            setThreadLoading(false);
        });

        return () => unsubscribe();
    }, [threadQuery, firestore, thread]);

    const authorRef = useMemoFirebase(() => (firestore && liveThread?.authorId) ? doc(firestore, 'users', liveThread.authorId) : null, [firestore, liveThread?.authorId]);
    const { data: author, isLoading: authorLoading } = useDoc(authorRef);

    const categoryRef = useMemoFirebase(() => (firestore && liveThread?.categoryId) ? doc(firestore, 'thread_categories', liveThread.categoryId) : null, [firestore, liveThread?.categoryId]);
    const { data: category } = useDoc(categoryRef);
    
    const commentsQuery = useMemoFirebase(() => firestore && liveThread?.id ? query(collection(firestore, `community_threads/${liveThread.id}/comments`), orderBy('createdDate', 'asc')) : null, [firestore, liveThread?.id]);
    const { data: comments, isLoading: commentsLoading } = useCollection(commentsQuery);

    const [newComment, setNewComment] = useState('');
    const [isPosting, setIsPosting] = useState(false);

    const handlePostComment = async () => {
        if (!user) {
            toast({ variant: 'destructive', title: t('toast.authRequired'), description: t('thread.reportToast.loginError') });
            return;
        }
        if (!firestore || !liveThread) return;
        if (!newComment.trim()) {
            toast({ variant: 'destructive', title: 'Empty comment', description: 'Cannot post an empty comment.' });
            return;
        }

        setIsPosting(true);
        try {
            const threadRef = doc(firestore, `community_threads`, liveThread.id);
            const commentsCollection = collection(threadRef, 'comments');
            
            await runTransaction(firestore, async (transaction) => {
              // 1. Add the new comment
              const newCommentRef = doc(commentsCollection);
              transaction.set(newCommentRef, {
                  content: newComment,
                  authorId: user.uid,
                  threadId: liveThread.id,
                  createdDate: serverTimestamp(),
              });

              // 2. Atomically increment the comment count on the thread
              transaction.update(threadRef, { commentCount: increment(1) });
            });

            setNewComment('');
            toast({ title: t('toast.successTitle'), description: t('toast.successDescription') });
        } catch (error: any) {
            toast({ variant: 'destructive', title: t('toast.errorTitle'), description: error.message || 'Could not post your comment.' });
        } finally {
            setIsPosting(false);
        }
    };
    
    const handleLike = async () => {
      if (!user) {
        toast({ variant: 'destructive', title: t('toast.authRequired'), description: t('thread.likeError') });
        return;
      }
      if (!firestore || !liveThread) return;
      
      const threadRef = doc(firestore, 'community_threads', liveThread.id);
      try {
        await runTransaction(firestore, async (transaction) => {
          transaction.update(threadRef, { likeCount: increment(1) });
        });
        toast({ title: t('thread.likeSuccess') });
      } catch (error: any) {
        toast({ variant: 'destructive', title: t('toast.errorTitle'), description: error.message || 'Could not like the thread.' });
      }
    };
    
    const handleQuote = (text: string, author: string) => {
        const quotedText = `> ${author} wrote:\n> ${text.replace(/\n/g, '\n> ')}\n\n`;
        setNewComment(prev => `${quotedText}${prev}`);
        
        // Focus the textarea
        const textarea = document.getElementById('comment-textarea');
        if (textarea) {
            textarea.focus();
        }
    };

    const authorName = user && author ? (author.name || t('thread.loadingUser')) : 'EngineerMate_User';
    const roleColorClass = user && author ? roleColorMap[author.roleId] : '';

    
    if (threadLoading || (authorLoading && user)) {
        return <div className="container mx-auto px-4 py-8 flex justify-center items-center"><Loader2 className="animate-spin h-10 w-10" /></div>;
    }

    if (!liveThread) {
        return <div className="container mx-auto px-4 py-8 text-center"><p>{t('thread.threadNotFound')}</p></div>;
    }

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
             <Breadcrumb className="mb-4">
                <BreadcrumbList>
                    <BreadcrumbItem>
                        <BreadcrumbLink asChild>
                            <Link href="/community">{t('thread.backToCommunity')}</Link>
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    {category && (
                        <>
                            <BreadcrumbSeparator />
                            <BreadcrumbItem>
                                <BreadcrumbLink asChild>
                                    <Link href={`/community?category=${category.id}`}>{category.name}</Link>
                                </BreadcrumbLink>
                            </BreadcrumbItem>
                        </>
                    )}
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbPage>{liveThread.title}</BreadcrumbPage>
                    </BreadcrumbItem>
                </BreadcrumbList>
            </Breadcrumb>
            
            <Card className="mt-4">
                 <CardHeader>
                    <div className="flex justify-between items-start">
                        <div className="flex-1">
                            <CardTitle className="text-2xl lg:text-3xl">{liveThread.title}</CardTitle>
                            <CardDescription className="pt-2 flex items-center gap-2">
                                <Avatar className="h-6 w-6">
                                    {author?.photoURL && <AvatarImage src={author.photoURL} />}
                                    <AvatarFallback className="text-xs">
                                        {author?.name ? getInitials(author.name) : 'EM'}
                                    </AvatarFallback>
                                </Avatar>
                                <span>
                                    {t('thread.startedBy')} <span className={cn('font-semibold', roleColorClass)}>{authorName}</span> {t('thread.onDate')} {liveThread.createdDate ? new Date(liveThread.createdDate.seconds * 1000).toLocaleDateString() : ''}
                                </span>
                            </CardDescription>
                        </div>
                        {user && (
                            <Dialog open={openReport} onOpenChange={setOpenReport}>
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="icon" className="mt-1"><MoreHorizontal /></Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent>
                                        <DropdownMenuItem onSelect={() => handleQuote(liveThread.content, authorName)}>
                                            <Quote className="mr-2 h-4 w-4"/> {t('thread.quote')}
                                        </DropdownMenuItem>
                                        <DialogTrigger asChild>
                                            <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                <Flag className="mr-2 h-4 w-4"/> {t('thread.reportThread')}
                                            </DropdownMenuItem>
                                        </DialogTrigger>
                                    </DropdownMenuContent>
                                </DropdownMenu>
                                <ReportDialog contentId={liveThread.id} threadId={liveThread.id} contentType="thread" onOpenChange={setOpenReport} />
                            </Dialog>
                        )}
                    </div>
                </CardHeader>
                <CardContent className="pt-2">
                    <Separator className="mb-6"/>
                    <p className="whitespace-pre-wrap">{liveThread.content}</p>
                </CardContent>
            </Card>

            <div className="flex items-center gap-4 mt-4 text-sm text-muted-foreground">
              <Button variant="outline" size="sm" onClick={handleLike} disabled={!user}>
                <ThumbsUp className="mr-2 h-4 w-4"/> {t('thread.like')} ({liveThread.likeCount || 0})
              </Button>
              <div className="flex items-center gap-1">
                <Eye className="h-4 w-4"/>
                <span>{liveThread.viewCount || 0} {t('thread.views')}</span>
              </div>
            </div>

            <h2 className="text-2xl font-bold mt-12 mb-4 flex items-center"><MessageSquare className="mr-2"/> {t('thread.commentsTitle')}</h2>
            
            {user ? (
                <Card className="mb-8">
                    <CardHeader>
                        <CardTitle>{t('thread.replyTitle')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid w-full gap-2">
                            <Textarea 
                                id="comment-textarea"
                                value={newComment}
                                onChange={(e) => setNewComment(e.target.value)}
                                placeholder={t('thread.replyPlaceholder')}
                                rows={4}
                            />
                            <Button onClick={handlePostComment} disabled={isPosting}>
                                {isPosting ? <Loader2 className="animate-spin mr-2" /> : <Send className="mr-2" />}
                                {t('thread.postReply')}
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            ) : (
                 <Alert className="mb-8">
                    <AlertCircle className="h-4 w-4" />
                    <AlertTitle>{t('thread.guestReplyTitle')}</AlertTitle>
                    <AlertDescription>
                        <Link href="/login" className="text-primary underline">{t('loginLink')}</Link> {t('or')} <Link href="/register" className="text-primary underline">{t('registerLink')}</Link> {t('thread.guestReplyDescription')}
                    </AlertDescription>
                </Alert>
            )}
            
            {commentsLoading ? <Loader2 className="animate-spin h-8 w-8 mx-auto mt-8" /> : <CommentList comments={comments || []} threadId={liveThread.id} onQuote={onQuote} />}
        </div>
    );
}

    