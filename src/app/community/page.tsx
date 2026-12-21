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
  SlidersHorizontal,
  Trash2,
  PenTool,
  Code2,
  Calculator,
  BarChart3,
  BookOpen,
  Image as ImageIcon,
  Check,
  Lock,
  LockOpen,
  Paperclip,
  UploadCloud,
  FileText,
  X,
  ExternalLink,
} from 'lucide-react';
import { uploadFileViaApi } from '@/lib/upload-file';

// (rest of file imports follow...)
import { Card, CardDescription, CardFooter, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useCollection, useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, serverTimestamp, addDoc, doc, where, orderBy, getDocs, writeBatch, deleteDoc } from 'firebase/firestore';
import Link from 'next/link';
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
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { useUserRole } from '@/hooks/useUserRole';
import { ReputationBadge } from '@/components/community/reputation-badge';
import { SchematicMarkupDialog } from '@/components/community/schematic-markup-dialog';
import { SolvedSolutionsWiki } from '@/components/community/solutions-wiki';
import { RcaBuilderDialog, RcaData } from '@/components/community/rca-builder-dialog';
import { IndustryBadgeList } from '@/components/community/industry-badge-chip';
import { SocialDrawing } from '@/components/social-drawing';
import { GitBranch } from 'lucide-react';

const newThreadSchema = z.object({
  title: z.string().min(5, 'Title must be at least 5 characters long.'),
  content: z.string().min(10, 'Content must be at least 10 characters long.'),
  categoryId: z.string({ required_error: 'Please select a category.' }),
  tag: z.string().optional(),
});

