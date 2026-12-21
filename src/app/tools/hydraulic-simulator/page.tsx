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
import {
  Droplets,
  Gauge,
  Activity,
  ArrowRight,
  Sparkles,
  Zap,
  RotateCcw,
  CheckCircle2,
  Info,
  Layers,
  HelpCircle
} from 'lucide-react';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { useToolAvailability } from '@/components/tool-availability';
import { ToolHelpBanner } from '@/components/tool-help-banner';

interface FluidPreset {
  name: string;
  density: number; // kg/m^3
  viscosity: number; // cSt (mm^2/s)
}

const FLUIDS: Record<string, FluidPreset> = {
  water: { name: 'Water (20°C)', density: 998, viscosity: 1.004 },
  oil_vg32: { name: 'Hydraulic Oil ISO VG 32 (40°C)', density: 860, viscosity: 32.0 },
  oil_vg46: { name: 'Hydraulic Oil ISO VG 46 (40°C)', density: 875, viscosity: 46.0 },
  oil_vg68: { name: 'Hydraulic Oil ISO VG 68 (40°C)', density: 885, viscosity: 68.0 },
  glycol50: { name: 'Water / Glycol 50% Mix', density: 1060, viscosity: 3.4 },
};

const PIPE_MATERIALS: Record<string, { name: string; roughnessMm: number }> = {
  steel: { name: 'Commercial Carbon Steel (Sch 40)', roughnessMm: 0.045 },
  stainless: { name: 'Clean Stainless Steel 316', roughnessMm: 0.015 },
  copper: { name: 'Drawn Copper / Brass Tubing', roughnessMm: 0.0015 },
  cast_iron: { name: 'Ductile Cast Iron', roughnessMm: 0.26 },
  pvc: { name: 'PVC / Smooth Polyethylene', roughnessMm: 0.0015 },
};

