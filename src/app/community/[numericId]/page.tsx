'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useCollection, useUser, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import {
  doc,
  collection,
  addDoc,
  serverTimestamp,
  query,
  orderBy,
  where,
  runTransaction,
  increment,
  onSnapshot,
  updateDoc,
  deleteDoc
} from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';
import {
  Loader2,
  MessageSquare,
  Send,
  AlertCircle,
  User as UserIcon,
  ShieldCheck,
  Crown,
  Star,
  Flag,
  Eye,
  ThumbsUp,
  Quote,
  CheckCircle2,
  Bookmark,
  Share2,
  Check,
  Sparkles,
  AlertTriangle,
  Tag,
  ArrowLeft,
  Trash2,
  Lock,
  LockOpen,
  Paperclip,
  UploadCloud,
  FileText,
  Download,
  ExternalLink,
  X,
} from 'lucide-react';
import { uploadFileViaApi } from '@/lib/upload-file';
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
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger
} from '@/components/ui/alert-dialog';
import { useForm } from 'react-hook-form';
import { useUserRole } from '@/hooks/useUserRole';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { Separator } from '@/components/ui/separator';
import { RichContentRenderer } from '@/components/community/rich-content-renderer';
import { ReputationBadge } from '@/components/community/reputation-badge';
import { RcaViewCard } from '@/components/community/rca-view-card';
import { WorkInstructionExportDialog } from '@/components/community/work-instruction-export-dialog';
import { IndustryBadgeList } from '@/components/community/industry-badge-chip';
import { Code2, Calculator, GitBranch, Printer } from 'lucide-react';

const ReportFormSchema = z.object({
  reason: z.string().min(1, 'Please select a reason.'),
});

