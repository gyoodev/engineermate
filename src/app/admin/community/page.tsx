'use client';

import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, where } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Loader2, PlusCircle, Trash2, ChevronDown } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useTranslation } from '@/hooks/use-translation';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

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
      const categoriesCollection = collection(firestore, 'thread_categories');
      const id = values.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      
      const newCategory: any = {
        id,
        name: values.name,
        description: values.description,
      };

      if (values.parentId) {
        newCategory.parentId = values.parentId;
      }

      await addDocumentNonBlocking(categoriesCollection, newCategory);
      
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
                                        <div className="flex items-center gap-2">
                                            <Button variant="ghost" size="sm">{t('edit')}</Button>
                                            <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive"><Trash2 className="w-4 h-4"/></Button>
                                        </div>
                                    </div>
                                </AccordionTrigger>
                                <AccordionContent className="pl-6 border-l ml-3">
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
                                        <p className="text-sm text-muted-foreground py-4 text-center">No subcategories.</p>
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

function ThreadManager() {
    const { t } = useTranslation('admin.community');
    return <p>{t('threadManagement')}</p>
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
