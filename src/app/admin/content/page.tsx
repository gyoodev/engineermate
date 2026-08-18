'use client';

import React, { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, writeBatch, orderBy, query } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Loader2,
  PlusCircle,
  Trash2,
  Edit,
  FileText,
  ChevronsUpDown,
  Check,
  DatabaseZap,
  Book,
  Library,
  CircuitBoard,
  Cpu,
  Shield,
  Wrench,
  HelpCircle
} from 'lucide-react';
import * as LucideIcons from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/use-translation';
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
          <CommandInput placeholder="Search icons..." className="h-9 text-xs" />
          <CommandList>
            <CommandEmpty>No icon found.</CommandEmpty>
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
  const [loading, setLoading] = useState(false);
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('admin');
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
        title: isEditMode ? 'Section Updated' : 'Section Created',
        description: `Successfully saved "${values.name.en}".`,
      });
      onFormSubmit();
      form.reset();
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Error', description: e.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-2">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <FormField
            control={form.control}
            name="name.en"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">Title (English)</FormLabel>
                <FormControl><Input placeholder="e.g. Electrical Reference" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="name.bg"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">Title (Bulgarian)</FormLabel>
                <FormControl><Input placeholder="e.g. Електротехника" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <FormField
            control={form.control}
            name="description.en"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-xs">Description (EN)</FormLabel>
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
                <FormLabel className="text-xs">Description (BG)</FormLabel>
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
                <FormLabel className="text-xs">Icon</FormLabel>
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
                <FormLabel className="text-xs">Display Order</FormLabel>
                <FormControl><Input type="number" {...field} /></FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <Button type="submit" disabled={loading || isIconPickerOpen} className="w-full font-semibold">
          {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : isEditMode ? 'Save Section' : 'Create Section'}
        </Button>
      </form>
    </Form>
  );
}

function SectionItem({ section }: { section: any }) {
  const firestore = useFirestore();
  const { t, lang } = useTranslation('admin');
  const { toast } = useToast();

  const articlesQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, `reference_sections/${section.id}/articles`), orderBy('order')) : null),
    [firestore, section.id]
  );
  const { data: articles, isLoading: articlesLoading } = useCollection(articlesQuery);

  const [isSectionFormOpen, setSectionFormOpen] = useState(false);

  const deleteItem = async (path: string) => {
    if (!firestore || !window.confirm('Delete this section?')) return;
    try {
      await deleteDoc(doc(firestore, path));
      toast({ title: 'Section Deleted' });
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Error', description: e.message });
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
                <Edit className="w-3 h-3 mr-1.5" /> Edit Section
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg w-[95vw]">
              <DialogHeader>
                <DialogTitle>Edit Section</DialogTitle>
              </DialogHeader>
              <SectionForm section={section} onFormSubmit={() => setSectionFormOpen(false)} />
            </DialogContent>
          </Dialog>
          <Button variant="destructive" size="sm" onClick={() => deleteItem(`reference_sections/${section.id}`)} className="text-xs h-8">
            <Trash2 className="w-3 h-3 mr-1.5" /> Delete
          </Button>
        </div>

        {articlesLoading ? (
          <div className="flex items-center justify-center p-4">
            <Loader2 className="animate-spin w-4 h-4 text-primary" />
          </div>
        ) : articles && articles.length > 0 ? (
          <div className="space-y-1">
            {articles.map((article: any) => (
              <div key={article.id} className="flex items-center justify-between p-2.5 rounded-lg bg-muted/40 text-xs">
                <span className="font-medium truncate max-w-[240px]">{getI18nText(article.title, lang)}</span>
                <span className="text-muted-foreground font-mono text-[10px]">Order: {article.order ?? 0}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground py-2 text-center">No articles under this section.</p>
        )}
      </AccordionContent>
    </AccordionItem>
  );
}

export default function AdminContentPage() {
  const { t } = useTranslation('admin');
  const firestore = useFirestore();
  const [isSectionFormOpen, setSectionFormOpen] = useState(false);

  const sectionsQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'reference_sections'), orderBy('order')) : null),
    [firestore]
  );
  const { data: sections, isLoading } = useCollection(sectionsQuery);

  return (
    <Card className="glass-card card-top-accent">
      <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4">
        <div>
          <CardTitle className="text-xl flex items-center gap-2">
            <Library className="w-5 h-5 text-primary" /> {t('content.title') || 'Reference Library & Technical Content'}
          </CardTitle>
          <CardDescription className="text-xs">
            {t('content.description') || 'Manage reference sections, manuals, and multilingual engineering documents.'}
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
      </CardContent>
    </Card>
  );
}