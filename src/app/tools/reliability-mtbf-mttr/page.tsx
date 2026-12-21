'use client';

import React, { useState, useMemo, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { PageHeader, PageHeaderTitle, PageHeaderDescription } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  Gauge,
  Activity,
  Clock,
  CheckCircle2,
  ShieldCheck,
  Download,
  Copy,
  RotateCcw,
  Plus,
  Trash2,
  TrendingUp,
  DollarSign,
  Layers,
  Sparkles,
  Info,
  Check,
  ArrowRight,
  TrendingDown,
  Timer,
  Wrench,
  BarChart3,
  Crown,
  Loader2
} from 'lucide-react';
import { useToolAvailability } from '@/components/tool-availability';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { ToolHelpBanner } from '@/components/tool-help-banner';

interface PresetItem {
  name: string;
  category: string;
  operatingHours: number;
  downtimeHours: number;
  failures: number;
  hourlyCost: number;
  repairCostPerIncident: number;
  targetMissionHours: number;
  description: string;
}

const PRESETS: Record<string, PresetItem> = {
  pump: {
    name: 'Centrifugal Slurry Pump (Continuous Process)',
    category: 'Mining & Petrochem',
    operatingHours: 8760,
    downtimeHours: 72,
    failures: 6,
    hourlyCost: 1500,
    repairCostPerIncident: 2800,
    targetMissionHours: 1440,
    description: 'High-wear slurry handling with mechanical seal and impeller erosion risk.',
  },
  cnc: {
    name: 'CNC 5-Axis Milling Spindle Unit',
    category: 'Precision Machining',
    operatingHours: 4000,
    downtimeHours: 48,
    failures: 3,
    hourlyCost: 850,
    repairCostPerIncident: 4200,
    targetMissionHours: 500,
    description: 'High-speed ceramic bearing spindle with thermal runout monitoring.',
  },
  packaging: {
    name: 'High-Speed Automated Packaging Line',
    category: 'FMCG & Food',
    operatingHours: 6000,
    downtimeHours: 180,
    failures: 24,
    hourlyCost: 2800,
    repairCostPerIncident: 650,
    targetMissionHours: 168,
    description: 'Frequent short micro-stops and pneumatic actuator cycling.',
  },
  chiller: {
    name: 'Industrial Screw Compressor & Chiller',
    category: 'HVAC & Refrigeration',
    operatingHours: 8000,
    downtimeHours: 36,
    failures: 2,
    hourlyCost: 1200,
    repairCostPerIncident: 3500,
    targetMissionHours: 2160,
    description: 'Critical utility with oil separator and motor winding insulation monitoring.',
  },
  robot: {
    name: '6-Axis Automotive Robotic Welding Cell',
    category: 'Automotive',
    operatingHours: 5500,
    downtimeHours: 22,
    failures: 4,
    hourlyCost: 4500,
    repairCostPerIncident: 1900,
    targetMissionHours: 720,
    description: 'High takt-time cell with servo drive and cable dress-pack wear.',
  },
  vfd: {
    name: 'Inverter-Duty VFD & 75kW Induction Motor',
    category: 'Electrical Drives',
    operatingHours: 8760,
    downtimeHours: 16,
    failures: 1,
    hourlyCost: 950,
    repairCostPerIncident: 1400,
    targetMissionHours: 4380,
    description: 'Continuous ventilation drive with DC bus capacitor aging curves.',
  },
};

interface FailureIncident {
  id: string;
  date: string;
  subsystem: string;
  failureMode: string;
  downtimeHours: number;
  directCost: number;
  notes: string;
}

const INITIAL_INCIDENTS: FailureIncident[] = [
  { id: 'INC-01', date: '2026-01-14', subsystem: 'Mechanical Seal', failureMode: 'Face leakage & dry running', downtimeHours: 8.5, directCost: 1800, notes: 'Flush line clogged' },
  { id: 'INC-02', date: '2026-03-02', subsystem: 'Drive Bearing', failureMode: 'Inner ring spalling (ISO 281)', downtimeHours: 14.0, directCost: 3200, notes: 'Replaced with 6314-C3' },
  { id: 'INC-03', date: '2026-04-19', subsystem: 'Flexible Coupling', failureMode: 'Elastomer spider shearing', downtimeHours: 4.5, directCost: 650, notes: 'Shaft realignment completed' },
  { id: 'INC-04', date: '2026-06-11', subsystem: 'VFD Inverter', failureMode: 'DC Bus overvoltage trip', downtimeHours: 6.0, directCost: 1200, notes: 'Dynamic brake resistor loose' },
  { id: 'INC-05', date: '2026-07-28', subsystem: 'Discharge Valve', failureMode: 'Actuator diaphragm tear', downtimeHours: 5.0, directCost: 950, notes: 'Rebuilt actuator kit' },
];

