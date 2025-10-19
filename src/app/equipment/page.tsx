
'use client';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Database, PlusCircle, FileText, QrCode, Loader2, AlertCircle, Info } from "lucide-react";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, where } from 'firebase/firestore';
import { useTranslation } from "@/hooks/use-translation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import Link from "next/link";

export default function EquipmentPage() {
  const { t } = useTranslation('equipment');
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();

  const equipmentQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/equipment`));
  }, [user, firestore]);

  const { data: equipmentData, isLoading: isEquipmentLoading } = useCollection(equipmentQuery);

  const isLoading = isUserLoading || isEquipmentLoading;

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Database className="w-8 h-8 mr-2 inline-block" />
          {t('title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('description')}</PageHeaderDescription>
      </PageHeader>
      
      {isLoading ? (
        <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8" /></div>
      ) : !user ? (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{t('loginRequired.title')}</AlertTitle>
          <AlertDescription>
            {t('loginRequired.description')}
            <Button asChild className="mt-4">
              <Link href="/login">{t('loginRequired.loginButton')}</Link>
            </Button>
          </AlertDescription>
        </Alert>
      ) : (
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
            {equipmentData && equipmentData.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t('table.id')}</TableHead>
                    <TableHead>{t('table.name')}</TableHead>
                    <TableHead>{t('table.type')}</TableHead>
                    <TableHead>{t('table.manufacturer')}</TableHead>
                    <TableHead>{t('table.model')}</TableHead>
                    <TableHead className="text-right">{t('table.actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {equipmentData.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium font-code">{item.id}</TableCell>
                      <TableCell>{item.name}</TableCell>
                      <TableCell>{item.type}</TableCell>
                      <TableCell>{item.manufacturer}</TableCell>
                      <TableCell>{item.model}</TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm">{t('details')}</Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
               <Alert>
                <Info className="h-4 w-4" />
                <AlertTitle>{t('noEquipment.title')}</AlertTitle>
                <AlertDescription>
                  {t('noEquipment.description')}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