function NewThreadForm({ categories, onFormSubmit }: { categories: any[]; onFormSubmit: () => void }) {
  const ui = useUiText();
  const [loading, setLoading] = useState(false);
  const [markupImage, setMarkupImage] = useState<string | null>(null);
  const [openMarkupDialog, setOpenMarkupDialog] = useState(false);
  const [rcaData, setRcaData] = useState<RcaData | null>(null);
  const [openRcaDialog, setOpenRcaDialog] = useState(false);
  const [hasPoll, setHasPoll] = useState(false);
  const [pollQuestion, setPollQuestion] = useState('');
  const [pollOptions, setPollOptions] = useState<string[]>(['', '']);
  const [attachedFile, setAttachedFile] = useState<{ name: string; url: string; fileId?: string; size?: number } | null>(null);
  const [isUploadingFile, setIsUploadingFile] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const communityFileInputRef = React.useRef<HTMLInputElement>(null);
  const { user } = useUser();
  const { isAdmin, isModerator } = useUserRole();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('community');

  const currentUserProfileRef = useMemoFirebase(
    () => (user && firestore ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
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

  const form = useForm<z.infer<typeof newThreadSchema>>({
    resolver: zodResolver(newThreadSchema),
    defaultValues: {
      title: '',
      content: '',
      tag: 'General',
    },
  });

  const handleCommunityFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setIsUploadingFile(true);
      setUploadProgress(1);
      try {
        const res = await uploadFileViaApi(file, (pct) => {
          setUploadProgress(pct);
        });
        setAttachedFile({
          name: res.file?.fileName || file.name,
          url: res.file?.downloadPage || '',
          fileId: res.file?.fileId || '',
          size: file.size,
        });
        toast({
          title: ui("File uploaded to MEGA"),
          description: file.name,
        });
      } catch (err: any) {
        toast({
          variant: 'destructive',
          title: ui("File Upload Failed"),
          description: err.message || ui("Could not upload file to MEGA"),
        });
      } finally {
        setIsUploadingFile(false);
        setUploadProgress(0);
        if (communityFileInputRef.current) communityFileInputRef.current.value = '';
      }
    }
  };

  const selectedCategoryId = form.watch('categoryId');
  const selectedCategory = categories?.find((c) => c.id === selectedCategoryId);
  const parentCategoryOfSelected = selectedCategory?.parentId
    ? categories?.find((c) => c.id === selectedCategory.parentId)
    : null;
  const isSelectedCategoryLocked = Boolean(selectedCategory?.isLocked || parentCategoryOfSelected?.isLocked);

  const { mainCategories, subCategoriesByParent } = useMemo(() => {
    if (!categories) return { mainCategories: [], subCategoriesByParent: new Map() };
    const main: any[] = [];
    const subByParent = new Map<string, any[]>();
    categories.forEach((cat) => {
      if (!cat.parentId || cat.parentId === 'none' || cat.parentId === null) {
        main.push(cat);
      } else {
        const existing = subByParent.get(cat.parentId) || [];
        existing.push(cat);
        subByParent.set(cat.parentId, existing);
      }
    });
    return { mainCategories: main, subCategoriesByParent: subByParent };
  }, [categories]);

  const insertCodeSnippet = (language: 'scl' | 'ladder' | 'structuredText') => {
    const current = form.getValues('content') || '';
    const snippet = `\n\`\`\`scl\n// Siemens SCL Diagnostic Block\nFUNCTION_BLOCK "DiagnosticControl"\nVAR_INPUT\n    #EnableMotor : Bool;\nEND_VAR\n\`\`\`\n`;
    form.setValue('content', current + snippet);
  };

  const insertCalculatorTag = (calcId: string) => {
    const current = form.getValues('content') || '';
    form.setValue('content', current + `\n[calc:${calcId}]\n`);
  };

  async function onSubmit(values: z.infer<typeof newThreadSchema>) {
    if (!user) {
      toast({
        variant: 'destructive',
        title: t('toast.authRequired'),
        description: t('toast.authRequiredDescription'),
      });
      return;
    }
    if (!firestore) return;

    if (isSelectedCategoryLocked && !canModerate) {
      toast({
        variant: 'destructive',
        title: t('form.categoryLockedTitle') || 'Category is Locked',
        description: t('form.categoryLockedDescription') || 'This category is locked. Only moderators and administrators can publish new discussions here.',
      });
      return;
    }

    setLoading(true);
    try {
      const numericId = Date.now();
      const threadsCollection = collection(firestore, 'community_threads');
      const filteredPollOptions = pollOptions.map((opt) => opt.trim()).filter((opt) => opt.length > 0);

      const newThread: any = {
        numericId,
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

      if (markupImage) newThread.markupImage = markupImage;
      if (rcaData) newThread.rcaData = rcaData;
      if (attachedFile) newThread.attachedFile = attachedFile;

      if (hasPoll && pollQuestion.trim() && filteredPollOptions.length >= 2) {
        newThread.poll = {
          question: pollQuestion.trim(),
          options: filteredPollOptions,
          votes: {},
          voters: {},
          totalVotes: 0,
        };
      }

      await addDoc(threadsCollection, newThread);
      toast({ title: t('toast.successTitle'), description: t('toast.successDescription') });
      onFormSubmit();
      form.reset();
      setMarkupImage(null);
      setRcaData(null);
      setAttachedFile(null);
      setHasPoll(false);
      setPollQuestion('');
      setPollOptions(['', '']);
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
    <>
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
                        <SelectValue placeholder={t('form.selectCategory')} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {mainCategories.map((mainCat) => {
                        const subCats = subCategoriesByParent.get(mainCat.id) || [];
                        const isMainLocked = Boolean(mainCat.isLocked);
                        return (
                          <React.Fragment key={mainCat.id}>
                            <SelectItem value={mainCat.id} className="font-semibold text-primary">
                              {mainCat.name} {isMainLocked ? ui("🔒 [Staff Only]") : ''}
                            </SelectItem>
                            {subCats.map((subCat: any) => {
                              const isSubLocked = Boolean(subCat.isLocked || isMainLocked);
                              return (
                                <SelectItem key={subCat.id} value={subCat.id} className="pl-6 text-xs text-muted-foreground">
                                  ↳ {subCat.name} {isSubLocked ? ui("🔒 [Staff Only]") : ''}
                                </SelectItem>
                              );
                            })}
                          </React.Fragment>
                        );
                      })}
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
                  <FormLabel>{t('form.tag')}</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value || 'General'}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder={ui("Tag")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="PLC">#PLC</SelectItem>
                      <SelectItem value="SCADA">#SCADA</SelectItem>
                      <SelectItem value="VFD">#VFD</SelectItem>
                      <SelectItem value="Motors">{ui("#Motors")}</SelectItem>
                      <SelectItem value="Hydraulics">{ui("#Hydraulics")}</SelectItem>
                      <SelectItem value="Sensors">{ui("#Sensors")}</SelectItem>
                      <SelectItem value="General">{ui("#General")}</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {isSelectedCategoryLocked && !canModerate && (
            <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-xs flex items-start gap-2.5 text-amber-700 dark:text-amber-300">
              <Lock className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold">{ui("Selected Category is Locked")}</p>
                <p className="text-[11px] opacity-90 mt-0.5">
                  {ui("Creating new discussions in this category is currently restricted to Administrators and Moderators.")}
                </p>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <FormLabel>{t('form.content')}</FormLabel>
              <div className="flex items-center gap-1 flex-wrap">
                <input
                  type="file"
                  ref={communityFileInputRef}
                  onChange={handleCommunityFileUpload}
                  className="hidden"
                />
                <Button
                  type="button"
                  variant={attachedFile ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => communityFileInputRef.current?.click()}
                  disabled={isUploadingFile}
                  className="h-6 px-2 text-[10px] gap-1"
                >
                  {isUploadingFile ? (
                    <>
                      <Loader2 className="w-3 h-3 animate-spin text-blue-500" />
                      {ui("Uploading")} {uploadProgress}%
                    </>
                  ) : (
                    <>
                      <Paperclip className="w-3 h-3 text-blue-500" />
                      {attachedFile ? ui("File Attached") : ui("+Attach File")}
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => insertCodeSnippet('scl')}
                  className="h-6 px-2 text-[10px] font-mono gap-1"
                >
                  <Code2 className="w-3 h-3 text-teal-500" /> +PLC SCL
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setOpenMarkupDialog(true)}
                  className="h-6 px-2 text-[10px] gap-1"
                >
                  <PenTool className="w-3 h-3 text-red-500" /> {ui("+Schematic")}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => insertCalculatorTag('ohms-law')}
                  className="h-6 px-2 text-[10px] gap-1"
                >
                  <Calculator className="w-3 h-3 text-primary" /> {ui("+Solver")}
                </Button>
                <Button
                  type="button"
                  variant={hasPoll ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setHasPoll(!hasPoll)}
                  className="h-6 px-2 text-[10px] gap-1"
                >
                  <BarChart3 className="w-3 h-3 text-purple-500" /> {ui("+Poll")}
                </Button>
                <Button
                  type="button"
                  variant={rcaData ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setOpenRcaDialog(true)}
                  className="h-6 px-2 text-[10px] gap-1"
                >
                  <GitBranch className="w-3 h-3 text-amber-500" /> {rcaData ? ui("RCA Attached") : ui("+RCA / 5-Why")}
                </Button>
              </div>
            </div>

            <FormField
              control={form.control}
              name="content"
              render={({ field }) => (
                <FormItem>
                  <FormControl>
                    <Textarea
                      placeholder={t('form.contentPlaceholder') || 'Describe your technical question...'}
                      rows={6}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Upload Progress Bar */}
          {isUploadingFile && (
            <div className="space-y-1.5 p-2.5 rounded-lg border border-blue-500/30 bg-blue-500/5">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-medium">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> {ui("Uploading")}
                </span>
                <span className="font-mono font-bold text-blue-600 dark:text-blue-400">{uploadProgress}%</span>
              </div>
              <div className="w-full bg-muted/60 rounded-full h-1.5 overflow-hidden">
                <div
                  className="bg-blue-500 h-1.5 rounded-full transition-all duration-150 ease-out"
                  style={{ width: `${Math.max(5, uploadProgress)}%` }}
                />
              </div>
            </div>
          )}

          {attachedFile && (
            <div className="flex items-center justify-between p-2.5 rounded-lg border border-blue-500/30 bg-blue-500/5 text-xs">
              <div className="flex items-center gap-2 overflow-hidden">
                <FileText className="w-4 h-4 text-blue-500 flex-shrink-0" />
                <div className="truncate">
                  <span className="font-semibold text-foreground truncate block">{attachedFile.name}</span>
                  <span className="text-[10px] text-muted-foreground">{ui("Hosted on MEGA")}</span>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setAttachedFile(null)}
                className="h-6 px-2 text-xs text-destructive hover:bg-destructive/10 flex-shrink-0"
              >
                {ui("Remove")}
              </Button>
            </div>
          )}

          {markupImage && (
            <div className="flex items-center justify-between p-2.5 rounded-lg border border-primary/30 bg-primary/5 text-xs">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-primary" />
                <span className="font-semibold text-foreground">{t('form.attachedSchematicTitle') || 'Annotated Schematic Attached'}</span>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setMarkupImage(null)}
                className="h-6 px-2 text-xs text-destructive hover:bg-destructive/10"
              >
                {t('form.remove') || 'Remove'}
              </Button>
            </div>
          )}

          {rcaData && (
            <div className="flex items-center justify-between p-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-xs">
              <div className="flex items-center gap-2">
                <GitBranch className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <span className="font-semibold text-foreground">
                  {ui("RCA 5-Why Attached:")} <strong className="text-primary">{rcaData.assetTag}</strong> ({rcaData.whySteps?.length || 0} {ui("Steps)")}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setOpenRcaDialog(true)}
                  className="h-6 px-2 text-[10px]"
                >
                  {ui("Edit")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setRcaData(null)}
                  className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="w-3 h-3" />
                </Button>
              </div>
            </div>
          )}

          {/* Interactive Poll Builder */}
          {hasPoll && (
            <div className="p-3 rounded-xl border border-purple-500/30 bg-purple-500/5 space-y-2.5 text-xs">
              <div className="flex items-center justify-between font-semibold text-purple-600 dark:text-purple-400">
                <span className="flex items-center gap-1.5">
                  <BarChart3 className="w-3.5 h-3.5" /> {t('form.pollTitle') || 'Technical Poll'}
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => setHasPoll(false)}
                  className="h-5 px-1.5 text-[10px] text-muted-foreground hover:text-destructive"
                >
                  {t('form.cancelPoll') || 'Cancel Poll'}
                </Button>
              </div>

              <Input
                placeholder={t('form.pollQuestionPlaceholder') || 'Enter poll question...'}
                value={pollQuestion}
                onChange={(e) => setPollQuestion(e.target.value)}
                className="h-8 text-xs bg-card"
              />

              <div className="space-y-1.5">
                {pollOptions.map((opt, i) => (
                  <Input
                    key={i}
                    placeholder={`${t('form.pollOptionPlaceholder') || 'Option'} ${i + 1}`}
                    value={opt}
                    onChange={(e) => {
                      const next = [...pollOptions];
                      next[i] = e.target.value;
                      setPollOptions(next);
                    }}
                    className="h-7 text-xs bg-card"
                  />
                ))}
              </div>

              {pollOptions.length < 4 && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPollOptions([...pollOptions, ''])}
                  className="h-6 text-[10px] w-full"
                >
                  {t('form.addOption') || '+ Add Another Option'}
                </Button>
              )}
            </div>
          )}

          <Button type="submit" disabled={loading} className="w-full font-semibold">
            {loading ? <Loader2 className="animate-spin" /> : t('form.submit')}
          </Button>
        </form>
      </Form>

      {/* Schematic Annotation Dialog */}
      <SchematicMarkupDialog
        open={openMarkupDialog}
        onOpenChange={setOpenMarkupDialog}
        onSaveMarkup={(dataUrl) => setMarkupImage(dataUrl)}
      />

      {/* RCA 5-Why Builder Dialog */}
      <RcaBuilderDialog
        open={openRcaDialog}
        onOpenChange={setOpenRcaDialog}
        initialData={rcaData}
        onSave={(data) => setRcaData(data)}
      />
    </>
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
  isAdmin,
  onDeleteThread,
}: {
  thread: any;
  isBookmarked: boolean;
  onToggleBookmark: (id: string, e: React.MouseEvent) => void;
  isAdmin?: boolean;
  onDeleteThread?: (threadId: string, e: React.MouseEvent) => void;
}) {
  const ui = useUiText();
  const { user } = useUser();
  const firestore = useFirestore();
  const [openSingleDelete, setOpenSingleDelete] = useState(false);
  const { t } = useTranslation('community');

  const authorRef = useMemoFirebase(
    () => (firestore && user ? doc(firestore, 'public_profiles', thread.authorId) : null),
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
                {thread.isLocked && (
                  <Badge variant="outline" className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-semibold flex items-center gap-1">
                    <Lock className="w-3 h-3" /> {t('thread.lockedBadge') || 'Locked'}
                  </Badge>
                )}
                {thread.isSolved && (
                  <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-semibold flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3" /> {ui("Solved")}
                  </Badge>
                )}
                {thread.tag && (
                  <Badge variant="secondary" className="text-[10px] font-mono">
                    #{thread.tag}
                  </Badge>
                )}
                {thread.rcaData && (
                  <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[10px] font-semibold flex items-center gap-1">
                    <GitBranch className="w-3 h-3" /> {ui("RCA 5-Why")}
                  </Badge>
                )}
                {thread.attachedFile && (
                  <Badge variant="outline" className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 text-[10px] font-semibold flex items-center gap-1">
                    <Paperclip className="w-3 h-3" /> {ui("Attachment")}
                  </Badge>
                )}
                {thread.likeCount >= 5 && (
                  <Badge variant="outline" className="text-primary border-primary/30 text-[10px] flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" /> {ui("Trending")}
                  </Badge>
                )}
              </div>
              <CardTitle className="text-base font-semibold group-hover:text-primary transition-colors leading-snug">
                {thread.title}
              </CardTitle>
            </div>
            <div className="flex items-center gap-1 flex-shrink-0">
              <Button
                variant="ghost"
                size="icon"
                className={cn(
                  "h-8 w-8 text-muted-foreground hover:text-primary transition-colors",
                  isBookmarked && "text-primary fill-primary"
                )}
                onClick={(e) => onToggleBookmark(String(thread.numericId || thread.id), e)}
                title={isBookmarked ? ui("Remove Bookmark") : ui("Save Thread")}
              >
                <Bookmark className={cn("w-4 h-4", isBookmarked && "fill-current")} />
              </Button>

              {isAdmin && onDeleteThread && (
                <AlertDialog open={openSingleDelete} onOpenChange={setOpenSingleDelete}>
                  <AlertDialogTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-muted-foreground hover:text-destructive transition-colors"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setOpenSingleDelete(true);
                      }}
                      title={ui("Admin: Delete Thread")}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent onClick={(e) => e.stopPropagation()}>
                    <AlertDialogHeader>
                      <AlertDialogTitle className="text-destructive flex items-center gap-2">
                        <Trash2 className="w-5 h-5" />
                        {t('admin.deleteSingleThread') || 'Delete Thread'}
                      </AlertDialogTitle>
                      <AlertDialogDescription>
                        {t('admin.deleteSingleConfirm') || 'Are you sure you want to delete this thread? This action cannot be undone.'}
                      </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel onClick={(e) => { e.stopPropagation(); setOpenSingleDelete(false); }}>
                        {t('admin.cancel') || 'Cancel'}
                      </AlertDialogCancel>
                      <AlertDialogAction
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenSingleDelete(false);
                          onDeleteThread(thread.id, e);
                        }}
                        className="bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold"
                      >
                        {t('admin.deleteSingleThread') || 'Delete'}
                      </AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              )}
            </div>
          </div>
          <CardDescription className="flex items-center gap-2 pt-1 flex-wrap">
            <Link
              href={`/community/user/${author?.id || thread.authorId}`}
              onClick={(e) => e.stopPropagation()}
              className="inline-flex items-center gap-2 hover:underline z-10"
            >
              <Avatar className="h-5 w-5 border">
                {author?.photoURL && <AvatarImage src={author.photoURL} />}
                <AvatarFallback className="text-[10px]">{author?.name ? getInitials(author.name) : 'EM'}</AvatarFallback>
              </Avatar>
              <div className="flex items-center gap-1.5 text-xs flex-wrap">
                {RoleIcon && <RoleIcon className={cn("w-3 h-3", roleColorClass)} />}
                <span className={cn(roleColorClass, 'font-medium hover:text-primary')}>{authorName}</span>
              </div>
            </Link>

            <ReputationBadge userProfile={author} size="xs" />
            <IndustryBadgeList badges={author?.industryBadges || author?.specializations} max={2} size="xs" />

            <span className="text-muted-foreground">·</span>
            <span className="text-muted-foreground text-[11px]">
              {thread.createdDate ? new Date(thread.createdDate.seconds * 1000).toLocaleDateString() : ui("Just now")}
            </span>
          </CardDescription>
        </CardHeader>
        <CardFooter className="text-xs text-muted-foreground flex justify-between pt-0 pb-3 border-t border-border/40 mt-1 pt-2.5">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <MessageSquare className="w-3.5 h-3.5 text-primary" />
              <strong className="text-foreground font-semibold">{thread.commentCount || 0}</strong> {ui("replies")}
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
            {ui("Join Discussion")} <ArrowRight className="w-3 h-3 ml-1" />
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}

