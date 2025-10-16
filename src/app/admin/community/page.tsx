
'use client';

import { useState, useMemo, memo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase, useDoc } from '@/firebase';
import { collection, query, orderBy, where, doc, setDoc, deleteDoc, writeBatch } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Loader2, PlusCircle, Trash2, ChevronDown, MessageSquare, MoreHorizontal } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/use-translation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import Link from 'next/link';

const newCategorySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long.'),
  description: z.string().min(10, 'Description must be at least 10 characters long.'),
  parentId: z.string().optional(),
});

function NewCategoryForm({ mainCategories, onFormSubmit }: { mainCategories: any[], onFormSubmit: () => void }) {
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('admin.community');

  const form = useForm<z.infer<typeof newCategorySchema>>({
    resolver: zodResolver(newCategorySchema),
    defaultValues: {
      name: '',
      description: '',
      parentId: undefined,
    },
  });

  async function onSubmit(values: z.infer<typeof newCategorySchema>) {
    setLoading(true);
    try {
      if (!firestore) throw new Error("Firestore is not initialized");
      const id = values.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const categoryRef = doc(firestore, 'thread_categories', id);
      
      const newCategory: any = {
        id,
        name: values.name,
        description: values.description,
      };

      if (values.parentId && values.parentId !== 'none') {
        newCategory.parentId = values.parentId;
      }

      await setDoc(categoryRef, newCategory);
      
      toast({ title: 'Success!', description: 'The new category has been created.' });
      onFormSubmit();
      form.reset();
    } catch (error: any) {
      toast({ variant: 'destructive', title: 'Error', description: error.message || 'Could not create the category.' });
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
              <FormLabel>{t('categoryName')}</FormLabel>
              <FormControl>
                <Input placeholder={t('categoryNamePlaceholder')} {...field} />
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
              <FormLabel>{t('categoryDescription')}</FormLabel>
              <FormControl>
                <Textarea placeholder={t('categoryDescriptionPlaceholder')} rows={3} {...field} />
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
              <FormLabel>{t('parentCategory')}</FormLabel>
               <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={t('parentCategoryPlaceholder')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                   <SelectItem value="none">{t('noneParentCategory')}</SelectItem>
                  {mainCategories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : t('createCategory')}
        </Button>
      </form>
    </Form>
  );
}


function CategoryManager() {
    const firestore = useFirestore();
    const { t } = useTranslation('admin.community');
    const [openNewCategory, setOpenNewCategory] = useState(false);
    
    const categoriesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'thread_categories'), orderBy('name')) : null, [firestore]);
    const { data: categories, isLoading } = useCollection(categoriesQuery);

    const { mainCategories, subCategoriesByParent } = useMemo(() => {
        if (!categories) return { mainCategories: [], subCategoriesByParent: new Map() };
        
        const main: any[] = [];
        const subByParent = new Map<string, any[]>();

        categories.forEach(cat => {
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

    const handleFormSubmit = () => {
      setOpenNewCategory(false);
    };

    return (
        <Card>
            <CardHeader className='flex-row items-center justify-between'>
                <div>
                    <CardTitle>{t('manageCategories')}</CardTitle>
                    <CardDescription>{t('manageCategoriesDesc')}</CardDescription>
                </div>
                 <Dialog open={openNewCategory} onOpenChange={setOpenNewCategory}>
                    <DialogTrigger asChild>
                        <Button size="sm"><PlusCircle className="mr-2"/> {t('newCategory')}</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t('newCategoryTitle')}</DialogTitle>
                            <DialogDescription>
                                {t('newCategoryDesc')}
                            </DialogDescription>
                        </DialogHeader>
                        <NewCategoryForm mainCategories={mainCategories} onFormSubmit={handleFormSubmit} />
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : (
                    <Accordion type="multiple" className="w-full">
                        {mainCategories.map(mainCat => (
                            <AccordionItem value={mainCat.id} key={mainCat.id}>
                                <AccordionTrigger className="hover:no-underline">
                                    <div className="flex justify-between items-center w-full pr-4">
                                        <div className="flex-1 text-left">
                                            <p className="font-semibold text-base">{mainCat.name}</p>
                                            <p className="text-sm text-muted-foreground">{mainCat.description}</p>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="pl-6 border-l ml-3">
                                   <div className="flex items-center gap-2 mb-4">
                                        <Button variant="outline" size="sm">{t('edit')}</Button>
                                        <Button variant="destructive" size="sm"><Trash2 className="w-4 h-4 mr-2"/>{t('delete')}</Button>
                                    </div>
                                    {subCategoriesByParent.has(mainCat.id) ? (
                                        <Table>
                                            <TableBody>
                                                {subCategoriesByParent.get(mainCat.id)?.map(subCat => (
                                                    <TableRow key={subCat.id}>
                                                        <TableCell>
                                                            <p className="font-medium">{subCat.name}</p>
                                                            <p className="text-xs text-muted-foreground">{subCat.description}</p>
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            <Button variant="ghost" size="sm">{t('edit')}</Button>
                                                            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive"><Trash2 className="w-4 h-4"/></Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    ) : (
                                        <p className="text-sm text-muted-foreground py-4 text-center">{t('noSubcategories')}</p>
                                    )}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                )}
            </CardContent>
        </Card>
    );
}

// Memoized component to fetch and display author details
const AuthorCell = memo(({ authorId }: { authorId: string }) => {
    const firestore = useFirestore();
    const authorRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', authorId) : null, [firestore, authorId]);
    const { data: author, isLoading, error } = useDoc(authorRef);

    if (isLoading) {
        return <div className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /></div>;
    }
    
    if (error || !author) {
        return <div className="flex items-center gap-2"><span>Deleted User</span></div>;
    }

    return (
        <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
                <AvatarImage src={`https://picsum.photos/seed/${authorId}/40/40`} />
                <AvatarFallback>{author?.name?.charAt(0).toUpperCase() || 'U'}</AvatarFallback>
            </Avatar>
            <span>{author?.name || 'Unknown User'}</span>
        </div>
    )
});
AuthorCell.displayName = 'AuthorCell';


function ThreadManager() {
    const firestore = useFirestore();
    const { t } = useTranslation('admin.community');
    const { toast } = useToast();
    const [isDeleting, setIsDeleting] = useState(false);

    const threadsQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'community_threads'), orderBy('createdDate', 'desc')) : null, [firestore]);
    const { data: threads, isLoading } = useCollection(threadsQuery);
    
    const categoriesQuery = useMemoFirebase(() => firestore ? collection(firestore, 'thread_categories') : null, [firestore]);
    const { data: categories } = useCollection(categoriesQuery);
    
    const categoriesById = useMemo(() => categories?.reduce((acc, cat) => ({ ...acc, [cat.id]: cat.name }), {}) || {}, [categories]);

    const handleDeleteThread = async (threadId: string) => {
        if (!firestore) return;
        setIsDeleting(true);
        try {
            // NOTE: This does not delete sub-collection `comments`
            // For a full delete, a cloud function would be required.
            await deleteDoc(doc(firestore, 'community_threads', threadId));
            toast({ title: 'Thread deleted', description: 'The thread has been successfully removed.' });
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error', description: error.message || 'Could not delete the thread.' });
        } finally {
            setIsDeleting(false);
        }
    };
    
    return (
      <Card>
        <CardHeader>
            <CardTitle>{t('threadManagementTitle')}</CardTitle>
            <CardDescription>{t('threadManagementDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
            {isLoading ? (
                <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Title</TableHead>
                            <TableHead>Author</TableHead>
                            <TableHead>Category</TableHead>
                            <TableHead>Comments</TableHead>
                            <TableHead>Created</TableHead>
                            <TableHead><span className="sr-only">Actions</span></TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {threads && threads.length > 0 ? (
                            threads.map(thread => (
                            <TableRow key={thread.id}>
                                <TableCell className="font-medium max-w-xs truncate">{thread.title}</TableCell>
                                <TableCell>
                                    <AuthorCell authorId={thread.authorId} />
                                </TableCell>
                                <TableCell><Badge variant="secondary">{categoriesById[thread.categoryId] || 'Unknown'}</Badge></TableCell>
                                <TableCell className="text-center">
                                  <span className="flex items-center justify-center gap-1">
                                    <MessageSquare className="w-4 h-4 text-muted-foreground"/> {thread.commentCount || 0}
                                  </span>
                                </TableCell>
                                <TableCell>{thread.createdDate ? new Date(thread.createdDate.seconds * 1000).toLocaleDateString() : '-'}</TableCell>
                                <TableCell className="text-right">
                                     <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent>
                                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                                            <DropdownMenuItem asChild><Link href={`/community/${thread.numericId}`} target="_blank">View Thread</Link></DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" className="w-full justify-start text-sm font-normal text-destructive hover:text-destructive px-2 py-1.5" disabled={isDeleting}>Delete Thread</Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>Are you sure?</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                          This will permanently delete the thread. Comments will not be deleted but will be orphaned. This action cannot be undone.
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteThread(thread.id)} disabled={isDeleting}>
                                                          {isDeleting ? <Loader2 className="animate-spin" /> : 'Delete'}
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
                                <TableCell colSpan={6} className="h-24 text-center">
                                    No threads found in the database.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            )}
        </CardContent>
      </Card>
    )
}

export default function AdminCommunityPage() {
  const { t } = useTranslation('admin.community');
  return (
    <Tabs defaultValue="categories" className="w-full">
        <TabsList>
            <TabsTrigger value="categories">{t('categories')}</TabsTrigger>
            <TabsTrigger value="threads">{t('threads')}</TabsTrigger>
        </TabsList>
        <TabsContent value="categories" className="mt-4">
            <CategoryManager />
        </TabsContent>
        <TabsContent value="threads" className="mt-4">
            <ThreadManager />
        </TabsContent>
    </Tabs>
  );
}
