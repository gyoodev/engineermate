
'use client';

import { useState, useMemo, isValidElement, ComponentType } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, doc, setDoc, deleteDoc, writeBatch, orderBy, query } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, PlusCircle, Trash2, Edit, FileText, Upload, ChevronsUpDown, Check, DatabaseZap, Cpu, Shield, Wrench, Book, Library } from 'lucide-react';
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


const iconList = [
  "Activity", "Airplay", "AlarmClock", "AlertCircle", "AlertOctagon", "AlertTriangle",
  "Archive", "ArrowDown", "ArrowUp", "Award", "Axe", "Banknote", "Battery", "Beaker",
  "Bell", "Bike", "Binary", "Book", "Bookmark", "Briefcase", "Brush", "Bug", "Building",
  "Bus", "Calculator", "Calendar", "Camera", "Car", "Cast", "Check", "ChevronDown",
  "ChevronLeft", "ChevronRight", "ChevronUp", "CircuitBoard", "Clipboard", "Clock",
  "Cloud", "Code", "Cog", "Compass", "Component", "Contact", "CreditCard", "Crown",
  "Database", "Download", "Droplet", "Edit", "ExternalLink", "Eye", "Factory", "File",
  "FileText", "Film", "Filter", "Flag", "Flame", "Flashlight", "Folder", "Fuel",
  "FunctionSquare", "Gauge", "Gem", "Gift", "GitBranch", "Globe", "GraduationCap",
  "Grid", "Hammer", "HardDrive", "HardHat", "Heart", "HelpCircle", "Home", "Image",
  "Inbox", "Info", "Key", "Keyboard", "Landmark", "Layers", "Layout", "Library", "LifeBuoy",
  "Lightbulb", "Link", "List", "Loader", "Lock", "LogIn", "LogOut", "Mail", "Map",
  "MapPin", "Maximize", "Menu", "MessageCircle", "Mic", "Minimize", "Monitor", "Moon",
  "MoreHorizontal", "MousePointer", "Move", "Music", "Navigation", "Newspaper", "Package",
  "Palette", "Paperclip", "Pause", "Pen", "Pencil", "Percent", "Phone", "PieChart",
  "Pin", "Play", "Plug", "Plus", "Power", "Printer", "Puzzle", "QrCode", "Quote", "Radio",
  "Recycle", "RefreshCcw", "Reply", "Rocket", "Rss", "Save", "Scale", "Scan", "Scissors",
  "Search", "Send", "Server", "Settings", "Share", "Sheet", "Shield", "Ship", "ShoppingCart",
  "Signal", "Siren", "Sliders", "Smartphone", "Speaker", "Star", "Sun", "SwitchCamera",
  "Table", "Tag", "Target", "Terminal", "Thermometer", "ThumbsUp", "Timer", "ToggleLeft",
  "Tool", "Train", "Trash", "TrendingUp", "Triangle", "Truck", "Tv", "Type", "Umbrella",
  "Underline", "Unlock", "Upload", "User", "Users", "Video", "Volume", "Wallet",
  "Watch", "Wifi", "Wind", "Wrench", "X", "Youtube", "Zap", "Cpu"
];


const IconPicker = ({ value, onChange, onOpenChange }: { value?: string, onChange: (value: string) => void, onOpenChange: (open: boolean) => void }) => {
    const { t } = useTranslation('admin');
    const [open, setOpen] = useState(false);
    const SelectedIcon = value ? ((LucideIcons as any)[value] as React.ElementType) : null;

    return (
        <Popover open={open} onOpenChange={(isOpen) => {setOpen(isOpen); onOpenChange(isOpen);}}>
            <PopoverTrigger asChild>
                <Button variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between">
                    <div className="flex items-center gap-2">
                        {SelectedIcon ? <SelectedIcon className="h-4 w-4" /> : null}
                        {value || "Select icon..."}
                    </div>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
            </PopoverTrigger>
            <PopoverContent className="w-[--radix-popover-trigger-width] p-0">
                <Command>
                    <CommandInput placeholder="Search icons..." />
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
                                            onChange(currentValue === value ? '' : currentValue);
                                            setOpen(false);
                                            onOpenChange(false);
                                        }}
                                    >
                                        <Check className={cn("mr-2 h-4 w-4", value === iconName ? "opacity-100" : "opacity-0")} />
                                        <Icon className="mr-2 h-4 w-4" />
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
}


