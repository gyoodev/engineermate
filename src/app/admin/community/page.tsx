
'use client';

import { useState, useMemo, memo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase, useDoc, useUser } from '@/firebase';
import { collection, query, orderBy, where, doc, setDoc, deleteDoc, writeBatch, updateDoc } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Loader2, PlusCircle, Trash2, ChevronDown, MessageSquare, MoreHorizontal, Flag, Eye, CheckCircle, AlertCircle } from 'lucide-react';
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
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

function NewCategoryForm({ mainCategories, onFormSubmit }: { mainCategories: any[], onFormSubmit: () => void }) {
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('admin');

  const newCategorySchema = z.object({
    name: z.string().min(2, t('community.formErrors.nameLength')),
    description: z.string().min(10, t('community.formErrors.descriptionLength')),
    parentId: z.string().optional(),
  });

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
    if (!firestore) {
      toast({ variant: 'destructive', title: t('community.toast.category.errorTitle'), description: 'Firestore is not available.' });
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
      };

      if (values.parentId && values.parentId !== 'none') {
        newCategory.parentId = values.parentId;
      }

      await setDoc(categoryRef, newCategory);
      
      toast({ title: t('community.toast.category.successTitle'), description: t('community.toast.category.successDescription') });
      onFormSubmit();
      form.reset();
    } catch (error: any) {
      console.error("Error creating category: ", error);
      toast({ variant: 'destructive', title: t('community.toast.category.errorTitle'), description: error.message || t('community.toast.category.errorDescription') });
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
              <FormLabel>{t('community.categoryName')}</FormLabel>
              <FormControl>
                <Input placeholder={t('community.categoryNamePlaceholder')} {...field} />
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
              <FormLabel>{t('community.categoryDescription')}</FormLabel>
              <FormControl>
                <Textarea placeholder={t('community.categoryDescriptionPlaceholder')} rows={3} {...field} />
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
              <FormLabel>{t('community.parentCategory')}</FormLabel>
               <Select onValueChange={field.onChange} defaultValue={field.value}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder={t('community.parentCategoryPlaceholder')} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                   <SelectItem value="none">{t('community.noneParentCategory')}</SelectItem>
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
          {loading ? <Loader2 className="animate-spin" /> : t('community.createCategory')}
        </Button>
      </form>
    </Form>
  );
}


