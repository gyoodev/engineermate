'use client';

import React, { useState, useMemo } from 'react';
import { useUser, useFirestore, useMemoFirebase, useCollection, useDoc } from '@/firebase';
import {
  collection,
  query,
  orderBy,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
  arrayUnion
} from 'firebase/firestore';
import {
  Mail,
  MessageSquare,
  Search,
  CheckCircle2,
  Clock,
  AlertCircle,
  Trash2,
  Send,
  MoreHorizontal,
  ExternalLink,
  User,
  Crown,
  Shield,
  Loader2,
  Reply,
  Copy,
  Check,
  Filter,
  Sparkles,
  Inbox,
  Archive,
  RefreshCw
} from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/use-translation';
import { cn } from '@/lib/utils';

const categoryMap: Record<string, { label: string; icon: string; badgeColor: string }> = {
  technical: { label: 'Technical & Diagnostics', icon: '⚙️', badgeColor: 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/30' },
  mateplus: { label: 'Mate+ Billing', icon: '👑', badgeColor: 'bg-role-mateplus/10 text-role-mateplus border-role-mateplus/30' },
  feature: { label: 'Feature Request', icon: '💡', badgeColor: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30' },
  bug: { label: 'Bug Report', icon: '🐛', badgeColor: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30' },
  partnership: { label: 'Partnership', icon: '🏢', badgeColor: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30' },
  general: { label: 'General Inquiry', icon: '💬', badgeColor: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/30' },
};

const statusMap: Record<string, { label: string; color: string; badge: string }> = {
  new: { label: 'New', color: 'text-amber-500', badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30' },
  in_progress: { label: 'In Progress', color: 'text-blue-500', badge: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30' },
  answered: { label: 'Answered', color: 'text-emerald-500', badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30' },
  archived: { label: 'Archived', color: 'text-muted-foreground', badge: 'bg-muted text-muted-foreground border-border' },
};

export default function AdminContactPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const { t } = useTranslation('admin');

  const userProfileRef = useMemoFirebase(() => (user && firestore ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const isAdmin = userProfile?.roleId === 'admin';

  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSubmission, setSelectedSubmission] = useState<any | null>(null);
  const [replyText, setReplyText] = useState('');
  const [replyStatus, setReplyStatus] = useState<string>('answered');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // Submissions Query - Only runs for Root Administrators
  const submissionsQuery = useMemoFirebase(
    () => (firestore && isAdmin ? query(collection(firestore, 'contact_submissions'), orderBy('createdDate', 'desc')) : null),
    [firestore, isAdmin]
  );
  const { data: submissions, isLoading } = useCollection(submissionsQuery);

  if (!isProfileLoading && userProfile && !isAdmin) {
    return (
      <Card className="glass-card text-center p-8">
        <CardHeader>
          <div className="mx-auto bg-destructive/10 p-4 rounded-full w-fit">
            <Shield className="h-10 w-10 text-destructive" />
          </div>
          <CardTitle className="pt-2 text-lg">Administrator Access Only</CardTitle>
          <CardDescription className="text-xs">
            Contact inquiries and direct responses are restricted strictly to Root Administrators.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  // Compute Metrics
  const metrics = useMemo(() => {
    if (!submissions) return { total: 0, newCount: 0, inProgress: 0, answered: 0 };
    return {
      total: submissions.length,
      newCount: submissions.filter((s) => s.status === 'new' || !s.status).length,
      inProgress: submissions.filter((s) => s.status === 'in_progress').length,
      answered: submissions.filter((s) => s.status === 'answered').length,
    };
  }, [submissions]);

  // Filter Submissions
  const filteredSubmissions = useMemo(() => {
    if (!submissions) return [];
    return submissions.filter((sub) => {
      // Tab filter
      const subStatus = sub.status || 'new';
      if (activeTab === 'new' && subStatus !== 'new') return false;
      if (activeTab === 'in_progress' && subStatus !== 'in_progress') return false;
      if (activeTab === 'answered' && subStatus !== 'answered') return false;
      if (activeTab === 'archived' && subStatus !== 'archived') return false;

      // Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesName = sub.name?.toLowerCase().includes(q);
        const matchesEmail = sub.email?.toLowerCase().includes(q);
        const matchesSubject = sub.subject?.toLowerCase().includes(q);
        const matchesMessage = sub.message?.toLowerCase().includes(q);
        const matchesCategory = sub.category?.toLowerCase().includes(q);
        if (!matchesName && !matchesEmail && !matchesSubject && !matchesMessage && !matchesCategory) {
          return false;
        }
      }

      return true;
    });
  }, [submissions, activeTab, searchQuery]);

  // Status Updater
  const handleUpdateStatus = async (id: string, newStatus: string) => {
    if (!firestore) return;
    try {
      await updateDoc(doc(firestore, 'contact_submissions', id), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
      toast({
        title: 'Status Updated',
        description: `Inquiry marked as ${statusMap[newStatus]?.label || newStatus}.`,
      });
      if (selectedSubmission && selectedSubmission.id === id) {
        setSelectedSubmission((prev: any) => ({ ...prev, status: newStatus }));
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message || 'Failed to update status.',
      });
    }
  };

  // Submit Direct Reply
  const handleSendReply = async () => {
    if (!firestore || !selectedSubmission || !replyText.trim()) {
      toast({ variant: 'destructive', title: 'Empty Reply', description: 'Please enter a reply message.' });
      return;
    }

    setIsSendingReply(true);
    try {
      const newReply = {
        id: crypto.randomUUID(),
        text: replyText.trim(),
        adminName: userProfile?.name || user?.displayName || 'Administrator',
        adminEmail: user?.email || '',
        adminUid: user?.uid || '',
        createdDate: Timestamp.now(),
      };

      const subRef = doc(firestore, 'contact_submissions', selectedSubmission.id);
      await updateDoc(subRef, {
        replies: arrayUnion(newReply),
        status: replyStatus,
        lastRepliedDate: serverTimestamp(),
      });

      // Automated SMTP Dispatch via Backend Mailer
      try {
        const emailRes = await fetch('/api/admin/send-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            to: selectedSubmission.email,
            recipientName: selectedSubmission.name,
            subject: `Re: ${selectedSubmission.subject} [EngineerMate Support]`,
            replyText: replyText.trim(),
            originalMessage: selectedSubmission.message,
            adminName: userProfile?.name || user?.displayName || 'EngineerMate Support',
            submissionId: selectedSubmission.id,
          }),
        });

        const emailData = await emailRes.json();
        if (emailRes.ok && emailData.success) {
          toast({
            title: t('contactAdmin.replyAndEmailed') || 'Reply Saved & Emailed',
            description: `Response successfully dispatched via SMTP to ${selectedSubmission.email}.`,
          });
        } else if (emailData.skipped) {
          toast({
            title: t('contactAdmin.replySaved') || 'Reply Saved & Logged',
            description: t('contactAdmin.smtpDisabledNote') || 'Logged in inquiry history. Note: Outgoing SMTP is disabled in Settings.',
          });
        } else {
          toast({
            variant: 'destructive',
            title: 'Reply Saved (Email Delivery Issue)',
            description: emailData.error || 'Reply logged in database, but SMTP email could not be sent.',
          });
        }
      } catch (emailErr: any) {
        toast({
          title: t('contactAdmin.replySaved') || 'Reply Saved & Logged',
          description: t('contactAdmin.replySavedDesc') || 'Response has been logged into the inquiry record.',
        });
      }

      // Update local state in modal
      setSelectedSubmission((prev: any) => ({
        ...prev,
        status: replyStatus,
        replies: [...(prev.replies || []), newReply],
      }));
      setReplyText('');
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error Saving Reply',
        description: error.message || 'Failed to save reply.',
      });
    } finally {
      setIsSendingReply(false);
    }
  };

  // Launch External Email Client (1-Click Mailto)
  const handleOpenMailClient = (sub: any) => {
    const subject = encodeURIComponent(`Re: ${sub.subject} [EngineerMate Support]`);
    const body = encodeURIComponent(
      `Hello ${sub.name},\n\n${replyText ? replyText + '\n\n' : ''}---\nBest regards,\n${userProfile?.name || 'EngineerMate Support Team'}\nEngineerMate Industrial Engineering Platform\nhttps://engineermate.com`
    );
    window.open(`mailto:${sub.email}?subject=${subject}&body=${body}`, '_blank');
  };

  // Delete Submission
  const handleDeleteSubmission = async () => {
    if (!firestore || !deleteTargetId) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(firestore, 'contact_submissions', deleteTargetId));
      toast({
        title: 'Inquiry Deleted',
        description: 'Submission has been permanently removed.',
      });
      if (selectedSubmission?.id === deleteTargetId) {
        setSelectedSubmission(null);
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Delete Failed',
        description: error.message || 'Could not delete submission.',
      });
    } finally {
      setIsDeleting(false);
      setDeleteTargetId(null);
    }
  };

  // Template Quick Inserters
  const insertTemplate = (templateType: string) => {
    const senderName = selectedSubmission?.name || 'Engineer';
    switch (templateType) {
      case 'technical':
        setReplyText(
          `Hello ${senderName},\n\nThank you for reaching out to EngineerMate Technical Support.\n\nWe have reviewed the calculation parameters and machinery specifications you provided. Based on our diagnostic solver, ...\n\nPlease let us know if you require further telemetry checks or PLC logic adjustments.`
        );
        break;
      case 'billing':
        setReplyText(
          `Hello ${senderName},\n\nThank you for contacting us regarding your Mate+ membership.\n\nWe have verified your account records and confirmed ...\n\nPlease let us know if you need any additional invoice copies or billing adjustments.`
        );
        break;
      case 'feature':
        setReplyText(
          `Hello ${senderName},\n\nThank you for submitting this valuable tool suggestion!\n\nOur engineering team has evaluated this requirement and added it to our active platform roadmap. We will notify you once this capability is published.`
        );
        break;
      case 'general':
        setReplyText(
          `Hello ${senderName},\n\nThank you for contacting EngineerMate.\n\nRegarding your inquiry, ...\n\nFeel free to reply if you have any additional questions!`
        );
        break;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Metrics Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <Card className="glass-card">
          <CardHeader className="pb-1 pt-4 px-4">
            <CardDescription className="text-xs flex items-center justify-between">
              <span>{t('contactAdmin.metricTotal') || 'Total Inquiries'}</span>
              <Inbox className="w-4 h-4 text-primary" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-headline">{metrics.total}</CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3 text-[11px] text-muted-foreground">
            {t('contactAdmin.metricTotalDesc') || 'All-time incoming messages'}
          </CardContent>
        </Card>

        <Card className="glass-card border-amber-500/30 bg-amber-500/5">
          <CardHeader className="pb-1 pt-4 px-4">
            <CardDescription className="text-xs flex items-center justify-between text-amber-600 dark:text-amber-400">
              <span className="font-semibold">{t('contactAdmin.metricNew') || 'New & Pending'}</span>
              <AlertCircle className="w-4 h-4 text-amber-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-headline text-amber-600 dark:text-amber-400">
              {metrics.newCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3 text-[11px] text-amber-700/80 dark:text-amber-300/80">
            {t('contactAdmin.metricNewDesc') || 'Requires initial response'}
          </CardContent>
        </Card>

        <Card className="glass-card border-blue-500/30">
          <CardHeader className="pb-1 pt-4 px-4">
            <CardDescription className="text-xs flex items-center justify-between text-blue-600 dark:text-blue-400">
              <span className="font-semibold">{t('contactAdmin.metricInProgress') || 'In Progress'}</span>
              <Clock className="w-4 h-4 text-blue-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-headline text-blue-600 dark:text-blue-400">
              {metrics.inProgress}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3 text-[11px] text-blue-700/80 dark:text-blue-300/80">
            {t('contactAdmin.metricInProgressDesc') || 'Under engineering review'}
          </CardContent>
        </Card>

        <Card className="glass-card border-emerald-500/30">
          <CardHeader className="pb-1 pt-4 px-4">
            <CardDescription className="text-xs flex items-center justify-between text-emerald-600 dark:text-emerald-400">
              <span className="font-semibold">{t('contactAdmin.metricAnswered') || 'Resolved & Answered'}</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </CardDescription>
            <CardTitle className="text-2xl font-bold font-headline text-emerald-600 dark:text-emerald-400">
              {metrics.answered}
            </CardTitle>
          </CardHeader>
          <CardContent className="px-4 pb-3 text-[11px] text-emerald-700/80 dark:text-emerald-300/80">
            {t('contactAdmin.metricAnsweredDesc') || 'Successfully concluded'}
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className="glass-card card-top-accent">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <CardTitle className="text-xl flex items-center gap-2">
                <Mail className="w-5 h-5 text-primary" />
                {t('contactAdmin.title') || 'Contact Inquiries & Support Desk'}
              </CardTitle>
              <CardDescription className="text-xs">
                {t('contactAdmin.subtitle') || 'Review user submissions, communicate responses, and track resolutions.'}
              </CardDescription>
            </div>

            {/* Search Input */}
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-muted-foreground" />
              <Input
                placeholder={t('contactAdmin.searchPlaceholder') || 'Search inquiries...'}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8 text-xs bg-card/60 h-9"
              />
            </div>
          </div>

          {/* Filter Tabs */}
          <div className="pt-3">
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="h-8 bg-muted/60 p-0.5 rounded-lg flex flex-wrap w-fit">
                <TabsTrigger value="all" className="text-xs px-3 py-1 rounded-md font-semibold">
                  {t('contactAdmin.tabAll') || 'All'} ({metrics.total})
                </TabsTrigger>
                <TabsTrigger value="new" className="text-xs px-3 py-1 rounded-md font-semibold text-amber-600 dark:text-amber-400">
                  {t('contactAdmin.tabNew') || 'New'} ({metrics.newCount})
                </TabsTrigger>
                <TabsTrigger value="in_progress" className="text-xs px-3 py-1 rounded-md font-semibold text-blue-600 dark:text-blue-400">
                  {t('contactAdmin.tabInProgress') || 'In Progress'} ({metrics.inProgress})
                </TabsTrigger>
                <TabsTrigger value="answered" className="text-xs px-3 py-1 rounded-md font-semibold text-emerald-600 dark:text-emerald-400">
                  {t('contactAdmin.tabAnswered') || 'Answered'} ({metrics.answered})
                </TabsTrigger>
                <TabsTrigger value="archived" className="text-xs px-3 py-1 rounded-md font-semibold">
                  {t('contactAdmin.tabArchived') || 'Archived'}
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </CardHeader>

        <CardContent className="pt-0">
          {isLoading ? (
            <div className="flex justify-center items-center h-48">
              <Loader2 className="animate-spin h-8 w-8 text-primary" />
            </div>
          ) : filteredSubmissions.length > 0 ? (
            <>
              {/* Mobile View: Cards (block sm:hidden) */}
              <div className="block sm:hidden space-y-3">
                {filteredSubmissions.map((sub) => {
                  const cat = categoryMap[sub.category] || categoryMap.general;
                  const stat = statusMap[sub.status || 'new'] || statusMap.new;
                  return (
                    <div key={sub.id} className="glass-panel p-3.5 rounded-xl border space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5 min-w-0">
                          <p className="font-semibold text-xs text-foreground truncate">{sub.name}</p>
                          <p className="text-[11px] text-muted-foreground truncate">{sub.email}</p>
                        </div>
                        <Badge variant="outline" className={cn('text-[9px] px-1.5 py-0 font-semibold', stat.badge)}>
                          {stat.label}
                        </Badge>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5">
                          <Badge variant="outline" className={cn('text-[9px] font-mono', cat.badgeColor)}>
                            {cat.icon} {cat.label}
                          </Badge>
                        </div>
                        <p className="font-semibold text-xs text-foreground leading-snug">{sub.subject}</p>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">{sub.message}</p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-border/50 text-[11px]">
                        <span className="text-muted-foreground">
                          {sub.createdDate ? new Date(sub.createdDate.seconds * 1000).toLocaleDateString() : '-'}
                        </span>
                        <div className="flex items-center gap-2">
                          <Button
                            size="sm"
                            variant="default"
                            onClick={() => {
                              setSelectedSubmission(sub);
                              setReplyStatus(sub.status === 'new' ? 'answered' : sub.status);
                            }}
                            className="h-7 text-xs px-2.5 font-semibold gap-1"
                          >
                            <Reply className="w-3 h-3" /> {t('contactAdmin.viewAndReply') || 'View & Reply'}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop View: Table (hidden sm:block) */}
              <div className="hidden sm:block overflow-x-auto w-full">
                <Table className="w-full min-w-[720px]">
                  <TableHeader>
                    <TableRow className="text-xs">
                      <TableHead>{t('contactAdmin.sender') || 'Sender'}</TableHead>
                      <TableHead>{t('contactAdmin.category') || 'Category'}</TableHead>
                      <TableHead>{t('contactAdmin.subjectAndMessage') || 'Subject & Message'}</TableHead>
                      <TableHead>{t('contactAdmin.status') || 'Status'}</TableHead>
                      <TableHead>{t('contactAdmin.date') || 'Date'}</TableHead>
                      <TableHead className="text-right">{t('contactAdmin.actions') || 'Actions'}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs">
                    {filteredSubmissions.map((sub) => {
                      const cat = categoryMap[sub.category] || categoryMap.general;
                      const stat = statusMap[sub.status || 'new'] || statusMap.new;
                      return (
                        <TableRow key={sub.id} className="hover:bg-muted/40 transition-colors">
                          {/* Sender */}
                          <TableCell className="min-w-[140px]">
                            <div className="flex items-center gap-2">
                              <Avatar className="h-7 w-7 text-[11px]">
                                <AvatarFallback className="bg-primary/10 text-primary font-bold">
                                  {sub.name ? sub.name[0].toUpperCase() : 'U'}
                                </AvatarFallback>
                              </Avatar>
                              <div className="min-w-0">
                                <div className="font-semibold text-foreground truncate flex items-center gap-1">
                                  {sub.name}
                                  {sub.userId && (
                                    <Badge variant="outline" className="text-[8px] px-1 py-0 bg-primary/10 text-primary border-primary/30">
                                      Member
                                    </Badge>
                                  )}
                                </div>
                                <div className="text-[11px] text-muted-foreground truncate font-mono">{sub.email}</div>
                              </div>
                            </div>
                          </TableCell>

                          {/* Category */}
                          <TableCell>
                            <Badge variant="outline" className={cn('text-[10px] font-mono flex items-center gap-1 w-fit', cat.badgeColor)}>
                              <span>{cat.icon}</span>
                              <span>{cat.label}</span>
                            </Badge>
                          </TableCell>

                          {/* Subject & Message */}
                          <TableCell className="max-w-[260px]">
                            <div className="space-y-0.5">
                              <p className="font-semibold text-foreground truncate">{sub.subject}</p>
                              <p className="text-[11px] text-muted-foreground truncate">{sub.message}</p>
                              {sub.replies && sub.replies.length > 0 && (
                                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                                  <Check className="w-2.5 h-2.5" /> {sub.replies.length} {sub.replies.length === 1 ? 'reply' : 'replies'}
                                </span>
                              )}
                            </div>
                          </TableCell>

                          {/* Status */}
                          <TableCell>
                            <Select
                              value={sub.status || 'new'}
                              onValueChange={(val) => handleUpdateStatus(sub.id, val)}
                            >
                              <SelectTrigger className={cn('h-7 text-[11px] font-semibold rounded-full px-2.5 w-28 border', stat.badge)}>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="new" className="text-xs text-amber-600 font-semibold">New</SelectItem>
                                <SelectItem value="in_progress" className="text-xs text-blue-600 font-semibold">In Progress</SelectItem>
                                <SelectItem value="answered" className="text-xs text-emerald-600 font-semibold">Answered</SelectItem>
                                <SelectItem value="archived" className="text-xs text-muted-foreground font-semibold">Archived</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>

                          {/* Date */}
                          <TableCell className="text-muted-foreground whitespace-nowrap">
                            {sub.createdDate ? new Date(sub.createdDate.seconds * 1000).toLocaleDateString() : '-'}
                          </TableCell>

                          {/* Actions */}
                          <TableCell className="text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedSubmission(sub);
                                  setReplyStatus(sub.status === 'new' ? 'answered' : sub.status);
                                }}
                                className="h-7 text-xs px-2.5 font-semibold gap-1 hover:bg-primary hover:text-primary-foreground transition-all"
                              >
                                <Reply className="w-3 h-3" /> {t('contactAdmin.reply') || 'Reply'}
                              </Button>

                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button variant="ghost" size="icon" className="h-7 w-7">
                                    <MoreHorizontal className="w-3.5 h-3.5" />
                                  </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="text-xs">
                                  <DropdownMenuItem onClick={() => handleOpenMailClient(sub)} className="cursor-pointer">
                                    <ExternalLink className="mr-2 h-3.5 w-3.5" /> Launch Mail Client
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => setDeleteTargetId(sub.id)}
                                    className="text-destructive focus:text-destructive focus:bg-destructive/10 cursor-pointer"
                                  >
                                    <Trash2 className="mr-2 h-3.5 w-3.5 text-destructive" /> Delete Submission
                                  </DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            </>
          ) : (
            <div className="text-center py-12 text-muted-foreground space-y-2">
              <Inbox className="w-10 h-10 mx-auto opacity-30 text-primary" />
              <p className="text-xs font-semibold">{t('contactAdmin.noInquiriesFound') || 'No contact inquiries match your filter.'}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Reply & Thread Detail Dialog */}
      {selectedSubmission && (
        <Dialog open={!!selectedSubmission} onOpenChange={(open) => !open && setSelectedSubmission(null)}>
          <DialogContent className="max-w-2xl w-[95vw] max-h-[90vh] overflow-y-auto">
            <DialogHeader className="space-y-2 pb-2 border-b">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="outline" className={cn('text-xs font-mono', categoryMap[selectedSubmission.category]?.badgeColor)}>
                  {categoryMap[selectedSubmission.category]?.icon} {categoryMap[selectedSubmission.category]?.label || 'General'}
                </Badge>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-muted-foreground font-mono">
                    Ref #{selectedSubmission.id.slice(0, 8).toUpperCase()}
                  </span>
                  <Badge variant="outline" className={cn('text-[10px] font-semibold', statusMap[selectedSubmission.status || 'new']?.badge)}>
                    {statusMap[selectedSubmission.status || 'new']?.label}
                  </Badge>
                </div>
              </div>

              <DialogTitle className="text-lg font-bold text-foreground leading-snug">
                {selectedSubmission.subject}
              </DialogTitle>
              <DialogDescription className="text-xs flex flex-wrap items-center gap-2">
                <span className="font-semibold text-foreground">{selectedSubmission.name}</span>
                <span>·</span>
                <a href={`mailto:${selectedSubmission.email}`} className="text-primary hover:underline font-mono">
                  {selectedSubmission.email}
                </a>
                <span>·</span>
                <span>
                  {selectedSubmission.createdDate
                    ? new Date(selectedSubmission.createdDate.seconds * 1000).toLocaleString()
                    : 'Recent'}
                </span>
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2 text-xs">
              {/* Original User Message */}
              <div className="p-3.5 rounded-xl bg-card/80 border space-y-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground font-mono block">
                  {t('contactAdmin.userInquiryMessage') || 'Original Inquiry Message'}
                </span>
                <p className="text-foreground whitespace-pre-wrap leading-relaxed">
                  {selectedSubmission.message}
                </p>
              </div>

              {/* Past Responses Log */}
              {selectedSubmission.replies && selectedSubmission.replies.length > 0 && (
                <div className="space-y-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground font-mono block">
                    {t('contactAdmin.previousReplies') || 'Response History'} ({selectedSubmission.replies.length})
                  </span>
                  <div className="space-y-2">
                    {selectedSubmission.replies.map((rep: any, idx: number) => (
                      <div key={rep.id || idx} className="p-3 rounded-xl bg-primary/5 border border-primary/20 space-y-1">
                        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                          <span className="font-semibold text-primary flex items-center gap-1">
                            <Shield className="w-3 h-3" /> {rep.adminName || 'Administrator'}
                          </span>
                          <span>
                            {rep.createdDate?.seconds
                              ? new Date(rep.createdDate.seconds * 1000).toLocaleString()
                              : 'Logged'}
                          </span>
                        </div>
                        <p className="text-foreground whitespace-pre-wrap text-xs">{rep.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Direct Reply Composer */}
              <div className="space-y-2 pt-2 border-t">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Reply className="w-3.5 h-3.5 text-primary" /> {t('contactAdmin.composeReply') || 'Compose Official Response'}
                  </span>

                  {/* Quick Canned Templates */}
                  <div className="flex flex-wrap items-center gap-1">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => insertTemplate('technical')}
                      className="h-6 text-[10px] px-2"
                    >
                      ⚙️ Diagnostic
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => insertTemplate('billing')}
                      className="h-6 text-[10px] px-2"
                    >
                      👑 Billing
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => insertTemplate('feature')}
                      className="h-6 text-[10px] px-2"
                    >
                      💡 Roadmap
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => insertTemplate('general')}
                      className="h-6 text-[10px] px-2"
                    >
                      💬 General
                    </Button>
                  </div>
                </div>

                <Textarea
                  placeholder={t('contactAdmin.replyPlaceholder') || 'Write your direct response to the engineer...'}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  rows={5}
                  className="text-xs bg-card/60"
                />

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-muted-foreground font-semibold">
                      {t('contactAdmin.updateStatusTo') || 'Status after reply:'}
                    </span>
                    <Select value={replyStatus} onValueChange={setReplyStatus}>
                      <SelectTrigger className="h-8 text-xs w-32 bg-card">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="answered" className="text-xs text-emerald-600 font-semibold">Answered</SelectItem>
                        <SelectItem value="in_progress" className="text-xs text-blue-600 font-semibold">In Progress</SelectItem>
                        <SelectItem value="archived" className="text-xs text-muted-foreground font-semibold">Archived</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => handleOpenMailClient(selectedSubmission)}
                      className="h-8 text-xs font-semibold gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {t('contactAdmin.openEmailClient') || 'Launch Mailto'}
                    </Button>

                    <Button
                      type="button"
                      onClick={handleSendReply}
                      disabled={isSendingReply || !replyText.trim()}
                      className="h-8 text-xs font-semibold gap-1.5 shadow-md"
                    >
                      {isSendingReply ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Send className="w-3.5 h-3.5" />
                      )}
                      {t('contactAdmin.saveAndLogReply') || 'Save Reply & Mark'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter className="pt-2 border-t">
              <Button variant="ghost" size="sm" onClick={() => setSelectedSubmission(null)} className="text-xs">
                {t('contactAdmin.close') || 'Close'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Delete Confirmation Alert */}
      <AlertDialog open={!!deleteTargetId} onOpenChange={(open) => !open && setDeleteTargetId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="text-destructive flex items-center gap-2">
              <Trash2 className="w-5 h-5" />
              {t('contactAdmin.deleteTitle') || 'Delete Inquiry Record'}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {t('contactAdmin.deleteDesc') || 'Are you sure you want to delete this submission? This action cannot be undone.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>{t('contactAdmin.cancel') || 'Cancel'}</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteSubmission}
              disabled={isDeleting}
              className="bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold"
            >
              {isDeleting ? 'Deleting...' : t('contactAdmin.confirmDelete') || 'Delete Submission'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
