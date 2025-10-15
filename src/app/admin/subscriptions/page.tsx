
'use client';

import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Star, MoreHorizontal } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { subscriptions } from '@/lib/billing-data';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';


const statusVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
  active: 'default',
  canceled: 'secondary',
  past_due: 'destructive',
};

export default function AdminSubscriptionsPage() {
  const { t } = useTranslation('admin.subscriptions');

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Star className="mr-2" />
          {t('title')}
        </CardTitle>
        <CardDescription>{t('description')}</CardDescription>
      </CardHeader>
      <CardContent>
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>{t('table.user')}</TableHead>
                    <TableHead>{t('table.plan')}</TableHead>
                    <TableHead>{t('table.status')}</TableHead>
                    <TableHead>{t('table.currentPeriod')}</TableHead>
                    <TableHead><span className="sr-only">{t('actions')}</span></TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {subscriptions.map((sub) => (
                    <TableRow key={sub.id}>
                        <TableCell>
                             <div className="flex items-center gap-3">
                                <Avatar className="h-8 w-8">
                                    <AvatarImage src={`https://picsum.photos/seed/${sub.userId}/40/40`} />
                                    <AvatarFallback>{sub.userName.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div className="font-medium">{sub.userName}</div>
                            </div>
                        </TableCell>
                         <TableCell>
                            <Badge variant="outline">{t(`plans.${sub.planId}`)}</Badge>
                        </TableCell>
                        <TableCell>
                            <Badge variant={statusVariantMap[sub.status] || 'secondary'}>
                                {t(`statuses.${sub.status}`)}
                            </Badge>
                        </TableCell>
                        <TableCell>{new Date(sub.startDate).toLocaleDateString()} - {new Date(sub.endDate).toLocaleDateString()}</TableCell>
                        <TableCell>
                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button aria-haspopup="true" size="icon" variant="ghost">
                                        <MoreHorizontal className="h-4 w-4" />
                                        <span className="sr-only">{t('toggleMenu')}</span>
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuLabel>{t('actions')}</DropdownMenuLabel>
                                    <DropdownMenuItem>{t('viewDetails')}</DropdownMenuItem>
                                    <DropdownMenuItem className="text-destructive">{t('cancelSubscription')}</DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
