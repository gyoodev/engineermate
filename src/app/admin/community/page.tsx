'use client';

import React, { useState, useMemo, memo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase, useDoc, useUser } from '@/firebase';
import { collection, query, orderBy, where, doc, setDoc, deleteDoc, writeBatch, updateDoc, getDocs } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Loader2, PlusCircle, Trash2, ChevronDown, MessageSquare, MoreHorizontal, Flag, Eye, CheckCircle, AlertCircle, FolderTree, Lock, LockOpen, Edit, ShieldCheck } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { cn } from '@/lib/utils';

function NewCategoryForm({ mainCategories, onFormSubmit }: { mainCategories: any[]; onFormSubmit: () => void }) {
  const ui = useUiText();
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('admin');

  const newCategorySchema = z.object({
    name: z.string().min(2, t('community.formErrors.nameLength') || 'Name must be at least 2 characters.'),
    description: z.string().min(10, t('community.formErrors.descriptionLength') || 'Description must be at least 10 characters.'),
    parentId: z.string().optional(),
    isLocked: z.boolean().default(false),
  });

  const form = useForm<z.infer<typeof newCategorySchema>>({
    resolver: zodResolver(newCategorySchema),
    defaultValues: {
      name: '',
      description: '',
      parentId: undefined,
      isLocked: false,
    },
  });

  async function onSubmit(values: z.infer<typeof newCategorySchema>) {
    setLoading(true);
    if (!firestore) {
      toast({ variant: 'destructive', title: ui("Error"), description: ui("Firestore is not available.") });
      setLoading(false);
      return;
    }

    try {
      const id = values.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const categoryRef = doc(firestore, 'thread_categories', id);

      const newCategory: any = {
        id,
        name: values.name,
        description: values.description,
        isLocked: Boolean(values.isLocked),
      };

      if (values.parentId && values.parentId !== 'none') {
        newCategory.parentId = values.parentId;
      }

      await setDoc(categoryRef, newCategory);

      toast({
        title: t('community.toast.category.successTitle') || 'Category Created',
        description: t('community.toast.category.successDescription') || 'Category added to forum taxonomy.',
      });
      onFormSubmit();
      form.reset();
    } catch (error: any) {
      toast({ variant: 'destructive', title: ui("Error"), description: error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('community.categoryName') || 'Category Name'}</FormLabel>
              <FormControl>
                <Input placeholder={t('community.categoryNamePlaceholder') || 'e.g., Variable Frequency Drives (VFD)'} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('community.categoryDescription') || 'Description'}</FormLabel>
              <FormControl>
                <Textarea placeholder={t('community.categoryDescriptionPlaceholder') || 'Describe topics discussed in this forum...'} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="parentId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('community.parentCategory') || 'Parent Category (Optional)'}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={t('community.parentCategoryPlaceholder') || 'Select parent category'} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="none">{t('community.noneParentCategory') || 'None (Top Level Category)'}</SelectItem>
                  {mainCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="isLocked"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-xl border p-3 glass-panel">
              <div className="space-y-0.5 pr-2">
                <FormLabel className="text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                  <Lock className="w-3.5 h-3.5 text-amber-500" />
                  {ui("Lock Category (Staff-Only Discussions)")}
                </FormLabel>
                <FormDescription className="text-[11px]">
                  {ui("When locked, only administrators and moderators can publish new topics or post comments in this category.")}
                </FormDescription>
              </div>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : t('community.createCategory') || 'Create Category'}
        </Button>
      </form>
    </Form>
  );
}

function EditCategoryForm({
  category,
  mainCategories,
  onFormSubmit,
}: {
  category: any;
  mainCategories: any[];
  onFormSubmit: () => void;
}) {
  const ui = useUiText();
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const editCategorySchema = z.object({
    name: z.string().min(2, 'Name must be at least 2 characters.'),
    description: z.string().min(5, 'Description must be at least 5 characters.'),
    parentId: z.string().optional(),
    isLocked: z.boolean().default(false),
  });

  const form = useForm<z.infer<typeof editCategorySchema>>({
    resolver: zodResolver(editCategorySchema),
    defaultValues: {
      name: category?.name || '',
      description: category?.description || '',
      parentId: category?.parentId || 'none',
      isLocked: Boolean(category?.isLocked),
    },
  });

  async function onSubmit(values: z.infer<typeof editCategorySchema>) {
    setLoading(true);
    if (!firestore || !category) {
      toast({ variant: 'destructive', title: ui("Error"), description: ui("Firestore is not available.") });
      setLoading(false);
      return;
    }

    try {
      const categoryRef = doc(firestore, 'thread_categories', category.id);
      const updatePayload: any = {
        name: values.name.trim(),
        description: values.description.trim(),
        isLocked: Boolean(values.isLocked),
      };

      if (values.parentId && values.parentId !== 'none' && values.parentId !== category.id) {
        updatePayload.parentId = values.parentId;
      } else {
        updatePayload.parentId = null;
      }

      await setDoc(categoryRef, updatePayload, { merge: true });

      toast({
        title: ui("Category Updated"),
        description: values.name,
      });
      onFormSubmit();
    } catch (error: any) {
      toast({ variant: 'destructive', title: ui("Error"), description: error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{ui("Category Name")}</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{ui("Description")}</FormLabel>
              <FormControl>
                <Textarea {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="parentId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{ui("Parent Category")}</FormLabel>
              <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={ui("Select parent category")} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="none">{ui("None (Top Level Category)")}</SelectItem>
                  {mainCategories
                    .filter((c) => c.id !== category.id)
                    .map((cat) => (
                      <SelectItem key={cat.id} value={cat.id}>
                        {cat.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="isLocked"
          render={({ field }) => (
            <FormItem className="flex flex-row items-center justify-between rounded-xl border p-3 glass-panel">
              <div className="space-y-0.5 pr-2">
                <FormLabel className="text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                  <Lock className="w-3.5 h-3.5 text-amber-500" />
                  {ui("Lock Category (Staff-Only Discussions)")}
                </FormLabel>
                <FormDescription className="text-[11px]">
                  {ui("When locked, only administrators and moderators can publish new topics or post comments in this category.")}
                </FormDescription>
              </div>
              <FormControl>
                <Switch checked={field.value} onCheckedChange={field.onChange} />
              </FormControl>
            </FormItem>
          )}
        />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin w-4 h-4 mr-2" /> : ui("Save Changes")}
        </Button>
      </form>
    </Form>
  );
}

const getInitials = (name: string) => {
  const names = name.split(' ');
  const initials = names.map((n) => n[0]).join('');
  return initials.toUpperCase();
};

const AuthorCell = memo(({ authorId }: { authorId: string }) => {
  const firestore = useFirestore();
  const { t } = useTranslation('admin');
  const authorRef = useMemoFirebase(() => (firestore ? doc(firestore, 'users', authorId) : null), [firestore, authorId]);
  const { data: author, isLoading, error } = useDoc(authorRef);

  if (isLoading) {
    return <div className="flex items-center gap-2"><Loader2 className="h-3.5 w-3.5 animate-spin" /></div>;
  }

  if (error || !author) {
    return <span className="text-xs text-muted-foreground">{t('community.deletedUser') || 'Deleted User'}</span>;
  }

  return (
    <div className="flex items-center gap-2">
      <Avatar className="h-6 w-6">
        {author?.photoURL && <AvatarImage src={author.photoURL} />}
        <AvatarFallback className="text-[10px]">
          {author?.name ? getInitials(author.name) : 'U'}
        </AvatarFallback>
      </Avatar>
      <span className="text-xs font-medium truncate max-w-[120px]">{author?.name || t('community.unknownUser') || 'Member'}</span>
    </div>
  );
});
AuthorCell.displayName = 'AuthorCell';

function CategoryManager() {
  const ui = useUiText();
  const firestore = useFirestore();
  const { t } = useTranslation('admin');
  const { toast } = useToast();
  const [openNewCategory, setOpenNewCategory] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any | null>(null);

  const categoriesQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'thread_categories'), orderBy('name')) : null),
    [firestore]
  );
  const { data: categories, isLoading } = useCollection(categoriesQuery);

  const { mainCategories, subCategoriesByParent } = useMemo(() => {
    if (!categories) return { mainCategories: [], subCategoriesByParent: new Map() };

    const main: any[] = [];
    const subByParent = new Map<string, any[]>();

    categories.forEach((cat) => {
      if (cat.parentId && cat.parentId !== 'none') {
        const parentSubs = subByParent.get(cat.parentId) || [];
        parentSubs.push(cat);
        subByParent.set(cat.parentId, parentSubs);
      } else {
        main.push(cat);
      }
    });
    return { mainCategories: main, subCategoriesByParent: subByParent };
  }, [categories]);

  const handleToggleCategoryLock = async (categoryId: string, currentLockedState: boolean, categoryName: string) => {
    if (!firestore) return;
    const nextLocked = !currentLockedState;
    try {
      await setDoc(doc(firestore, 'thread_categories', categoryId), { isLocked: nextLocked }, { merge: true });
      toast({
        title: nextLocked ? ui("Category Locked") : ui("Category Unlocked"),
        description: nextLocked
          ? `${categoryName} · ${ui("When locked, only administrators and moderators can publish new topics or post comments in this category.")}`
          : categoryName,
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: ui("Error"),
        description: err.message || ui("Failed to update category lock status."),
      });
    }
  };

  const handleDeleteCategory = async (categoryId: string) => {
    if (!firestore) return;
    try {
      await deleteDoc(doc(firestore, 'thread_categories', categoryId));
      toast({
        title: ui("Category Deleted"),
        description: ui("Category removed from community taxonomy."),
      });
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: ui("Error"),
        description: err.message || ui("Failed to delete category."),
      });
    }
  };

  return (
    <Card className="glass-card card-top-accent">
      <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4">
        <div>
          <CardTitle className="text-xl flex items-center gap-2">
            <FolderTree className="w-5 h-5 text-primary" /> {t('community.manageCategories') || 'Forum Taxonomy & Categories'}
          </CardTitle>
          <CardDescription className="text-xs">
            {t('community.manageCategoriesDesc') || 'Configure top-level engineering disciplines, subcategories, and staff moderation locks.'}
          </CardDescription>
        </div>
        <Dialog open={openNewCategory} onOpenChange={setOpenNewCategory}>
          <DialogTrigger asChild>
            <Button size="sm" className="text-xs h-9 font-medium gap-1.5 shadow-sm w-full sm:w-auto">
              <PlusCircle className="w-3.5 h-3.5" /> {t('community.newCategory') || 'New Category'}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg w-[95vw]">
            <DialogHeader>
              <DialogTitle>{t('community.newCategoryTitle') || 'Create Forum Category'}</DialogTitle>
              <DialogDescription>
                {t('community.newCategoryDesc') || 'Add a new category to organize engineering discussions.'}
              </DialogDescription>
            </DialogHeader>
            <NewCategoryForm mainCategories={mainCategories} onFormSubmit={() => setOpenNewCategory(false)} />
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <div className="flex justify-center items-center h-40">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : (
          <Accordion type="multiple" className="w-full space-y-2">
            {mainCategories.map((mainCat) => (
              <AccordionItem value={mainCat.id} key={mainCat.id} className="glass-card px-4 rounded-xl border">
                <div className="flex items-center justify-between py-3 gap-3">
                  <AccordionTrigger className="hover:no-underline py-0 flex-1">
                    <div className="flex items-center gap-2 text-left">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-sm sm:text-base">{mainCat.name}</p>
                          {mainCat.isLocked && (
                            <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[10px] gap-1 px-1.5 py-0 h-4">
                              <Lock className="w-2.5 h-2.5" /> {ui("Locked")}
                            </Badge>
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground line-clamp-1">{mainCat.description}</p>
                      </div>
                    </div>
                  </AccordionTrigger>

                  <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                    <Button
                      variant={mainCat.isLocked ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleToggleCategoryLock(mainCat.id, mainCat.isLocked, mainCat.name)}
                      className={cn(
                        "h-8 text-xs gap-1",
                        mainCat.isLocked ? "bg-amber-600 hover:bg-amber-700 text-white" : "text-muted-foreground hover:text-foreground"
                      )}
                      title={mainCat.isLocked ? ui("Unlock Category") : ui("Lock Category (Staff Only)")}
                    >
                      {mainCat.isLocked ? <Lock className="w-3.5 h-3.5" /> : <LockOpen className="w-3.5 h-3.5" />}
                      <span className="hidden md:inline">{mainCat.isLocked ? ui("Locked") : ui("Lock")}</span>
                    </Button>

                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingCategory(mainCat)}
                      className="h-8 text-xs gap-1 text-muted-foreground hover:text-foreground"
                      title={ui("Edit Category")}
                    >
                      <Edit className="w-3.5 h-3.5" />
                      <span className="hidden md:inline">{ui("Edit")}</span>
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive">
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>{ui("Delete Category")}</AlertDialogTitle>
                          <AlertDialogDescription>
                            {ui("Are you sure you want to delete \"")}{mainCat.name}{ui("\"? This action cannot be undone.")}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>{ui("Cancel")}</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => handleDeleteCategory(mainCat.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            {ui("Delete")}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>

                <AccordionContent className="pt-2 pb-4 space-y-3">
                  {subCategoriesByParent.has(mainCat.id) ? (
                    <div className="overflow-x-auto w-full">
                      <Table>
                        <TableBody className="text-xs">
                          {subCategoriesByParent.get(mainCat.id)?.map((subCat: any) => {
                            const isDirectlyLocked = Boolean(subCat.isLocked);
                            const isParentLocked = Boolean(mainCat.isLocked);
                            const isSubLocked = isDirectlyLocked || isParentLocked;

                            return (
                              <TableRow key={subCat.id} className="hover:bg-muted/40">
                                <TableCell>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <p className="font-medium">{subCat.name}</p>
                                    {isDirectlyLocked && (
                                      <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30 text-[9px] gap-1 px-1 py-0 h-4">
                                        <Lock className="w-2.5 h-2.5" /> {ui("Locked")}
                                      </Badge>
                                    )}
                                    {!isDirectlyLocked && isParentLocked && (
                                      <Badge variant="outline" className="bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30 text-[9px] gap-1 px-1.5 py-0 h-4">
                                        <Lock className="w-2 h-2 text-amber-500" /> {ui("Inherited (Parent Locked)")}
                                      </Badge>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-muted-foreground">{subCat.description}</p>
                                </TableCell>
                                <TableCell className="text-right">
                                  <div className="flex items-center justify-end gap-1">
                                    <Button
                                      variant={isSubLocked ? "default" : "outline"}
                                      size="sm"
                                      onClick={() => handleToggleCategoryLock(subCat.id, isDirectlyLocked, subCat.name)}
                                      className={cn(
                                        "h-7 text-[11px] gap-1 px-2",
                                        isSubLocked ? "bg-amber-600 hover:bg-amber-700 text-white" : "text-muted-foreground hover:text-foreground"
                                      )}
                                      title={isDirectlyLocked ? ui("Unlock Subcategory") : isParentLocked ? ui("Parent category is locked (subcategories are locked by default)") : ui("Lock Subcategory")}
                                    >
                                      {isSubLocked ? <Lock className="w-3 h-3" /> : <LockOpen className="w-3 h-3" />}
                                      <span>{isDirectlyLocked ? ui("Locked") : isParentLocked ? ui("Parent Locked") : ui("Lock")}</span>
                                    </Button>

                                    <Button
                                      variant="outline"
                                      size="sm"
                                      onClick={() => setEditingCategory(subCat)}
                                      className="h-7 text-[11px] gap-1 px-2 text-muted-foreground hover:text-foreground"
                                    >
                                      <Edit className="w-3 h-3" />
                                      <span>{ui("Edit")}</span>
                                    </Button>

                                    <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                        <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-destructive">
                                          <Trash2 className="w-3 h-3" />
                                        </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                        <AlertDialogHeader>
                                          <AlertDialogTitle>{ui("Delete Subcategory")}</AlertDialogTitle>
                                          <AlertDialogDescription>
                                            {ui("Are you sure you want to delete subcategory \"")}{subCat.name}&quot;?
                                          </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                          <AlertDialogCancel>{ui("Cancel")}</AlertDialogCancel>
                                          <AlertDialogAction
                                            onClick={() => handleDeleteCategory(subCat.id)}
                                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                          >
                                            {ui("Delete")}
                                          </AlertDialogAction>
                                        </AlertDialogFooter>
                                      </AlertDialogContent>
                                    </AlertDialog>
                                  </div>
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground py-2 text-center">{ui("No subcategories defined")}</p>
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}

        <Dialog open={!!editingCategory} onOpenChange={(open) => !open && setEditingCategory(null)}>
          <DialogContent className="max-w-lg w-[95vw]">
            <DialogHeader>
              <DialogTitle>{ui("Edit Category")}</DialogTitle>
              <DialogDescription>
                {ui("Update category details, taxonomy nesting, or staff moderation lock.")}
              </DialogDescription>
            </DialogHeader>
            {editingCategory && (
              <EditCategoryForm
                category={editingCategory}
                mainCategories={mainCategories}
                onFormSubmit={() => setEditingCategory(null)}
              />
            )}
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}

function ThreadManager() {
  const ui = useUiText();
  const firestore = useFirestore();
  const { t } = useTranslation('admin');
  const { toast } = useToast();
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDeletingAll, setIsDeletingAll] = useState(false);
  const [isDeleteAllOpen, setIsDeleteAllOpen] = useState(false);

  const threadsQuery = useMemoFirebase(
    () => (firestore ? query(collection(firestore, 'community_threads'), orderBy('createdDate', 'desc')) : null),
    [firestore]
  );
  const { data: threads, isLoading } = useCollection(threadsQuery);

  const categoriesQuery = useMemoFirebase(
    () => (firestore ? collection(firestore, 'thread_categories') : null),
    [firestore]
  );
  const { data: categories } = useCollection(categoriesQuery);

  const categoriesById = useMemo(
    () => categories?.reduce((acc, cat) => ({ ...acc, [cat.id]: cat.name }), {}) || {},
    [categories]
  );

  const handleDeleteThread = async (threadId: string) => {
    if (!firestore) return;
    setIsDeleting(true);
    try {
      await deleteDoc(doc(firestore, 'community_threads', threadId));
      toast({
        title: t('community.toast.thread.deleteSuccessTitle') || 'Thread Deleted',
        description: t('community.toast.thread.deleteSuccessDescription') || 'Thread removed from community.',
      });
    } catch (error: any) {
      toast({ variant: 'destructive', title: ui("Error"), description: error.message });
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteAllThreads = async () => {
    if (!firestore) return;
    setIsDeletingAll(true);
    try {
      const threadsSnapshot = await getDocs(collection(firestore, 'community_threads'));
      if (threadsSnapshot.empty) {
        toast({
          title: t('community.noThreadsToDelete') || 'No threads to delete',
          description: t('community.noThreadsToDeleteDesc') || 'The community forum is already empty.',
        });
        setIsDeletingAll(false);
        setIsDeleteAllOpen(false);
        return;
      }

      const docs = threadsSnapshot.docs;
      const batchSize = 400;
      for (let i = 0; i < docs.length; i += batchSize) {
        const batch = writeBatch(firestore);
        const chunk = docs.slice(i, i + batchSize);
        chunk.forEach((d) => {
          batch.delete(d.ref);
        });
        await batch.commit();
      }

      toast({
        title: t('community.allThreadsDeleted') || 'All Threads Deleted',
        description: t('community.allThreadsDeletedDesc')?.replace('{{count}}', String(docs.length)) || `Successfully deleted ${docs.length} thread(s) from the community.`,
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: ui("Error Deleting Threads"),
        description: error.message || ui("Failed to delete all community threads."),
      });
    } finally {
      setIsDeletingAll(false);
      setIsDeleteAllOpen(false);
    }
  };

  const handleToggleLock = async (threadId: string, currentStatus?: boolean) => {
    if (!firestore) return;
    const nextLocked = !currentStatus;
    try {
      const threadRef = doc(firestore, 'community_threads', threadId);
      await updateDoc(threadRef, { isLocked: nextLocked });
      toast({
        title: nextLocked ? (t('community.locked') || 'Thread Locked') : (t('community.unlocked') || 'Thread Unlocked'),
        description: nextLocked
          ? (t('community.toast.thread.lockSuccessDescription') || 'Discussion has been locked.')
          : (t('community.toast.thread.unlockSuccessDescription') || 'Discussion has been unlocked.'),
      });
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: ui("Error"),
        description: error.message || ui("Failed to update thread lock status."),
      });
    }
  };

  return (
    <Card className="glass-card card-top-accent">
      <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4">
        <div>
          <CardTitle className="text-xl flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-primary" /> {t('community.threadManagementTitle') || 'Threads & Discussions Moderation'}
          </CardTitle>
          <CardDescription className="text-xs">
            {t('community.threadManagementDesc') || 'Review, inspect, or remove reported discussions across the community.'}
          </CardDescription>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end">
          <Badge variant="outline" className="text-xs px-2.5 py-1 font-mono">
            {threads?.length || 0} {t('community.totalThreads') || 'threads'}
          </Badge>

          <AlertDialog open={isDeleteAllOpen} onOpenChange={setIsDeleteAllOpen}>
            <AlertDialogTrigger asChild>
              <Button
                variant="destructive"
                size="sm"
                disabled={isDeletingAll || !threads || threads.length === 0}
                className="text-xs font-semibold gap-1.5 shadow-sm"
              >
                {isDeletingAll ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    {t('community.deletingAll') || 'Deleting All...'}
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    {t('community.deleteAllThreads') || 'Delete All Threads'}
                  </>
                )}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="text-destructive flex items-center gap-2">
                  <Trash2 className="w-5 h-5" />
                  {t('community.deleteAllConfirmTitle') || 'Delete All Community Threads?'}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {t('community.deleteAllConfirmDesc') || 'This action is permanent and cannot be undone. All threads, questions, and replies in the community forum will be permanently removed.'}
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>{t('community.cancel') || 'Cancel'}</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDeleteAllThreads}
                  className="bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold"
                >
                  {t('community.confirmDeleteAll') || 'Yes, Delete All'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <div className="flex justify-center items-center h-48">
            <Loader2 className="animate-spin h-8 w-8 text-primary" />
          </div>
        ) : (
          <>
            {/* Mobile Thread Cards (block sm:hidden) */}
            <div className="block sm:hidden space-y-3">
              {threads && threads.length > 0 ? (
                threads.map((thread) => (
                  <div key={thread.id} className="glass-panel p-3.5 rounded-xl border space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-1 min-w-0">
                        {thread.isLocked && (
                          <span title={ui("Locked")} className="text-amber-500 flex-shrink-0">
                            <Lock className="w-3 h-3" />
                          </span>
                        )}
                        <p className="font-semibold text-xs text-foreground leading-snug line-clamp-2">{thread.title}</p>
                      </div>
                      <div className="flex items-center gap-1 flex-shrink-0">
                        {thread.isLocked && (
                          <Badge variant="outline" className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 text-[9px] px-1 py-0">
                            {t('community.locked') || 'Locked'}
                          </Badge>
                        )}
                        <Badge variant="secondary" className="text-[9px]">
                          {categoriesById[thread.categoryId] || 'General'}
                        </Badge>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-border/50">
                      <AuthorCell authorId={thread.authorId} />
                      <div className="flex items-center gap-1.5">
                        <span className="flex items-center gap-1 text-[11px] text-muted-foreground mr-1">
                          <MessageSquare className="w-3 h-3" /> {thread.commentCount || 0}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleToggleLock(thread.id, thread.isLocked)}
                          className="h-7 w-7 text-xs"
                          title={thread.isLocked ? ui("Unlock Discussion") : ui("Lock Discussion")}
                        >
                          {thread.isLocked ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <LockOpen className="w-3.5 h-3.5 text-muted-foreground" />}
                        </Button>
                        <Button variant="ghost" size="sm" asChild className="h-7 text-xs px-2">
                          <Link href={`/community/${thread.numericId}`} target="_blank">
                            <Eye className="w-3.5 h-3.5 mr-1" /> {ui("View")}
                          </Link>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center py-6 text-xs text-muted-foreground">{ui("No threads found.")}</p>
              )}
            </div>

            {/* Desktop Table (hidden sm:block) */}
            <div className="hidden sm:block overflow-x-auto w-full">
              <Table className="w-full min-w-[650px]">
                <TableHeader>
                  <TableRow className="text-xs">
                    <TableHead>{ui("Discussion Topic")}</TableHead>
                    <TableHead>{ui("Author")}</TableHead>
                    <TableHead>{ui("Category")}</TableHead>
                    <TableHead>{ui("Comments")}</TableHead>
                    <TableHead>{ui("Created Date")}</TableHead>
                    <TableHead className="text-right">{ui("Actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {threads && threads.length > 0 ? (
                    threads.map((thread) => (
                      <TableRow key={thread.id} className="hover:bg-muted/40">
                        <TableCell className="font-medium max-w-[220px]">
                          <div className="flex items-center gap-1.5">
                            {thread.isLocked && (
                              <span title={ui("Thread is locked")} className="text-amber-500 flex-shrink-0">
                                <Lock className="w-3.5 h-3.5" />
                              </span>
                            )}
                            <span className="truncate">{thread.title}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <AuthorCell authorId={thread.authorId} />
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-[10px]">
                            {categoriesById[thread.categoryId] || t('community.unknownCategory') || 'General'}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="flex items-center gap-1 text-muted-foreground">
                            <MessageSquare className="w-3.5 h-3.5" /> {thread.commentCount || 0}
                          </span>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {thread.createdDate ? new Date(thread.createdDate.seconds * 1000).toLocaleDateString() : '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                <Link href={`/community/${thread.numericId}`} target="_blank">
                                  <Eye className="w-3.5 h-3.5 mr-2" /> {ui("View Discussion")}
                                </Link>
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleToggleLock(thread.id, thread.isLocked)} className="cursor-pointer">
                                {thread.isLocked ? (
                                  <>
                                    <LockOpen className="mr-2 h-3.5 w-3.5 text-emerald-500" />
                                    <span>{t('community.unlockThread') || 'Unlock Discussion'}</span>
                                  </>
                                ) : (
                                  <>
                                    <Lock className="mr-2 h-3.5 w-3.5 text-amber-500" />
                                    <span>{t('community.lockThread') || 'Lock Discussion'}</span>
                                  </>
                                )}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <AlertDialog>
                                <AlertDialogTrigger asChild>
                                  <Button
                                    variant="ghost"
                                    className="w-full justify-start text-xs font-normal text-destructive hover:text-destructive px-2 py-1.5"
                                    disabled={isDeleting}
                                  >
                                    <Trash2 className="w-3.5 h-3.5 mr-2" /> {ui("Delete Thread")}
                                  </Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent className="max-w-md w-[95vw]">
                                  <AlertDialogHeader>
                                    <AlertDialogTitle>{ui("Delete Discussion Thread")}</AlertDialogTitle>
                                    <AlertDialogDescription>
                                      {ui("Are you sure you want to delete this thread? This action cannot be undone.")}
                                    </AlertDialogDescription>
                                  </AlertDialogHeader>
                                  <AlertDialogFooter>
                                    <AlertDialogCancel>{ui("Cancel")}</AlertDialogCancel>
                                    <AlertDialogAction
                                      onClick={() => handleDeleteThread(thread.id)}
                                      disabled={isDeleting}
                                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                    >
                                      {ui("Confirm Delete")}
                                    </AlertDialogAction>
                                  </AlertDialogFooter>
                                </AlertDialogContent>
                              </AlertDialog>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                        {ui("No community discussions found.")}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

export default function AdminCommunityPage() {
  const { t } = useTranslation('admin');
  return (
    <Tabs defaultValue="threads" className="w-full space-y-4">
      <div className="overflow-x-auto pb-1">
        <TabsList className="flex w-max sm:w-full h-9 rounded-full bg-muted/60 p-1">
          <TabsTrigger value="threads" className="text-xs rounded-full px-4 font-semibold">
            {t('community.threads') || 'Discussions & Moderation'}
          </TabsTrigger>
          <TabsTrigger value="categories" className="text-xs rounded-full px-4 font-semibold">
            {t('community.categories') || 'Forum Categories'}
          </TabsTrigger>
        </TabsList>
      </div>
      <TabsContent value="threads">
        <ThreadManager />
      </TabsContent>
      <TabsContent value="categories">
        <CategoryManager />
      </TabsContent>
    </Tabs>
  );
}