function CategoryManager() {
    const firestore = useFirestore();
    const { t } = useTranslation('admin');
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
                    <CardTitle>{t('community.manageCategories')}</CardTitle>
                    <CardDescription>{t('community.manageCategoriesDesc')}</CardDescription>
                </div>
                 <Dialog open={openNewCategory} onOpenChange={setOpenNewCategory}>
                    <DialogTrigger asChild>
                        <Button size="sm"><PlusCircle className="mr-2"/> {t('community.newCategory')}</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>{t('community.newCategoryTitle')}</DialogTitle>
                            <DialogDescription>
                                {t('community.newCategoryDesc')}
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
                                        <Button variant="outline" size="sm">{t('community.edit')}</Button>
                                        <Button variant="destructive" size="sm"><Trash2 className="w-4 h-4 mr-2"/>{t('community.delete')}</Button>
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
                                                            <Button variant="ghost" size="sm">{t('community.edit')}</Button>
                                                            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive"><Trash2 className="w-4 h-4"/></Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))}
                                            </TableBody>
                                        </Table>
                                    ) : (
                                        <p className="text-sm text-muted-foreground py-4 text-center">{t('community.noSubcategories')}</p>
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

const getInitials = (name: string) => {
    const names = name.split(' ');
    const initials = names.map(n => n[0]).join('');
    return initials.toUpperCase();
}

// Memoized component to fetch and display author details
const AuthorCell = memo(({ authorId }: { authorId: string }) => {
    const firestore = useFirestore();
    const { t } = useTranslation('admin');
    const authorRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', authorId) : null, [firestore, authorId]);
    const { data: author, isLoading, error } = useDoc(authorRef);

    if (isLoading) {
        return <div className="flex items-center gap-2"><Loader2 className="h-4 w-4 animate-spin" /></div>;
    }
    
    if (error || !author) {
        return <div className="flex items-center gap-2"><span>{t('community.deletedUser')}</span></div>;
    }

    return (
        <div className="flex items-center gap-2">
            <Avatar className="h-6 w-6">
                {author?.photoURL && <AvatarImage src={author.photoURL} />}
                <AvatarFallback className="text-xs">
                    {author?.name ? getInitials(author.name) : 'U'}
                </AvatarFallback>
            </Avatar>
            <span>{author?.name || t('community.unknownUser')}</span>
        </div>
    )
});
AuthorCell.displayName = 'AuthorCell';


function ThreadManager() {
    const firestore = useFirestore();
    const { t } = useTranslation('admin');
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
            toast({ title: t('community.toast.thread.deleteSuccessTitle'), description: t('community.toast.thread.deleteSuccessDescription') });
        } catch (error: any) {
            toast({ variant: 'destructive', title: t('community.toast.thread.deleteErrorTitle'), description: error.message || t('community.toast.thread.deleteErrorDescription') });
        } finally {
            setIsDeleting(false);
        }
    };
    
    return (
      <Card>
        <CardHeader>
            <CardTitle>{t('community.threadManagementTitle')}</CardTitle>
            <CardDescription>{t('community.threadManagementDesc')}</CardDescription>
        </CardHeader>
        <CardContent>
            {isLoading ? (
                <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
            ) : (
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>{t('community.table.title')}</TableHead>
                            <TableHead>{t('community.table.author')}</TableHead>
                            <TableHead>{t('community.table.category')}</TableHead>
                            <TableHead>{t('community.table.comments')}</TableHead>
                            <TableHead>{t('community.table.created')}</TableHead>
                            <TableHead><span className="sr-only">{t('community.actions')}</span></TableHead>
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
                                <TableCell><Badge variant="secondary">{categoriesById[thread.categoryId] || t('community.unknownCategory')}</Badge></TableCell>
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
                                            <DropdownMenuLabel>{t('community.actions')}</DropdownMenuLabel>
                                            <DropdownMenuItem asChild><Link href={`/community/${thread.numericId}`} target="_blank">{t('community.viewThread')}</Link></DropdownMenuItem>
                                            <DropdownMenuSeparator />
                                            <AlertDialog>
                                                <AlertDialogTrigger asChild>
                                                    <Button variant="ghost" className="w-full justify-start text-sm font-normal text-destructive hover:text-destructive px-2 py-1.5" disabled={isDeleting}>{t('community.deleteThread')}</Button>
                                                </AlertDialogTrigger>
                                                <AlertDialogContent>
                                                    <AlertDialogHeader>
                                                        <AlertDialogTitle>{t('community.confirmDelete.title')}</AlertDialogTitle>
                                                        <AlertDialogDescription>
                                                          {t('community.confirmDelete.description')}
                                                        </AlertDialogDescription>
                                                    </AlertDialogHeader>
                                                    <AlertDialogFooter>
                                                        <AlertDialogCancel>{t('community.confirmDelete.cancel')}</AlertDialogCancel>
                                                        <AlertDialogAction onClick={() => handleDeleteThread(thread.id)} disabled={isDeleting}>
                                                          {isDeleting ? <Loader2 className="animate-spin" /> : t('community.confirmDelete.confirm')}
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
                                    {t('community.noThreadsFound')}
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

function ReportManager() {
    const firestore = useFirestore();
    const { t } = useTranslation('admin');
    const { toast } = useToast();
    const { user } = useUser();

    // Check if the user has admin rights.
    const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
    const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);
    const hasAccess = userProfile?.roleId === 'admin' || userProfile?.roleId === 'moderator';

    // The query depends on the user being an admin.
    const reportsQuery = useMemoFirebase(() => {
        if (!firestore || !hasAccess) return null;
        return query(collection(firestore, 'reports'), orderBy('createdDate', 'desc'));
    }, [firestore, hasAccess]);

    const { data: reports, isLoading, error } = useCollection(reportsQuery);

    const handleResolveReport = async (reportId: string) => {
        if (!firestore) return;
        try {
            await updateDoc(doc(firestore, 'reports', reportId), { status: 'resolved' });
            toast({ title: t('community.toast.report.resolveSuccessTitle'), description: t('community.toast.report.resolveSuccessDescription') });
        } catch (error: any) {
            toast({ variant: 'destructive', title: t('community.toast.report.resolveErrorTitle'), description: error.message });
        }
    };
    
    // Loading state for permission check
    if (isProfileLoading) {
        return <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
    }
    
    // If not an admin, show a permission denied message.
    if (!hasAccess) {
         return (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>{t('community.permissionDenied.title')}</AlertTitle>
                <AlertDescription>{t('community.permissionDenied.description')}</AlertDescription>
            </Alert>
        );
    }
    
     // If there's an error fetching reports after confirming admin status.
    if (error) {
        return (
            <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>{t('community.reports.errorLoadingTitle')}</AlertTitle>
                <AlertDescription>{t('community.reports.errorLoadingDescription')}</AlertDescription>
            </Alert>
        );
    }

    return (
        <Card>
            <CardHeader>
                <CardTitle>{t('community.reports.title')}</CardTitle>
                <CardDescription>{t('community.reports.description')}</CardDescription>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>{t('community.reports.table.content')}</TableHead>
                                <TableHead>{t('community.reports.table.type')}</TableHead>
                                <TableHead>{t('community.reports.table.reason')}</TableHead>
                                <TableHead>{t('community.reports.table.reporter')}</TableHead>
                                <TableHead>{t('community.reports.table.date')}</TableHead>
                                <TableHead>{t('community.reports.table.status')}</TableHead>
                                <TableHead><span className="sr-only">{t('community.actions')}</span></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {reports && reports.length > 0 ? (
                                reports.map(report => (
                                <TableRow key={report.id}>
                                    <TableCell className="font-medium">
                                        <Button variant="link" asChild className="p-0 h-auto">
                                            <Link href={`/community/${report.threadId}`} target="_blank">{report.contentId}</Link>
                                        </Button>
                                    </TableCell>
                                    <TableCell><Badge variant="secondary">{report.type}</Badge></TableCell>
                                    <TableCell className="max-w-xs truncate">{report.reason}</TableCell>
                                    <TableCell><AuthorCell authorId={report.reporterId} /></TableCell>
                                    <TableCell>{report.createdDate ? new Date(report.createdDate.seconds * 1000).toLocaleDateString() : '-'}</TableCell>
                                    <TableCell><Badge variant={report.status === 'resolved' ? 'default' : 'destructive'}>{report.status}</Badge></TableCell>
                                    <TableCell className="text-right">
                                         <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="icon"><MoreHorizontal /></Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent>
                                                <DropdownMenuItem asChild><Link href={`/community/${report.threadId}`} target="_blank"><Eye className="mr-2" />{t('community.reports.actions.viewContent')}</Link></DropdownMenuItem>
                                                {report.status === 'pending' && (
                                                    <DropdownMenuItem onClick={() => handleResolveReport(report.id)}>
                                                        <CheckCircle className="mr-2" />
                                                        {t('community.reports.actions.resolve')}
                                                    </DropdownMenuItem>
                                                )}
                                            </DropdownMenuContent>
                                         </DropdownMenu>
                                    </TableCell>
                                </TableRow>
                            ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={7} className="h-24 text-center">
                                        {t('community.reports.noReports')}
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}

export default function AdminCommunityPage() {
  const { t } = useTranslation('admin');
  return (
    <Tabs defaultValue="categories" className="w-full">
        <TabsList>
            <TabsTrigger value="categories">{t('community.categories')}</TabsTrigger>
            <TabsTrigger value="threads">{t('community.threads')}</TabsTrigger>
            <TabsTrigger value="reports"><Flag className="mr-2"/>{t('community.reports.tabTitle')}</TabsTrigger>
        </TabsList>
        <TabsContent value="categories" className="mt-4">
            <CategoryManager />
        </TabsContent>
        <TabsContent value="threads" className="mt-4">
            <ThreadManager />
        </TabsContent>
        <TabsContent value="reports" className="mt-4">
            <ReportManager />
        </TabsContent>
    </Tabs>
  );
}