function ReportDialog({
  contentId,
  threadId,
  contentType,
  onOpenChange,
}: {
  contentId: string;
  threadId: string;
  contentType: 'thread' | 'comment';
  onOpenChange: (open: boolean) => void;
}) {
  const ui = useUiText();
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
      toast({
        variant: 'destructive',
        title: t('thread.reportToast.errorTitle'),
        description: t('thread.reportToast.loginError'),
      });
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
      toast({
        title: t('thread.reportToast.successTitle'),
        description: t('thread.reportToast.successDescription'),
      });
      onOpenChange(false);
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('thread.reportToast.errorTitle'),
        description: error.message || t('thread.reportToast.errorDescription'),
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <DialogContent>
      <DialogHeader>
        <DialogTitle>{t('thread.reportDialog.title')}</DialogTitle>
        <DialogDescription>{t('thread.reportDialog.description', { contentType: ui(contentType === 'thread' ? 'Thread' : 'Comment').toLocaleLowerCase() })}</DialogDescription>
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
                    <SelectTrigger>
                      <SelectValue placeholder={t('thread.reportDialog.reasonPlaceholder')} />
                    </SelectTrigger>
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

function CommentItem({
  comment,
  threadId,
  isAuthorOrAdmin,
  isAcceptedSolution,
  onQuote,
  onMarkSolution,
}: {
  comment: any;
  threadId: string;
  isAuthorOrAdmin: boolean;
  isAcceptedSolution: boolean;
  onQuote: (text: string, author: string) => void;
  onMarkSolution: (commentId: string) => void;
}) {
  const ui = useUiText();
  const { user } = useUser();
  const firestore = useFirestore();
  const [openReport, setOpenReport] = useState(false);
  const { t } = useTranslation('community');

  const authorRef = useMemoFirebase(
    () => (firestore ? doc(firestore, 'public_profiles', comment.authorId) : null),
    [firestore, comment.authorId]
  );
  const { data: author, isLoading } = useDoc(authorRef);

  const authorName = user && author ? author.name || 'Engineer' : 'EngineerMate_User';
  const RoleIcon = user && author ? roleIconMap[author.roleId] || Star : UserIcon;
  const roleColorClass = user && author ? roleColorMap[author.roleId] : '';
  const roleName = user && author ? t(`thread.${author.roleId?.replace('+', '') || 'user'}Role`) : t('thread.memberRole');

  const handleQuote = () => {
    onQuote(comment.content, authorName);
  };

  if (isLoading && user) {
    return (
      <Card className="glass-card animate-pulse">
        <CardHeader className="flex-row gap-4 items-center">
          <div className="w-9 h-9 rounded-full bg-muted"></div>
          <div className="space-y-2">
            <div className="h-4 w-24 bg-muted rounded"></div>
            <div className="h-3 w-32 bg-muted rounded"></div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="h-4 w-full bg-muted rounded mb-2"></div>
          <div className="h-4 w-2/3 bg-muted rounded"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={cn(
        "glass-card transition-all",
        isAcceptedSolution
          ? "border-emerald-500/60 bg-emerald-500/5 shadow-md ring-1 ring-emerald-500/30"
          : "bg-card/70"
      )}
    >
      {isAcceptedSolution && (
        <div className="bg-emerald-500/15 border-b border-emerald-500/20 px-4 py-1.5 flex items-center justify-between text-xs font-semibold text-emerald-600 dark:text-emerald-400">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            {t('thread.verifiedSolution') || 'Verified Solution'}
          </span>
          <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-600 dark:text-emerald-400">
            {t('thread.acceptedAnswer') || 'Accepted Answer'}
          </Badge>
        </div>
      )}
      <CardHeader className="flex flex-wrap sm:flex-nowrap gap-3 items-start justify-between pb-3">
        <div className="flex items-center gap-3">
          <Link href={`/community/user/${comment.authorId}`} className="hover:opacity-80 transition-opacity">
            <Avatar className="h-8 w-8 border">
              {author?.photoURL && <AvatarImage src={author.photoURL} />}
              <AvatarFallback className="text-xs">
                {author?.name ? getInitials(author.name) : 'EM'}
              </AvatarFallback>
            </Avatar>
          </Link>
          <div>
            <div className="flex items-center gap-1.5 flex-wrap">
              <Link href={`/community/user/${comment.authorId}`} className="hover:underline">
                <span className={cn('font-semibold text-sm hover:text-primary', roleColorClass)}>{authorName}</span>
              </Link>
              {RoleIcon && <RoleIcon className={cn('w-3.5 h-3.5', roleColorClass)} />}
              <ReputationBadge userProfile={author} size="xs" />
              <IndustryBadgeList badges={author?.industryBadges || author?.specializations} max={2} size="xs" />
              <span className={cn('text-[11px] font-medium px-1.5 py-0.2 rounded bg-muted/60', roleColorClass)}>
                {roleName}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              {comment.createdDate ? new Date(comment.createdDate.seconds * 1000).toLocaleString() : ui("Just now")}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          {isAuthorOrAdmin && !isAcceptedSolution && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onMarkSolution(comment.id)}
              className="h-7 text-xs text-emerald-600 border-emerald-500/40 hover:bg-emerald-500/10 gap-1"
            >
              <Check className="w-3.5 h-3.5" /> {t('thread.acceptSolutionBtn') || 'Accept Solution'}
            </Button>
          )}

          {user && (
            <Dialog open={openReport} onOpenChange={setOpenReport}>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreHorizontal className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuItem onSelect={handleQuote}>
                    <Quote className="mr-2 h-4 w-4" /> {t('thread.quote')}
                  </DropdownMenuItem>
                  <DialogTrigger asChild>
                    <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                      <Flag className="mr-2 h-4 w-4" /> {t('thread.reportComment')}
                    </DropdownMenuItem>
                  </DialogTrigger>
                </DropdownMenuContent>
              </DropdownMenu>
              <ReportDialog contentId={comment.id} threadId={threadId} contentType="comment" onOpenChange={setOpenReport} />
            </Dialog>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-0 text-sm leading-relaxed space-y-2.5">
        <RichContentRenderer content={comment.content} />
        {comment.attachedFile && (
          <div className="pt-1">
            <Button asChild size="sm" variant="outline" className="h-7 text-xs gap-1.5 border-blue-500/40 text-blue-600 dark:text-blue-400 hover:bg-blue-500/10 font-medium">
              <a href={comment.attachedFile.url} target="_blank" rel="noopener noreferrer">
                <Paperclip className="w-3.5 h-3.5" /> {comment.attachedFile.name} <ExternalLink className="w-2.5 h-2.5 ml-0.5" />
              </a>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function ThreadDetailPage() {
  const ui = useUiText();
  const { numericId } = useParams();
  const router = useRouter();
  const { user, isUserLoading } = useUser();
  const { isAdmin, isModerator } = useUserRole();
  const firestore = useFirestore();
  const { toast } = useToast();
  const [openReport, setOpenReport] = useState(false);
  const [openDeleteDialog, setOpenDeleteDialog] = useState(false);
  const [openExportDialog, setOpenExportDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { t } = useTranslation('community');

  const [thread, setThread] = useState<WithId<any> | null>(null);
  const [threadLoading, setThreadLoading] = useState(true);
  const [liveThread, setLiveThread] = useState<WithId<any> | null>(null);
  const [isBookmarked, setIsBookmarked] = useState(false);

  const handleDeleteThread = async () => {
    if (!firestore || !liveThread || !isAdmin) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(firestore, 'community_threads', liveThread.id));
      toast({
        title: t('admin.allThreadsDeleted') || 'Thread Deleted',
        description: ui("Discussion thread was successfully deleted by Administrator."),
      });
      router.push('/community');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: ui("Error Deleting Thread"),
        description: error.message || ui("Could not delete thread."),
      });
      setIsDeleting(false);
    }
  };

  const threadQuery = useMemoFirebase(() => {
    if (!firestore || !numericId) return null;
    return query(collection(firestore, 'community_threads'), where('numericId', '==', Number(numericId)));
  }, [firestore, numericId]);

  useEffect(() => {
    if (!threadQuery) {
      setThreadLoading(false);
      return;
    }

    const unsubscribe = onSnapshot(threadQuery, (snapshot) => {
      if (!snapshot.empty) {
        const threadData = { ...snapshot.docs[0].data(), id: snapshot.docs[0].id } as WithId<any>;
        if (!thread) {
          setThread(threadData);
          if (firestore) {
            const threadRef = doc(firestore, 'community_threads', threadData.id);
            runTransaction(firestore, async (transaction) => {
              transaction.update(threadRef, { viewCount: increment(1) });
            }).catch((err) => console.error('Failed to increment view count:', err));
          }
        }
        setLiveThread(threadData);
      } else {
        setThread(null);
        setLiveThread(null);
      }
      setThreadLoading(false);
    });

    return () => unsubscribe();
  }, [threadQuery, firestore, thread]);

  useEffect(() => {
    if (!numericId) return;
    try {
      const saved = localStorage.getItem('em_bookmarked_threads');
      if (saved) {
        const ids: string[] = JSON.parse(saved);
        setIsBookmarked(ids.includes(String(numericId)));
      }
    } catch {}
  }, [numericId]);

  const handleToggleBookmark = () => {
    if (!numericId) return;
    try {
      const saved = localStorage.getItem('em_bookmarked_threads');
      let ids: string[] = saved ? JSON.parse(saved) : [];
      const idStr = String(numericId);
      const exists = ids.includes(idStr);
      ids = exists ? ids.filter((id) => id !== idStr) : [...ids, idStr];
      localStorage.setItem('em_bookmarked_threads', JSON.stringify(ids));
      setIsBookmarked(!exists);
      toast({
        title: exists ? ui("Bookmark Removed") : ui("Thread Bookmarked"),
        description: exists ? ui("Removed from saved discussions.") : ui("Saved to your bookmarked discussions."),
      });
    } catch {}
  };

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href);
      toast({
        title: ui("Link Copied"),
        description: ui("Discussion link copied to clipboard."),
      });
    }
  };

  const authorRef = useMemoFirebase(
    () => (firestore && liveThread?.authorId ? doc(firestore, 'public_profiles', liveThread.authorId) : null),
    [firestore, liveThread?.authorId]
  );
  const { data: author } = useDoc(authorRef);

  const currentUserProfileRef = useMemoFirebase(
    () => (firestore && user ? doc(firestore, 'users', user.uid) : null),
    [firestore, user]
  );
  const { data: currentUserProfile } = useDoc(currentUserProfileRef);

  const canModerate = Boolean(
    isAdmin ||
    isModerator ||
    currentUserProfile?.roleId === 'admin' ||
    currentUserProfile?.roleId === 'moderator' ||
    currentUserProfile?.role === 'admin' ||
    currentUserProfile?.role === 'moderator'
  );

  const isAuthorOrAdmin = useMemo(() => {
    if (!user || !liveThread) return false;
    if (user.uid === liveThread.authorId) return true;
    if (canModerate) return true;
    return false;
  }, [user, liveThread, canModerate]);

  const categoryRef = useMemoFirebase(
    () => (firestore && liveThread?.categoryId ? doc(firestore, 'thread_categories', liveThread.categoryId) : null),
    [firestore, liveThread?.categoryId]
  );
  const { data: category } = useDoc(categoryRef);

  const parentCategoryRef = useMemoFirebase(
    () =>
      firestore && category?.parentId && category.parentId !== 'none'
        ? doc(firestore, 'thread_categories', category.parentId)
        : null,
    [firestore, category?.parentId]
  );
  const { data: parentCategory } = useDoc(parentCategoryRef);

  const isCategoryLocked = Boolean(category?.isLocked || parentCategory?.isLocked);
  const isThreadLocked = Boolean(liveThread?.isLocked);
  const isLocked = isThreadLocked || isCategoryLocked;

  const commentsQuery = useMemoFirebase(
    () =>
      firestore && liveThread?.id
        ? query(collection(firestore, `community_threads/${liveThread.id}/comments`), orderBy('createdDate', 'asc'))
        : null,
    [firestore, liveThread?.id]
  );
  const { data: comments, isLoading: commentsLoading } = useCollection(commentsQuery);

  const [newComment, setNewComment] = useState('');
  const [isPosting, setIsPosting] = useState(false);
  const [commentFile, setCommentFile] = useState<{ name: string; url: string; fileId?: string; size?: number } | null>(null);
  const [isUploadingCommentFile, setIsUploadingCommentFile] = useState(false);
  const [commentUploadProgress, setCommentUploadProgress] = useState(0);
  const commentFileInputRef = React.useRef<HTMLInputElement>(null);

  const handleCommentFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsUploadingCommentFile(true);
      setCommentUploadProgress(1);
      try {
        const res = await uploadFileViaApi(file, (pct) => {
          setCommentUploadProgress(pct);
        });
        setCommentFile({
          name: res.file?.fileName || file.name,
          url: res.file?.downloadPage || '',
          fileId: res.file?.fileId || '',
          size: file.size,
        });
        toast({
          title: ui("File Uploaded"),
          description: `MEGA · ${file.name}`,
        });
      } catch (err: any) {
        toast({
          variant: 'destructive',
          title: ui("File Upload Failed"),
          description: err.message || ui("Could not upload file to MEGA"),
        });
      } finally {
        setIsUploadingCommentFile(false);
        setCommentUploadProgress(0);
        if (commentFileInputRef.current) commentFileInputRef.current.value = '';
      }
    }
  };

  const handleToggleLock = async () => {
    if (!firestore || !liveThread || !canModerate) return;
    const nextLocked = !liveThread.isLocked;
    try {
      const threadRef = doc(firestore, 'community_threads', liveThread.id);
      await updateDoc(threadRef, {
        isLocked: nextLocked,
      });
      toast({
        title: nextLocked
          ? (t('thread.lockSuccessTitle') || 'Thread Locked')
          : (t('thread.unlockSuccessTitle') || 'Thread Unlocked'),
        description: nextLocked
          ? (t('thread.lockSuccessDescription') || 'This thread is now locked. Regular users cannot reply.')
          : (t('thread.unlockSuccessDescription') || 'This thread is now open for new replies.'),
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('toast.errorTitle'),
        description: error.message || ui("Failed to update thread lock status."),
      });
    }
  };

  const handlePostComment = async () => {
    if (!user) {
      toast({
        variant: 'destructive',
        title: t('toast.authRequired'),
        description: t('thread.reportToast.loginError'),
      });
      return;
    }
    if (!firestore || !liveThread) return;

    if (isLocked && !canModerate) {
      toast({
        variant: 'destructive',
        title: isCategoryLocked
          ? (t('thread.lockedCategoryTitle') || 'Category is Locked')
          : (t('thread.lockedThreadTitle') || 'Discussion is Locked'),
        description: isCategoryLocked
          ? (t('thread.lockedCategoryDescription') || 'This category is locked. Only moderators and administrators can post replies.')
          : (t('thread.lockedThreadDescription') || 'Posting replies has been disabled by a moderator.'),
      });
      return;
    }

    if (!newComment.trim() && !commentFile) {
      toast({ variant: 'destructive', title: ui("Empty comment"), description: ui("Cannot post an empty comment.") });
      return;
    }

    setIsPosting(true);
    try {
      const threadRef = doc(firestore, `community_threads`, liveThread.id);
      const commentsCollection = collection(threadRef, 'comments');

      await runTransaction(firestore, async (transaction) => {
        const newCommentRef = doc(commentsCollection);
        const commentData: any = {
          content: newComment || (commentFile ? `[Attachment: ${commentFile.name}]` : ''),
          authorId: user.uid,
          threadId: liveThread.id,
          createdDate: serverTimestamp(),
        };

        if (commentFile) {
          commentData.attachedFile = commentFile;
        }

        transaction.set(newCommentRef, commentData);
        transaction.update(threadRef, { commentCount: increment(1) });
      });

      setNewComment('');
      setCommentFile(null);
      toast({ title: t('toast.successTitle'), description: t('toast.successDescription') });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('toast.errorTitle'),
        description: error.message || ui("Could not post your comment."),
      });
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
      toast({ title: t('thread.likeSuccess') || 'Upvoted discussion!' });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: t('toast.errorTitle'),
        description: error.message || ui("Could not like the thread."),
      });
    }
  };

  const handleMarkSolution = async (commentId: string) => {
    if (!firestore || !liveThread) return;
    try {
      const threadRef = doc(firestore, 'community_threads', liveThread.id);
      await updateDoc(threadRef, {
        isSolved: true,
        solvedCommentId: commentId,
      });
      toast({
        title: ui("Solution Accepted!"),
        description: ui("This reply has been marked as the verified engineering solution."),
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: ui("Error"),
        description: error.message || ui("Failed to mark accepted solution."),
      });
    }
  };

  const handleQuote = (text: string, authorName: string) => {
    const quotedText = `> ${authorName} wrote:\n> ${text.replace(/\n/g, '\n> ')}\n\n`;
    setNewComment((prev) => `${quotedText}${prev}`);

    const textarea = document.getElementById('comment-textarea');
    if (textarea) {
      textarea.focus();
    }
  };

  const authorName = user && author ? author.name || 'Engineer' : 'EngineerMate_User';
  const roleColorClass = user && author ? roleColorMap[author.roleId] : '';
  const RoleIcon = user && author ? roleIconMap[author.roleId] || Star : UserIcon;

  if (threadLoading) {
    return (
      <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 py-8 flex justify-center items-center h-96">
        <Loader2 className="animate-spin h-10 w-10 text-primary" />
      </div>
    );
  }

  if (!liveThread) {
    return (
      <div className="w-full max-w-lg mx-auto px-3 sm:px-6 py-8 text-center">
        <AlertTriangle className="w-12 h-12 text-primary mx-auto mb-3" />
        <h2 className="text-xl font-bold">{t('thread.threadNotFound')}</h2>
        <Button asChild className="mt-4">
          <Link href="/community">{ui("Return to Community")}</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6">
      {/* Navigation Breadcrumb */}
      <Breadcrumb className="mb-2">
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
            <BreadcrumbPage className="truncate max-w-[200px] sm:max-w-md">{liveThread.title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* Main Discussion Thread Card */}
      <Card className="glass-card card-top-accent">
        <CardHeader className="pb-4">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            {isCategoryLocked && (
              <Badge variant="outline" className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs font-semibold flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" /> {ui("Category Locked (Staff Only)")}
              </Badge>
            )}
            {isThreadLocked && (
              <Badge variant="outline" className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs font-semibold flex items-center gap-1">
                <Lock className="w-3.5 h-3.5" /> {t('thread.lockedBadge') || 'Thread Locked'}
              </Badge>
            )}
            {liveThread.isSolved && (
              <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-xs font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> {ui("Solved Discussion")}
              </Badge>
            )}
            {liveThread.tag && (
              <Badge variant="secondary" className="text-xs font-mono">
                #{liveThread.tag}
              </Badge>
            )}
            {liveThread.rcaData && (
              <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-xs font-semibold flex items-center gap-1">
                <GitBranch className="w-3.5 h-3.5" /> {ui("Root Cause Analysis (5-Why)")}
              </Badge>
            )}
          </div>

          <div className="flex justify-between items-start gap-4">
            <div className="flex-1 space-y-2">
              <CardTitle className="text-2xl lg:text-3xl font-headline font-bold leading-tight">
                {liveThread.title}
              </CardTitle>
              <CardDescription className="flex flex-wrap items-center gap-2 text-xs">
                <Link
                  href={`/community/user/${liveThread.authorId}`}
                  className="inline-flex items-center gap-2 hover:opacity-80 transition-opacity"
                >
                  <Avatar className="h-6 w-6 border">
                    {author?.photoURL && <AvatarImage src={author.photoURL} />}
                    <AvatarFallback className="text-xs">{author?.name ? getInitials(author.name) : 'EM'}</AvatarFallback>
                  </Avatar>
                  <span className="flex items-center gap-1.5 flex-wrap">
                    {t('thread.startedBy')}{' '}
                    <span className={cn('font-semibold hover:underline hover:text-primary', roleColorClass)}>{authorName}</span>
                    {RoleIcon && <RoleIcon className={cn('w-3.5 h-3.5 inline', roleColorClass)} />}
                  </span>
                </Link>

                <ReputationBadge userProfile={author} size="xs" />
                <IndustryBadgeList badges={author?.industryBadges || author?.specializations} max={3} size="xs" />

                <span className="text-muted-foreground">·</span>
                <span>
                  {liveThread.createdDate
                    ? new Date(liveThread.createdDate.seconds * 1000).toLocaleDateString()
                    : ui("Recently")}
                </span>
              </CardDescription>
            </div>

            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setOpenExportDialog(true)}
                className="h-8 gap-1.5 text-xs text-primary border-primary/30 hover:bg-primary/10"
                title={ui("Export as SOP / Work Instruction PDF")}
              >
                <FileText className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">{ui("Export SOP (PDF)")}</span>
              </Button>

              {canModerate && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleToggleLock}
                  className={cn(
                    'h-8 w-8 transition-colors',
                    liveThread.isLocked
                      ? 'text-amber-500 hover:text-amber-600 bg-amber-500/10'
                      : 'text-muted-foreground hover:text-primary'
                  )}
                  title={liveThread.isLocked ? (t('thread.unlockThread') || 'Unlock Discussion') : (t('thread.lockThread') || 'Lock Discussion')}
                >
                  {liveThread.isLocked ? <Lock className="w-4 h-4" /> : <LockOpen className="w-4 h-4 opacity-70" />}
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                onClick={handleToggleBookmark}
                className={cn('h-8 w-8', isBookmarked && 'text-primary')}
                title={isBookmarked ? ui("Remove Bookmark") : ui("Bookmark Thread")}
              >
                <Bookmark className={cn('w-4 h-4', isBookmarked && 'fill-current')} />
              </Button>
              <Button variant="ghost" size="icon" onClick={handleShare} className="h-8 w-8" title={ui("Share Discussion")}>
                <Share2 className="w-4 h-4" />
              </Button>

              {user && (
                <>
                  <Dialog open={openReport} onOpenChange={setOpenReport}>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8">
                          <MoreHorizontal className="w-4 h-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem onSelect={() => handleQuote(liveThread.content, authorName)}>
                          <Quote className="mr-2 h-4 w-4" /> {t('thread.quote')}
                        </DropdownMenuItem>
                        <DialogTrigger asChild>
                          <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                            <Flag className="mr-2 h-4 w-4" /> {t('thread.reportThread')}
                          </DropdownMenuItem>
                        </DialogTrigger>
                        {canModerate && (
                          <DropdownMenuItem onSelect={handleToggleLock} className="cursor-pointer">
                            {liveThread.isLocked ? (
                              <>
                                <LockOpen className="mr-2 h-4 w-4 text-emerald-500" />
                                <span>{t('thread.unlockThread') || 'Unlock Discussion'}</span>
                              </>
                            ) : (
                              <>
                                <Lock className="mr-2 h-4 w-4 text-amber-500" />
                                <span>{t('thread.lockThread') || 'Lock Discussion'}</span>
                              </>
                            )}
                          </DropdownMenuItem>
                        )}
                        {isAdmin && (
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive focus:bg-destructive/10 font-semibold cursor-pointer"
                            onSelect={() => setOpenDeleteDialog(true)}
                          >
                            <Trash2 className="mr-2 h-4 w-4 text-destructive" />
                            {t('admin.deleteSingleThread') || 'Delete Thread (Admin)'}
                          </DropdownMenuItem>
                        )}
                      </DropdownMenuContent>
                    </DropdownMenu>
                    <ReportDialog
                      contentId={liveThread.id}
                      threadId={liveThread.id}
                      contentType="thread"
                      onOpenChange={setOpenReport}
                    />
                  </Dialog>

                  {isAdmin && (
                    <AlertDialog open={openDeleteDialog} onOpenChange={setOpenDeleteDialog}>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle className="text-destructive flex items-center gap-2">
                            <Trash2 className="w-5 h-5" />
                            {t('admin.deleteSingleThread') || 'Delete Thread'}
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            {t('admin.deleteSingleConfirm') || 'Are you sure you want to delete this thread? This action is permanent and cannot be undone.'}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel disabled={isDeleting}>
                            {t('admin.cancel') || 'Cancel'}
                          </AlertDialogCancel>
                          <AlertDialogAction
                            onClick={handleDeleteThread}
                            disabled={isDeleting}
                            className="bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold"
                          >
                            {isDeleting ? (
                              <>
                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                {ui("Deleting...")}
                              </>
                            ) : (
                              t('admin.deleteSingleThread') || 'Delete Thread'
                            )}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="pt-2">
          <Separator className="mb-4" />
          <RichContentRenderer
            content={liveThread.content}
            threadId={liveThread.id}
            poll={liveThread.poll}
            markupImage={liveThread.markupImage}
          />

          {liveThread.attachedFile && (
            <div className="mt-4 p-3 rounded-xl border border-blue-500/30 bg-blue-500/5 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2.5 overflow-hidden">
                <FileText className="w-5 h-5 text-blue-500 flex-shrink-0" />
                <div className="truncate">
                  <p className="font-semibold text-foreground truncate">{liveThread.attachedFile.name}</p>
                  <p className="text-[10px] text-muted-foreground">{ui("Technical attachment")}</p>
                </div>
              </div>
              <Button asChild size="sm" variant="outline" className="h-8 text-xs gap-1.5 border-blue-500/40 hover:bg-blue-500/10 text-blue-600 dark:text-blue-400 flex-shrink-0">
                <a href={liveThread.attachedFile.url} target="_blank" rel="noopener noreferrer">
                  <Download className="w-3.5 h-3.5" /> {ui("Download Document")}
                </a>
              </Button>
            </div>
          )}

          {liveThread.rcaData && (
            <RcaViewCard rcaData={liveThread.rcaData} />
          )}
        </CardContent>

        <CardFooter className="flex items-center justify-between border-t border-border/50 pt-3 pb-3 bg-muted/20 text-xs text-muted-foreground">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleLike}
              disabled={!user}
              className="h-8 gap-1.5 font-medium hover:text-primary hover:border-primary/50"
            >
              <ThumbsUp className="w-3.5 h-3.5" /> {t('thread.upvote') || 'Upvote'} ({liveThread.likeCount || 0})
            </Button>
            <span className="flex items-center gap-1 px-2 py-1">
              <Eye className="w-3.5 h-3.5" /> {liveThread.viewCount || 0} {t('thread.views') || 'views'}
            </span>
          </div>
          <span className="text-muted-foreground">{comments?.length || 0} {t('thread.peerResponses') || 'peer responses'}</span>
        </CardFooter>
      </Card>

      {/* Comment Section Header */}
      <div className="flex items-center justify-between mt-10 mb-4">
        <h2 className="text-xl font-bold flex items-center gap-2">
          <MessageSquare className="w-5 h-5 text-primary" />
          {t('thread.commentsTitle')} ({comments?.length || 0})
        </h2>
      </div>

      {/* Reply Input Box or Locked Notice */}
      {isLocked && !canModerate ? (
        <Alert className="mb-8 glass-panel border-amber-500/40 bg-amber-500/10 text-foreground">
          <Lock className="h-4 w-4 text-amber-500" />
          <AlertTitle className="font-semibold text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
            {isCategoryLocked
              ? (t('thread.lockedCategoryTitle') || 'Category is locked')
              : (t('thread.lockedThreadTitle') || 'This discussion is locked')}
          </AlertTitle>
          <AlertDescription className="text-xs text-muted-foreground mt-1">
            {isCategoryLocked
              ? (t('thread.lockedCategoryDescription') || 'This entire category is locked by staff. Only administrators and moderators are authorized to post replies.')
              : (t('thread.lockedThreadDescription') || 'Posting replies and comments has been disabled by a moderator.')}
          </AlertDescription>
        </Alert>
      ) : user ? (
        <div className="mb-8 space-y-3">
          {isLocked && canModerate && (
            <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-600 dark:text-amber-400">
              <span className="flex items-center gap-1.5 font-medium">
                <Lock className="w-3.5 h-3.5 flex-shrink-0" />
                {isCategoryLocked
                  ? ui("Staff Override: This category is locked for regular members, but you can post comments as a Moderator/Admin.")
                  : (t('thread.lockedModeratorNote') || 'This thread is locked for regular members. You can reply as a moderator or unlock it.')}
              </span>
              {isThreadLocked && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleToggleLock}
                  className="h-7 text-xs px-2.5 border-amber-500/40 hover:bg-amber-500/20 font-semibold text-amber-600 dark:text-amber-400"
                >
                  <LockOpen className="w-3 h-3 mr-1" /> {t('thread.unlockThread') || 'Unlock'}
                </Button>
              )}
            </div>
          )}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" /> {t('thread.replyInsightTitle') || 'Share Engineering Insight / Reply'}
                </CardTitle>
                <div className="flex items-center gap-1.5">
                  <input
                    type="file"
                    ref={commentFileInputRef}
                    onChange={handleCommentFileUpload}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant={commentFile ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => commentFileInputRef.current?.click()}
                    disabled={isUploadingCommentFile}
                    className="h-6 px-2 text-[10px] gap-1"
                  >
                    {isUploadingCommentFile ? (
                      <>
                        <Loader2 className="w-3 h-3 animate-spin text-blue-500" />
                        {ui("Uploading")} {commentUploadProgress}%
                      </>
                    ) : (
                      <>
                        <Paperclip className="w-3 h-3 text-blue-500" />
                        {commentFile ? ui("File Attached") : ui("+Attach File")}
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setNewComment((prev) => prev + `\n\`\`\`scl\n// Siemens SCL Diagnostic Logic\nIF #FaultBit THEN\n    #ResetAction := TRUE;\nEND_IF;\n\`\`\`\n`)}
                    className="h-6 px-2 text-[10px] font-mono gap-1"
                  >
                    <Code2 className="w-3 h-3 text-teal-500" /> {t('form.addCodeSnippet') || '+PLC SCL'}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setNewComment((prev) => prev + `\n[calc:ohms-law]\n`)}
                    className="h-6 px-2 text-[10px] gap-1"
                  >
                    <Calculator className="w-3 h-3 text-primary" /> {t('form.addCalculator') || '+Solver'}
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                id="comment-textarea"
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                placeholder={t('thread.replyPlaceholder') || 'Write your technical explanation, calculations, or diagnostic suggestions...'}
                rows={4}
                className="text-sm bg-card/60"
              />

              {/* Comment Upload Progress Bar */}
              {isUploadingCommentFile && (
                <div className="space-y-1.5 p-2.5 rounded-lg border border-blue-500/30 bg-blue-500/5">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-medium">
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> {ui("Uploading")}
                    </span>
                    <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{commentUploadProgress}%</span>
                  </div>
                  <div className="w-full bg-muted/60 rounded-full h-1.5 overflow-hidden">
                    <div
                      className="bg-blue-500 h-1.5 rounded-full transition-all duration-150 ease-out"
                      style={{ width: `${Math.max(5, commentUploadProgress)}%` }}
                    />
                  </div>
                </div>
              )}

              {commentFile && (
                <div className="flex items-center justify-between p-2 rounded-lg border border-blue-500/30 bg-blue-500/5 text-xs">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <FileText className="w-4 h-4 text-blue-500 flex-shrink-0" />
                    <div className="truncate">
                      <span className="font-semibold text-foreground truncate block">{commentFile.name}</span>
                      <span className="text-[10px] text-muted-foreground">{ui("Attached via MEGA")}</span>
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setCommentFile(null)}
                    className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive flex-shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </Button>
                </div>
              )}

              <div className="flex justify-end">
                <Button onClick={handlePostComment} disabled={isPosting || isUploadingCommentFile} className="font-semibold gap-1.5">
                  {isPosting ? <Loader2 className="animate-spin w-4 h-4" /> : <Send className="w-4 h-4" />}
                  {t('thread.postReply')}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      ) : (
        <Alert className="mb-8 glass-panel border-primary/30">
          <AlertCircle className="h-4 w-4 text-primary" />
          <AlertTitle>{t('thread.guestReplyTitle')}</AlertTitle>
          <AlertDescription className="text-xs">
            <Link href="/login" className="text-primary font-semibold underline">
              {t('loginLink')}
            </Link>{' '}
            {t('or')}{' '}
            <Link href="/register" className="text-primary font-semibold underline">
              {t('registerLink')}
            </Link>{' '}
            {t('thread.guestReplyDescription')}
          </AlertDescription>
        </Alert>
      )}

      {/* Comments List */}
      {commentsLoading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="animate-spin h-8 w-8 text-primary" />
        </div>
      ) : comments && comments.length > 0 ? (
        <div className="space-y-4">
          {comments.map((c) => (
            <CommentItem
              key={c.id}
              comment={c}
              threadId={liveThread.id}
              isAuthorOrAdmin={isAuthorOrAdmin}
              isAcceptedSolution={liveThread.solvedCommentId === c.id}
              onQuote={handleQuote}
              onMarkSolution={handleMarkSolution}
            />
          ))}
        </div>
      ) : (
        <Card className="glass-panel text-center py-12 text-muted-foreground">
          <MessageSquare className="w-10 h-10 mx-auto mb-2 opacity-30 text-primary" />
          <p className="text-sm font-medium">{t('thread.noComments') || 'Be the first to reply to this discussion.'}</p>
        </Card>
      )}

      {/* 1-Click SOP / Work Instruction PDF Export Dialog */}
      <WorkInstructionExportDialog
        open={openExportDialog}
        onOpenChange={setOpenExportDialog}
        data={{
          title: liveThread.title,
          category: category?.name || liveThread.tag || 'Plant Maintenance',
          authorName: authorName,
          createdDate: liveThread.createdDate
            ? new Date(liveThread.createdDate.seconds * 1000).toLocaleDateString()
            : undefined,
          content: liveThread.content,
          isSolved: liveThread.isSolved,
          solutionText: comments?.find((c) => c.id === liveThread.solvedCommentId)?.content,
          rcaData: liveThread.rcaData,
        }}
      />
    </div>
  );
}
