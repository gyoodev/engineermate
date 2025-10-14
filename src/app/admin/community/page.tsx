'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { useCollection, useFirestore, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Loader2, PlusCircle, Trash2 } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';

const newCategorySchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters long.'),
  description: z.string().min(10, 'Description must be at least 10 characters long.'),
});

function NewCategoryForm({ onFormSubmit }: { onFormSubmit: () => void }) {
  const [loading, setLoading] = useState(false);
  const firestore = useFirestore();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof newCategorySchema>>({
    resolver: zodResolver(newCategorySchema),
    defaultValues: {
      name: '',
      description: '',
    },
  });

  async function onSubmit(values: z.infer<typeof newCategorySchema>) {
    setLoading(true);
    try {
      const categoriesCollection = collection(firestore, 'thread_categories');
      // Create a URL-friendly ID from the name
      const id = values.name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
      const newCategory = {
        id, // Using the generated ID
        name: values.name,
        description: values.description,
      };
      // In a real app, you'd likely use setDoc with the custom ID
      // For simplicity, we'll use addDoc and let Firestore generate one if needed,
      // but the better approach is storing the document with the generated ID `id`.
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
              <FormLabel>Category Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Motors" {...field} />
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
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea placeholder="A brief description of the category." rows={3} {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : 'Create Category'}
        </Button>
      </form>
    </Form>
  );
}


function CategoryManager() {
    const firestore = useFirestore();
    const [openNewCategory, setOpenNewCategory] = useState(false);
    const categoriesQuery = useMemoFirebase(() => firestore ? query(collection(firestore, 'thread_categories'), orderBy('name')) : null, [firestore]);
    const { data: categories, isLoading } = useCollection(categoriesQuery);

    const handleFormSubmit = () => {
      setOpenNewCategory(false);
    };

    return (
        <Card>
            <CardHeader className='flex-row items-center justify-between'>
                <div>
                    <CardTitle>Manage Categories</CardTitle>
                    <CardDescription>Add, edit, or remove discussion categories.</CardDescription>
                </div>
                 <Dialog open={openNewCategory} onOpenChange={setOpenNewCategory}>
                    <DialogTrigger asChild>
                        <Button size="sm"><PlusCircle className="mr-2"/> New Category</Button>
                    </DialogTrigger>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Create New Category</DialogTitle>
                            <DialogDescription>
                                Add a new category for community discussions.
                            </DialogDescription>
                        </DialogHeader>
                        <NewCategoryForm onFormSubmit={handleFormSubmit} />
                    </DialogContent>
                </Dialog>
            </CardHeader>
            <CardContent>
                {isLoading ? (
                    <div className="flex justify-center items-center h-40"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : (
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Name</TableHead>
                                <TableHead>Description</TableHead>
                                <TableHead className="text-right">Actions</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {categories?.map(category => (
                                <TableRow key={category.id}>
                                    <TableCell className="font-medium">{category.name}</TableCell>
                                    <TableCell>{category.description}</TableCell>
                                    <TableCell className="text-right">
                                        <Button variant="ghost" size="sm">Edit</Button>
                                        <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive"><Trash2 className="w-4 h-4"/></Button>
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                )}
            </CardContent>
        </Card>
    );
}

function ThreadManager() {
    // Placeholder for thread management UI
    return <p>Thread management interface will be here. You'll be able to moderate and delete threads.</p>
}

export default function AdminCommunityPage() {
  return (
    <Tabs defaultValue="categories" className="w-full">
        <TabsList>
            <TabsTrigger value="categories">Categories</TabsTrigger>
            <TabsTrigger value="threads">Threads & Comments</TabsTrigger>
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