function CommunityPageContent() {
  const ui = useUiText();
  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category');

  const firestore = useFirestore();
  const { user } = useUser();
  const { isAdmin } = useUserRole();
  const { toast } = useToast();
  const [openNewThread, setOpenNewThread] = useState(false);
  const { t } = useTranslation('community');

  // Search & Filters state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'all' | 'trending' | 'solved' | 'wiki' | 'unanswered' | 'saved'>('all');
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);

  const handleDeleteSingleThread = async (threadId: string, e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!firestore || !isAdmin) return;

    try {
      await deleteDoc(doc(firestore, 'community_threads', threadId));
      toast({
        title: t('admin.allThreadsDeleted') || 'Thread Deleted',
        description: ui("Discussion thread successfully deleted."),
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: ui("Error"),
        description: error.message || ui("Could not delete thread."),
      });
    }
  };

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
        title: exists ? ui("Bookmark Removed") : ui("Thread Bookmarked"),
        description: exists ? ui("Thread removed from your saved list.") : ui("Thread saved for quick reference."),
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
          const q = searchQuery.trim().toLowerCase();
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
    <div className="social forum landing-width">
      {/* Header Banner */}
      <section className="social-hero blueprint">
        <SocialDrawing/>
        <div className="social-copy">
          <div className="draft-label"><Users size={16}/> EngineerMate</div>
          <h1>{t('title') || 'Community Forum'}<span>.</span></h1>
          <p>{t('description')}</p>
          <div className="social-actions">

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
              <Plus className="w-4 h-4 mr-2" /> {ui("Log In to Post")}
            </Link>
          </Button>
        )}
          <Button variant="outline" onClick={()=>{setActiveTab('wiki');document.getElementById('discussion-feed')?.scrollIntoView()}}>
            <BookOpen size={16}/> {(t('tabs.wiki') || 'Solutions Wiki').replace(/^[^\p{L}]+/u,'')}
          </Button>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left / Main Discussion Feed */}
        <div id="discussion-feed" className="lg:col-span-8 min-w-0 space-y-4 scroll-mt-24">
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

          {categoryParam && (selectedCategory?.isLocked || parentCategory?.isLocked) && (
            <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs flex items-start gap-2.5 shadow-2xs">
              <Lock className="w-4 h-4 text-amber-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-bold text-amber-900 dark:text-amber-300">
                  {ui("Locked Category (Staff Moderation)")}
                </p>
                <p className="text-[11px] text-amber-800/90 dark:text-amber-300/90 mt-0.5">
                  {ui("This category is locked. Only administrators and moderators are authorized to publish new discussions or replies here.")}
                </p>
              </div>
            </div>
          )}

          {/* Search and Discovery Filters */}
          <div className="forum-tools">
            {activeTab !== 'wiki' && <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search" aria-label={ui("Search discussions")}
                placeholder={ui("Search topics, questions, or keywords...")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-12 text-sm rounded-xl bg-background/70"
              />
            </div>}
            <div className="forum-tabs">
              {[
                { id: 'all', label: t('tabs.all') || 'All' },
                { id: 'trending', label: t('tabs.trending') || '🔥 Trending' },
                { id: 'solved', label: t('tabs.solved') || '✅ Solved' },
                { id: 'wiki', label: t('tabs.wiki') || '📚 Solutions Wiki' },
                { id: 'unanswered', label: t('tabs.unanswered') || 'Unanswered' },
                { id: 'saved', label: t('tabs.saved') || '🔖 Saved' },
              ].map((tab,index) => (
                <Button
                  aria-pressed={activeTab===tab.id}
                  key={tab.id}
                  variant={activeTab === tab.id ? "default" : "outline"}
                  size="sm"
                  onClick={() => setActiveTab(tab.id as any)}
                  className="rounded-full text-xs font-medium px-3 h-8 whitespace-nowrap"
                >
                  {React.createElement([MessageSquare,TrendingUp,CheckCircle2,BookOpen,HelpCircle,Bookmark][index],{size:15})}
                  {tab.label.replace(/^[^\p{L}]+/u,'')}
                </Button>
              ))}
            </div>
          </div>

          {/* Thread List Feed or Solutions Wiki */}
          {activeTab === 'wiki' ? (
            <SolvedSolutionsWiki threads={categoryParam ? threads?.filter(th=>th.categoryId===categoryParam) || [] : threads || []} />
          ) : categoriesLoading || threadsLoading ? (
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
                  isAdmin={isAdmin}
                  onDeleteThread={handleDeleteSingleThread}
                />
              ))}
            </div>
          ) : (
            <Card className="forum-empty text-center text-muted-foreground">
              <div>{activeTab==='saved'?<Bookmark/>:<MessageSquare/>}</div>
              <CardTitle className="text-lg text-foreground">{searchQuery?ui("No matching discussions"):activeTab==='saved'?ui("No saved discussions"):activeTab==='all'&&!categoryParam?ui("Start a conversation"):ui("No discussions found")}</CardTitle>
              <CardDescription className="text-xs mt-1 max-w-sm mx-auto">
                {searchQuery
                  ? ui("No results matched your search criteria. Try a different query.")
                  : activeTab==='saved'?ui("Use the bookmark icon on a discussion to keep it here."):activeTab==='all'&&!categoryParam?ui("Share a fault code, a design question or a repair that worked."):ui("Try a different filter or browse all discussions.")}
              </CardDescription>
              {searchQuery || activeTab!=='all' || categoryParam ?
                <Button asChild variant="outline"><Link href="/community" onClick={()=>{setSearchQuery('');setActiveTab('all')}}>{ui("Clear filters")}</Link></Button> :
                <Button asChild variant="outline"><Link href="/reference">{ui("Knowledge Base")} <ArrowRight/></Link></Button>}
            </Card>
          )}
        </div>

        {/* Right Sidebar: Categories & Community Guidelines */}
        <div className="forum-side lg:col-span-4 min-w-0 space-y-4">
          {threads && <div className="forum-counts">
            <Link href="/community" onClick={()=>{setSearchQuery('');setActiveTab('all')}}><MessageSquare/>{threads.length}<small>{ui("Discussions")}</small></Link>
            <Link href="/community" onClick={()=>{setSearchQuery('');setActiveTab('solved')}}><CheckCircle2/>{threads.filter(th=>th.isSolved).length}<small>{ui("Solved")}</small></Link>
          </div>}
          {/* Categories Widget */}
          {mainCategories.length>0 && <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Folder className="w-4 h-4 text-primary" /> {ui("Categories")}
                </span>
                {categoryParam && (
                  <Button asChild variant="ghost" size="sm" className="h-7 text-xs text-primary">
                    <Link href="/community">{ui("View All")}</Link>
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
                      <span className="flex items-center gap-1.5">
                        <Link className="hover:text-primary" href={`/community?category=${mainCat.id}`}>{mainCat.name}</Link>
                        {mainCat.isLocked && <Lock className="w-3 h-3 text-amber-500" />}
                      </span>
                    </div>
                    {subCats.map((sub: any) => {
                      const isSubLocked = Boolean(sub.isLocked || mainCat.isLocked);
                      return (
                        <Link
                          key={sub.id}
                          href={`/community?category=${sub.id}`}
                          className={cn(
                            "flex items-center justify-between px-3 py-1.5 rounded-md hover:bg-muted/70 transition-colors",
                            categoryParam === sub.id && "bg-primary/10 text-primary font-medium"
                          )}
                        >
                          <span className="truncate flex items-center gap-1.5">
                            {sub.name}
                            {isSubLocked && <Lock className="w-3 h-3 text-amber-500 flex-shrink-0" />}
                          </span>
                          <Badge variant="secondary" className="text-[10px] h-5 px-1.5">
                            {threadCounts.get(sub.id) || 0}
                          </Badge>
                        </Link>
                      );
                    })}
                  </div>
                );
              })}
            </CardContent>
          </Card>}

          {/* Mate+ Community Priority Banner */}
          <Card className="border-role-mateplus/30 bg-role-mateplus/5">
            <CardContent className="p-4 space-y-2">
              <div className="flex items-center gap-2 text-role-mateplus font-semibold text-sm">
                <Crown className="w-4 h-4" />
                <span>{ui("Mate+ Priority Q&A")}</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                {ui("Mate+ subscribers receive verified answer badges and expedited peer review from certified mechanical and electrical engineers.")}
              </p>
              <Button asChild variant="outline" size="sm" className="w-full text-xs mt-2 border-role-mateplus/40 hover:bg-role-mateplus/10">
                <Link href="/subscription">
                  {ui("Learn about Mate+ Access")} <ArrowRight className="w-3 h-3 ml-1" />
                </Link>
              </Button>
            </CardContent>
          </Card>

          {/* Community Tags Cloud */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs uppercase font-mono text-muted-foreground flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-primary" /> {ui("Popular Topics")}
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
                  onClick={() => {setActiveTab('all');setSearchQuery(tag.slice(1));document.getElementById('discussion-feed')?.scrollIntoView()}}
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
