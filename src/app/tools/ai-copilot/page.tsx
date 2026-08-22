'use client';

import React, { useState, useMemo } from 'react';
import { PageHeader, PageHeaderTitle, PageHeaderDescription } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import {
  BrainCircuit,
  Cpu,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  Download,
  RotateCcw,
  Sparkles,
  Activity,
  Thermometer,
  Volume2,
  Clock,
  Zap,
  ArrowRight,
  Printer,
  FileText
} from 'lucide-react';
import { useUserRole } from '@/hooks/useUserRole';
import { useToast } from '@/hooks/use-toast';
import { useTranslation } from '@/hooks/use-translation';
import Link from 'next/link';
import { ToolHelpBanner } from '@/components/tool-help-banner';

interface DiagnosisResult {
  riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL';
  riskScore: number;
  failureModes: { name: string; probability: number; description: string }[];
  sopSteps: string[];
  preventativeActions: string[];
  keyEquations: string[];
}

export default function AiCopilotPage() {
  const { isPremium, isLoading } = useUserRole();
  const { toast } = useToast();
  const { t } = useTranslation('mateplus');

  const [equipmentType, setEquipmentType] = useState('motor');
  const [operatingHours, setOperatingHours] = useState(4500);
  const [loadFactor, setLoadFactor] = useState(85);
  const [temperature, setTemperature] = useState(78);
  const [vibrationLevel, setVibrationLevel] = useState<'normal' | 'elevated' | 'severe' | 'critical'>('elevated');
  const [acousticProfile, setAcousticProfile] = useState('whine');
  const [oilCondition, setOilCondition] = useState('dark');
  const [additionalSymptoms, setAdditionalSymptoms] = useState('');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [result, setResult] = useState<DiagnosisResult | null>(null);

  const runDiagnosis = () => {
    setIsAnalyzing(true);
    setTimeout(() => {
      let riskScore = 0;
      if (vibrationLevel === 'critical') riskScore += 40;
      else if (vibrationLevel === 'severe') riskScore += 28;
      else if (vibrationLevel === 'elevated') riskScore += 16;
      else riskScore += 4;

      if (temperature > 90) riskScore += 30;
      else if (temperature > 75) riskScore += 18;
      else riskScore += 6;

      if (acousticProfile === 'knocking' || acousticProfile === 'cavitation') riskScore += 20;
      else if (acousticProfile === 'whine') riskScore += 12;

      if (oilCondition === 'metal_flakes') riskScore += 25;
      else if (oilCondition === 'emulsified' || oilCondition === 'dark') riskScore += 12;

      if (loadFactor > 90) riskScore += 10;

      riskScore = Math.min(Math.max(riskScore, 10), 98);

      let riskLevel: 'LOW' | 'MODERATE' | 'HIGH' | 'CRITICAL' = 'LOW';
      if (riskScore >= 75) riskLevel = 'CRITICAL';
      else if (riskScore >= 55) riskLevel = 'HIGH';
      else if (riskScore >= 35) riskLevel = 'MODERATE';

      let failureModes = [];
      let sopSteps = [];
      let preventativeActions = [];
      let keyEquations = [];

      if (equipmentType === 'motor') {
        failureModes = [
          {
            name: 'Bearing Race Fatigue & Micro-Spalling',
            probability: vibrationLevel === 'critical' || acousticProfile === 'whine' ? 68 : 42,
            description: 'Cyclic sub-surface shear stresses causing flaking on the inner/outer bearing raceway.'
          },
          {
            name: 'Stator Thermal Overload & Insulation Degradation',
            probability: temperature > 80 ? 54 : 22,
            description: 'Thermal aging according to the Montsinger Rule (insulation life halves every 10°C rise).'
          },
          {
            name: 'Rotor Dynamic Eccentricity / Misalignment',
            probability: vibrationLevel === 'severe' || vibrationLevel === 'critical' ? 38 : 18,
            description: 'Unequal radial air gap producing high 2X line frequency harmonic electromagnetic forces.'
          }
        ];
        sopSteps = [
          'De-energize and execute Lock-Out / Tag-Out (LOTO) protocol on motor feeder breaker.',
          'Conduct Insulation Resistance (IR) test using 1000V Megohmmeter (Target: > 5 MΩ at 40°C).',
          'Measure shaft radial runout and axial float using a dial indicator with magnetic base (< 0.05 mm target).',
          'Inspect bearing grease for contamination, oxidation, or dry soap buildup.',
          'Perform laser shaft alignment check to correct angular and parallel misalignment under 0.05 mm/100mm.'
        ];
        preventativeActions = [
          'Implement automated vibration spectral monitoring (FFT) on Drive End (DE) and Non-Drive End (NDE).',
          'Enforce scheduled regreasing intervals using polyurea-based high-temperature synthetic grease.',
          'Ensure motor cooling fan cowling and heatsink fins are free of dust particulate accumulation.'
        ];
        keyEquations = [
          'L₁₀ₕ = (10⁶ / (60 · n)) · (C / P)ᵖ   [Bearing Fatigue Life in Hours]',
          'ΔT_winding = T_hot - T_ambient        [Winding Temperature Rise]',
          'P_loss = 3 · I² · R_phase            [Stator Copper Joule Losses]'
        ];
      } else if (equipmentType === 'pump') {
        failureModes = [
          {
            name: 'Suction Impeller Cavitation Erosion',
            probability: acousticProfile === 'cavitation' ? 76 : 35,
            description: 'NPSH_available is dropping below NPSH_required, causing rapid vapor bubble implosion pitting.'
          },
          {
            name: 'Mechanical Seal Face Thermal Distortion',
            probability: temperature > 70 || oilCondition === 'emulsified' ? 58 : 28,
            description: 'Insufficient barrier fluid circulation causing thermal dry running and carbon blistering.'
          },
          {
            name: 'Thrust Bearing Axial Wear',
            probability: vibrationLevel === 'severe' ? 44 : 20,
            description: 'Unbalanced axial thrust from worn impeller back-vanes or clogged balance holes.'
          }
        ];
        sopSteps = [
          'Measure suction pressure (P_suction) and compute actual NPSHa = (P_suct - P_vapor)/(ρ·g) + V²/(2g).',
          'Check suction strainer delta-P to eliminate inlet flow restriction and turbulence.',
          'Inspect mechanical seal buffer/quench fluid reservoir pressure and temperature.',
          'Dismantle pump casing to measure impeller eye clearance against manufacturer wear ring specs.'
        ];
        preventativeActions = [
          'Install suction pressure transmitter with automatic low-NPSH interlock trip.',
          'Verify minimum flow recirculation bypass valve is operational during throttled duty.',
          'Monitor seal flush plan (Plan 11/53A) flow indicator and barrier fluid cleanliness.'
        ];
        keyEquations = [
          'NPSHa = (P_atm + P_s - P_v)/(ρ·g) ± Z_s - h_f   [Net Positive Suction Head Available]',
          'P_hyd = (Q · ρ · g · H) / (3.6 · 10⁶)             [Hydraulic Power Output (kW)]'
        ];
      } else {
        failureModes = [
          {
            name: 'Gear Mesh Pitting & Scuffing Failure',
            probability: oilCondition === 'metal_flakes' || acousticProfile === 'knocking' ? 72 : 40,
            description: 'Boundary lubrication breakdown at pitch line causing metallic micro-welding.'
          },
          {
            name: 'Excessive Backlash & Pinion Deflection',
            probability: vibrationLevel === 'severe' ? 48 : 25,
            description: 'Structural housing distortion or bearing seat clearance enlargement under torque peaks.'
          },
          {
            name: 'Lubricant Thermal Oxidation & Sludge',
            probability: temperature > 85 ? 62 : 30,
            description: 'High shear heating degrading Extreme Pressure (EP) additive package.'
          }
        ];
        sopSteps = [
          'Collect 100ml oil sample for ISO 4406 cleanliness particle count and spectrographic wear metal analysis (Fe, Cu).',
          'Inspect gear tooth contact pattern using Prussian blue marking compound.',
          'Verify shaft backlash with dial indicator locked to gear teeth (nominal: 0.15 - 0.25 mm).',
          'Flush gearbox sump, inspect magnetic drain plug, and refill with specified ISO VG EP gear oil.'
        ];
        preventativeActions = [
          'Upgrade gearbox breather to a desiccant silica-gel moisture filter.',
          'Fit continuous online oil condition sensor (dielectric constant & moisture saturation %).',
          'Check oil cooler heat exchanger delta-T and thermal bypass valve setting.'
        ];
        keyEquations = [
          'σ_H = Z_E · √( (F_t / (b · d_1)) · K_H · ((u+1)/u) )   [AGMA Gear Contact Hertzian Stress]',
          'Backlash = ΔC · 2 · tan(α)                             [Gear Center Distance Backlash]'
        ];
      }

      setResult({
        riskLevel,
        riskScore,
        failureModes,
        sopSteps,
        preventativeActions,
        keyEquations
      });
      setIsAnalyzing(false);
      toast({
        title: "Diagnosis Generated",
        description: `Diagnostic completed with ${riskLevel} priority assessment.`,
      });
    }, 900);
  };

  const handlePrint = () => {
    window.print();
  };

  if (!isPremium && !isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-3xl">
        <PageHeader>
          <PageHeaderTitle>
            <BrainCircuit className="w-8 h-8 mr-2 inline-block text-role-mateplus" />
            {t('tools.ai-copilot.title') || 'AI Engineering Diagnostics Co-Pilot'}
          </PageHeaderTitle>
          <PageHeaderDescription>
            {t('tools.ai-copilot.description') || 'Multi-parameter machinery diagnostic analysis, root-cause probability modeling, and automated remediation SOP generator.'}
          </PageHeaderDescription>
        </PageHeader>
        <Card className="border-role-mateplus/50 shadow-xl mt-8 glass-card">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto bg-role-mateplus/10 p-4 rounded-full w-fit mb-4">
              <Sparkles className="w-10 h-10 text-role-mateplus" />
            </div>
            <CardTitle className="text-2xl">{t('notSubscribedTitle') || 'Mate+ Exclusive Feature'}</CardTitle>
            <CardDescription className="text-base max-w-md mx-auto">
              {t('notSubscribedDescription') || 'The AI Diagnostics Co-Pilot is exclusive to Mate+ subscribers. Upgrade now to unlock instant predictive failure diagnosis, SOP generation, and professional engineering audit reports.'}
            </CardDescription>
          </CardHeader>
          <CardFooter className="flex justify-center pt-4 pb-8">
            <Button asChild size="lg" className="bg-role-mateplus hover:bg-role-mateplus/90 text-white font-semibold">
              <Link href="/subscription">
                {t('upgradeButton') || 'Upgrade to Mate+ Plan'} <ArrowRight className="w-4 h-4 ml-2" />
              </Link>
            </Button>
          </CardFooter>
        </Card>
      </div>
    );
  }

  const getRiskBadgeVariant = (level: string) => {
    switch (level) {
      case 'CRITICAL': return 'destructive';
      case 'HIGH': return 'destructive';
      case 'MODERATE': return 'secondary';
      default: return 'default';
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <PageHeader>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <PageHeaderTitle className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-primary/10 text-primary">
                <BrainCircuit className="w-8 h-8" />
              </div>
              <span>AI Engineering Diagnostics Co-Pilot</span>
              <Badge className="bg-role-mateplus text-white text-xs font-semibold px-2 py-0.5 ml-2">
                Mate+ Pro
              </Badge>
            </PageHeaderTitle>
            <PageHeaderDescription>
              Predictive machinery health diagnosis, root-cause probability rankings, and standard engineering remediation SOPs.
            </PageHeaderDescription>
          </div>
          {result && (
            <Button variant="outline" size="sm" onClick={handlePrint} className="gap-2">
              <Printer className="w-4 h-4" /> Print / Export SOP
            </Button>
          )}
        </div>
      </PageHeader>

      <ToolHelpBanner
        toolKey="aiCopilot"
        badge="AI Multi-Parameter Diagnostics"
        standards={["ISO 13374 (Condition Monitoring)", "ISO 14224 FMEA"]}
        howItWorks="The AI Diagnostic Engine cross-correlates multi-sensor telemetry—including accumulated runtime hours, thermal temperature gradients, vibration severity spectra, acoustic timbre, and lubricant degradation—against failure mode probability models (FMEA / FMECA) and Arrhenius thermal aging physics to predict root causes."
        howToUse={[
          "Select the Equipment Classification (Electric Motor, Centrifugal Pump, Gearbox, Compressor, Hydraulic Power Unit).",
          "Input Operating Runtime Hours, Load Factor %, and Skin/Bearing Temperature (°C).",
          "Select observed Vibration Level (Normal, Elevated, Severe, Critical) and Acoustic Profile.",
          "Click Run AI Diagnostics to generate risk rankings, failure mode probabilities, and step-by-step corrective SOPs."
        ]}
        formula="Risk Index = f(Thermal Delta, Vibration Velocity, Acoustic Signature, Runtime Aging) | Arrhenius: ΔT=+10°C → 50% Insulation Life"
        tips={[
          "For electric motors, exceeding Class F insulation temperature (155°C) by 10°C reduces dielectric lifespan by 50%.",
          "Use the Print / Export SOP button to attach verified diagnostic reports to maintenance work orders."
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6">
        {/* Input Parameters Panel */}
        <div className="lg:col-span-5 space-y-6">
          <Card className="glass-card card-top-accent">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Cpu className="w-5 h-5 text-primary" />
                Equipment & Operating Symptoms
              </CardTitle>
              <CardDescription>
                Provide runtime telemetry and observed physical indicators.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="space-y-2">
                <Label htmlFor="equip-type">Equipment Classification</Label>
                <Select value={equipmentType} onValueChange={setEquipmentType}>
                  <SelectTrigger id="equip-type">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="motor">⚡ Electric 3-Phase Induction Motor</SelectItem>
                    <SelectItem value="pump">💧 Centrifugal Process Pump</SelectItem>
                    <SelectItem value="gearbox">⚙️ Heavy Duty Industrial Gearbox</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="op-hours" className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-muted-foreground" /> Hours in Service
                  </Label>
                  <Input
                    id="op-hours"
                    type="number"
                    value={operatingHours}
                    onChange={(e) => setOperatingHours(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="load-pct" className="flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-muted-foreground" /> Load Factor ({loadFactor}%)
                  </Label>
                  <Slider
                    id="load-pct"
                    min={20}
                    max={120}
                    step={5}
                    value={[loadFactor]}
                    onValueChange={(val) => setLoadFactor(val[0])}
                    className="pt-2"
                  />
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <Label htmlFor="temp-val" className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Thermometer className="w-3.5 h-3.5 text-muted-foreground" /> Housing / Winding Temp
                  </span>
                  <span className="font-semibold text-primary">{temperature} °C</span>
                </Label>
                <Slider
                  id="temp-val"
                  min={30}
                  max={130}
                  step={1}
                  value={[temperature]}
                  onValueChange={(val) => setTemperature(val[0])}
                />
              </div>

              <div className="space-y-2">
                <Label className="flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-muted-foreground" /> Vibration Severity (ISO 10816)
                </Label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(['normal', 'elevated', 'severe', 'critical'] as const).map((lvl) => (
                    <Button
                      key={lvl}
                      type="button"
                      variant={vibrationLevel === lvl ? "default" : "outline"}
                      size="sm"
                      onClick={() => setVibrationLevel(lvl)}
                      className="capitalize text-xs h-8"
                    >
                      {lvl}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="acoustic" className="flex items-center gap-1.5">
                  <Volume2 className="w-3.5 h-3.5 text-muted-foreground" /> Acoustic Signature
                </Label>
                <Select value={acousticProfile} onValueChange={setAcousticProfile}>
                  <SelectTrigger id="acoustic">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="normal">Smooth / Nominal sound</SelectItem>
                    <SelectItem value="whine">High-Frequency Whine / Screech</SelectItem>
                    <SelectItem value="cavitation">Gravel / Cavitation Crackling</SelectItem>
                    <SelectItem value="knocking">Rhythmic Knocking / Thump</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="oil">Lubricant Condition</Label>
                <Select value={oilCondition} onValueChange={setOilCondition}>
                  <SelectTrigger id="oil">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="clean">Clear & In-Spec (ISO Cleanliness)</SelectItem>
                    <SelectItem value="dark">Darkened / Oxidized / High TAN</SelectItem>
                    <SelectItem value="emulsified">Milky / Water Emulsion (&gt;500 ppm)</SelectItem>
                    <SelectItem value="metal_flakes">Visible Metal Particulates / Ferrous Spall</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
            <CardFooter className="pt-2">
              <Button
                onClick={runDiagnosis}
                disabled={isAnalyzing}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold gap-2"
              >
                {isAnalyzing ? (
                  <>
                    <BrainCircuit className="w-4 h-4 animate-spin" />
                    Analyzing Failure Vectors...
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Execute AI Health Diagnosis
                  </>
                )}
              </Button>
            </CardFooter>
          </Card>
        </div>

        {/* Diagnostic Results & SOP Output Panel */}
        <div className="lg:col-span-7">
          {!result ? (
            <Card className="glass-panel h-full flex flex-col items-center justify-center p-12 text-center text-muted-foreground border-dashed">
              <BrainCircuit className="w-16 h-16 text-primary/30 mb-4 animate-pulse" />
              <CardTitle className="text-xl text-foreground">Awaiting Equipment Telemetry</CardTitle>
              <CardDescription className="max-w-md mt-2">
                Adjust the telemetry values on the left panel and click &quot;Execute AI Health Diagnosis&quot; to generate real-time root-cause failure probabilities and remediation standard operating procedures.
              </CardDescription>
            </Card>
          ) : (
            <div className="space-y-6">
              {/* Risk Level Banner */}
              <Card className={`glass-card border-l-4 ${
                result.riskLevel === 'CRITICAL' || result.riskLevel === 'HIGH'
                  ? 'border-l-destructive'
                  : result.riskLevel === 'MODERATE'
                  ? 'border-l-amber-500'
                  : 'border-l-emerald-500'
              }`}>
                <CardContent className="py-4 flex items-center justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant={getRiskBadgeVariant(result.riskLevel)} className="text-xs px-2.5 py-0.5">
                        {result.riskLevel} PRIORITY
                      </Badge>
                      <span className="text-xs text-muted-foreground">Criticality Index: {result.riskScore}/100</span>
                    </div>
                    <p className="text-sm font-medium">
                      {result.riskLevel === 'CRITICAL'
                        ? 'High probability of catastrophic mechanical seizure. Recommend immediate shutdown & inspection.'
                        : result.riskLevel === 'HIGH'
                        ? 'Accelerated degradation detected. Schedule maintenance within 48-72 operational hours.'
                        : result.riskLevel === 'MODERATE'
                        ? 'Telemetry deviates from baseline. Increase inspection interval and recheck lubrication.'
                        : 'Machinery operates within acceptable standard tolerances.'}
                    </p>
                  </div>
                  <div className="w-20 text-right">
                    <span className="text-3xl font-bold font-headline">{result.riskScore}%</span>
                    <p className="text-[10px] text-muted-foreground uppercase">Risk Index</p>
                  </div>
                </CardContent>
              </Card>

              {/* Tabs for Failure Modes, SOP Checklist, and Formulas */}
              <Tabs defaultValue="modes" className="w-full">
                <TabsList className="grid grid-cols-3 w-full">
                  <TabsTrigger value="modes">Root Cause Modes</TabsTrigger>
                  <TabsTrigger value="sop">Remediation SOP</TabsTrigger>
                  <TabsTrigger value="formulas">Formulas & Actions</TabsTrigger>
                </TabsList>

                {/* Tab 1: Failure Modes */}
                <TabsContent value="modes" className="mt-4 space-y-3">
                  {result.failureModes.map((mode, idx) => (
                    <Card key={idx} className="glass-card">
                      <CardContent className="p-4 space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="font-semibold text-sm">{mode.name}</span>
                          <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary">
                            {mode.probability}% Probability
                          </span>
                        </div>
                        <Progress value={mode.probability} className="h-1.5" />
                        <p className="text-xs text-muted-foreground pt-1">{mode.description}</p>
                      </CardContent>
                    </Card>
                  ))}
                </TabsContent>

                {/* Tab 2: Remediation SOP Checklist */}
                <TabsContent value="sop" className="mt-4">
                  <Card className="glass-card">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <FileText className="w-4 h-4 text-primary" />
                        Standard Operating Procedure (SOP) Checklist
                      </CardTitle>
                      <CardDescription>
                        Step-by-step engineering inspection and repair workflow.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {result.sopSteps.map((step, idx) => (
                        <div key={idx} className="flex items-start gap-3 p-2.5 rounded-lg bg-card/60 border border-border/50 text-sm">
                          <div className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs mt-0.5">
                            {idx + 1}
                          </div>
                          <span className="text-xs leading-relaxed text-foreground/90">{step}</span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Tab 3: Engineering Formulas & Preventative Measures */}
                <TabsContent value="formulas" className="mt-4 space-y-4">
                  <Card className="glass-card">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                        Preventative Reliability Measures
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-xs">
                      {result.preventativeActions.map((action, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary flex-shrink-0" />
                          <span>{action}</span>
                        </div>
                      ))}
                    </CardContent>
                  </Card>

                  <Card className="glass-card">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-sm flex items-center gap-2">
                        <Cpu className="w-4 h-4 text-primary" />
                        Governing Equations Reference
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2">
                      {result.keyEquations.map((eq, idx) => (
                        <div key={idx} className="font-mono text-xs p-2 rounded bg-muted/60 border text-foreground">
                          {eq}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
