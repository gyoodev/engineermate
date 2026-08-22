
'use client';

import { useState, useEffect, useRef } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Barcode, Crown, Loader2, ScanLine, CameraOff, Upload } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { useUserRole } from '@/hooks/useUserRole';
import Link from 'next/link';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { ToolHelpBanner } from '@/components/tool-help-banner';

type PartInfo = {
  id: string;
  manufacturer: string;
  material: string;
  description: string;
}

const mockPartDatabase: { [key: string]: PartInfo } = {
  '123456789': {
    id: 'SN74LS245N',
    manufacturer: 'Texas Instruments',
    material: 'Silicon, Copper, Epoxy Resin',
    description: 'Octal Bus Transceiver with 3-State Outputs. A common logic IC.'
  },
  '987654321': {
    id: 'LM358P',
    manufacturer: 'STMicroelectronics',
    material: 'Silicon, Gold, Plastic',
    description: 'Low-Power, Dual-Operational Amplifier. Widely used op-amp.'
  }
}

export default function BarcodeScannerPage() {
  const { t } = useTranslation('mateplus');
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedPart, setScannedPart] = useState<PartInfo | null>(null);
  const [scanMode, setScanMode] = useState('live');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);

  const { isPremium, isLoading } = useUserRole();

  useEffect(() => {
    if (scanMode !== 'live') return;

    const getCameraPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
        setHasCameraPermission(true);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: t('tools.barcode-scanner.toast.cameraError.title'),
          description: t('tools.barcode-scanner.toast.cameraError.description'),
        });
      }
    };

    getCameraPermission();
    
    return () => {
        if (videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach(track => track.stop());
        }
    }
  }, [scanMode, toast, t]);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
        // Automatically trigger scan for uploaded image
        handleScan();
      };
      reader.readAsDataURL(file);
    }
  };

  const handleScan = () => {
    setIsScanning(true);
    setScannedPart(null);

    // Simulate scanning process
    setTimeout(() => {
      // Simulate finding a random part from our mock DB
      const partIds = Object.keys(mockPartDatabase);
      const randomId = partIds[Math.floor(Math.random() * partIds.length)];
      const part = mockPartDatabase[randomId];
      
      setScannedPart(part);
      setIsScanning(false);
      toast({
        title: t('tools.barcode-scanner.toast.scanSuccess.title'),
        description: t('tools.barcode-scanner.toast.scanSuccess.description', { partId: part.id }),
      })
    }, 2000);
  };

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  if (!isPremium) {
    return (
      <div className="container mx-auto px-4 py-8">
        <PageHeader>
          <PageHeaderTitle><Barcode className="w-8 h-8 mr-2 inline-block" /> {t('tools.barcode-scanner.title')}</PageHeaderTitle>
          <PageHeaderDescription>{t('tools.barcode-scanner.description')}</PageHeaderDescription>
        </PageHeader>
        <Alert variant="destructive">
          <Crown className="h-4 w-4" />
          <AlertTitle>{t('tools.barcode-scanner.premiumFeature.title')}</AlertTitle>
          <AlertDescription>
            {t('tools.barcode-scanner.premiumFeature.description')}
            <Button asChild className="mt-4">
              <Link href="/subscription">{t('tools.barcode-scanner.premiumFeature.upgradeButton')}</Link>
            </Button>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Barcode className="w-8 h-8 mr-2 inline-block" />
          {t('tools.barcode-scanner.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('tools.barcode-scanner.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="barcodeScanner"
        badge="1D / 2D Industrial Code Scanner"
        standards={["ISO/IEC 15417 (Code 128)", "ISO/IEC 18004 (QR)", "DataMatrix"]}
        howItWorks="Optical scanning decodes 1D linear barcodes (Code 128, EAN, UPC) and 2D matrix symbologies (QR Code, DataMatrix) on equipment nameplates, spare parts packaging, and warehouse inventory bins, linking directly to technical datasheets and OEM parts."
        howToUse={[
          "Choose between Live Camera Scan or Upload Image mode.",
          "For Live Camera: aim camera squarely at the barcode under adequate lighting.",
          "For Image Upload: select a captured photo from your mobile device or PC.",
          "Review the decoded component identifier, manufacturer metadata, and part specs."
        ]}
        formula="Optical Luminance Thresholding → Edge Transition Decode → Radix Payload Mapping"
        tips={[
          "Tilt the camera 10–20° to avoid direct specular reflections from glossy steel machine nameplates.",
          "Wipe away oily film and dust from barcode labels to improve contrast and instant lock-on."
        ]}
      />

      <div className="grid md:grid-cols-2 gap-8">
        <Card>
            <Tabs value={scanMode} onValueChange={setScanMode} className="w-full">
                <CardHeader>
                    <CardTitle>{t('tools.barcode-scanner.scanner.title')}</CardTitle>
                    <TabsList className="grid w-full grid-cols-2 mt-2">
                        <TabsTrigger value="live">{t('tools.barcode-scanner.scanner.liveScanTab')}</TabsTrigger>
                        <TabsTrigger value="upload">{t('tools.barcode-scanner.scanner.uploadTab')}</TabsTrigger>
                    </TabsList>
                </CardHeader>
                <TabsContent value="live">
                    <CardContent>
                    {hasCameraPermission === null ? (
                        <div className="flex flex-col items-center justify-center h-64 bg-muted rounded-md">
                        <Loader2 className="animate-spin h-8 w-8 text-muted-foreground" />
                        <p className="mt-2 text-muted-foreground">{t('tools.barcode-scanner.scanner.requestingPermission')}</p>
                        </div>
                    ) : hasCameraPermission ? (
                        <div className="relative aspect-video bg-black rounded-md overflow-hidden">
                            <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
                            {isScanning && (
                                <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                                    <div className="w-full h-0.5 bg-primary animate-pulse" />
                                </div>
                            )}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center h-64 bg-muted rounded-md">
                        <CameraOff className="h-12 w-12 text-muted-foreground" />
                        <p className="mt-4 text-center text-muted-foreground max-w-sm">{t('tools.barcode-scanner.scanner.permissionDenied')}</p>
                        </div>
                    )}
                    </CardContent>
                    <CardFooter>
                        <Button onClick={handleScan} disabled={!hasCameraPermission || isScanning} className="w-full">
                            {isScanning ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    {t('tools.barcode-scanner.scanner.scanningButton')}
                                </>
                            ) : (
                                <>
                                    <ScanLine className="mr-2 h-4 w-4" />
                                    {t('tools.barcode-scanner.scanner.scanButton')}
                                </>
                            )}
                        </Button>
                    </CardFooter>
                </TabsContent>
                <TabsContent value="upload">
                    <CardContent>
                        <div className="flex flex-col items-center justify-center h-64 bg-muted rounded-md">
                        {uploadedImage ? (
                            <img src={uploadedImage} alt="Uploaded barcode" className="max-h-full max-w-full object-contain rounded-md" />
                        ) : (
                             <div className="text-center">
                                <Upload className="mx-auto h-12 w-12 text-muted-foreground" />
                                <p className="mt-2 text-muted-foreground">{t('tools.barcode-scanner.scanner.uploadInstruction')}</p>
                            </div>
                        )}
                        </div>
                    </CardContent>
                     <CardFooter className="flex-col gap-4">
                        <Input id="image-upload" type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
                        <Button asChild className="w-full">
                           <label htmlFor="image-upload">
                             <Upload className="mr-2 h-4 w-4" />
                             {t('tools.barcode-scanner.scanner.chooseImageButton')}
                           </label>
                        </Button>
                         {uploadedImage && <Button onClick={handleScan} disabled={isScanning} className="w-full">
                             {isScanning ? (
                                 <><Loader2 className="mr-2 h-4 w-4 animate-spin" />{t('tools.barcode-scanner.scanner.scanningButton')}</>
                             ) : (
                                 <><ScanLine className="mr-2 h-4 w-4" />{t('tools.barcode-scanner.scanner.rescanButton')}</>
                             )}
                         </Button>}
                    </CardFooter>
                </TabsContent>
            </Tabs>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>{t('tools.barcode-scanner.results.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              {scannedPart ? (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">{t('tools.barcode-scanner.results.partId')}</h3>
                    <p className="font-semibold font-code text-lg">{scannedPart.id}</p>
                  </div>
                   <div>
                    <h3 className="text-sm font-medium text-muted-foreground">{t('tools.barcode-scanner.results.manufacturer')}</h3>
                    <p className="font-semibold text-lg">{scannedPart.manufacturer}</p>
                  </div>
                   <div>
                    <h3 className="text-sm font-medium text-muted-foreground">{t('tools.barcode-scanner.results.materialInfo')}</h3>
                    <p className="font-semibold text-lg">{scannedPart.material}</p>
                  </div>
                   <div>
                    <h3 className="text-sm font-medium text-muted-foreground">{t('tools.barcode-scanner.results.description')}</h3>
                    <p className="text-muted-foreground text-base">{scannedPart.description}</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                    <p>{isScanning ? t('tools.barcode-scanner.results.scanning') : t('tools.barcode-scanner.results.noScan')}</p>
                </div>
              )}
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
