
'use client';

import { useState } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { BrainCircuit, Lightbulb, Loader2, AlertTriangle, ChevronsRight, Crown } from 'lucide-react';
import { predictFailuresFromData, PredictFailuresFromDataOutput } from '@/ai/flows/predict-failures-from-data';
import { suggestFailureModes, SuggestFailureModesOutput } from '@/ai/flows/suggest-failure-modes';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import Link from 'next/link';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { useTranslation } from '@/hooks/use-translation';

export default function PredictiveMaintenancePage() {
  const [predictionLoading, setPredictionLoading] = useState(false);
  const [predictionResult, setPredictionResult] = useState<PredictFailuresFromDataOutput | null>(null);
  const [predictionError, setPredictionError] = useState<string | null>(null);
  
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [suggestionResult, setSuggestionResult] = useState<SuggestFailureModesOutput | null>(null);
  const [suggestionError, setSuggestionError] = useState<string | null>(null);

  const { user, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { t } = useTranslation('common');

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile, isLoading: isProfileLoading } = useDoc(userProfileRef);

  const handlePredictSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPredictionLoading(true);
    setPredictionError(null);
    setPredictionResult(null);

    const formData = new FormData(event.currentTarget);
    const equipmentData = formData.get('equipmentData') as string;

    try {
      const response = await predictFailuresFromData({ equipmentData });
      setPredictionResult(response);
    } catch (e: any) {
      setPredictionError(e.message || 'An unknown error occurred.');
    } finally {
      setPredictionLoading(false);
    }
  };

  const handleSuggestSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSuggestionLoading(true);
    setSuggestionError(null);
    setSuggestionResult(null);

    const formData = new FormData(event.currentTarget);
    const componentType = formData.get('componentType') as string;
    const runtimeHours = Number(formData.get('runtimeHours'));

    try {
      const response = await suggestFailureModes({ componentType, runtimeHours });
      setSuggestionResult(response);
    } catch (e: any) {
      setSuggestionError(e.message || 'An unknown error occurred.');
    } finally {
      setSuggestionLoading(false);
    }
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
          <PageHeaderTitle><BrainCircuit className="w-8 h-8 mr-2 inline-block" /> Predictive Failure Analysis</PageHeaderTitle>
          <PageHeaderDescription>Leverage AI to anticipate equipment failures and identify potential failure modes.</PageHeaderDescription>
        </PageHeader>
        <Alert variant="destructive">
          <Crown className="h-4 w-4" />
          <AlertTitle>Mate+ Feature</AlertTitle>
          <AlertDescription>
            This is a premium feature available only to Mate+ subscribers. Upgrade your account to use the AI-powered predictive analysis tools.
            <Button asChild className="mt-4">
              <Link href="/profile">Upgrade to Mate+</Link>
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
          <BrainCircuit className="w-8 h-8 mr-2 inline-block" />
          Predictive Failure Analysis
        </PageHeaderTitle>
        <PageHeaderDescription>Leverage AI to anticipate equipment failures and identify potential failure modes.</PageHeaderDescription>
      </PageHeader>
      
      <div className="grid lg:grid-cols-2 gap-8">
        <Card>
          <CardHeader>
            <CardTitle>Failure Prediction from Data</CardTitle>
            <CardDescription>Paste your equipment runtime data (e.g., in CSV format) to identify likely failure candidates.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handlePredictSubmit}>
              <Textarea
                name="equipmentData"
                placeholder="equipment_id,runtime_hours,temperature,vibration_level,last_serviced..."
                rows={10}
                required
              />
              <Button type="submit" disabled={predictionLoading} className="mt-4 w-full">
                {predictionLoading ? <Loader2 className="animate-spin" /> : 'Analyze Data'}
              </Button>
            </form>
            {predictionResult && (
              <div className="mt-6">
                <h3 className="font-semibold text-lg mb-2">Analysis Result</h3>
                <Card className="bg-muted/50">
                  <CardContent className="p-4 whitespace-pre-wrap font-code text-sm">
                    {predictionResult.likelyFailureCandidates}
                  </CardContent>
                </Card>
              </div>
            )}
            {predictionError && (
              <div className="mt-4 text-destructive flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                <span>{predictionError}</span>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Suggest Failure Modes</CardTitle>
            <CardDescription>Get a list of likely failure modes for a specific component type.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSuggestSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="componentType">Component Type</Label>
                <Input id="componentType" name="componentType" placeholder="e.g., motor, pump, bearing" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="runtimeHours">Average Runtime (Hours)</Label>
                <Input id="runtimeHours" name="runtimeHours" type="number" placeholder="e.g., 8000" />
              </div>
              <Button type="submit" disabled={suggestionLoading} className="w-full">
                {suggestionLoading ? <Loader2 className="animate-spin" /> : 'Suggest Modes'}
              </Button>
            </form>
            {suggestionResult && (
              <div className="mt-6">
                <h3 className="font-semibold text-lg mb-2">Suggested Modes</h3>
                <Card className="bg-muted/50">
                  <CardContent className="p-4">
                    <ul className="space-y-2">
                      {suggestionResult.failureModes.map((mode, index) => (
                        <li key={index} className="flex items-start gap-2">
                          <ChevronsRight className="w-4 h-4 mt-1 shrink-0 text-primary" />
                          <span>{mode}</span>
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              </div>
            )}
            {suggestionError && (
              <div className="mt-4 text-destructive flex items-center gap-2">
                <AlertTriangle className="h-4 w-4" />
                <span>{suggestionError}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
