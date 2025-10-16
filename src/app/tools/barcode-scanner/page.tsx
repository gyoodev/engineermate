
'use client';

import { useState, useEffect, useRef } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Barcode, Crown, Loader2, AlertTriangle, ScanLine, CameraOff } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import Link from 'next/link';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';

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
  const { t } = useTranslation('mateplus.tools.barcode-scanner');
  const { toast } = useToast();
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState<boolean | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scannedPart, setScannedPart] = useState<PartInfo | null>(null);

  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  useEffect(() => {
    const getCameraPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        setHasCameraPermission(true);

        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (error) {
        console.error('Error accessing camera:', error);
        setHasCameraPermission(false);
        toast({
          variant: 'destructive',
          title: t('toast.cameraError.title'),
          description: t('toast.cameraError.description'),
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
  }, [toast, t]);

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
        title: t('toast.scanSuccess.title'),
        description: t('toast.scanSuccess.description', { partId: part.id }),
      })
    }, 2000);
  };

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="container mx-auto px-4 py-8 flex justify-center items-center h-96">
        <Loader2 className="animate-spin h-10 w-10" />
      </div>
    );
  }

  const isPremiumUser = userProfile?.roleId === 'admin' || userProfile?.roleId === 'mate+';

  if (!isPremiumUser) {
    return (
      <div className="container mx-auto px-4 py-8">
        <PageHeader>
          <PageHeaderTitle><Barcode className="w-8 h-8 mr-2 inline-block" /> {t('title')}</PageHeaderTitle>
          <PageHeaderDescription>{t('description')}</PageHeaderDescription>
        </PageHeader>
        <Alert variant="destructive">
          <Crown className="h-4 w-4" />
          <AlertTitle>{t('premiumFeature.title')}</AlertTitle>
          <AlertDescription>
            {t('premiumFeature.description')}
            <Button asChild className="mt-4">
              <Link href="/profile">{t('premiumFeature.upgradeButton')}</Link>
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
          {t('title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('description')}</PageHeaderDescription>
      </PageHeader>

      <div className="grid md:grid-cols-2 gap-8">
        <Card>
            <CardHeader>
                <CardTitle>{t('scanner.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              {hasCameraPermission === null ? (
                <div className="flex flex-col items-center justify-center h-64 bg-muted rounded-md">
                  <Loader2 className="animate-spin h-8 w-8 text-muted-foreground" />
                  <p className="mt-2 text-muted-foreground">{t('scanner.requestingPermission')}</p>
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
                  <p className="mt-4 text-center text-muted-foreground max-w-sm">{t('scanner.permissionDenied')}</p>
                </div>
              )}
            </CardContent>
            <CardFooter>
                <Button onClick={handleScan} disabled={!hasCameraPermission || isScanning} className="w-full">
                    {isScanning ? (
                        <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            {t('scanner.scanningButton')}
                        </>
                    ) : (
                        <>
                            <ScanLine className="mr-2 h-4 w-4" />
                            {t('scanner.scanButton')}
                        </>
                    )}
                </Button>
            </CardFooter>
        </Card>
        
        <Card>
            <CardHeader>
                <CardTitle>{t('results.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              {scannedPart ? (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">{t('results.partId')}</h3>
                    <p className="font-semibold font-code text-lg">{scannedPart.id}</p>
                  </div>
                   <div>
                    <h3 className="text-sm font-medium text-muted-foreground">{t('results.manufacturer')}</h3>
                    <p className="font-semibold text-lg">{scannedPart.manufacturer}</p>
                  </div>
                   <div>
                    <h3 className="text-sm font-medium text-muted-foreground">{t('results.materialInfo')}</h3>
                    <p className="font-semibold text-lg">{scannedPart.material}</p>
                  </div>
                   <div>
                    <h3 className="text-sm font-medium text-muted-foreground">{t('results.description')}</h3>
                    <p className="text-muted-foreground text-base">{scannedPart.description}</p>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                    <p>{isScanning ? t('results.scanning') : t('results.noScan')}</p>
                </div>
              )}
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
