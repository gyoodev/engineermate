'use client';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Database, PlusCircle, FileText, QrCode, Loader2, AlertCircle, Info, MoreHorizontal, Bell, Trash2, Edit, X, FileSpreadsheet } from "lucide-react";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, addDoc, serverTimestamp, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { useTranslation } from "@/hooks/use-translation";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import Link from "next/link";
import { useState, useRef, useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useToast } from "@/hooks/use-toast";
import { Textarea } from "@/components/ui/textarea";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { WithId } from "@/firebase/firestore/use-collection";

const equipmentSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  type: z.string().optional(),
  manufacturer: z.string().optional(),
  model: z.string().optional(),
  serialNumber: z.string().optional(),
  location: z.string().optional(),
  maintenancePeriods: z.string().optional(),
  lubricants: z.string().optional(),
  maintenanceParts: z.string().optional(),
  criticalParts: z.string().optional(),
});

type Equipment = WithId<z.infer<typeof equipmentSchema>>;


function EquipmentForm({ equipment, onFormSubmit }: { equipment?: Equipment | null, onFormSubmit: () => void }) {
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('equipment');
  const [loading, setLoading] = useState(false);
  const isEditMode = !!equipment;

  const form = useForm<z.infer<typeof equipmentSchema>>({
    resolver: zodResolver(equipmentSchema),
    defaultValues: {
      name: equipment?.name || '',
      type: equipment?.type || '',
      manufacturer: equipment?.manufacturer || '',
      model: equipment?.model || '',
      serialNumber: equipment?.serialNumber || '',
      location: equipment?.location || '',
      maintenancePeriods: equipment?.maintenancePeriods || '',
      lubricants: equipment?.lubricants || '',
      maintenanceParts: equipment?.maintenanceParts || '',
      criticalParts: equipment?.criticalParts || '',
    },
  });

  async function onSubmit(values: z.infer<typeof equipmentSchema>) {
    if (!user || !firestore) return;
    setLoading(true);

    try {
      if (isEditMode && equipment) {
        const equipRef = doc(firestore, `users/${user.uid}/equipment`, equipment.id);
        await updateDoc(equipRef, values);
        toast({ title: t('form.toast.updateSuccess'), description: t('form.toast.updateSuccessDescription') });
      } else {
        await addDoc(collection(firestore, `users/${user.uid}/equipment`), {
          ...values,
          addedDate: serverTimestamp(),
        });
        toast({ title: t('form.toast.addSuccess'), description: t('form.toast.addSuccessDescription') });
      }
      onFormSubmit();
      form.reset();
    } catch (error: any) {
      toast({ variant: 'destructive', title: t('form.toast.error'), description: error.message });
    } finally {
      setLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField control={form.control} name="name" render={({ field }) => (
            <FormItem><FormLabel>{t('form.name')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="type" render={({ field }) => (
            <FormItem><FormLabel>{t('form.type')}</FormLabel><FormControl><Input placeholder={t('form.typePlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="manufacturer" render={({ field }) => (
            <FormItem><FormLabel>{t('form.manufacturer')}</FormLabel><FormControl><Input placeholder={t('form.manufacturerPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="model" render={({ field }) => (
            <FormItem><FormLabel>{t('form.model')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="serialNumber" render={({ field }) => (
            <FormItem><FormLabel>{t('form.serialNumber')}</FormLabel><FormControl><Input {...field} /></FormControl><FormMessage /></FormItem>
          )} />
          <FormField control={form.control} name="location" render={({ field }) => (
            <FormItem><FormLabel>{t('form.location')}</FormLabel><FormControl><Input placeholder={t('form.locationPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
          )} />
        </div>
        <FormField control={form.control} name="maintenancePeriods" render={({ field }) => (
          <FormItem><FormLabel>{t('form.maintenancePeriods')}</FormLabel><FormControl><Textarea placeholder={t('form.maintenancePeriodsPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="lubricants" render={({ field }) => (
          <FormItem><FormLabel>{t('form.lubricants')}</FormLabel><FormControl><Textarea placeholder={t('form.lubricantsPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="maintenanceParts" render={({ field }) => (
          <FormItem><FormLabel>{t('form.maintenanceParts')}</FormLabel><FormControl><Textarea placeholder={t('form.maintenancePartsPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <FormField control={form.control} name="criticalParts" render={({ field }) => (
          <FormItem><FormLabel>{t('form.criticalParts')}</FormLabel><FormControl><Textarea placeholder={t('form.criticalPartsPlaceholder')} {...field} /></FormControl><FormMessage /></FormItem>
        )} />
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? <Loader2 className="animate-spin" /> : (isEditMode ? t('form.saveButton') : t('form.addButton'))}
        </Button>
      </form>
    </Form>
  )
}

function BarcodeScanner({ onScan }: { onScan: (id: string) => void }) {
  const { t } = useTranslation('equipment');
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  
  useEffect(() => {
    async function setupCamera() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error(t('barcodeScanner.videoError'), err);
      }
    }
    setupCamera();
    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [t]);

  const handleScan = () => {
    setIsScanning(true);
    setTimeout(() => {
      const mockId = `MOCK-${Date.now()}`;
      onScan(mockId);
      setIsScanning(false);
    }, 1500);
  }

  return (
    <div className="space-y-4">
      <div className="relative aspect-video bg-black rounded-md overflow-hidden">
        <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
        {isScanning && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <div className="w-full h-0.5 bg-primary animate-pulse" />
            </div>
        )}
      </div>
      <Button onClick={handleScan} disabled={isScanning} className="w-full">
        {isScanning ? <Loader2 className="animate-spin" /> : <QrCode className="mr-2"/>}
        {isScanning ? t('barcodeScanner.scanning') : t('barcodeScanner.simulateScan')}
      </Button>
    </div>
  )
}


export default function EquipmentPage() {
  const { t } = useTranslation('equipment');
  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();

  const [openAdd, setOpenAdd] = useState(false);
  const [openScan, setOpenScan] = useState(false);
  const [selectedEquipment, setSelectedEquipment] = useState<Equipment | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const equipmentQuery = useMemoFirebase(() => {
    if (!user || !firestore) return null;
    return query(collection(firestore, `users/${user.uid}/equipment`));
  }, [user, firestore]);

  const { data: equipmentData, isLoading: isEquipmentLoading } = useCollection<Equipment>(equipmentQuery);

  const isLoading = isUserLoading || isEquipmentLoading;

  const handleFormSubmit = () => {
    setOpenAdd(false);
    setSelectedEquipment(null);
  };
  
  const handleScanAdd = (scannedId: string) => {
    const newEquip = { name: `Scanned Item ${scannedId}`, serialNumber: scannedId } as Equipment;
    setSelectedEquipment(newEquip);
    setOpenScan(false);
    setOpenAdd(true);
  }
  
  const handleDelete = async (id: string) => {
    if (!user || !firestore) return;
    setIsDeleting(true);
    try {
        await deleteDoc(doc(firestore, `users/${user.uid}/equipment`, id));
        toast({ title: t('form.toast.deleteSuccess'), description: t('form.toast.deleteSuccessDescription') });
    } catch (error: any) {
        toast({ variant: 'destructive', title: t('form.toast.error'), description: error.message });
    } finally {
        setIsDeleting(false);
        setSelectedEquipment(null);
    }
  }
  
  const exportJSON = () => {
    const dataStr = JSON.stringify(equipmentData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = 'equipment_report.json';
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  }

  const exportCSV = () => {
    if (!equipmentData || equipmentData.length === 0) return;
    const headers = Object.keys(equipmentData[0]);
    const csvRows = [
        headers.join(','),
        ...equipmentData.map(row => 
            headers.map(fieldName => JSON.stringify(row[fieldName as keyof typeof row] || '')).join(',')
        )
    ];
    const csvString = csvRows.join('\r\n');
    const dataUri = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csvString);
    const exportFileDefaultName = 'equipment_report.csv';
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  }

  const exportExcel = () => {
    toast({ title: t('reports.comingSoon'), description: t('reports.comingSoonDescription') });
  }

  const exportPDF = () => {
    toast({ title: t('reports.comingSoon'), description: t('reports.comingSoonPdf') });
  }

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
        <Alert variant="destructive">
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
        <>
        <Dialog open={!!selectedEquipment && !openAdd} onOpenChange={(isOpen) => { if(!isOpen) setSelectedEquipment(null) }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{selectedEquipment?.name}</DialogTitle>
              <DialogDescription>ID: {selectedEquipment?.id}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 max-h-[70vh] overflow-y-auto p-1 pr-4">
              {Object.entries(selectedEquipment || {}).map(([key, value]) => (
                key !== 'id' && value && <div key={key}>
                  <h4 className="font-semibold capitalize text-sm text-muted-foreground">{key.replace(/([A-Z])/g, ' $1')}</h4>
                  <p>{value.toString()}</p>
                </div>
              ))}
              <div className="flex items-center space-x-2 pt-4">
                  <Switch id="maintenance-alerts" />
                  <Label htmlFor="maintenance-alerts">{t('detailsDialog.maintenanceAlerts')}</Label>
              </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
                <Button variant="destructive" onClick={() => handleDelete(selectedEquipment!.id)} disabled={isDeleting}>
                  {isDeleting ? <Loader2 className="animate-spin"/> : <Trash2/>} {t('detailsDialog.delete')}
                </Button>
                <Button variant="outline" onClick={() => { setOpenAdd(true); }}>
                  <Edit /> {t('detailsDialog.edit')}
                </Button>
            </div>
          </DialogContent>
        </Dialog>
        
        <Card className="glass-card card-top-accent">
          <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4">
            <div>
              <CardTitle className="text-xl">{t('allEquipment') || 'Plant Assets & Machinery'}</CardTitle>
              <CardDescription className="text-xs">{t('allEquipmentDescription') || 'Logged industrial assets and maintenance registers.'}</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <Dialog open={openScan} onOpenChange={setOpenScan}>
                <DialogTrigger asChild>
                   <Button variant="outline" size="sm" className="text-xs h-8 gap-1.5"><QrCode className="w-3.5 h-3.5" /> {t('scanQr')}</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader><DialogTitle>{t('barcodeScanner.title')}</DialogTitle></DialogHeader>
                  <BarcodeScanner onScan={handleScanAdd} />
                </DialogContent>
              </Dialog>

              <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="text-xs h-8 gap-1.5"><FileText className="w-3.5 h-3.5" /> {t('generateReport')}</Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent>
                      <DropdownMenuItem onClick={exportJSON}><FileText className="mr-2 h-4 w-4"/>{t('reports.json')}</DropdownMenuItem>
                      <DropdownMenuItem onClick={exportCSV}><FileText className="mr-2 h-4 w-4"/>{t('reports.csv')}</DropdownMenuItem>
                      <DropdownMenuItem onClick={exportExcel}><FileSpreadsheet className="mr-2 h-4 w-4"/>{t('reports.excel')}</DropdownMenuItem>
                      <DropdownMenuItem onClick={exportPDF}><FileText className="mr-2 h-4 w-4"/>{t('reports.pdf')}</DropdownMenuItem>
                  </DropdownMenuContent>
              </DropdownMenu>

              <Dialog open={openAdd} onOpenChange={(isOpen) => { if(!isOpen) setSelectedEquipment(null); setOpenAdd(isOpen); }}>
                <DialogTrigger asChild>
                  <Button size="sm" onClick={() => setOpenAdd(true)} className="text-xs h-8 gap-1.5 font-semibold"><PlusCircle className="w-3.5 h-3.5" /> {t('addEquipment')}</Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl">
                  <DialogHeader>
                    <DialogTitle>{selectedEquipment?.id ? t('form.editTitle') : t('form.addTitle')}</DialogTitle>
                    <DialogDescription>{t('form.description')}</DialogDescription>
                  </DialogHeader>
                  <EquipmentForm equipment={selectedEquipment} onFormSubmit={handleFormSubmit}/>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {equipmentData && equipmentData.length > 0 ? (
              <div className="overflow-x-auto w-full">
                <Table>
                  <TableHeader>
                    <TableRow className="text-xs">
                      <TableHead>{t('table.name')}</TableHead>
                      <TableHead>{t('table.type')}</TableHead>
                      <TableHead>{t('table.manufacturer')}</TableHead>
                      <TableHead>{t('table.model')}</TableHead>
                      <TableHead className="text-right">{t('table.actions')}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs">
                    {equipmentData.map((item) => (
                      <TableRow key={item.id} className="hover:bg-muted/40">
                        <TableCell className="font-semibold text-foreground">{item.name}</TableCell>
                        <TableCell className="text-muted-foreground">{item.type}</TableCell>
                        <TableCell className="text-muted-foreground">{item.manufacturer}</TableCell>
                        <TableCell className="text-muted-foreground">{item.model}</TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" className="h-7 text-xs text-primary" onClick={() => setSelectedEquipment(item)}>{t('details')}</Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            ) : (
               <Alert className="glass-panel">
                <Info className="h-4 w-4" />
                <AlertTitle>{t('noEquipment.title')}</AlertTitle>
                <AlertDescription>
                  {t('noEquipment.description')}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
        </>
      )}
    </div>
  );
}
