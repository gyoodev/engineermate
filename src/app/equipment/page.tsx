
'use client';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Database, PlusCircle, FileText, QrCode } from "lucide-react";
import { equipmentData } from '@/lib/placeholder-data';
import { useTranslation } from "@/hooks/use-translation";

const statusVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
  'Operational': 'default',
  'Warning': 'secondary',
  'Maintenance Due': 'destructive',
};

export default function EquipmentPage() {
  const { t } = useTranslation('equipment');

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Database className="w-8 h-8 mr-2 inline-block" />
          {t('title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('description')}</PageHeaderDescription>
      </PageHeader>
      
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>{t('allEquipment')}</CardTitle>
            <CardDescription>{t('allEquipmentDescription')}</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm"><QrCode /> {t('scanQr')}</Button>
            <Button variant="outline" size="sm"><FileText /> {t('generateReport')}</Button>
            <Button size="sm"><PlusCircle /> {t('addEquipment')}</Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('table.id')}</TableHead>
                <TableHead>{t('table.name')}</TableHead>
                <TableHead>{t('table.type')}</TableHead>
                <TableHead>{t('table.lastMaintenance')}</TableHead>
                <TableHead>{t('table.status')}</TableHead>
                <TableHead className="text-right">{t('table.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {equipmentData.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium font-code">{item.id}</TableCell>
                  <TableCell>{item.name}</TableCell>
                  <TableCell>{item.type}</TableCell>
                  <TableCell>{item.lastMaintenance}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariantMap[item.status] || 'default'}>{t(`statuses.${item.status.replace(' ', '')}`)}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm">{t('details')}</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
