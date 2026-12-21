'use client';

import React, { useState, useMemo, memo } from 'react';
import { useCollection, useFirestore, useMemoFirebase, useUser, useDoc } from '@/firebase';
import { collection, query, orderBy, doc, updateDoc } from 'firebase/firestore';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, MoreHorizontal, Eye, CheckCircle, XCircle, HelpCircle } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { useUiText, useTranslation } from '@/hooks/use-translation';

const getInitials = (name: string) => {
  if (!name) return "";
  const names = name.split(' ');
  const initials = names.map(n => n[0]).join('');
  return initials.toUpperCase();
};

const UserCell = memo(({ userId }: { userId: string }) => {
  const firestore = useFirestore();
  const { t } = useTranslation('admin');
  const userRef = useMemoFirebase(() => firestore ? doc(firestore, 'users', userId) : null, [firestore, userId]);
  const { data: user, isLoading } = useDoc(userRef);

  if (isLoading) {
    return <div className="flex items-center gap-1.5"><Loader2 className="h-3.5 w-3.5 animate-spin" /></div>;
  }

  return (
    <div className="flex items-center gap-2">
      <Avatar className="h-6 w-6">
        {user?.photoURL && <AvatarImage src={user.photoURL} />}
        <AvatarFallback className="text-[10px]">{user?.name ? getInitials(user.name) : 'U'}</AvatarFallback>
      </Avatar>
      <span className="text-xs font-medium truncate max-w-[120px]">{user?.name || t('users.unknownUser') || 'Member'}</span>
    </div>
  );
});
UserCell.displayName = 'UserCell';

export default function AdminRequestsPage() {
  const ui = useUiText();
  const firestore = useFirestore();
  const { t } = useTranslation('admin');
  const { toast } = useToast();
  const [selectedRequest, setSelectedRequest] = useState<any | null>(null);

  const requestsQuery = useMemoFirebase(() => {
    if (!firestore) return null;
    return query(collection(firestore, 'information_requests'), orderBy('createdDate', 'desc'));
  }, [firestore]);

  const { data: requests, isLoading } = useCollection(requestsQuery);

  const handleStatusChange = async (requestId: string, status: 'resolved' | 'rejected') => {
    if (!firestore) return;
    try {
      await updateDoc(doc(firestore, 'information_requests', requestId), { status });
      toast({ title: t('requests.toast.statusUpdated') || 'Request status updated.' });
    } catch (error: any) {
      toast({ variant: 'destructive', title: ui("Error"), description: error.message });
    }
  };

  const statusVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
    resolved: 'default',
    pending: 'secondary',
    rejected: 'destructive',
  };

  return (
    <Card className="glass-card card-top-accent">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-primary" /> {t('requests.title') || 'Documentation & Standard Requests'}
        </CardTitle>
        <CardDescription className="text-xs">
          {t('requests.description') || 'Review user requests for new datasheets, standards, and engineering formulas.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        {isLoading ? (
          <div className="flex justify-center items-center h-48">
            <Loader2 className="animate-spin h-8 w-8 text-primary" />
          </div>
        ) : (
          <>
            {/* Mobile Cards (block sm:hidden) */}
            <div className="block sm:hidden space-y-3">
              {requests && requests.length > 0 ? (
                requests.map((req) => (
                  <div key={req.id} className="glass-panel p-3.5 rounded-xl border space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-semibold text-xs text-foreground leading-snug">{req.topic}</p>
                      <Badge variant={statusVariantMap[req.status] || 'secondary'} className="text-[9px] uppercase">
                        {req.status}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-xs pt-1 border-t border-border/50">
                      <UserCell userId={req.userId} />
                      <div className="flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setSelectedRequest(req)}
                          className="h-7 text-xs px-2"
                        >
                          <Eye className="w-3.5 h-3.5 mr-1" /> {ui("View")}
                        </Button>
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-7 w-7">
                              <MoreHorizontal className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleStatusChange(req.id, 'resolved')}>
                              <CheckCircle className="mr-2 h-3.5 w-3.5 text-emerald-500" /> {ui("Mark Resolved")}
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleStatusChange(req.id, 'rejected')} className="text-destructive">
                              <XCircle className="mr-2 h-3.5 w-3.5" /> {ui("Mark Rejected")}
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center py-6 text-xs text-muted-foreground">{ui("No requests found.")}</p>
              )}
            </div>

            {/* Desktop Table (hidden sm:block) */}
            <div className="hidden sm:block overflow-x-auto w-full">
              <Table className="w-full min-w-[620px]">
                <TableHeader>
                  <TableRow className="text-xs">
                    <TableHead>{ui("Topic / Standard")}</TableHead>
                    <TableHead>{ui("Requester")}</TableHead>
                    <TableHead>{ui("Date")}</TableHead>
                    <TableHead>{ui("Status")}</TableHead>
                    <TableHead className="text-right">{ui("Actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {requests && requests.length > 0 ? (
                    requests.map((req) => (
                      <TableRow key={req.id} className="hover:bg-muted/40">
                        <TableCell className="font-medium max-w-[200px] truncate">{req.topic}</TableCell>
                        <TableCell>
                          <UserCell userId={req.userId} />
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {req.createdDate ? new Date(req.createdDate.seconds * 1000).toLocaleDateString() : '-'}
                        </TableCell>
                        <TableCell>
                          <Badge variant={statusVariantMap[req.status] || 'secondary'} className="text-[10px] uppercase">
                            {req.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-7 w-7">
                                <MoreHorizontal className="w-4 h-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => setSelectedRequest(req)}>
                                <Eye className="mr-2 h-3.5 w-3.5" /> {ui("View Details")}
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleStatusChange(req.id, 'resolved')}>
                                <CheckCircle className="mr-2 h-3.5 w-3.5 text-emerald-500" /> {ui("Mark Resolved")}
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleStatusChange(req.id, 'rejected')} className="text-destructive">
                                <XCircle className="mr-2 h-3.5 w-3.5" /> {ui("Mark Rejected")}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={5} className="h-24 text-center text-muted-foreground">
                        {ui("No requests found.")}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            {selectedRequest && (
              <Dialog open={!!selectedRequest} onOpenChange={() => setSelectedRequest(null)}>
                <DialogContent className="max-w-lg w-[95vw]">
                  <DialogHeader>
                    <DialogTitle>{selectedRequest.topic}</DialogTitle>
                    <DialogDescription>
                      {ui("Submitted by User ID:")} {selectedRequest.userId}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 pt-2">
                    <p className="text-xs sm:text-sm text-foreground bg-muted/50 p-3.5 rounded-xl whitespace-pre-wrap leading-relaxed">
                      {selectedRequest.description}
                    </p>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                      <Button variant="outline" size="sm" onClick={() => setSelectedRequest(null)} className="text-xs">
                        {ui("Close")}
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          handleStatusChange(selectedRequest.id, 'resolved');
                          setSelectedRequest(null);
                        }}
                        className="text-xs font-semibold"
                      >
                        {ui("Mark as Resolved")}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
