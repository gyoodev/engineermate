'use client';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Database, PlusCircle, FileText, QrCode, Loader2, AlertCircle, Info, MoreHorizontal, Bell, Trash2, Edit, X, FileSpreadsheet } from "lucide-react";
import { useUser, useFirestore, useCollection, useMemoFirebase } from "@/firebase";
import { collection, query, addDoc, serverTimestamp, doc, deleteDoc, updateDoc } from 'firebase/firestore';
import { useUiText, useTranslation } from "@/hooks/use-translation";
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
import { authFetch } from '@/lib/auth-fetch';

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
  ratings: z.string().optional(),
});

type Equipment = WithId<z.infer<typeof equipmentSchema>>;


function EquipmentForm({ equipment, onFormSubmit }: { equipment?: Equipment | null, onFormSubmit: () => void }) {
  const ui = useUiText();
  const { user } = useUser();
  const firestore = useFirestore();
  const { toast } = useToast();
  const { t } = useTranslation('equipment');
  const [loading, setLoading] = useState(false);
  const isEditMode = !!equipment?.id;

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
      ratings: equipment?.ratings || '',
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
        <label className="block text-sm">{ui("AI · Send nameplate photo to Gemini (JPEG/PNG/WebP under 2.8 MB). Verify all values before saving.")}
          <Input type="file" accept="image/jpeg,image/png,image/webp" disabled={loading} onChange={async e=>{
            const file=e.target.files?.[0];if(!file)return;
            if(file.size>2800000){toast({title:ui("Photo too large")});return;}
            setLoading(true);
            try{
              const image=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=reject;reader.readAsDataURL(file)});
              const res=await authFetch('/api/engineering',{method:'POST',body:JSON.stringify({image})});
              if(!res.ok)throw Error();
              const data=await res.json();
              for(const key of ['name','model','manufacturer','type','serialNumber','ratings'] as const)
                if(data[key])form.setValue(key,data[key],{shouldDirty:true});
            }catch{toast({title:ui("Unable to read nameplate. Enter values manually."),variant:'destructive'});}
            finally{setLoading(false);}
          }}/>
        </label>
        <label className="block text-sm">{ui("Nameplate ratings")}<Textarea {...form.register('ratings')}/></label>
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

