'use client';

import { useState } from 'react';
import { useParams } from 'next/navigation';
import { useCollection, useUser, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, collection, addDoc, serverTimestamp, query, orderBy, where, getDocs } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';
import { Loader2, MessageSquare, Send } from 'lucide-react';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';
import { addDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { WithId } from '@/firebase/firestore/use-collection';

function CommentItem({ comment }: { comment: any }) {
    const firestore = useFirestore();
    const authorRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', comment.authorId) : null, [firestore, comment.authorId]);
    // This is a simplified useDoc, as the full hook isn't exported.
    // In a real scenario, you'd use useDoc here.
    const [author, setAuthor] = useState<any>(null);
    useState(() => {
        if(authorRef) {
            getDocs(query(collection(firestore, 'users'), where('id', '==', comment.authorId)))
            .then(snap => {
                if(!snap.empty) setAuthor(snap.docs[0].data())
            })
        }
    })


    return (
        <Card className="bg-muted/30">
            <CardHeader className="flex-row gap-4 items-center">
                 <Avatar>
                    <AvatarImage src={`https://picsum.photos/seed/${author?.id}/40/40`} />
                    <AvatarFallback>{author?.name?.charAt(0) || 'U'}</AvatarFallback>
                </Avatar>
                <div>
                    <p className="font-semibold">{author?.name || 'Loading user...'}</p>
                    <p className="text-xs text-muted-foreground">{comment.createdDate ? new Date(comment.createdDate.seconds * 1000).toLocaleString() : 'Replying...'}</p>
                </div>
            </CardHeader>
            <CardContent>
                <p className="whitespace-pre-wrap">{comment.content}</p>
            </CardContent>
        </Card>
    );
}

function CommentList({ comments }: { comments: any[] }) {
    if (!comments || comments.length === 0) {
        return <p className="text-muted-foreground text-center py-8">No comments yet. Be the first to reply!</p>
    }
    return (
        <div className="space-y-6 mt-8">
            {comments.map(comment => <CommentItem key={comment.id} comment={comment} />)}
        </div>
    )
}

export default function ThreadDetailPage() {
    const { numericId } = useParams();
    const { user } = useUser();
    const firestore = useFirestore();
    const { toast } = useToast();

    const [thread, setThread] = useState<WithId<any> | null>(null);
    const [threadLoading, setThreadLoading] = useState(true);
    const [author, setAuthor] = useState<any>(null);
    const [authorLoading, setAuthorLoading] = useState(true);

    const [newComment, setNewComment] = useState('');
    const [isPosting, setIsPosting] = useState(false);
    
    const threadQuery = useMemoFirebase(() => {
      if (!firestore || !numericId) return null;
      return query(collection(firestore, 'community_threads'), where('numericId', '==', Number(numericId)));
    }, [firestore, numericId]);

    const { data: threads } = useCollection(threadQuery);
    
    useEffect(() => {
        if (threads && threads.length > 0) {
            const currentThread = threads[0];
            setThread(currentThread);
            setThreadLoading(false);

            if(firestore && currentThread.authorId) {
                const authorRef = doc(firestore, 'users', currentThread.authorId);
                getDocs(query(collection(firestore, 'users'), where('id', '==', currentThread.authorId)))
                .then(snap => {
                    if(!snap.empty) setAuthor(snap.docs[0].data());
                    setAuthorLoading(false);
                })
            } else {
                setAuthorLoading(false);
            }
        } else if(threads) {
            setThread(null);
            setThreadLoading(false);
            setAuthorLoading(false);
        }
    }, [threads, firestore]);
    
    const commentsQuery = useMemoFirebase(() => firestore && thread?.id ? query(collection(firestore, `community_threads/${thread.id}/comments`), orderBy('createdDate', 'asc')) : null, [firestore, thread]);
    const { data: comments, isLoading: commentsLoading } = useCollection(commentsQuery);

    const handlePostComment = async () => {
        if (!user) {
            toast({ variant: 'destructive', title: 'Not logged in', description: 'You need to be logged in to comment.' });
            return;
        }
        if (!firestore || !thread) return;
        if (!newComment.trim()) {
            toast({ variant: 'destructive', title: 'Empty comment', description: 'Cannot post an empty comment.' });
            return;
        }

        setIsPosting(true);
        try {
            const commentsCollection = collection(firestore, `community_threads/${thread.id}/comments`);
            await addDocumentNonBlocking(commentsCollection, {
                content: newComment,
                authorId: user.uid,
                createdDate: serverTimestamp(),
            });
            setNewComment('');
            toast({ title: 'Success', description: 'Your comment has been posted.' });
        } catch (error: any) {
            toast({ variant: 'destructive', title: 'Error', description: error.message || 'Could not post your comment.' });
        } finally {
            setIsPosting(false);
        }
    };

    if (threadLoading || authorLoading) {
        return <div className="container mx-auto px-4 py-8 flex justify-center items-center"><Loader2 className="animate-spin h-10 w-10" /></div>;
    }

    if (!thread) {
        return <div className="container mx-auto px-4 py-8 text-center"><p>Thread not found.</p></div>;
    }

    return (
        <div className="container mx-auto px-4 py-8 max-w-4xl">
            <PageHeader>
                <div className="mb-4">
                    <Link href="/community" className="text-sm text-primary hover:underline">
                        &larr; Back to Community Forum
                    </Link>
                </div>
                <PageHeaderTitle>{thread.title}</PageHeaderTitle>
                <PageHeaderDescription>
                    <div className="flex items-center gap-2 pt-2">
                        <Avatar className="h-6 w-6">
                            <AvatarImage src={`https://picsum.photos/seed/${author?.id}/40/40`} />
                            <AvatarFallback>{author?.name?.charAt(0) || 'U'}</AvatarFallback>
                        </Avatar>
                        <span>Started by {author?.name || 'Unknown User'} on {thread.createdDate ? new Date(thread.createdDate.seconds * 1000).toLocaleDateString() : ''}</span>
                    </div>
                </PageHeaderDescription>
            </PageHeader>
            <Card>
                <CardContent className="pt-6">
                    <p className="whitespace-pre-wrap">{thread.content}</p>
                </CardContent>
            </Card>

            <h2 className="text-2xl font-bold mt-12 mb-4 flex items-center"><MessageSquare className="mr-2"/> Comments</h2>
            
            {user && (
                <Card className="mb-8">
                    <CardHeader>
                        <CardTitle>Post a Reply</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="grid w-full gap-2">
                            <Textarea 
                                value={newComment}
                                onChange={(e) => setNewComment(e.target.value)}
                                placeholder="Type your comment here." 
                                rows={4}
                            />
                            <Button onClick={handlePostComment} disabled={isPosting}>
                                {isPosting ? <Loader2 className="animate-spin mr-2" /> : <Send className="mr-2" />}
                                Post Comment
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            )}
            {!user && (
                 <Card className="mb-8 text-center">
                    <CardContent className="pt-6">
                        <p className="text-muted-foreground">
                            <Link href="/login" className="text-primary underline">Log in</Link> or <Link href="/register" className="text-primary underline">register</Link> to post a comment.
                        </p>
                    </CardContent>
                </Card>
            )}
            
            {commentsLoading ? <Loader2 className="animate-spin h-8 w-8 mx-auto mt-8" /> : <CommentList comments={comments || []} />}
        </div>
    );
}