function ReliabilityCalculatorContent() {
  const ui = useUiText();
  const searchParams = useSearchParams();
  const { planFor } = useToolAvailability();
  const { t } = useTranslation('tools');

  // URL search parameter synchronization
  const paramTab = searchParams.get('tab');
  const paramFocus = searchParams.get('focus');

  // Input states
  const [activeTab, setActiveTab] = useState<'aggregate' | 'incidents' | 'mission' | 'availability'>('aggregate');
  const [operatingHours, setOperatingHours] = useState<number>(8760);
  const [downtimeHours, setDowntimeHours] = useState<number>(72);
  const [failureCount, setFailureCount] = useState<number>(6);
  const [timeUnit, setTimeUnit] = useState<'hours' | 'days' | 'shifts'>('hours');
  const [hourlyDowntimeCost, setHourlyDowntimeCost] = useState<number>(1500);
  const [repairCostPerIncident, setRepairCostPerIncident] = useState<number>(2800);
  const [targetMissionHours, setTargetMissionHours] = useState<number>(1000);
  const [selectedPreset, setSelectedPreset] = useState<string>('pump');

  // Incident log states
  const [incidents, setIncidents] = useState<FailureIncident[]>(INITIAL_INCIDENTS);
  const [newIncidentSubsystem, setNewIncidentSubsystem] = useState('');
  const [newIncidentMode, setNewIncidentMode] = useState('');
  const [newIncidentDowntime, setNewIncidentDowntime] = useState<number>(4);
  const [newIncidentCost, setNewIncidentCost] = useState<number>(1000);

  // Copy feedback state
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (paramTab && ['aggregate', 'incidents', 'mission', 'availability'].includes(paramTab)) {
      setActiveTab(paramTab as any);
    }
  }, [paramTab]);

  // Load Preset
  const handleLoadPreset = (key: string) => {
    const p = PRESETS[key];
    if (!p) return;
    setSelectedPreset(key);
    setOperatingHours(p.operatingHours);
    setDowntimeHours(p.downtimeHours);
    setFailureCount(p.failures);
    setHourlyDowntimeCost(p.hourlyCost);
    setRepairCostPerIncident(p.repairCostPerIncident);
    setTargetMissionHours(p.targetMissionHours);
  };

  // Convert operating time to hours base for core calculations
  const totalPeriodHours = useMemo(() => {
    if (timeUnit === 'days') return operatingHours * 24;
    if (timeUnit === 'shifts') return operatingHours * 8;
    return operatingHours;
  }, [operatingHours, timeUnit]);

  // Core RAMS Mathematical Formulations (ISO 14224 / IEEE 493)
  const ramsResults = useMemo(() => {
    const N = Math.max(failureCount, 0);
    const T_total = Math.max(totalPeriodHours, 0.1);
    const T_down = Math.min(Math.max(downtimeHours, 0), T_total);
    const T_op = Math.max(T_total - T_down, 0.001); // Actual running uptime

    // 1. MTBF = Total Operational Running Hours / Number of Breakdowns
    const mtbf = N > 0 ? T_op / N : T_op;

    // 2. MTTR = Total Repair Downtime Hours / Number of Repairs
    const mttr = N > 0 ? T_down / N : 0;

    // 3. MTTF = Mean Time To Failure (MTBF - MTTR or initial run duration)
    const mttf = Math.max(mtbf - mttr, 0.001);

    // 4. Malfunction / Failure Rate (λ) = 1 / MTBF (or N / T_op)
    const lambda = mtbf > 0 ? 1 / mtbf : 0; // failures per hour
    const lambdaPer1000h = lambda * 1000;
    const fitRate = lambda * 1e9; // Failures in Time (10^9 hours)
    const afrPct = (1 - Math.exp(-lambda * 8760)) * 100; // Annualized Failure Rate %

    // 5. Inherent & Operational Availability (Ao)
    const availabilityPct = mtbf + mttr > 0 ? (mtbf / (mtbf + mttr)) * 100 : 100;
    const unavailabilityPct = 100 - availabilityPct;

    // 6. Annualized Downtime & Lost Production Cost Impact
    const annualizedDowntimeHours = (T_down / T_total) * 8760;
    const annualLostProductionCost = annualizedDowntimeHours * hourlyDowntimeCost;
    const annualDirectRepairCost = (N * (8760 / T_total)) * repairCostPerIncident;
    const totalAnnualReliabilityLiability = annualLostProductionCost + annualDirectRepairCost;

    // 7. Mission Reliability R(t) = exp(-λ * t)
    const missionR = Math.exp(-lambda * targetMissionHours);
    const missionUnreliabilityF = 1 - missionR;

    // 8. B10 & B50 Life Thresholds
    const b10LifeHours = -Math.log(0.9) * mtbf;
    const b50LifeHours = Math.LN2 * mtbf;

    // 9. Six Sigma Availability Nines Category
    let ninesLabel = '1 Nine (90%)';
    if (availabilityPct >= 99.999) {
      ninesLabel = '5 Nines (99.999% - Carrier Grade)';
    } else if (availabilityPct >= 99.99) {
      ninesLabel = '4 Nines (99.99% - Mission Critical)';
    } else if (availabilityPct >= 99.9) {
      ninesLabel = '3 Nines (99.9% - High Reliability)';
    } else if (availabilityPct >= 99.5) {
      ninesLabel = 'World-Class TPM (>99.5%)';
    } else if (availabilityPct >= 99.0) {
      ninesLabel = '2 Nines (99.0% - Industrial Standard)';
    } else if (availabilityPct >= 95.0) {
      ninesLabel = 'Acceptable (95.0% - 98.9%)';
    } else {
      ninesLabel = 'Critical Risk (<95.0% - High Maintenance Burden)';
    }

    return {
      T_total,
      T_op,
      T_down,
      N,
      mtbf,
      mttr,
      mttf,
      lambda,
      lambdaPer1000h,
      fitRate,
      afrPct,
      availabilityPct,
      unavailabilityPct,
      annualizedDowntimeHours,
      annualLostProductionCost,
      annualDirectRepairCost,
      totalAnnualReliabilityLiability,
      missionR,
      missionUnreliabilityF,
      b10LifeHours,
      b50LifeHours,
      ninesLabel,
    };
  }, [totalPeriodHours, downtimeHours, failureCount, hourlyDowntimeCost, repairCostPerIncident, targetMissionHours]);

  // Incident log empirical statistics
  const incidentStats = useMemo(() => {
    if (incidents.length === 0) {
      return { count: 0, totalDowntime: 0, meanMTTR: 0, totalCost: 0, stdDev: 0, minDT: 0, maxDT: 0 };
    }
    const totalDowntime = incidents.reduce((sum, item) => sum + item.downtimeHours, 0);
    const totalCost = incidents.reduce((sum, item) => sum + item.directCost, 0);
    const count = incidents.length;
    const meanMTTR = totalDowntime / count;
    const minDT = Math.min(...incidents.map((i) => i.downtimeHours));
    const maxDT = Math.max(...incidents.map((i) => i.downtimeHours));

    const variance = incidents.reduce((sum, item) => sum + Math.pow(item.downtimeHours - meanMTTR, 2), 0) / count;
    const stdDev = Math.sqrt(variance);

    return { count, totalDowntime, meanMTTR, totalCost, stdDev, minDT, maxDT };
  }, [incidents]);

  const handleAddIncident = () => {
    if (!newIncidentSubsystem.trim()) return;
    const newInc: FailureIncident = {
      id: `INC-0${incidents.length + 1}`,
      date: new Date().toISOString().split('T')[0],
      subsystem: newIncidentSubsystem,
      failureMode: newIncidentMode || 'Functional breakdown',
      downtimeHours: newIncidentDowntime || 1,
      directCost: newIncidentCost || 500,
      notes: 'Logged via RAMS suite',
    };
    setIncidents([...incidents, newInc]);
    setNewIncidentSubsystem('');
    setNewIncidentMode('');
  };

  const handleRemoveIncident = (id: string) => {
    setIncidents(incidents.filter((i) => i.id !== id));
  };

  const handleSyncIncidentsToAggregate = () => {
    if (incidents.length === 0) return;
    setFailureCount(incidentStats.count);
    setDowntimeHours(incidentStats.totalDowntime);
    setRepairCostPerIncident(incidentStats.totalCost / incidentStats.count);
    setActiveTab('aggregate');
  };

  const handleCopyReport = () => {
    const reportText = `
=== INDUSTRIAL RAMS & RELIABILITY SCORECARD (ISO 14224) ===
Equipment / Asset: ${PRESETS[selectedPreset]?.name || 'Industrial System'}
Timestamp: ${new Date().toISOString()}

[CORE RELIABILITY & MAINTAINABILITY METRICS]
- Total Operating Running Time: ${ramsResults.T_op.toLocaleString()} hours
- Total Repair Downtime: ${ramsResults.T_down.toLocaleString()} hours
- Failure Incident Count: ${ramsResults.N}
- MTBF (Mean Time Between Failures): ${ramsResults.mtbf.toFixed(2)} hours
- MTTR (Mean Time To Repair): ${ramsResults.mttr.toFixed(2)} hours
- MTTF (Mean Time To Failure): ${ramsResults.mttf.toFixed(2)} hours
- Malfunction / Failure Rate (λ): ${ramsResults.lambda.toExponential(4)} failures/hr (${ramsResults.lambdaPer1000h.toFixed(3)} per 1k hrs)
- Failures In Time (FIT): ${ramsResults.fitRate.toFixed(1)}
- Annualized Failure Rate (AFR): ${ramsResults.afrPct.toFixed(2)}%

[AVAILABILITY & BENCHMARKING]
- Operational Availability (Ao): ${ramsResults.availabilityPct.toFixed(3)}%
- System Unavailability (Q): ${ramsResults.unavailabilityPct.toFixed(3)}%
- Six Sigma Classification: ${ramsResults.ninesLabel}
- Expected Annual Downtime: ${ramsResults.annualizedDowntimeHours.toFixed(1)} hours/yr

[MISSION SURVIVAL PROBABILITY R(t)]
- Target Mission Duration: ${targetMissionHours} continuous hours
- Probability of Survival R(t): ${(ramsResults.missionR * 100).toFixed(2)}%
- Probability of Failure F(t): ${(ramsResults.missionUnreliabilityF * 100).toFixed(2)}%
- B10 Operating Life: ${ramsResults.b10LifeHours.toFixed(1)} hours
- B50 / Median Life: ${ramsResults.b50LifeHours.toFixed(1)} hours

[FINANCIAL DOWNTIME IMPACT]
- Annual Lost Production Liability: $${ramsResults.annualLostProductionCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
- Annual Direct Repair Cost: $${ramsResults.annualDirectRepairCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
- Total Annual Reliability Liability: $${ramsResults.totalAnnualReliabilityLiability.toLocaleString(undefined, { maximumFractionDigits: 0 })}
============================================================
`.trim();

    navigator.clipboard.writeText(reportText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleExportCSV = () => {
    const rows = [
      ['Metric', 'Value', 'Unit', 'Standard / Formula'],
      ['Total Period', ramsResults.T_total, 'Hours', 'T_total'],
      ['Operational Running Time', ramsResults.T_op, 'Hours', 'T_op = T_total - T_down'],
      ['Total Downtime', ramsResults.T_down, 'Hours', 'T_down'],
      ['Failure Count', ramsResults.N, 'Incidents', 'N'],
      ['MTBF', ramsResults.mtbf.toFixed(2), 'Hours', 'T_op / N (ISO 14224)'],
      ['MTTR', ramsResults.mttr.toFixed(2), 'Hours', 'T_down / N (ISO 14224)'],
      ['MTTF', ramsResults.mttf.toFixed(2), 'Hours', 'MTBF - MTTR'],
      ['Failure Rate (lambda)', ramsResults.lambda.toExponential(6), '1/Hour', '1 / MTBF'],
      ['FIT Rate', ramsResults.fitRate.toFixed(2), 'FIT (10^9 hrs)', 'lambda * 1e9'],
      ['Annualized Failure Rate', ramsResults.afrPct.toFixed(2), '%', '1 - exp(-lambda * 8760)'],
      ['Operational Availability (Ao)', ramsResults.availabilityPct.toFixed(4), '%', 'MTBF / (MTBF + MTTR)'],
      ['Unavailability (Q)', ramsResults.unavailabilityPct.toFixed(4), '%', '100 - Ao'],
      ['Mission Duration (t)', targetMissionHours, 'Hours', 'User Target'],
      ['Mission Reliability R(t)', (ramsResults.missionR * 100).toFixed(3), '%', 'exp(-lambda * t)'],
      ['Failure Probability F(t)', (ramsResults.missionUnreliabilityF * 100).toFixed(3), '%', '1 - R(t)'],
      ['Annual Production Loss', ramsResults.annualLostProductionCost.toFixed(2), 'USD', 'Downtime * HourlyRate'],
      ['Annual Repair Cost', ramsResults.annualDirectRepairCost.toFixed(2), 'USD', 'Failures * RepairCost'],
      ['Total Reliability Liability', ramsResults.totalAnnualReliabilityLiability.toFixed(2), 'USD', 'Loss + Repair'],
    ];

    const csvContent = 'data:text/csv;charset=utf-8,' + rows.map((e) => e.join(',')).join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `RAMS_Reliability_Scorecard_${selectedPreset}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const curveSvgPoints = useMemo(() => {
    const maxT = Math.max(ramsResults.mtbf * 2.5, targetMissionHours * 1.5, 100);
    const steps = 60;
    const points: { x: number; y: number; tVal: number; rVal: number }[] = [];

    for (let i = 0; i <= steps; i++) {
      const tVal = (i / steps) * maxT;
      const rVal = Math.exp(-ramsResults.lambda * tVal);
      const x = (tVal / maxT) * 400;
      const y = 160 - rVal * 150 - 5;
      points.push({ x, y, tVal, rVal });
    }

    const pathData = points.map((p, idx) => (idx === 0 ? `M ${p.x} ${p.y}` : `L ${p.x} ${p.y}`)).join(' ');
    const fillArea = `${pathData} L 400 160 L 0 160 Z`;

    const targetX = Math.min((targetMissionHours / maxT) * 400, 400);
    const targetY = 160 - ramsResults.missionR * 150 - 5;

    const b10X = Math.min((ramsResults.b10LifeHours / maxT) * 400, 400);
    const b10Y = 160 - 0.9 * 150 - 5;

    return { pathData, fillArea, maxT, targetX, targetY, b10X, b10Y };
  }, [ramsResults, targetMissionHours]);

  return (
    <div className="w-full max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8">
      {/* Header Banner */}
      <div className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-role-mateplus/30 bg-gradient-to-br from-role-mateplus/15 via-card/80 to-card p-4 sm:p-8 glass-panel shadow-sm">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-role-mateplus/10 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge className="bg-role-mateplus text-white font-semibold text-xs px-2.5 py-0.5 shadow-sm gap-1.5">
              {planFor('/tools/reliability-mtbf-mttr') === 'mate+' && <><Crown className="w-3.5 h-3.5 fill-current" /> Mate+ </>}{ui("RAMS Solver")}
            </Badge>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 text-xs px-2.5 py-0.5 font-medium">
              {ui("ISO 14224 & IEEE 493 RAMS Standard")}
            </Badge>
          </div>

          <PageHeaderTitle className="text-xl sm:text-3xl md:text-4xl font-bold font-headline tracking-tight text-foreground">
            {ui("Industrial Reliability & RAMS Suite: MTBF, MTTR & Malfunction Rate")}
          </PageHeaderTitle>

          <PageHeaderDescription className="text-xs sm:text-sm text-muted-foreground max-w-3xl leading-relaxed">
            {ui("Perform precision Mean Time Between Failures (MTBF), Mean Time To Repair (MTTR), Mean Time To Failure (MTTF), failure rate (λ), operational availability (Ao), and exponential mission reliability survival curves.")}
          </PageHeaderDescription>
        </div>
      </div>

      <ToolHelpBanner
        toolKey="reliabilityMtbfMttr"
        badge="ISO 14224 &amp; IEEE 493 RAMS"
        standards={["ISO 14224 (Equipment Reliability)", "IEEE 493 (Gold Book)", "MIL-HDBK-217"]}
        howItWorks="RAMS frameworks mathematically evaluate machinery health: MTBF measures average operational uptime between breakdowns (T_op / N), MTTR measures mean corrective downtime to restore operation (T_down / N), and Failure Intensity λ (1 / MTBF) models the exponential mission survival probability R(t) = exp(-λt)."
        howToUse={[
          "Select an Industrial Benchmark Preset (Slurry Pump, CNC Spindle, Packaging Line, Chiller, Robot, VFD) or input custom data.",
          "Aggregate Sizing: enter operating timeframe, accumulated downtime, and verified breakdown incident counts.",
          "Incident Log: log failure events with subsystem tags and maintenance costs to analyze empirical standard deviation (σ).",
          "Mission Decay: adjust continuous run goal (t) to plot survival curve R(t) and inspect B10/B50 life thresholds.",
          "Availability & Loss: benchmark against Six Sigma 'Nines of Availability' and simulate financial ROI from MTTR reduction."
        ]}
        formula="MTBF = (T_total - T_down) / N  |  MTTR = T_down / N  |  λ = 1 / MTBF  |  Ao = MTBF / (MTBF + MTTR)  |  R(t) = e^(-λt)"
        tips={[
          "Inherent Availability (Ao) reflects equipment design capability, whereas Operational Availability factors in real-world maintenance logistics.",
          "A 30% reduction in MTTR via rapid response SOPs and parts kitting often delivers faster ROI than increasing MTBF alone."
        ]}
      />

        {/* Preset Selector Bar */}
        <Card className="glass-card border shadow-sm">
          <CardContent className="p-3 sm:p-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-role-mateplus flex-shrink-0" />
                <span className="text-xs sm:text-sm font-semibold">{ui("Industrial Benchmark Presets:")}</span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {Object.entries(PRESETS).map(([key, preset]) => (
                  <Button
                    key={key}
                    variant={selectedPreset === key ? "default" : "outline"}
                    size="sm"
                    onClick={() => handleLoadPreset(key)}
                    className="text-xs h-7 sm:h-8 rounded-full font-medium"
                  >
                    {preset.name.split(' ')[0]} {preset.name.split(' ')[1]}
                  </Button>
                ))}
              </div>
            </div>
            {PRESETS[selectedPreset] && (
              <p className="text-[11px] sm:text-xs text-muted-foreground mt-2 pt-2 border-t flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-primary flex-shrink-0" />
                <span>
                  <strong>{PRESETS[selectedPreset].name}</strong> ({PRESETS[selectedPreset].category}): {PRESETS[selectedPreset].description}
                </span>
              </p>
            )}
          </CardContent>
        </Card>

        {/* Primary KPI Overview Scorecard */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-4">
          {/* MTBF */}
          <Card className={`glass-card border p-3 sm:p-4 flex flex-col justify-between transition-all ${
            paramFocus === 'mtbf' ? 'border-primary ring-2 ring-primary/40 bg-primary/10' : 'border-primary/20 bg-primary/5'
          }`}>
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">MTBF</span>
              <Timer className="w-4 h-4 text-primary" />
            </div>
            <div className="my-1.5">
              <div className="text-lg sm:text-2xl font-bold tracking-tight text-foreground font-mono">
                {ramsResults.mtbf.toLocaleString(undefined, { maximumFractionDigits: 1 })}
              </div>
              <span className="text-[10px] text-muted-foreground">{ui("Operating Hours / Failure")}</span>
            </div>
            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium">
              {ui("Uptime Frequency")}
            </div>
          </Card>

          {/* MTTR */}
          <Card className={`glass-card border p-3 sm:p-4 flex flex-col justify-between transition-all ${
            paramFocus === 'mttr' ? 'border-amber-500 ring-2 ring-amber-500/40 bg-amber-500/10' : 'border-amber-500/20 bg-amber-500/5'
          }`}>
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">MTTR</span>
              <Wrench className="w-4 h-4 text-amber-500" />
            </div>
            <div className="my-1.5">
              <div className="text-lg sm:text-2xl font-bold tracking-tight text-foreground font-mono">
                {ramsResults.mttr.toLocaleString(undefined, { maximumFractionDigits: 1 })}
              </div>
              <span className="text-[10px] text-muted-foreground">{ui("Hours Repair / Event")}</span>
            </div>
            <div className="text-[10px] text-amber-600 dark:text-amber-400 font-medium">
              {ui("Maintainability Index")}
            </div>
          </Card>

          {/* MTTF */}
          <Card className="glass-card border border-sky-500/20 bg-sky-500/5 p-3 sm:p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">MTTF</span>
              <Clock className="w-4 h-4 text-sky-500" />
            </div>
            <div className="my-1.5">
              <div className="text-lg sm:text-2xl font-bold tracking-tight text-foreground font-mono">
                {ramsResults.mttf.toLocaleString(undefined, { maximumFractionDigits: 1 })}
              </div>
              <span className="text-[10px] text-muted-foreground">{ui("Mean Operating Lifespan")}</span>
            </div>
            <div className="text-[10px] text-sky-600 dark:text-sky-400 font-medium">
              MTBF - MTTR
            </div>
          </Card>

          {/* Malfunction Rate (λ) */}
          <Card className={`glass-card border p-3 sm:p-4 flex flex-col justify-between transition-all ${
            paramFocus === 'lambda' ? 'border-rose-500 ring-2 ring-rose-500/40 bg-rose-500/10' : 'border-rose-500/20 bg-rose-500/5'
          }`}>
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">{ui("Rate (λ)")}</span>
              <Activity className="w-4 h-4 text-rose-500" />
            </div>
            <div className="my-1.5">
              <div className="text-lg sm:text-2xl font-bold tracking-tight text-foreground font-mono">
                {ramsResults.lambdaPer1000h.toFixed(2)}
              </div>
              <span className="text-[10px] text-muted-foreground">{ui("Failures / 1,000 hrs")}</span>
            </div>
            <div className="text-[10px] text-rose-600 dark:text-rose-400 font-medium">
              AFR: {ramsResults.afrPct.toFixed(1)}{ui("% / yr")}
            </div>
          </Card>

          {/* Availability (Ao) */}
          <Card className="glass-card border border-emerald-500/20 bg-emerald-500/5 p-3 sm:p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">{ui("Availability (Ao)")}</span>
              <Gauge className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="my-1.5">
              <div className="text-lg sm:text-2xl font-bold tracking-tight text-foreground font-mono">
                {ramsResults.availabilityPct.toFixed(2)}%
              </div>
              <span className="text-[10px] text-muted-foreground">{ui("Operating Uptime")}</span>
            </div>
            <div className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium truncate">
              {ramsResults.ninesLabel.split(' ')[0]} {ramsResults.ninesLabel.split(' ')[1]}
            </div>
          </Card>

          {/* Mission Reliability R(t) */}
          <Card className="glass-card border border-role-mateplus/30 bg-role-mateplus/5 p-3 sm:p-4 flex flex-col justify-between">
            <div className="flex items-center justify-between text-muted-foreground">
              <span className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider">R({targetMissionHours}h)</span>
              <ShieldCheck className="w-4 h-4 text-role-mateplus" />
            </div>
            <div className="my-1.5">
              <div className="text-lg sm:text-2xl font-bold tracking-tight text-role-mateplus font-mono">
                {(ramsResults.missionR * 100).toFixed(1)}%
              </div>
              <span className="text-[10px] text-muted-foreground">{ui("Survival Probability")}</span>
            </div>
            <div className="text-[10px] text-role-mateplus font-medium">
              {ui("exp(-λ·t) Decay")}
            </div>
          </Card>
        </div>

        {/* Main Interactive Workspace Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-2 border-b">
            <TabsList className="grid grid-cols-2 sm:grid-cols-4 w-full sm:w-auto h-auto p-1 bg-muted/60 rounded-xl">
              <TabsTrigger value="aggregate" className="text-xs py-2 gap-1.5">
                <BarChart3 className="w-3.5 h-3.5" /> {ui("Aggregate Sizing")}
              </TabsTrigger>
              <TabsTrigger value="incidents" className="text-xs py-2 gap-1.5">
                <Layers className="w-3.5 h-3.5" /> {ui("Incident Log (")}{incidents.length})
              </TabsTrigger>
              <TabsTrigger value="mission" className="text-xs py-2 gap-1.5">
                <Activity className="w-3.5 h-3.5" /> {ui("Mission Decay R(t)")}
              </TabsTrigger>
              <TabsTrigger value="availability" className="text-xs py-2 gap-1.5">
                <DollarSign className="w-3.5 h-3.5" /> {ui("Loss & Nines")}
              </TabsTrigger>
            </TabsList>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <Button
                variant="outline"
                size="sm"
                onClick={handleCopyReport}
                className="text-xs h-8 gap-1.5 rounded-lg"
              >
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? ui("Scorecard Copied") : ui("Copy Scorecard")}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={handleExportCSV}
                className="text-xs h-8 gap-1.5 rounded-lg text-primary border-primary/30 hover:bg-primary/10"
              >
                <Download className="w-3.5 h-3.5" /> {ui("Export CSV")}
              </Button>
            </div>
          </div>

          {/* TAB 1: Aggregate Estimator */}
          <TabsContent value="aggregate" className="space-y-6 m-0">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Input Parameter Form */}
              <Card className="lg:col-span-6 glass-card border shadow-sm">
                <CardHeader className="p-4 sm:p-6 pb-3 sm:pb-4">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                      <Clock className="w-5 h-5 text-primary" /> {ui("Operating & Breakdown Parameters")}
                    </CardTitle>
                    <Badge variant="outline" className="text-[10px]">{ui("ISO 14224 Mode")}</Badge>
                  </div>
                  <CardDescription className="text-xs">
                    {ui("Define total operational period, accumulated repair hours, and verified failure counts.")}
                  </CardDescription>
                </CardHeader>

                <CardContent className="p-4 sm:p-6 pt-0 space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="operatingHours" className="text-xs font-semibold">
                        {ui("Total Calendar / Production Time")}
                      </Label>
                      <div className="flex gap-2">
                        <Input
                          id="operatingHours"
                          type="number"
                          min="1"
                          value={operatingHours}
                          onChange={(e) => setOperatingHours(Number(e.target.value) || 0)}
                          className="h-9 text-xs font-mono"
                        />
                        <Select value={timeUnit} onValueChange={(v) => setTimeUnit(v as any)}>
                          <SelectTrigger className="w-24 h-9 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="hours">{ui("Hours")}</SelectItem>
                            <SelectItem value="days">{ui("Days")}</SelectItem>
                            <SelectItem value="shifts">{ui("Shifts")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {totalPeriodHours.toLocaleString()} {ui("equivalent operational hours.")}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="downtimeHours" className="text-xs font-semibold">
                        {ui("Total Repair Downtime (Hours)")}
                      </Label>
                      <Input
                        id="downtimeHours"
                        type="number"
                        min="0"
                        max={totalPeriodHours}
                        value={downtimeHours}
                        onChange={(e) => setDowntimeHours(Number(e.target.value) || 0)}
                        className="h-9 text-xs font-mono"
                      />
                      <span className="text-[10px] text-muted-foreground">
                        {ui("Actual Uptime:")} {(ramsResults.T_op).toLocaleString()} {ui("running hours.")}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label htmlFor="failureCount" className="text-xs font-semibold">
                        {ui("Total Failure Incidents (N)")}
                      </Label>
                      <Input
                        id="failureCount"
                        type="number"
                        min="1"
                        value={failureCount}
                        onChange={(e) => setFailureCount(Number(e.target.value) || 1)}
                        className="h-9 text-xs font-mono"
                      />
                      <span className="text-[10px] text-muted-foreground">
                        {ui("Verified unscheduled stoppage events.")}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="targetMission" className="text-xs font-semibold">
                        {ui("Mission Continuous Run Goal (Hours)")}
                      </Label>
                      <Input
                        id="targetMission"
                        type="number"
                        min="1"
                        value={targetMissionHours}
                        onChange={(e) => setTargetMissionHours(Number(e.target.value) || 1)}
                        className="h-9 text-xs font-mono"
                      />
                      <span className="text-[10px] text-muted-foreground">
                        {ui("Target run duration between PM windows.")}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t">
                    <div className="space-y-1.5">
                      <Label htmlFor="hourlyCost" className="text-xs font-semibold">
                        {ui("Hourly Downtime Loss ($/hr)")}
                      </Label>
                      <Input
                        id="hourlyCost"
                        type="number"
                        min="0"
                        value={hourlyDowntimeCost}
                        onChange={(e) => setHourlyDowntimeCost(Number(e.target.value) || 0)}
                        className="h-9 text-xs font-mono"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="repairCost" className="text-xs font-semibold">
                        {ui("Avg Direct Repair Cost ($/event)")}
                      </Label>
                      <Input
                        id="repairCost"
                        type="number"
                        min="0"
                        value={repairCostPerIncident}
                        onChange={(e) => setRepairCostPerIncident(Number(e.target.value) || 0)}
                        className="h-9 text-xs font-mono"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Mathematical Proof & Formulas Reference */}
              <Card className="lg:col-span-6 glass-card border shadow-sm">
                <CardHeader className="p-4 sm:p-6 pb-3 sm:pb-4">
                  <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                    <Activity className="w-5 h-5 text-emerald-500" /> {ui("Step-by-Step RAMS Mathematical Proof")}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {ui("Engineering equations and unit derivations per IEEE 493 and ISO 14224.")}
                  </CardDescription>
                </CardHeader>

                <CardContent className="p-4 sm:p-6 pt-0 space-y-3.5 text-xs">
                  {/* MTBF Equation */}
                  <div className="p-3 rounded-xl bg-card/60 border space-y-1">
                    <div className="flex items-center justify-between font-semibold text-primary">
                      <span>{ui("1. Mean Time Between Failures (MTBF)")}</span>
                      <span className="font-mono text-foreground font-bold">{ramsResults.mtbf.toFixed(2)} {ui("hrs")}</span>
                    </div>
                    <div className="font-mono text-[11px] text-muted-foreground bg-muted/40 p-1.5 rounded">
                      MTBF = (T_total - T_down) / N = ({ramsResults.T_total} - {ramsResults.T_down}) / {ramsResults.N} = {ramsResults.mtbf.toFixed(2)} {ui("hrs")}
                    </div>
                  </div>

                  {/* MTTR Equation */}
                  <div className="p-3 rounded-xl bg-card/60 border space-y-1">
                    <div className="flex items-center justify-between font-semibold text-amber-500">
                      <span>{ui("2. Mean Time To Repair (MTTR)")}</span>
                      <span className="font-mono text-foreground font-bold">{ramsResults.mttr.toFixed(2)} {ui("hrs")}</span>
                    </div>
                    <div className="font-mono text-[11px] text-muted-foreground bg-muted/40 p-1.5 rounded">
                      MTTR = T_repair_total / N = {ramsResults.T_down} / {ramsResults.N} = {ramsResults.mttr.toFixed(2)} {ui("hrs (")}{ (ramsResults.mttr * 60).toFixed(0) } {ui("mins)")}
                    </div>
                  </div>

                  {/* Malfunction Rate Equation */}
                  <div className="p-3 rounded-xl bg-card/60 border space-y-1">
                    <div className="flex items-center justify-between font-semibold text-rose-500">
                      <span>{ui("3. Malfunction / Failure Rate (λ)")}</span>
                      <span className="font-mono text-foreground font-bold">{ramsResults.lambda.toExponential(4)} {ui("hr⁻¹")}</span>
                    </div>
                    <div className="font-mono text-[11px] text-muted-foreground bg-muted/40 p-1.5 rounded">
                      λ = 1 / MTBF = 1 / {ramsResults.mtbf.toFixed(2)} = {ramsResults.lambda.toExponential(4)} {ui("fail/hr | FIT =")} {ramsResults.fitRate.toFixed(0)}
                    </div>
                  </div>

                  {/* Availability Equation */}
                  <div className="p-3 rounded-xl bg-card/60 border space-y-1">
                    <div className="flex items-center justify-between font-semibold text-emerald-500">
                      <span>{ui("4. Operational Availability (Ao)")}</span>
                      <span className="font-mono text-foreground font-bold">{ramsResults.availabilityPct.toFixed(3)}%</span>
                    </div>
                    <div className="font-mono text-[11px] text-muted-foreground bg-muted/40 p-1.5 rounded">
                      Ao = MTBF / (MTBF + MTTR) = {ramsResults.mtbf.toFixed(1)} / ({ramsResults.mtbf.toFixed(1)} + {ramsResults.mttr.toFixed(1)}) = {ramsResults.availabilityPct.toFixed(3)}%
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* TAB 2: Failure Incident Log */}
          <TabsContent value="incidents" className="space-y-6 m-0">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Incident Table */}
              <Card className="lg:col-span-8 glass-card border shadow-sm">
                <CardHeader className="p-4 sm:p-6 pb-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                        <Layers className="w-5 h-5 text-primary" /> {ui("Historical Failure Incident Breakdown")}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {ui("Log unscheduled breakdown events to derive statistical maintainability variance.")}
                      </CardDescription>
                    </div>
                    <Button
                      size="sm"
                      onClick={handleSyncIncidentsToAggregate}
                      className="text-xs h-8 gap-1.5 bg-primary text-primary-foreground"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> {ui("Sync to Aggregate")}
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="p-4 sm:p-6 pt-0 space-y-4">
                  <div className="rounded-xl border overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow className="bg-muted/40">
                          <TableHead className="text-[11px] font-bold">{ui("ID & Date")}</TableHead>
                          <TableHead className="text-[11px] font-bold">{ui("Subsystem")}</TableHead>
                          <TableHead className="text-[11px] font-bold">{ui("Failure Mode")}</TableHead>
                          <TableHead className="text-[11px] font-bold text-right">{ui("Downtime")}</TableHead>
                          <TableHead className="text-[11px] font-bold text-right">{ui("Repair Cost")}</TableHead>
                          <TableHead className="text-[11px] font-bold text-center">{ui("Action")}</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {incidents.map((inc) => (
                          <TableRow key={inc.id} className="text-xs">
                            <TableCell className="font-mono font-medium">
                              <div>{inc.id}</div>
                              <div className="text-[10px] text-muted-foreground">{inc.date}</div>
                            </TableCell>
                            <TableCell className="font-semibold text-primary">{inc.subsystem}</TableCell>
                            <TableCell className="text-muted-foreground">{inc.failureMode}</TableCell>
                            <TableCell className="font-mono text-right font-bold text-amber-500">
                              {inc.downtimeHours.toFixed(1)} {ui("hrs")}
                            </TableCell>
                            <TableCell className="font-mono text-right">
                              ${inc.directCost.toLocaleString()}
                            </TableCell>
                            <TableCell className="text-center">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveIncident(inc.id)}
                                className="h-7 w-7 p-0 text-muted-foreground hover:text-rose-500"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Add New Incident Row Form */}
                  <div className="p-3 rounded-xl bg-card/60 border space-y-3">
                    <span className="text-xs font-semibold flex items-center gap-1.5">
                      <Plus className="w-3.5 h-3.5 text-primary" /> {ui("Log New Failure Incident")}
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                      <Input
                        placeholder={ui("Subsystem / Part (e.g. Pump Seal)")}
                        value={newIncidentSubsystem}
                        onChange={(e) => setNewIncidentSubsystem(e.target.value)}
                        className="h-8 text-xs"
                      />
                      <Input
                        placeholder={ui("Failure Mode (e.g. Fatigue crack)")}
                        value={newIncidentMode}
                        onChange={(e) => setNewIncidentMode(e.target.value)}
                        className="h-8 text-xs"
                      />
                      <Input
                        type="number"
                        placeholder={ui("Downtime (hrs)")}
                        value={newIncidentDowntime}
                        onChange={(e) => setNewIncidentDowntime(Number(e.target.value) || 0)}
                        className="h-8 text-xs font-mono"
                      />
                      <div className="flex gap-1.5">
                        <Input
                          type="number"
                          placeholder={ui("Cost ($)")}
                          value={newIncidentCost}
                          onChange={(e) => setNewIncidentCost(Number(e.target.value) || 0)}
                          className="h-8 text-xs font-mono"
                        />
                        <Button size="sm" onClick={handleAddIncident} className="h-8 text-xs px-3">
                          {ui("Add")}
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Statistical Variance Summary */}
              <Card className="lg:col-span-4 glass-card border shadow-sm flex flex-col justify-between">
                <CardHeader className="p-4 sm:p-6 pb-3">
                  <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                    <TrendingUp className="w-5 h-5 text-role-mateplus" /> {ui("Empirical Variance Analytics")}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {ui("Statistical spread and maintainability predictability.")}
                  </CardDescription>
                </CardHeader>

                <CardContent className="p-4 sm:p-6 pt-0 space-y-3 text-xs">
                  <div className="flex justify-between items-center py-2 border-b">
                    <span className="text-muted-foreground">{ui("Logged Incidents:")}</span>
                    <span className="font-mono font-bold text-foreground">{incidentStats.count} {ui("events")}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span className="text-muted-foreground">{ui("Total Breakdown Downtime:")}</span>
                    <span className="font-mono font-bold text-amber-500">{incidentStats.totalDowntime.toFixed(1)} {ui("hrs")}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span className="text-muted-foreground">{ui("Mean Time To Repair (MTTR):")}</span>
                    <span className="font-mono font-bold text-primary">{incidentStats.meanMTTR.toFixed(2)} {ui("hrs")}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span className="text-muted-foreground">{ui("MTTR Std Deviation (σ):")}</span>
                    <span className="font-mono font-bold text-foreground">±{incidentStats.stdDev.toFixed(2)} {ui("hrs")}</span>
                  </div>
                  <div className="flex justify-between items-center py-2 border-b">
                    <span className="text-muted-foreground">{ui("Min / Max Outlier:")}</span>
                    <span className="font-mono font-bold text-foreground">{incidentStats.minDT.toFixed(1)}h / {incidentStats.maxDT.toFixed(1)}h</span>
                  </div>
                  <div className="flex justify-between items-center py-2">
                    <span className="text-muted-foreground">{ui("Total Incident Cost:")}</span>
                    <span className="font-mono font-bold text-rose-500">${incidentStats.totalCost.toLocaleString()}</span>
                  </div>
                </CardContent>

                <CardFooter className="p-4 sm:p-6 pt-0">
                  <div className="w-full p-2.5 rounded-xl bg-muted/40 text-[11px] text-muted-foreground">
                    💡 <strong>{ui("Predictability:")}</strong> {ui("Standard deviation of repair time indicates procedure consistency and spare parts availability.")}
                  </div>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>

          {/* TAB 3: Mission Reliability Curve R(t) */}
          <TabsContent value="mission" className="space-y-6 m-0">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* SVG Curve Chart */}
              <Card className="lg:col-span-8 glass-card border shadow-sm">
                <CardHeader className="p-4 sm:p-6 pb-2">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                        <Activity className="w-5 h-5 text-role-mateplus" /> {ui("Exponential Reliability Decay: R(t) = e^(-λt)")}
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {ui("Probability of equipment operating without failure over continuous mission time t.")}
                      </CardDescription>
                    </div>
                    <Badge className="bg-role-mateplus text-white text-xs px-2.5 py-0.5 self-start sm:self-auto">
                      MTBF = {ramsResults.mtbf.toFixed(0)} {ui("hrs")}
                    </Badge>
                  </div>
                </CardHeader>

                <CardContent className="p-4 sm:p-6 pt-2 space-y-4">
                  {/* SVG Chart Visualization */}
                  <div className="relative w-full bg-card/80 border rounded-2xl p-4 overflow-hidden shadow-inner">
                    <svg viewBox="0 0 400 160" className="w-full h-44 sm:h-52 overflow-visible">
                      <defs>
                        <linearGradient id="relGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                          <stop offset="0%" stopColor="#8b5cf6" stopOpacity="0.4" />
                          <stop offset="100%" stopColor="#8b5cf6" stopOpacity="0.0" />
                        </linearGradient>
                      </defs>

                      {/* Grid Lines */}
                      <line x1="0" y1="20" x2="400" y2="20" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 3" />
                      <line x1="0" y1="55" x2="400" y2="55" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 3" />
                      <line x1="0" y1="90" x2="400" y2="90" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 3" />
                      <line x1="0" y1="125" x2="400" y2="125" stroke="currentColor" strokeOpacity="0.08" strokeDasharray="3 3" />

                      {/* Area Fill */}
                      <path d={curveSvgPoints.fillArea} fill="url(#relGrad)" />

                      {/* Curve Line */}
                      <path d={curveSvgPoints.pathData} fill="none" stroke="#8b5cf6" strokeWidth="2.5" strokeLinecap="round" />

                      {/* B10 Marker (90% survival) */}
                      <circle cx={curveSvgPoints.b10X} cy={curveSvgPoints.b10Y} r="4" fill="#10b981" />
                      <text x={curveSvgPoints.b10X + 6} y={curveSvgPoints.b10Y - 4} fontSize="8" fill="#10b981" fontWeight="bold">
                        B10 ({ramsResults.b10LifeHours.toFixed(0)}h)
                      </text>

                      {/* Target Mission Marker */}
                      <circle cx={curveSvgPoints.targetX} cy={curveSvgPoints.targetY} r="5" fill="#f59e0b" stroke="#ffffff" strokeWidth="1.5" />
                      <line x1={curveSvgPoints.targetX} y1={curveSvgPoints.targetY} x2={curveSvgPoints.targetX} y2="160" stroke="#f59e0b" strokeWidth="1.5" strokeDasharray="2 2" />
                      <text x={curveSvgPoints.targetX + 6} y={curveSvgPoints.targetY + 4} fontSize="9" fill="#f59e0b" fontWeight="bold">
                        t = {targetMissionHours}h ({(ramsResults.missionR * 100).toFixed(1)}%)
                      </text>
                    </svg>

                    <div className="flex justify-between items-center text-[10px] text-muted-foreground pt-2 border-t">
                      <span>0h (100% R)</span>
                      <span>{ui("B10 Life:")} {ramsResults.b10LifeHours.toFixed(0)}h</span>
                      <span>{ui("Median (B50):")} {ramsResults.b50LifeHours.toFixed(0)}h</span>
                      <span>MTBF: {ramsResults.mtbf.toFixed(0)}h (36.8% R)</span>
                      <span>{curveSvgPoints.maxT.toFixed(0)}h</span>
                    </div>
                  </div>

                  {/* Interactive Mission Duration Slider */}
                  <div className="space-y-2 pt-2">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold">{ui("Adjust Target Mission Run Time (t):")}</span>
                      <span className="font-mono font-bold text-role-mateplus">{targetMissionHours} {ui("continuous hours")}</span>
                    </div>
                    <Slider
                      value={[targetMissionHours]}
                      min={10}
                      max={Math.max(Math.round(ramsResults.mtbf * 2), 500)}
                      step={10}
                      onValueChange={(val) => setTargetMissionHours(val[0])}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Mission Risk Metrics */}
              <Card className="lg:col-span-4 glass-card border shadow-sm flex flex-col justify-between">
                <CardHeader className="p-4 sm:p-6 pb-3">
                  <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-500" /> {ui("Mission Reliability Matrix")}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {ui("Survival probability vs breakdown risk analysis.")}
                  </CardDescription>
                </CardHeader>

                <CardContent className="p-4 sm:p-6 pt-0 space-y-3.5 text-xs">
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                    <div className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                      {ui("Survival Probability R(")}{targetMissionHours}h)
                    </div>
                    <div className="text-2xl font-bold font-mono text-emerald-600 dark:text-emerald-400 my-1">
                      {(ramsResults.missionR * 100).toFixed(2)}%
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      {ui("Probability asset completes")} {targetMissionHours} {ui("hours continuous run with zero breakdowns.")}
                    </p>
                  </div>

                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                    <div className="text-[11px] text-rose-600 dark:text-rose-400 font-semibold">
                      {ui("Failure Probability F(")}{targetMissionHours}h)
                    </div>
                    <div className="text-2xl font-bold font-mono text-rose-600 dark:text-rose-400 my-1">
                      {(ramsResults.missionUnreliabilityF * 100).toFixed(2)}%
                    </div>
                    <p className="text-[10px] text-muted-foreground">
                      {ui("Unreliability risk over the target continuous operating period.")}
                    </p>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">{ui("B10 Bearing / Asset Life:")}</span>
                      <span className="font-mono font-semibold">{ramsResults.b10LifeHours.toFixed(1)} {ui("hrs")}</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">{ui("Median Survival (B50):")}</span>
                      <span className="font-mono font-semibold">{ramsResults.b50LifeHours.toFixed(1)} {ui("hrs")}</span>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="p-4 sm:p-6 pt-0">
                  <div className="w-full text-[11px] p-2.5 rounded-xl bg-muted/40 text-muted-foreground">
                    {ui("ℹ️ For mission-critical equipment, scheduled preventive overhaul is recommended before reaching the")} <strong>B10</strong> {ui("threshold.")}
                  </div>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>

          {/* TAB 4: Availability Benchmarking & Financial Impact */}
          <TabsContent value="availability" className="space-y-6 m-0">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Six Sigma Availability Benchmarks */}
              <Card className="lg:col-span-6 glass-card border shadow-sm">
                <CardHeader className="p-4 sm:p-6 pb-3">
                  <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                    <Gauge className="w-5 h-5 text-emerald-500" /> {ui("Six Sigma Availability Classification")}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {ui("Benchmarking uptime against industrial \"Nines of Availability\" standards.")}
                  </CardDescription>
                </CardHeader>

                <CardContent className="p-4 sm:p-6 pt-0 space-y-3">
                  <div className="p-3.5 rounded-2xl bg-card/60 border flex items-center justify-between">
                    <div>
                      <div className="text-xs text-muted-foreground">{ui("Current Operational Availability (Ao)")}</div>
                      <div className="text-2xl font-bold font-mono text-primary">{ramsResults.availabilityPct.toFixed(3)}%</div>
                    </div>
                    <Badge className="bg-emerald-500 text-white text-xs px-2.5 py-1">
                      {ramsResults.ninesLabel}
                    </Badge>
                  </div>

                  <div className="space-y-2 text-xs">
                    {[
                      { name: '5 Nines (99.999%)', maxDowntime: '5.26 minutes / year', active: ramsResults.availabilityPct >= 99.999 },
                      { name: '4 Nines (99.99%)', maxDowntime: '52.6 minutes / year', active: ramsResults.availabilityPct >= 99.99 && ramsResults.availabilityPct < 99.999 },
                      { name: '3 Nines (99.9%)', maxDowntime: '8.76 hours / year', active: ramsResults.availabilityPct >= 99.9 && ramsResults.availabilityPct < 99.99 },
                      { name: 'World-Class TPM (>99.5%)', maxDowntime: '43.8 hours / year', active: ramsResults.availabilityPct >= 99.5 && ramsResults.availabilityPct < 99.9 },
                      { name: '2 Nines (99.0%)', maxDowntime: '3.65 days / year', active: ramsResults.availabilityPct >= 99.0 && ramsResults.availabilityPct < 99.5 },
                      { name: '1 Nine (90.0%)', maxDowntime: '36.5 days / year', active: ramsResults.availabilityPct < 99.0 },
                    ].map((tier, idx) => (
                      <div
                        key={idx}
                        className={`p-2.5 rounded-xl border flex items-center justify-between transition-all ${
                          tier.active ? 'bg-primary/10 border-primary/40 font-bold text-primary shadow-sm' : 'bg-card/40 border-muted opacity-70'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {tier.active ? <CheckCircle2 className="w-4 h-4 text-primary" /> : <div className="w-4 h-4 rounded-full border border-muted" />}
                          <span>{ui(tier.name)}</span>
                        </div>
                        <span className="font-mono text-[11px] text-muted-foreground">{tier.maxDowntime}</span>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Financial Downtime Liability & ROI Simulator */}
              <Card className="lg:col-span-6 glass-card border shadow-sm flex flex-col justify-between">
                <CardHeader className="p-4 sm:p-6 pb-3">
                  <CardTitle className="text-base sm:text-lg font-bold flex items-center gap-2">
                    <DollarSign className="w-5 h-5 text-amber-500" /> {ui("Annual Downtime Liability & TPM ROI")}
                  </CardTitle>
                  <CardDescription className="text-xs">
                    {ui("Calculate financial exposure and projected ROI from MTTR reduction initiatives.")}
                  </CardDescription>
                </CardHeader>

                <CardContent className="p-4 sm:p-6 pt-0 space-y-4 text-xs">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                      <div className="text-[10px] text-muted-foreground uppercase font-semibold">{ui("Annual Production Loss")}</div>
                      <div className="text-xl font-bold font-mono text-rose-600 dark:text-rose-400 my-1">
                        ${ramsResults.annualLostProductionCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {ramsResults.annualizedDowntimeHours.toFixed(1)} {ui("hrs/yr @ $")}{hourlyDowntimeCost}{ui("/hr")}
                      </span>
                    </div>

                    <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                      <div className="text-[10px] text-muted-foreground uppercase font-semibold">{ui("Direct Repair Costs")}</div>
                      <div className="text-xl font-bold font-mono text-amber-600 dark:text-amber-400 my-1">
                        ${ramsResults.annualDirectRepairCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
                      </div>
                      <span className="text-[10px] text-muted-foreground">
                        {ui("Parts & maintenance labor")}
                      </span>
                    </div>
                  </div>

                  <div className="p-3 rounded-xl bg-card/60 border flex justify-between items-center">
                    <span className="font-semibold text-foreground">{ui("Total Annual Reliability Loss:")}</span>
                    <span className="text-lg font-bold font-mono text-role-mateplus">
                      ${ramsResults.totalAnnualReliabilityLiability.toLocaleString(undefined, { maximumFractionDigits: 0 })} {ui("/ yr")}
                    </span>
                  </div>

                  {/* MTTR Improvement Simulation */}
                  <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 space-y-2">
                    <div className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                      <TrendingDown className="w-4 h-4" /> {ui("30% MTTR Reduction Simulation (Rapid SOPs & Kits)")}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {ui("Reducing average repair duration from")} <strong>{ramsResults.mttr.toFixed(1)}h</strong> {ui("to")} <strong>{(ramsResults.mttr * 0.7).toFixed(1)}h</strong> {ui("yields:")}
                    </div>
                    <div className="grid grid-cols-2 gap-2 font-mono text-xs pt-1">
                      <div className="p-2 rounded-lg bg-card/60 border">
                        <div className="text-[10px] text-muted-foreground">{ui("Annual Production Savings")}</div>
                        <div className="font-bold text-emerald-600 dark:text-emerald-400">
                          +${(ramsResults.annualLostProductionCost * 0.3).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                        </div>
                      </div>
                      <div className="p-2 rounded-lg bg-card/60 border">
                        <div className="text-[10px] text-muted-foreground">{ui("Recaptured Uptime")}</div>
                        <div className="font-bold text-primary">
                          +{(ramsResults.annualizedDowntimeHours * 0.3).toFixed(1)} {ui("hrs/yr")}
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>

                <CardFooter className="p-4 sm:p-6 pt-0">
                  <div className="w-full text-[11px] text-muted-foreground">
                    {ui("💡 Implementing predictive condition monitoring (vibration & oil analysis) typically increases MTBF by 25–40%.")}
                  </div>
                </CardFooter>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
    </div>
  );
}

export default function ReliabilityCalculatorPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full max-w-7xl mx-auto px-4 py-16 flex justify-center items-center">
          <Loader2 className="animate-spin h-8 w-8 text-primary" />
        </div>
      }
    >
      <ReliabilityCalculatorContent />
    </Suspense>
  );
}