export default function HydraulicSimulatorPage() {
  const ui = useUiText();
  const { planFor } = useToolAvailability();
  const { t } = useTranslation('mateplus');

  // Inputs
  const [fluidKey, setFluidKey] = useState('oil_vg46');
  const [pipeMaterialKey, setPipeMaterialKey] = useState('steel');
  const [innerDiameterMm, setInnerDiameterMm] = useState(25.4); // 1 inch
  const [pipeLengthM, setPipeLengthM] = useState(20);
  const [flowRateLpm, setFlowRateLpm] = useState(60); // Liters per minute
  const [elbowCount, setElbowCount] = useState(4); // 90 deg elbows (K ~ 0.75 each)
  const [valveCount, setValveCount] = useState(2); // Ball valves (K ~ 0.05 each)
  const [pumpEfficiencyPct, setPumpEfficiencyPct] = useState(80);

  const fluid = FLUIDS[fluidKey] || FLUIDS.oil_vg46;
  const material = PIPE_MATERIALS[pipeMaterialKey] || PIPE_MATERIALS.steel;

  // Real-time Fluid Dynamics Calculations (Darcy-Weisbach / Swamee-Jain)
  const results = useMemo(() => {
    // Convert to SI Units
    const D = innerDiameterMm / 1000; // meters
    const L = pipeLengthM; // meters
    const Q = flowRateLpm / (1000 * 60); // m^3/s
    const rho = fluid.density; // kg/m^3
    const nu = fluid.viscosity * 1e-6; // m^2/s (kinematic viscosity)
    const epsilon = material.roughnessMm / 1000; // roughness in meters

    // 1. Cross-sectional Area & Flow Velocity
    const A = (Math.PI * Math.pow(D, 2)) / 4;
    const v = Q / A; // m/s

    // 2. Reynolds Number
    const Re = (v * D) / nu;

    // 3. Flow Regime
    let regime: 'LAMINAR' | 'TRANSITION' | 'TURBULENT' = 'TURBULENT';
    if (Re < 2300) regime = 'LAMINAR';
    else if (Re <= 4000) regime = 'TRANSITION';

    // 4. Darcy Friction Factor (f)
    let f = 0.02;
    if (regime === 'LAMINAR') {
      f = 64 / Math.max(Re, 1);
    } else {
      // Swamee-Jain Equation for turbulent flow
      const relRoughness = epsilon / (3.7 * D);
      const reTerm = 5.74 / Math.pow(Math.max(Re, 1), 0.9);
      f = 0.25 / Math.pow(Math.log10(relRoughness + reTerm), 2);
    }

    // 5. Major Frictional Pressure Drop (Darcy-Weisbach)
    const deltaP_major_Pa = f * (L / D) * (rho * Math.pow(v, 2)) / 2;

    // 6. Minor Fitting Losses (Elbow: K~0.75, Valve: K~0.15)
    const K_total = (elbowCount * 0.75) + (valveCount * 0.15);
    const deltaP_minor_Pa = K_total * (rho * Math.pow(v, 2)) / 2;

    const deltaP_total_Pa = deltaP_major_Pa + deltaP_minor_Pa;
    const deltaP_total_bar = deltaP_total_Pa / 1e5;
    const deltaP_total_psi = deltaP_total_bar * 14.5038;

    // 7. Head Loss (meters of fluid column)
    const g = 9.80665;
    const headLossMeters = deltaP_total_Pa / (rho * g);

    // 8. Required Theoretical & Motor Power (kW)
    const hydPowerWatts = Q * deltaP_total_Pa;
    const hydPowerKw = hydPowerWatts / 1000;
    const motorPowerKw = pumpEfficiencyPct > 0 ? hydPowerKw / (pumpEfficiencyPct / 100) : 0;

    return {
      velocityMs: v,
      reynolds: Math.round(Re),
      regime,
      frictionFactor: f,
      deltaPMajorBar: deltaP_major_Pa / 1e5,
      deltaPMinorBar: deltaP_minor_Pa / 1e5,
      deltaPTotalBar: deltaP_total_bar,
      deltaPTotalPsi: deltaP_total_psi,
      headLossMeters: headLossMeters,
      hydPowerKw: hydPowerKw,
      motorPowerKw: motorPowerKw,
    };
  }, [fluid, material, innerDiameterMm, pipeLengthM, flowRateLpm, elbowCount, valveCount, pumpEfficiencyPct]);

  const getRegimeColor = (regime: string) => {
    switch (regime) {
      case 'LAMINAR': return 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30';
      case 'TRANSITION': return 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30';
      default: return 'bg-primary/15 text-primary border-primary/30';
    }
  };

  return (
    <div className="container mx-auto px-4 py-8 max-w-5xl">
      <PageHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <PageHeaderTitle className="flex flex-wrap items-center gap-2 sm:gap-3">
              <div className="p-2 rounded-xl bg-primary/10 text-primary flex-shrink-0">
                <Droplets className="w-6 h-6 sm:w-8 sm:h-8" />
              </div>
              <span className="text-xl sm:text-2xl md:text-3xl">{ui("Hydraulic Simulator")}</span>
              {planFor('/tools/hydraulic-simulator') === 'mate+' && <Badge className="bg-role-mateplus text-white text-xs font-semibold px-2 py-0.5">
                {ui("Mate+ Pro")}
              </Badge>}
            </PageHeaderTitle>
            <PageHeaderDescription className="text-xs sm:text-sm mt-1">
              {ui("Real-time Darcy-Weisbach flow solver, Reynolds regime dynamics, pipeline head loss, and hydraulic pump power sizing.")}
            </PageHeaderDescription>
          </div>
        </div>
      </PageHeader>

      <ToolHelpBanner
        toolKey="hydraulicSimulator"
        badge="Darcy-Weisbach &amp; Reynolds"
        standards={["ISO 4413", "Moody Chart", "Colebrook-White"]}
        howItWorks="Fluids flowing through pressurized conduits experience viscous shear friction and wall turbulence. The dimensionless Reynolds Number (Re = v·D / ν) determines the flow regime (Laminar: Re < 2,300, Transition: 2,300–4,000, Turbulent: Re > 4,000). Total pressure drop is computed from Darcy-Weisbach friction plus minor fitting head losses."
        howToUse={[
          "Select the Fluid Medium (ISO VG 32/46/68 Oil, Water, or Glycol Mix) to automatically set kinematic viscosity (ν) and density (ρ).",
          "Select the Pipe Material (Steel, Stainless, Copper, PVC) to load surface roughness (ε).",
          "Adjust Inner Diameter (mm), Line Length (meters), and Flow Rate (L/min).",
          "Specify fitting counts (Elbows and Valves) to evaluate minor head loss (ΣK·v²/2g).",
          "Review velocity (m/s), regime classification, total friction drop (bar), and required motor shaft power (kW)."
        ]}
        formula="Re = (v × D) / ν  |  ΔP = [f × (L / D) + ΣK] × (ρ·v² / 2)  |  P_hyd (kW) = (Q × ΔP) / 1000"
        tips={[
          "Recommended fluid velocity in hydraulic pressure lines: 2.0 to 4.5 m/s (6.5–15 ft/s); suction lines: 0.5 to 1.2 m/s.",
          "High flow velocities (>5 m/s) generate excessive turbulence, fluid overheating, oil oxidation, and cavitation."
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 mt-6">
        {/* Left Inputs Panel */}
        <div className="lg:col-span-6 space-y-6">
          <Card className="glass-card card-top-accent">
            <CardHeader className="pb-4">
              <CardTitle className="text-lg flex items-center gap-2">
                <Gauge className="w-5 h-5 text-primary" />
                {ui("Fluid & Pipeline Parameters")}
              </CardTitle>
              <CardDescription className="text-xs">
                {ui("Configure fluid viscosity, pipe diameter, flow rate, and fittings.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 text-sm">
              <div className="space-y-1.5">
                <Label htmlFor="fluid-select">{ui("Working Medium / Fluid")}</Label>
                <Select value={fluidKey} onValueChange={setFluidKey}>
                  <SelectTrigger id="fluid-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(FLUIDS).map(([key, f]) => (
                      <SelectItem key={key} value={key}>
                        {ui(f.name)} ({f.density} kg/m³, {f.viscosity} cSt)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="mat-select">{ui("Pipe Material & Roughness")}</Label>
                <Select value={pipeMaterialKey} onValueChange={setPipeMaterialKey}>
                  <SelectTrigger id="mat-select">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(PIPE_MATERIALS).map(([key, m]) => (
                      <SelectItem key={key} value={key}>
                        {ui(m.name)} (ε = {m.roughnessMm} mm)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="id-mm">{ui("Inner Diameter (mm)")}</Label>
                  <Input
                    id="id-mm"
                    type="number"
                    step="0.1"
                    min="2"
                    max="500"
                    value={innerDiameterMm}
                    onChange={(e) => setInnerDiameterMm(Number(e.target.value))}
                  />
                  <span className="text-[11px] text-muted-foreground">
                    ≈ {(innerDiameterMm / 25.4).toFixed(2)} {ui("inches")}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="length-m">{ui("Pipe Length (m)")}</Label>
                  <Input
                    id="length-m"
                    type="number"
                    min="0.5"
                    max="5000"
                    value={pipeLengthM}
                    onChange={(e) => setPipeLengthM(Number(e.target.value))}
                  />
                  <span className="text-[11px] text-muted-foreground">
                    ≈ {(pipeLengthM * 3.28084).toFixed(1)} {ui("feet")}
                  </span>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <Label htmlFor="flow-rate" className="flex items-center justify-between">
                  <span>{ui("Volumetric Flow Rate")}</span>
                  <span className="font-semibold text-primary">{flowRateLpm} L/min</span>
                </Label>
                <Slider
                  id="flow-rate"
                  min={1}
                  max={400}
                  step={1}
                  value={[flowRateLpm]}
                  onValueChange={(val) => setFlowRateLpm(val[0])}
                />
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>{(flowRateLpm * 0.06).toFixed(2)} m³/h</span>
                  <span>{(flowRateLpm * 0.264172).toFixed(1)} GPM (US)</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <Label htmlFor="elbows">{ui("90° Elbows (K=0.75)")}</Label>
                  <Input
                    id="elbows"
                    type="number"
                    min="0"
                    max="50"
                    value={elbowCount}
                    onChange={(e) => setElbowCount(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="valves">{ui("Valves (K=0.15)")}</Label>
                  <Input
                    id="valves"
                    type="number"
                    min="0"
                    max="50"
                    value={valveCount}
                    onChange={(e) => setValveCount(Number(e.target.value))}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Right Computed Physics Panel */}
        <div className="lg:col-span-6 space-y-6">
          {/* Main Pressure Drop Card */}
          <Card className="glass-card border-primary/40 glow-primary-sm">
            <CardHeader className="pb-2">
              <div className="flex justify-between items-center">
                <CardTitle className="text-lg flex items-center gap-2">
                  <Activity className="w-5 h-5 text-primary" />
                  {ui("Calculated Hydraulic Pressure Drop")}
                </CardTitle>
                <Badge variant="outline" className={`font-mono text-xs ${getRegimeColor(results.regime)}`}>
                  {ui(results.regime[0] + results.regime.slice(1).toLowerCase())} {ui("Flow")}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-2">
              <div className="p-4 rounded-xl bg-card/80 border border-primary/20 flex items-baseline justify-between">
                <div>
                  <span className="text-xs text-muted-foreground uppercase font-medium">{ui("Total ΔP")}</span>
                  <div className="text-4xl font-bold font-headline text-primary">
                    {results.deltaPTotalBar.toFixed(3)} <span className="text-lg font-normal">bar</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-bold text-foreground">
                    {results.deltaPTotalPsi.toFixed(2)} <span className="text-sm font-normal text-muted-foreground">psi</span>
                  </span>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {(results.deltaPTotalBar * 100).toFixed(1)} kPa
                  </p>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="p-3 rounded-lg bg-card/50 border">
                  <span className="text-xs text-muted-foreground">{ui("Flow Velocity (v)")}</span>
                  <p className="text-lg font-semibold font-mono">{results.velocityMs.toFixed(2)} m/s</p>
                  <span className="text-[10px] text-muted-foreground">
                    {results.velocityMs > 4 ? ui("⚠️ High velocity (noise/erosion)") : ui("✓ Within recommended limits")}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-card/50 border">
                  <span className="text-xs text-muted-foreground">{ui("Reynolds Number (Re)")}</span>
                  <p className="text-lg font-semibold font-mono">{results.reynolds.toLocaleString()}</p>
                  <span className="text-[10px] text-muted-foreground">
                    {results.regime === 'LAMINAR' ? ui("Re < 2300 (Viscous damping)") : ui("Re > 4000 (Turbulent mixing)")}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-card/50 border">
                  <span className="text-xs text-muted-foreground">{ui("Darcy Friction Factor (f)")}</span>
                  <p className="text-lg font-semibold font-mono">{results.frictionFactor.toFixed(4)}</p>
                  <span className="text-[10px] text-muted-foreground">{ui("Swamee-Jain explicit")}</span>
                </div>
                <div className="p-3 rounded-lg bg-card/50 border">
                  <span className="text-xs text-muted-foreground">{ui("Head Loss (h_L)")}</span>
                  <p className="text-lg font-semibold font-mono">{results.headLossMeters.toFixed(2)} m</p>
                  <span className="text-[10px] text-muted-foreground">{ui("Fluid column height")}</span>
                </div>
              </div>

              {/* Pump Hydraulic Sizing */}
              <div className="p-3.5 rounded-lg bg-muted/40 border space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="font-semibold flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5 text-primary" /> {ui("Pumping Power Required")}
                  </span>
                  <span className="text-muted-foreground">{ui("Pump Efficiency:")} {pumpEfficiencyPct}%</span>
                </div>
                <div className="flex justify-between items-baseline">
                  <div>
                    <span className="text-xl font-bold font-mono text-primary">
                      {results.motorPowerKw.toFixed(2)} kW
                    </span>
                    <span className="text-xs text-muted-foreground ml-1.5">
                      ({(results.motorPowerKw * 1.34102).toFixed(2)} HP)
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {ui("Hydraulic:")} {results.hydPowerKw.toFixed(2)} kW
                  </span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Governing Equations Card */}
          <Card className="glass-card">
            <CardHeader className="py-3">
              <CardTitle className="text-xs uppercase text-muted-foreground flex items-center gap-1.5 font-mono">
                <Info className="w-3.5 h-3.5 text-primary" /> {ui("Standard Darcy-Weisbach Equations")}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs font-mono text-muted-foreground pb-4">
              <p>ΔP_major = f · (L / D) · (ρ · v² / 2)</p>
              <p>Re = (v · D) / ν</p>
              <p>P_hydraulic = Q · ΔP_total</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
