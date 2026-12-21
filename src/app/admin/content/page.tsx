'use client';

import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc, orderBy, query, serverTimestamp } from 'firebase/firestore';
import { authFetch } from '@/lib/auth-fetch';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import {
  Loader2,
  PlusCircle,
  Trash2,
  Edit,
  FileText,
  ChevronsUpDown,
  Check,
  Library,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Clock,
  DownloadCloud,
  FileCheck,
  Search,
  Filter,
} from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from '@/components/ui/command';
import { cn } from '@/lib/utils';

const getI18nText = (val: any, lang: string): string => {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    return val[lang] || val['en'] || val['bg'] || Object.values(val)[0] || '';
  }
  return String(val);
};

const iconList = [
  "Activity", "Book", "CircuitBoard", "Cpu", "Database", "FileText", "Gauge",
  "HardHat", "Key", "Layers", "Library", "Lock", "Power", "Shield", "Wrench", "Zap"
];

const IconPicker = ({ value, onChange, onOpenChange }: { value?: string; onChange: (value: string) => void; onOpenChange: (open: boolean) => void }) => {
  const ui = useUiText();
  const [open, setOpen] = useState(false);
  const SelectedIcon = value ? ((LucideIcons as any)[value] as React.ElementType) : null;

  return (
    <Popover open={open} onOpenChange={(isOpen) => { setOpen(isOpen); onOpenChange(isOpen); }}>
      <PopoverTrigger asChild>
        <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between h-9 text-xs">
          <div className="flex items-center gap-2">
            {SelectedIcon ? <SelectedIcon className="h-4 w-4 text-primary" /> : null}
            {value || "Select icon..."}
          </div>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[240px] p-0">
        <Command>
          <CommandInput placeholder={ui("Search icons...")} className="h-9 text-xs" />
          <CommandList>
            <CommandEmpty>{ui("No icon found.")}</CommandEmpty>
            <CommandGroup>
              {iconList.map((iconName) => {
                const Icon = (LucideIcons as any)[iconName] as React.ElementType;
                if (!Icon) return null;
                return (
                  <CommandItem
                    key={iconName}
                    value={iconName}
                    onSelect={(currentValue) => {
                      onChange(currentValue);
                      setOpen(false);
                      onOpenChange(false);
                    }}
                    className="text-xs"
                  >
                    <Check className={cn("mr-2 h-3.5 w-3.5", value === iconName ? "opacity-100" : "opacity-0")} />
                    <Icon className="mr-2 h-4 w-4 text-primary" />
                    {iconName}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
};

function SectionForm({ section, onFormSubmit }: { section?: any; onFormSubmit: () => void }) {
  const ui = useUiText();
  const [loading, setLoading] = useState(false);
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const isEditMode = !!section;

  const sectionSchema = z.object({
    name: z.object({
      en: z.string().min(1, 'English name is required'),
      bg: z.string().min(1, 'Bulgarian name is required'),
    }),
    description: z.object({
      en: z.string().min(1, 'English description is required'),
      bg: z.string().min(1, 'Bulgarian description is required'),
    }),
    icon: z.string().min(1, 'Icon is required'),
    order: z.coerce.number().default(0),
  });

  const form = useForm<z.infer<typeof sectionSchema>>({
    resolver: zodResolver(sectionSchema),
    defaultValues: {
      name: {
        en: typeof section?.name === 'object' ? section?.name?.en || '' : section?.name || '',
        bg: typeof section?.name === 'object' ? section?.name?.bg || '' : '',
      },
      description: {
        en: typeof section?.description === 'object' ? section?.description?.en || '' : section?.description || '',
        bg: typeof section?.description === 'object' ? section?.description?.bg || '' : '',
      },
      icon: section?.icon || 'FileText',
      order: section?.order ?? 0,
    },
  });

  async function onSubmit(values: z.infer<typeof sectionSchema>) {
    if (!firestore) return;
    setLoading(true);
    try {
      const id = isEditMode ? section.id : values.name.en.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      await setDoc(doc(firestore, 'reference_sections', id), { ...values, id });
      toast({
        title: isEditMode ? ui("Section Updated") : ui("Section Created"),
        description: values.name.en,
      });
      onFormSubmit();
      form.reset();
    } catch (e: any) {
      toast({ variant: 'destructive', title: ui("Error"), description: e.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="name.en"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">{ui("Section Name (EN)")}</FormLabel>
                <FormControl><Input placeholder={ui("e.g. Electrical Reference")} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="name.bg"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">{ui("Section Name (BG)")}</FormLabel>
                <FormControl><Input placeholder="e.g. Електротехника" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <FormField
            control={form.control}
            name="description.en"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">{ui("Description (EN)")}</FormLabel>
                <FormControl><Textarea rows={2} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="description.bg"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">{ui("Description (BG)")}</FormLabel>
                <FormControl><Textarea rows={2} {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <FormField
            control={form.control}
            name="icon"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">{ui("Icon")}</FormLabel>
                <FormControl>
                  <IconPicker value={field.value} onChange={field.onChange} onOpenChange={setIsIconPickerOpen} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="order"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">{ui("Display Order")}</FormLabel>
                <FormControl><Input type="number" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" disabled={loading || isIconPickerOpen} className="w-full font-semibold">
          {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : isEditMode ? ui("Save Section") : ui("Create Section")}
        </Button>
      </form>
    </Form>
  );
}

function SectionItem({ section }: { section: any }) {
  const ui = useUiText();
  const firestore = useFirestore();
  const { lang } = useTranslation('admin');
  const { toast } = useToast();

  const articlesQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, `reference_sections/${section.id}/articles`), orderBy('order')) : null),
    [firestore, section.id]
  );
  const { data: articles, isLoading: articlesLoading } = useCollection(articlesQuery);

  const [isSectionFormOpen, setSectionFormOpen] = useState(false);

  const deleteItem = async (path: string) => {
    if (!firestore || !window.confirm('Delete this section and all its articles?')) return;
    try {
      await deleteDoc(doc(firestore, path));
      toast({ title: ui("Section Deleted") });
    } catch (e: any) {
      toast({ variant: 'destructive', title: ui("Error"), description: e.message });
    }
  };

  const SectionIcon = section.icon && (LucideIcons as any)[section.icon] ? (LucideIcons as any)[section.icon] : FileText;
  const sectionName = getI18nText(section.name, lang);
  const sectionDesc = getI18nText(section.description, lang);

  return (
    <AccordionItem value={section.id} className="glass-card px-4 rounded-xl border mb-2">
      <AccordionTrigger className="hover:no-underline py-3">
        <div className="flex items-center gap-2.5 text-left">
          <div className="p-2 rounded-lg bg-primary/10 text-primary">
            <SectionIcon className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm sm:text-base font-semibold">{sectionName}</h3>
            <p className="text-xs text-muted-foreground line-clamp-1">{sectionDesc}</p>
          </div>
        </div>
      </AccordionTrigger>
      <AccordionContent className="pt-2 pb-4 space-y-3">
        <div className="flex flex-wrap gap-2">
          <Dialog open={isSectionFormOpen} onOpenChange={setSectionFormOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm" className="text-xs h-8">
                <Edit className="w-3 h-3 mr-1.5" /> {ui("Edit Section")}
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg w-[95vw]">
              <DialogHeader>
                <DialogTitle>{ui("Edit Section")}</DialogTitle>
              </DialogHeader>
              <SectionForm section={section} onFormSubmit={() => setSectionFormOpen(false)} />
            </DialogContent>
          </Dialog>
          <Button variant="destructive" size="sm" onClick={() => deleteItem(`reference_sections/${section.id}`)} className="text-xs h-8">
            <Trash2 className="w-3 h-3 mr-1.5" /> {ui("Delete")}
          </Button>
        </div>

        {articlesLoading ? (
          <div className="flex items-center justify-center p-4">
            <Loader2 className="animate-spin w-4 h-4 text-primary" />
          </div>
        ) : articles && articles.length > 0 ? (
          <div className="space-y-1.5">
            {articles.map((article: any) => (
              <div key={article.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 text-xs">
                <div className="truncate max-w-[280px]">
                  <span className="font-medium">{getI18nText(article.title, lang)}</span>
                  {article.fileName && (
                    <span className="block text-[10px] text-muted-foreground truncate">📎 {article.fileName}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {(article.fileUrl || article.directLink) && (
                    <a
                      href={article.directLink || article.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline text-[11px] flex items-center gap-1"
                    >
                      <DownloadCloud className="w-3 h-3" /> {ui("File")}
                    </a>
                  )}
                  <span className="text-muted-foreground font-mono text-[10px]">{ui("Order:")} {article.order ?? 0}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground py-2 text-center">{ui("No articles under this section.")}</p>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}

function ContributionsApprovalManager({ sections }: { sections: any[] }) {
  const ui = useUiText();
  const firestore = useFirestore();
  const { lang, t } = useTranslation('admin');
  const { toast } = useToast();
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTargetSection, setSelectedTargetSection] = useState<string>('');
  const [approvingId, setApprovingId] = useState<string | null>(null);

  const contributionsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'reference_contributions') : null),
    [firestore]
  );
  const { data: rawContributions, isLoading } = useCollection(contributionsQuery);

  const contributions = React.useMemo(() => {
    if (!rawContributions) return [];
    return [...rawContributions].sort((a: any, b: any) => {
      const timeA = a.createdDate?.toMillis ? a.createdDate.toMillis() : (a.createdDate?.seconds ? a.createdDate.seconds * 1000 : 0);
      const timeB = b.createdDate?.toMillis ? b.createdDate.toMillis() : (b.createdDate?.seconds ? b.createdDate.seconds * 1000 : 0);
      return timeB - timeA;
    });
  }, [rawContributions]);

  const filteredContributions = React.useMemo(() => {
    return contributions.filter((c: any) => {
      if (filterStatus !== 'all' && (c.status || 'pending') !== filterStatus) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchesTitle = c.title?.toLowerCase().includes(q);
        const matchesDesc = c.description?.toLowerCase().includes(q);
        const matchesEmail = c.userEmail?.toLowerCase().includes(q);
        const matchesFile = c.fileName?.toLowerCase().includes(q);
        if (!matchesTitle && !matchesDesc && !matchesEmail && !matchesFile) return false;
      }
      return true;
    });
  }, [contributions, filterStatus, searchQuery]);

  const pendingCount = React.useMemo(() => {
    return contributions.filter((c: any) => (c.status || 'pending') === 'pending').length;
  }, [contributions]);

  const handleApprove = async (item: any, overrideSectionId?: string) => {
    if (!firestore) return;
    setApprovingId(item.id);
    try {
      const targetSectionId = overrideSectionId || item.categoryId || sections[0]?.id || 'general';
      const articleId = item.id || `contrib_${Date.now()}`;

      if(item.storage==='host'){
        const res=await authFetch(`/api/reference/${encodeURIComponent(item.id)}`,{method:'POST'});
        if(!res.ok) throw new Error('Unable to publish. Check the file and section.');
      } else {
      // Existing external contributions retain their original links.
      await setDoc(doc(firestore, `reference_sections/${targetSectionId}/articles`, articleId), {
        id: articleId,
        title: { en: item.title, bg: item.title },
        content: { en: item.description || item.title, bg: item.description || item.title },
        fileUrl: item.fileUrl || null,
        fileName: item.fileName || null,
        fileId: item.fileId || null,
        directLink: item.directLink || null,
        order: 99,
        createdAt: serverTimestamp(),
      });

      // 2. Mark contribution as approved
      await updateDoc(doc(firestore, 'reference_contributions', item.id), {
        status: 'approved',
        approvedAt: serverTimestamp(),
        publishedSectionId: targetSectionId,
      });
      }

      toast({
        title: ui("Document Approved & Published"),
        description: `${ui('Reference library')} · ${item.title}`,
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: ui("Approval Failed"),
        description: err.message || ui("Could not approve contribution."),
      });
    } finally {
      setApprovingId(null);
    }
  };

  const handleReject = async (item: any) => {
    if (!firestore) return;
    try {
      await updateDoc(doc(firestore, 'reference_contributions', item.id), {
        status: 'rejected',
        rejectedAt: serverTimestamp(),
      });
      toast({
        title: ui("Contribution Rejected"),
        description: item.title,
      });
    } catch (err: any) {
      toast({ variant: 'destructive', title: ui("Error"), description: err.message });
    }
  };

  const handleDelete = async (item: any) => {
    if (!firestore || !window.confirm(`${t('content.confirmDelete') || ui('Delete Submission')}\n${item.title}`)) return;
    try {
      if(item.storage==='host'){
        const res=await authFetch(`/api/reference/${encodeURIComponent(item.id)}`,{method:'DELETE'});
        if(!res.ok)throw new Error('Failed to remove submission.');
      } else await deleteDoc(doc(firestore, 'reference_contributions', item.id));
      toast({ title: ui("Contribution Deleted") });
    } catch (err: any) {
      toast({ variant: 'destructive', title: ui("Error"), description: err.message });
    }
  };

  return (
    <div className="space-y-4">
      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Button
            variant={filterStatus === 'pending' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilterStatus('pending')}
            className="h-8 text-xs gap-1.5"
          >
            <Clock className="w-3.5 h-3.5" /> {ui("Pending Approval")}
            {pendingCount > 0 && (
              <Badge className="ml-1 h-4 px-1.5 text-[10px] bg-amber-500 text-white hover:bg-amber-600">
                {pendingCount}
              </Badge>
            )}
          </Button>
          <Button
            variant={filterStatus === 'approved' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilterStatus('approved')}
            className="h-8 text-xs gap-1.5"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> {ui("Approved")}
          </Button>
          <Button
            variant={filterStatus === 'rejected' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilterStatus('rejected')}
            className="h-8 text-xs gap-1.5"
          >
            <XCircle className="w-3.5 h-3.5 text-rose-500" /> {ui("Rejected")}
          </Button>
          <Button
            variant={filterStatus === 'all' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setFilterStatus('all')}
            className="h-8 text-xs"
          >
            {ui("All Submissions (")}{contributions.length})
          </Button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={ui("Search documents...")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 text-xs h-8"
          />
        </div>
      </div>

      {/* Contributions List */}
      {isLoading ? (
        <div className="flex items-center justify-center p-12">
          <Loader2 className="animate-spin w-6 h-6 text-primary" />
        </div>
      ) : filteredContributions.length === 0 ? (
        <div className="text-center py-12 border rounded-xl bg-muted/20">
          <FileCheck className="w-10 h-10 text-muted-foreground/60 mx-auto mb-2" />
          <p className="text-sm font-semibold text-foreground">{ui("No Submissions Found")}</p>
          <p className="text-xs text-muted-foreground mt-0.5">
            {filterStatus === 'pending'
              ? ui("There are currently no document submissions awaiting approval.")
              : ui("No documents match your current filter query.")}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredContributions.map((item: any) => {
            const section = sections.find((s) => s.id === item.categoryId);
            const sectionTitle = section ? getI18nText(section.name, lang) : item.categoryId || 'General';
            const status = item.status || 'pending';

            return (
              <Card key={item.id} className="glass-card p-4 rounded-xl border space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-semibold text-sm text-foreground">{item.title}</h4>
                      <Badge
                        variant="outline"
                        className={cn(
                          'text-[10px] uppercase font-bold tracking-wider px-2 py-0.5',
                          status === 'pending' && 'bg-amber-500/10 text-amber-600 border-amber-500/30',
                          status === 'approved' && 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30',
                          status === 'rejected' && 'bg-rose-500/10 text-rose-600 border-rose-500/30'
                        )}
                      >
                        {status}
                      </Badge>
                      <Badge variant="secondary" className="text-[10px] font-medium">
                        📂 {sectionTitle}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {ui("Submitted by:")} <span className="font-medium text-foreground">{item.userEmail || item.userId || ui('Anonymous')}</span>
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {status !== 'approved' && (
                      <Button
                        size="sm"
                        disabled={approvingId === item.id}
                        onClick={() => handleApprove(item)}
                        className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-medium gap-1"
                      >
                        {approvingId === item.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        )}
                        {ui("Approve & Publish")}
                      </Button>
                    )}

                    {status === 'pending' && (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReject(item)}
                        className="h-8 text-xs border-rose-500/30 text-rose-600 hover:bg-rose-500/10"
                      >
                        <XCircle className="w-3.5 h-3.5 mr-1" /> {ui("Reject")}
                      </Button>
                    )}

                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete(item)}
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>

                {item.description && (
                  <p className="text-xs text-foreground/90 bg-muted/30 p-2.5 rounded-lg whitespace-pre-wrap leading-relaxed">
                    {item.description}
                  </p>
                )}

                {/* Attached File Banner */}
                <div className="flex items-center justify-between p-2.5 rounded-lg border border-primary/20 bg-primary/5 text-xs">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <FileText className="w-4 h-4 text-primary flex-shrink-0" />
                    <div className="truncate">
                      <span className="font-semibold text-foreground truncate block">{item.fileName || ui('Technical Document')}</span>
                      {item.fileId && <span className="text-[10px] text-muted-foreground">ID: {item.fileId}</span>}
                    </div>
                  </div>

                  {item.storage==='host' ? (
                    <Button size="sm" variant="outline" onClick={async()=>{
                      try {
                        const res=await authFetch(`/api/reference/${encodeURIComponent(item.id)}`);
                        if(!res.ok)throw new Error();
                        const link=document.createElement('a');
                        link.href=URL.createObjectURL(await res.blob());
                        link.download=item.fileName;
                        link.click();
                        setTimeout(()=>URL.revokeObjectURL(link.href),30000);
                      }catch{toast({variant:'destructive',title:ui("Unable to download document")});}
                    }}>{ui("Inspect File")}</Button>
                  ) : (item.fileUrl || item.directLink) && (
                    <a
                      href={item.directLink || item.fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-primary hover:underline text-xs font-semibold px-2.5 py-1 rounded-md bg-primary/10 hover:bg-primary/20 transition-colors flex-shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> {ui("Inspect File")}
                    </a>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default function AdminContentPage() {
  const ui = useUiText();
  const { t } = useTranslation('admin');
  const firestore = useFirestore();
  const [isSectionFormOpen, setSectionFormOpen] = useState(false);

  const sectionsQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'reference_sections'), orderBy('order')) : null),
    [firestore]
  );
  const { data: sections, isLoading } = useCollection(sectionsQuery);

  const contributionsQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'reference_contributions') : null),
    [firestore]
  );
  const { data: rawContributions } = useCollection(contributionsQuery);

  const pendingCount = React.useMemo(() => {
    if (!rawContributions) return 0;
    return rawContributions.filter((c: any) => (c.status || 'pending') === 'pending').length;
  }, [rawContributions]);

  return (
    <Card className="glass-card card-top-accent">
      <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4">
        <div>
          <CardTitle className="text-xl flex items-center gap-2">
            <Library className="w-5 h-5 text-primary" /> {t('content.title') || 'Reference Library & Technical Content'}
          </CardTitle>
          <CardDescription className="text-xs">
            {t('content.description') || 'Manage reference sections, manuals, and review community document contributions.'}
          </CardDescription>
        </div>

        <Dialog open={isSectionFormOpen} onOpenChange={setSectionFormOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="text-xs h-9 font-medium gap-1.5 shadow-sm w-full sm:w-auto">
              <PlusCircle className="w-3.5 h-3.5" /> {t('content.addSection') || 'New Section'}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg w-[95vw]">
            <DialogHeader>
              <DialogTitle>{t('content.addSection') || 'Create Reference Section'}</DialogTitle>
            </DialogHeader>
            <SectionForm onFormSubmit={() => setSectionFormOpen(false)} />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent className="pt-0">
        <Tabs defaultValue="approvals" className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="approvals" className="text-xs gap-1.5">
              <FileCheck className="w-3.5 h-3.5" /> {ui("Document Approvals")}
              {pendingCount > 0 && (
                <Badge className="ml-1 h-4 px-1.5 text-[10px] bg-amber-500 text-white hover:bg-amber-600">
                  {pendingCount}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger value="sections" className="text-xs gap-1.5">
              <Library className="w-3.5 h-3.5" /> {ui("Reference Sections & Articles (")}{sections?.length || 0})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="approvals">
            <ContributionsApprovalManager sections={sections || []} />
          </TabsContent>

          <TabsContent value="sections">
            {isLoading ? (
              <div className="flex justify-center items-center h-40">
                <Loader2 className="animate-spin h-8 w-8 text-primary" />
              </div>
            ) : (
              <Accordion type="multiple" className="w-full space-y-2">
                {sections?.map((section: any) => (
                  <SectionItem key={section.id} section={section} />
                ))}
              </Accordion>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