// Schemas
const sectionSchema = z.object({
  name: z.string().min(2),
  description: z.string().min(10),
  icon: z.string().min(2),
  order: z.coerce.number(),
});

const articleSchema = z.object({
  title: z.string().min(3),
  content: z.string().min(10),
  order: z.coerce.number(),
  fileId: z.string().optional(),
});


// Article Form
function ArticleForm({ article, sectionId, onFormSubmit }: { article?: any, sectionId: string, onFormSubmit: () => void }) {
  const { t } = useTranslation('admin');
  const firestore = useFirestore();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const isEditMode = !!article;

  const form = useForm<z.infer<typeof articleSchema>>({
    resolver: zodResolver(articleSchema),
    defaultValues: article || { title: '', content: '', order: 0 },
  });

  async function onSubmit(values: z.infer<typeof articleSchema>) {
    if (!firestore) return;
    setLoading(true);
    try {
      const collectionPath = `reference_sections/${sectionId}/articles`;
      if (isEditMode) {
        await setDoc(doc(firestore, collectionPath, article.id), values);
        toast({ title: t('content.toast.articleUpdated') });
      } else {
        const id = values.title.toLowerCase().replace(/\s+/g, '-');
        await setDoc(doc(firestore, collectionPath, id), { ...values, id, sectionId });
        toast({ title: t('content.toast.articleCreated') });
      }
      onFormSubmit();
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Error', description: e.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="title" render={({ field }) => (
          <FormItem><FormLabel>{t('content.articleTitle')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="content" render={({ field }) => (
          <FormItem><FormLabel>{t('content.articleContent')}</FormLabel><FormControl><Textarea rows={8} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="order" render={({ field }) => (
          <FormItem><FormLabel>{t('content.order')}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <div className="space-y-2">
            <FormLabel>{t('content.attachFile')}</FormLabel>
            <Button type="button" variant="outline" className="w-full"><Upload className="mr-2"/> {t('content.uploadFile')}</Button>
            <p className="text-xs text-muted-foreground">{t('content.uploadFileDesc')}</p>
        </div>
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : isEditMode ? t('content.saveChanges') : t('content.createArticle')}
        </Button>
      </form>
    </Form>
  );
}


// Section Form
function SectionForm({ section, onFormSubmit }: { section?: any, onFormSubmit: () => void }) {
  const { t } = useTranslation('admin');
  const firestore = useFirestore();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [isIconPickerOpen, setIsIconPickerOpen] = useState(false);
  const isEditMode = !!section;

  const form = useForm<z.infer<typeof sectionSchema>>({
    resolver: zodResolver(sectionSchema),
    defaultValues: section || { name: '', description: '', icon: 'FileText', order: 0 },
  });

  async function onSubmit(values: z.infer<typeof sectionSchema>) {
    if (!firestore) return;
    setLoading(true);
    try {
      const id = values.name.toLowerCase().replace(/\s+/g, '-');
      const docRef = doc(firestore, 'reference_sections', isEditMode ? section.id : id);
      await setDoc(docRef, { ...values, id: isEditMode ? section.id : id });
      toast({ title: isEditMode ? t('content.toast.sectionUpdated') : t('content.toast.sectionCreated') });
      onFormSubmit();
    } catch (e: any) {
      toast({ variant: 'destructive', title: 'Error', description: e.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField control={form.control} name="name" render={({ field }) => (
          <FormItem><FormLabel>{t('content.sectionName')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="description" render={({ field }) => (
          <FormItem><FormLabel>{t('content.sectionDescription')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="icon" render={({ field }) => (
          <FormItem><FormLabel>{t('content.iconName')}</FormLabel>
            <FormControl>
                <IconPicker 
                    value={field.value} 
                    onChange={field.onChange}
                    onOpenChange={setIsIconPickerOpen}
                />
            </FormControl>
          <FormMessage />
          </FormItem>
        )} />
        <FormField control={form.control} name="order" render={({ field }) => (
          <FormItem><FormLabel>{t('content.order')}</FormLabel><FormControl><Input type="number" {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <Button type="submit" disabled={loading || isIconPickerOpen} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : isEditMode ? t('content.saveChanges') : t('content.createSection')}
        </Button>
      </form>
    </Form>
  );
}

// Section Item
function SectionItem({ section }: { section: any }) {
  const firestore = useFirestore();
  const { t } = useTranslation('admin');
  const { toast } = useToast();

  const articlesQuery = useMemoFirebase(() => 
    firestore ? query(collection(firestore, `reference_sections/${section.id}/articles`), orderBy('order')) : null
  , [firestore, section.id]);
  const { data: articles, isLoading: articlesLoading } = useCollection(articlesQuery);
  
  const [isSectionFormOpen, setSectionFormOpen] = useState(false);
  const [isArticleFormOpen, setArticleFormOpen] = useState(false);
  const [selectedArticle, setSelectedArticle] = useState<any | null>(null);

  const deleteItem = async (path: string, type: 'section' | 'article') => {
    if(!firestore || !window.confirm(t('content.confirmDelete'))) return;
    try {
      await deleteDoc(doc(firestore, path));
      toast({ title: type === 'section' ? t('content.toast.sectionDeleted') : t('content.toast.articleDeleted') });
    } catch(e: any) {
       toast({ variant: 'destructive', title: 'Error', description: e.message });
    }
  }
  
  const SectionIcon = (section.icon && (LucideIcons as any)[section.icon]) ? (LucideIcons as any)[section.icon] : FileText;


  return (
    <AccordionItem value={section.id}>
      <AccordionTrigger className="hover:no-underline">
        <h3 className="text-lg font-semibold flex items-center"><SectionIcon className="mr-2" /> {section.name}</h3>
      </AccordionTrigger>
      <AccordionContent className="pl-6 space-y-4">
        <p className="text-muted-foreground">{section.description}</p>
        <div className="flex gap-2">
            <Dialog open={isSectionFormOpen} onOpenChange={setSectionFormOpen}>
                <DialogTrigger asChild><Button variant="outline" size="sm">{t('content.editSection')}</Button></DialogTrigger>
                <DialogContent>
                    <DialogHeader><DialogTitle>{t('content.editSection')}</DialogTitle></DialogHeader>
                    <SectionForm section={section} onFormSubmit={() => setSectionFormOpen(false)} />
                </DialogContent>
            </Dialog>
            <Button variant="destructive" size="sm" onClick={() => deleteItem(`reference_sections/${section.id}`, 'section')}>
                <Trash2 className="w-4 h-4 mr-2"/> {t('content.deleteSection')}
            </Button>
        </div>
        <Card>
            <CardHeader>
                <CardTitle>{t('content.articles')}</CardTitle>
                 <Dialog open={isArticleFormOpen} onOpenChange={(open) => { if (!open) setSelectedArticle(null); setArticleFormOpen(open);}}>
                    <DialogTrigger asChild>
                        <Button size="sm" className="mt-2"><PlusCircle className="mr-2"/> {t('content.addArticle')}</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader><DialogTitle>{selectedArticle ? t('content.editArticle') : t('content.addArticle')}</DialogTitle></DialogHeader>
                        <ArticleForm article={selectedArticle} sectionId={section.id} onFormSubmit={() => setArticleFormOpen(false)} />
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
              {articlesLoading ? <Loader2 className="animate-spin" /> : (
                <ul className="space-y-2">
                  {articles?.map(article => (
                    <li key={article.id} className="flex justify-between items-center p-2 rounded hover:bg-muted">
                      <span>{article.title}</span>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => { setSelectedArticle(article); setArticleFormOpen(true); }}><Edit className="w-4 h-4"/></Button>
                        <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => deleteItem(`reference_sections/${section.id}/articles/${article.id}`, 'article')}><Trash2 className="w-4 h-4"/></Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
        </Card>
      </AccordionContent>
    </AccordionItem>
  );
}

export default function AdminContentPage() {
  const { t } = useTranslation('admin');
  const firestore = useFirestore();
  const { toast } = useToast();
  const [isSectionFormOpen, setSectionFormOpen] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);

  const sectionsQuery = useMemoFirebase(() => 
    firestore ? query(collection(firestore, 'reference_sections'), orderBy('order')) : null
  , [firestore]);
  const { data: sections, isLoading } = useCollection(sectionsQuery);

  const seedInitialContent = async () => {
    if (!firestore) return;
    setIsSeeding(true);

    const initialSections = [
      { id: 'electrical', name: 'Electrical', description: 'Fundamental concepts, formulas, and data for electrical engineers.', icon: 'CircuitBoard', order: 1 },
      { id: 'plc', name: 'PLC', description: 'Core concepts for understanding and programming PLCs.', icon: 'Cpu', order: 2 },
      { id: 'safety', name: 'Safety', description: 'Critical safety guidelines for working with electrical equipment.', icon: 'Shield', order: 3 },
      { id: 'mechanical', name: 'Mechanical', description: 'Charts and data for mechanical maintenance tasks.', icon: 'Wrench', order: 4 },
      { id: 'manuals', name: 'Manuals Center', description: 'Find and search through technical manuals for a wide range of equipment.', icon: 'Book', order: 5 },
      { id: 'technicals', name: 'Technicals Center', description: 'Access a searchable database of technical datasheets and specifications.', icon: 'Library', order: 6 },
    ];
    
    const initialArticles: { [key: string]: any[] } = {
        'electrical': [
            { id: 'electrical-symbols', title: 'Electrical Symbols', content: 'Common electrical symbols used in schematics.', order: 1 },
            { id: 'motor-starter-wiring', title: 'Motor Starter Wiring Diagrams', content: 'Wiring diagrams for DOL, Star-Delta, and other common starters.', order: 2 },
            { id: 'fuse-breaker-charts', title: 'Fuse & Breaker Sizing Charts', content: 'Reference charts for selecting appropriate protection devices.', order: 3 },
        ]
    };

    try {
      const batch = writeBatch(firestore);

      initialSections.forEach(section => {
        const sectionRef = doc(firestore, 'reference_sections', section.id);
        batch.set(sectionRef, section);
      });
      
       Object.entries(initialArticles).forEach(([sectionId, articles]) => {
          articles.forEach(article => {
            const articleRef = doc(firestore, `reference_sections/${sectionId}/articles`, article.id);
            batch.set(articleRef, { ...article, sectionId });
          })
       });

      await batch.commit();
      toast({ title: "Content Seeded", description: "The initial reference library content has been added." });
    } catch (error: any) {
      toast({ variant: 'destructive', title: "Seeding Failed", description: error.message });
    } finally {
      setIsSeeding(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex-row items-center justify-between">
        <div>
          <CardTitle>{t('content.title')}</CardTitle>
          <CardDescription>{t('content.description')}</CardDescription>
        </div>
        <div className="flex gap-2">
            {sections && sections.length === 0 && !isLoading && (
                 <Button size="sm" variant="outline" onClick={seedInitialContent} disabled={isSeeding}>
                    {isSeeding ? <Loader2 className="mr-2 animate-spin"/> : <DatabaseZap className="mr-2" />} 
                    {t('content.seedContent')}
                 </Button>
            )}
            <Dialog open={isSectionFormOpen} onOpenChange={setSectionFormOpen}>
                <DialogTrigger asChild>
                    <Button size="sm"><PlusCircle className="mr-2" /> {t('content.addSection')}</Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogHeader><DialogTitle>{t('content.addSection')}</DialogTitle></DialogHeader>
                    <SectionForm onFormSubmit={() => setSectionFormOpen(false)}/>
                </DialogContent>
            </Dialog>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? <Loader2 className="animate-spin h-8 w-8" /> : (
          <Accordion type="multiple" className="w-full">
            {sections?.map(section => <SectionItem key={section.id} section={section} />)}
          </Accordion>
        )}
      </CardContent>
    </Card>
  );
}

    