import { BarcodeScanner } from '@/components/barcode-scanner';
import {QRCodeSVG} from 'qrcode.react';
export default function EquipmentPage() {
  const ui = useUiText();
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
    const existing = equipmentData?.find(item=>item.serialNumber === scannedId || 'EM:'+item.id === scannedId);
    if(existing){setOpenScan(false);setSelectedEquipment(existing);return;}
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

  const exportExcel = async () => {
    const x=await import('xlsx');
    const book=x.utils.book_new();
    x.utils.book_append_sheet(book,x.utils.json_to_sheet(equipmentData||[]),'Equipment');
    x.writeFile(book,'equipment.xlsx');
  }

  const exportPDF = async () => {
    const {jsPDF}=await import('jspdf');
    const {default:table}=await import('jspdf-autotable');
    const pdf=new jsPDF({orientation:'landscape'});
    table(pdf,{head:[['Name','Model','Manufacturer','Serial','Location','Ratings']],body:(equipmentData||[]).map(a=>[a.name,a.model||'',a.manufacturer||'',a.serialNumber||'',a.location||'',a.ratings||''])});
    pdf.save('equipment.pdf');
  }

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6">
      <PageHeader>
        <PageHeaderTitle>
          <Database className="w-6 h-6 sm:w-8 sm:h-8 mr-2 inline-block text-primary" />
          {t('title') || 'Equipment & Plant Database'}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('description') || 'Log and manage plant machinery, maintenance schedules, and replacement parts.'}</PageHeaderDescription>
      </PageHeader>
      
      {isLoading ? (
        <div className="flex justify-center items-center h-64"><Loader2 className="animate-spin h-8 w-8 text-primary" /></div>
      ) : !user ? (
        <Alert variant="destructive" className="glass-panel">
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
          <DialogContent className="max-w-2xl w-[95vw] max-h-[85vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{selectedEquipment?.name}</DialogTitle>
              <DialogDescription className="text-xs">ID: {selectedEquipment?.id}</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 max-h-[60vh] overflow-y-auto p-1 pr-2">
              {Object.entries(selectedEquipment || {}).map(([key, value]) => (
                key !== 'id' && value && <div key={key}>
                  <h4 className="font-semibold capitalize text-xs text-muted-foreground">{t(`form.${key}`) || key.replace(/([A-Z])/g, ' $1')}</h4>
                  <p className="text-xs text-foreground mt-0.5">{value.toString()}</p>
                </div>
              ))}
              <QRCodeSVG value={'EM:'+selectedEquipment?.id} marginSize={4}/>
              <Button asChild><Link href={'/operations#'+selectedEquipment?.id}>{ui("Maintenance & readings →")}</Link></Button>
            </div>
            <div className="flex justify-end gap-2 mt-4 pt-2 border-t">
                <Button variant="destructive" size="sm" onClick={() => handleDelete(selectedEquipment!.id)} disabled={isDeleting} className="text-xs">
                  {isDeleting ? <Loader2 className="animate-spin w-3.5 h-3.5 mr-1"/> : <Trash2 className="w-3.5 h-3.5 mr-1"/>} {t('detailsDialog.delete')}
                </Button>
                <Button variant="outline" size="sm" onClick={() => { setOpenAdd(true); }} className="text-xs">
                  <Edit className="w-3.5 h-3.5 mr-1"/> {t('detailsDialog.edit')}
                </Button>
            </div>
          </DialogContent>
        </Dialog>
        
        <Card className="glass-card card-top-accent">
          <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4">
            <div>
              <CardTitle className="text-lg sm:text-xl">{t('allEquipment') || 'Plant Assets & Machinery'}</CardTitle>
              <CardDescription className="text-xs">{t('allEquipmentDescription') || 'Logged industrial assets and maintenance registers.'}</CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <Button asChild size="sm" variant="outline"><Link href="/operations">{ui("Work orders")}</Link></Button>
              <Dialog open={openScan} onOpenChange={setOpenScan}>
                <DialogTrigger asChild>
                   <Button variant="outline" size="sm" className="text-xs h-8 gap-1.5 flex-1 sm:flex-none"><QrCode className="w-3.5 h-3.5" /> {t('scanQr')}</Button>
                </DialogTrigger>
                <DialogContent className="max-w-md w-[95vw]">
                  <DialogHeader><DialogTitle>{t('barcodeScanner.title')}</DialogTitle></DialogHeader>
                  <BarcodeScanner onScan={handleScanAdd} />
                </DialogContent>
              </Dialog>

              <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="text-xs h-8 gap-1.5 flex-1 sm:flex-none"><FileText className="w-3.5 h-3.5" /> {t('generateReport')}</Button>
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
                  <Button size="sm" onClick={() => setOpenAdd(true)} className="text-xs h-8 gap-1.5 font-semibold flex-1 sm:flex-none"><PlusCircle className="w-3.5 h-3.5" /> {t('addEquipment')}</Button>
                </DialogTrigger>
                <DialogContent className="max-w-3xl w-[95vw] max-h-[85vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>{selectedEquipment?.id ? t('form.editTitle') : t('form.addTitle')}</DialogTitle>
                    <DialogDescription className="text-xs">{t('form.description')}</DialogDescription>
                  </DialogHeader>
                  <EquipmentForm equipment={selectedEquipment} onFormSubmit={handleFormSubmit}/>
                </DialogContent>
              </Dialog>
            </div>
          </CardHeader>
          <CardContent className="pt-0">
            {equipmentData && equipmentData.length > 0 ? (
              <>
                {/* Mobile Equipment Cards (block sm:hidden) */}
                <div className="block sm:hidden space-y-3">
                  {equipmentData.map((item) => (
                    <div key={item.id} className="glass-panel p-3.5 rounded-xl border space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-xs text-foreground">{item.name}</p>
                          <p className="text-[11px] text-muted-foreground">{item.type || ui('Standard Asset')}</p>
                        </div>
                        <Button variant="ghost" size="sm" className="h-7 text-xs text-primary px-2" onClick={() => setSelectedEquipment(item)}>
                          {t('details')}
                        </Button>
                      </div>
                      {(item.manufacturer || item.model) && (
                        <div className="flex items-center gap-3 text-[10px] text-muted-foreground pt-1 border-t border-border/50">
                          {item.manufacturer && <span>{ui("Mfr:")} {item.manufacturer}</span>}
                          {item.model && <span>{ui("Model:")} {item.model}</span>}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Desktop Table (hidden sm:block) */}
                <div className="hidden sm:block overflow-x-auto w-full">
                  <Table className="w-full min-w-[620px]">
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
              </>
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
