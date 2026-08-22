
'use client';

import { useState, useRef } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from '@/components/ui/button';
import { Eye, Crown, Loader2, Upload, AlertTriangle, Image as ImageIcon, ExternalLink } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { useUserRole } from '@/hooks/useUserRole';
import Link from 'next/link';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { recognizePart, RecognizePartOutput } from '@/ai/flows/recognize-part-flow';
import { ToolHelpBanner } from '@/components/tool-help-banner';

export default function PartRecognizerPage() {
  const { t } = useTranslation('mateplus');
  const { toast } = useToast();
  const [recognizing, setRecognizing] = useState(false);
  const [result, setResult] = useState<RecognizePartOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { isPremium, isLoading } = useUserRole();

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setUploadedImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!uploadedImage) {
      toast({
        variant: 'destructive',
        title: t('tools.part-recognizer.toast.noImage.title'),
        description: t('tools.part-recognizer.toast.noImage.description'),
      });
      return;
    }
    
    setRecognizing(true);
    setResult(null);
    setError(null);

    const formData = new FormData(event.currentTarget);
    const description = formData.get('description') as string;

    try {
      const response = await recognizePart({ photoDataUri: uploadedImage, description });
      setResult(response);
    } catch (e: any) {
      setError(e.message || 'An unknown error occurred during recognition.');
      toast({
        variant: 'destructive',
        title: t('tools.part-recognizer.toast.error.title'),
        description: e.message || t('tools.part-recognizer.toast.error.description'),
      });
    } finally {
      setRecognizing(false);
    }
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
          <PageHeaderTitle><Eye className="w-8 h-8 mr-2 inline-block" /> {t('tools.part-recognizer.title')}</PageHeaderTitle>
          <PageHeaderDescription>{t('tools.part-recognizer.description')}</PageHeaderDescription>
        </PageHeader>
        <Alert variant="destructive">
          <Crown className="h-4 w-4" />
          <AlertTitle>{t('tools.part-recognizer.premiumFeature.title')}</AlertTitle>
          <AlertDescription>
            {t('tools.part-recognizer.premiumFeature.description')}
            <Button asChild className="mt-4">
              <Link href="/subscription">{t('tools.part-recognizer.premiumFeature.upgradeButton')}</Link>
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
          <Eye className="w-8 h-8 mr-2 inline-block" />
          {t('tools.part-recognizer.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('tools.part-recognizer.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="partRecognizer"
        badge="Vision AI Component Identification"
        standards={["Multimodal AI Vision", "Industrial Spare Parts Catalog"]}
        howItWorks="Utilizes multimodal visual neural networks to analyze photos of mechanical components, bearings, seals, valves, and electrical switchgear. It extracts visible geometric dimensions, etching stamps, thread patterns, and material finishes to match against OEM catalogs."
        howToUse={[
          "Click the upload container to upload a crisp, well-lit photo of the unknown or broken part.",
          "Optional: Provide contextual clues in the description box (e.g. parent machine, approximate size, application).",
          "Click Recognize Part to receive classification, specifications, and suggested replacement part numbers."
        ]}
        formula="Visual Feature Extractor → Neural Embedding → Industrial Parts Graph Matching"
        tips={[
          "Photograph manufacturer markings, stamped model codes, and seal lip profiles in sharp focus.",
          "Place a measuring tape, coin, or scale next to the part for precise geometric recognition."
        ]}
      />

      <form onSubmit={handleSubmit}>
        <div className="grid md:grid-cols-2 gap-8">
          <Card>
            <CardContent className="space-y-4 pt-6">
              <div>
                <Label htmlFor="image-upload" className="mb-2 block">{t('tools.part-recognizer.input.imageLabel')}</Label>
                <div 
                  className="flex flex-col items-center justify-center h-64 bg-muted rounded-md border-2 border-dashed cursor-pointer"
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploadedImage ? (
                    <img src={uploadedImage} alt="Uploaded part" className="max-h-full max-w-full object-contain rounded-md" />
                  ) : (
                    <div className="text-center">
                      <ImageIcon className="mx-auto h-12 w-12 text-muted-foreground" />
                      <p className="mt-2 text-muted-foreground">{t('tools.part-recognizer.input.uploadInstruction')}</p>
                    </div>
                  )}
                </div>
                <Input ref={fileInputRef} id="image-upload" type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
              </div>
              <div>
                <Label htmlFor="description">{t('tools.part-recognizer.input.descriptionLabel')}</Label>
                <Textarea 
                  id="description" 
                  name="description"
                  placeholder={t('tools.part-recognizer.input.descriptionPlaceholder')} 
                  rows={4}
                  className="mt-2"
                />
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={recognizing || !uploadedImage} className="w-full">
                {recognizing ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    {t('tools.part-recognizer.input.recognizingButton')}
                  </>
                ) : (
                  <>
                    <Eye className="mr-2 h-4 w-4" />
                    {t('tools.part-recognizer.input.recognizeButton')}
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
          
          <Card>
            <CardHeader>
              <CardTitle>{t('tools.part-recognizer.results.title')}</CardTitle>
            </CardHeader>
            <CardContent>
              {recognizing ? (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <Loader2 className="h-8 w-8 animate-spin mr-2"/>
                  <p>{t('tools.part-recognizer.results.loading')}</p>
                </div>
              ) : error ? (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertTitle>{t('tools.part-recognizer.results.errorTitle')}</AlertTitle>
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              ) : result ? (
                <div className="space-y-4">
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">{t('tools.part-recognizer.results.partName')}</h3>
                    <p className="font-semibold text-primary text-lg">{result.partName}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">{t('tools.part-recognizer.results.materials')}</h3>
                    <p className="font-semibold text-lg">{result.materials}</p>
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-muted-foreground">{t('tools.part-recognizer.results.description')}</h3>
                    <p className="text-muted-foreground text-base">{result.partDescription}</p>
                  </div>
                  {result.manufacturerUrl && (
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground">{t('tools.part-recognizer.results.manufacturerUrl')}</h3>
                      <a href={result.manufacturerUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                        {t('tools.part-recognizer.results.visitManufacturer')} <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  )}
                  {result.productUrl && (
                    <div>
                      <h3 className="text-sm font-medium text-muted-foreground">{t('tools.part-recognizer.results.productUrl')}</h3>
                      <a href={result.productUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                        {t('tools.part-recognizer.results.viewProductPage')} <ExternalLink className="w-4 h-4" />
                      </a>
                    </div>
                  )}
                </div>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <p>{t('tools.part-recognizer.results.noResults')}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </form>
    </div>
  );
}
