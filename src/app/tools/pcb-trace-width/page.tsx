'use client';

import { useUiText } from '@/hooks/use-translation';
import React, { useState, useMemo } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Badge } from '@/components/ui/badge';
import { CircuitBoard, Zap, Layers, Thermometer, ShieldAlert, Cpu, Sparkles, Scale, Info } from 'lucide-react';
import { ToolHelpBanner } from '@/components/tool-help-banner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

export default function PcbTraceWidthPage() {
  const ui = useUiText();
  // Input States
  const [current, setCurrent] = useState<number>(2.5); // Amperes
  const [tempRise, setTempRise] = useState<number>(10); // °C
  const [ambientTemp, setAmbientTemp] = useState<number>(25); // °C
  const [copperWeight, setCopperWeight] = useState<string>('1.0'); // oz
  const [layerType, setLayerType] = useState<'external' | 'internal'>('external');
  const [traceLength, setTraceLength] = useState<number>(50); // mm

  // Copper resistivity & temperature coefficient
  // rho_Cu = 1.7e-8 Ohm.m at 20°C, alpha_Cu = 0.00393 / °C
  const calculations = useMemo(() => {
    const I = Math.max(0.01, current);
    const dT = Math.max(1, tempRise);
    const oz = parseFloat(copperWeight) || 1.0;
    const thicknessMm = oz * 0.0348; // 1 oz ~ 34.8 µm
    const thicknessMils = thicknessMm * 39.3701; // ~1.37 mils for 1oz

    // IPC-2221 Parameters:
    // Area (mils^2) = ( I / (k * (dT^0.44)) ) ^ (1 / 0.725)
    // External: k = 0.048, Internal: k = 0.024
    const k = layerType === 'external' ? 0.048 : 0.024;
    const areaMilsSq = Math.pow(I / (k * Math.pow(dT, 0.44)), 1 / 0.725);
    const areaMmSq = areaMilsSq * 0.00064516; // 1 mil^2 = 0.00064516 mm^2

    // Width (mils & mm)
    const widthMils = areaMilsSq / thicknessMils;
    const widthMm = widthMils * 0.0254;

    // Conductor Operating Temperature
    const operatingTemp = ambientTemp + dT;

    // Resistance: R = rho * (L / A) * (1 + alpha * (T - 20))
    const lengthM = traceLength / 1000;
    const areaM2 = areaMmSq * 1e-6;
    const rhoCu = 1.724e-8; // Ohm*m (annealed copper)
    const alpha = 0.00393;
    const resistanceOhms = areaM2 > 0 ? (rhoCu * lengthM / areaM2) * (1 + alpha * (operatingTemp - 20)) : 0;
    const resistanceMilliOhms = resistanceOhms * 1000;

    // Voltage Drop & Power Loss
    const voltageDropMv = I * resistanceOhms * 1000;
    const powerLossMw = I * I * resistanceOhms * 1000;

    return {
      widthMm: Number(widthMm.toFixed(3)),
      widthMils: Number(widthMils.toFixed(1)),
      areaMmSq: Number(areaMmSq.toFixed(4)),
      areaMilsSq: Number(areaMilsSq.toFixed(1)),
      thicknessMm: Number(thicknessMm.toFixed(4)),
      thicknessMils: Number(thicknessMils.toFixed(2)),
      operatingTemp: Number(operatingTemp.toFixed(1)),
      resistanceMilliOhms: Number(resistanceMilliOhms.toFixed(2)),
      voltageDropMv: Number(voltageDropMv.toFixed(2)),
      powerLossMw: Number(powerLossMw.toFixed(1)),
    };
  }, [current, tempRise, ambientTemp, copperWeight, layerType, traceLength]);

  // IPC-2221 Creepage & Clearance reference table
  const clearanceData = [
    { voltage: '0 - 15 V', bareExternal: '0.10 mm (4 mils)', coatedExternal: '0.05 mm (2 mils)', internal: '0.05 mm (2 mils)' },
    { voltage: '16 - 30 V', bareExternal: '0.10 mm (4 mils)', coatedExternal: '0.05 mm (2 mils)', internal: '0.05 mm (2 mils)' },
    { voltage: '31 - 50 V', bareExternal: '0.60 mm (24 mils)', coatedExternal: '0.13 mm (5 mils)', internal: '0.13 mm (5 mils)' },
    { voltage: '51 - 100 V', bareExternal: '1.50 mm (60 mils)', coatedExternal: '0.13 mm (5 mils)', internal: '0.13 mm (5 mils)' },
    { voltage: '101 - 150 V', bareExternal: '1.50 mm (60 mils)', coatedExternal: '0.40 mm (16 mils)', internal: '0.20 mm (8 mils)' },
    { voltage: '151 - 300 V', bareExternal: '1.50 mm (60 mils)', coatedExternal: '0.80 mm (32 mils)', internal: '0.40 mm (16 mils)' },
    { voltage: '301 - 500 V', bareExternal: '2.50 mm (100 mils)', coatedExternal: '1.50 mm (60 mils)', internal: '0.80 mm (32 mils)' },
  ];

  return (
    <div className="container mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8 max-w-7xl">
      <PageHeader>
        <div className="flex items-center gap-2 mb-1">
          <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 text-xs font-semibold px-2.5 py-0.5">
            <CircuitBoard className="w-3.5 h-3.5 mr-1 inline" /> {ui("Hardware & PCB Design")}
          </Badge>
        </div>
        <PageHeaderTitle className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
          <CircuitBoard className="w-7 h-7 text-primary" /> {ui("PCB Trace Width & Current Capacity (IPC-2152)")}
        </PageHeaderTitle>
        <PageHeaderDescription className="text-xs sm:text-sm text-muted-foreground">
          {ui("Compute required PCB track width, trace cross-sectional area, DC resistance, voltage drop, and high-voltage clearance per IPC-2152 & IPC-2221B standards.")}
        </PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="pcbTraceWidth"
        badge="PCB Layout Standards"
        standards={["IPC-2152", "IPC-2221B", "UL 796"]}
        howItWorks="When electric current flows through a PCB copper trace, electrical resistance generates Joule heat (I²R). The IPC-2152 standard specifies formulas relating maximum continuous current (Amps) and permissible conductor temperature rise (ΔT °C) to minimum cross-sectional copper area."
        howToUse={[
          "Specify the Target Continuous Current (A) that the trace must safely conduct.",
          "Set the Allowable Temperature Rise (ΔT): typical values are 10°C for conservative designs or 20°C for compact layouts.",
          "Select the Copper Thickness (oz/ft²): 1 oz (35 µm) is standard, 2 oz (70 µm) for high-power boards, 0.5 oz (17.5 µm) for dense inner layers.",
          "Choose Layer Placement: External traces (Top/Bottom) dissipate heat much faster into open air than insulated Internal inner-layer traces."
        ]}
        formula="IPC-2221 Area: A = ( I / (k · ΔT^0.44) )^(1 / 0.725) | Width = Area / Thickness"
        tips={[
          "Internal power plane traces require approximately 2× the cross-sectional area of external traces due to FR-4 thermal insulation.",
          "For high-current runs (>5A), use polygon pours or stitch top and bottom traces together using arrays of parallel thermal vias."
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Trace Configuration */}
        <Card className="lg:col-span-5 glass-card">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Scale className="w-4 h-4 text-primary" /> {ui("Electrical & Layer Parameters")}
            </CardTitle>
            <CardDescription className="text-xs">
              {ui("Configure current load, thermal limits, and copper stackup.")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            {/* Current Load */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <Label className="font-semibold">{ui("Target Continuous Current (I)")}</Label>
                <strong className="font-mono text-primary text-sm">{current.toFixed(2)} A</strong>
              </div>
              <Slider
                value={[current]}
                min={0.1}
                max={20}
                step={0.1}
                onValueChange={(val) => setCurrent(val[0])}
                className="py-1"
              />
              <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                <span>{ui("0.1 A (Logic)")}</span>
                <span>{ui("5.0 A (Power)")}</span>
                <span>{ui("20.0 A (High Current)")}</span>
              </div>
            </div>

            {/* Temperature Rise */}
            <div className="space-y-2">
              <div className="flex justify-between items-center text-xs">
                <Label className="font-semibold">{ui("Allowable Temp Rise (ΔT)")}</Label>
                <strong className="font-mono text-amber-600 dark:text-amber-400 text-sm">+{tempRise} °C</strong>
              </div>
              <Slider
                value={[tempRise]}
                min={1}
                max={50}
                step={1}
                onValueChange={(val) => setTempRise(val[0])}
                className="py-1"
              />
              <div className="flex justify-between text-[10px] font-mono text-muted-foreground">
                <span>{ui("5°C (Conservative)")}</span>
                <span>{ui("10°C (Standard)")}</span>
                <span>{ui("30°C (High Density)")}</span>
              </div>
            </div>

            {/* Copper Layer & Thickness */}
            <div className="grid grid-cols-2 gap-3 pt-2 border-t">
              <div className="space-y-1.5">
                <Label className="text-xs">{ui("Copper Weight")}</Label>
                <Select value={copperWeight} onValueChange={setCopperWeight}>
                  <SelectTrigger className="text-xs font-mono">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="text-xs font-mono">
                    <SelectItem value="0.5">0.5 oz (17.5 µm)</SelectItem>
                    <SelectItem value="1.0">{ui("1.0 oz (35 µm / Std)")}</SelectItem>
                    <SelectItem value="2.0">{ui("2.0 oz (70 µm / Power)")}</SelectItem>
                    <SelectItem value="3.0">{ui("3.0 oz (105 µm / Heavy)")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs">{ui("Layer Placement")}</Label>
                <Select value={layerType} onValueChange={(val) => setLayerType(val as any)}>
                  <SelectTrigger className="text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="text-xs">
                    <SelectItem value="external">{ui("External (Top / Bottom)")}</SelectItem>
                    <SelectItem value="internal">{ui("Internal (Inner Planes)")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Trace Length & Ambient */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">{ui("Trace Length (mm)")}</Label>
                <Input
                  type="number"
                  min={1}
                  max={1000}
                  value={traceLength}
                  onChange={(e) => setTraceLength(Number(e.target.value))}
                  className="font-mono text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">{ui("Ambient Temp (°C)")}</Label>
                <Input
                  type="number"
                  value={ambientTemp}
                  onChange={(e) => setAmbientTemp(Number(e.target.value))}
                  className="font-mono text-xs"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Right Column: Computed Trace Sizing & Electrical Specs */}
        <div className="lg:col-span-7 space-y-6">
          <Card className="glass-card card-top-accent">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" /> {ui("Recommended Trace Geometry")}
                </span>
                <Badge variant="outline" className="font-mono text-xs">
                  {layerType === 'external' ? ui("External Layer (Air Dissipation)") : ui("Internal Layer (FR-4 Enclosed)")}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              {/* Core Output Highlight Banner */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-4 rounded-xl border bg-primary/10 border-primary/30 space-y-1">
                  <span className="text-xs text-primary font-semibold">{ui("Minimum Trace Width (Metric)")}</span>
                  <p className="font-mono font-bold text-2xl text-primary">
                    {calculations.widthMm} <span className="text-sm font-normal">mm</span>
                  </p>
                  <span className="text-[11px] text-muted-foreground block">
                    {ui("Cross-Section:")} {calculations.areaMmSq} mm²
                  </span>
                </div>

                <div className="p-4 rounded-xl border bg-teal-500/10 border-teal-500/30 space-y-1">
                  <span className="text-xs text-teal-600 dark:text-teal-400 font-semibold">{ui("Minimum Trace Width (Imperial)")}</span>
                  <p className="font-mono font-bold text-2xl text-teal-600 dark:text-teal-400">
                    {calculations.widthMils} <span className="text-sm font-normal">{ui("mils / thou")}</span>
                  </p>
                  <span className="text-[11px] text-muted-foreground block">
                    {ui("Cross-Section:")} {calculations.areaMilsSq} {ui("mils²")}
                  </span>
                </div>
              </div>

              {/* Electrical Characteristics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div className="p-3 rounded-xl border bg-muted/30 space-y-1">
                  <span className="text-[10px] text-muted-foreground">{ui("DC Resistance")}</span>
                  <p className="font-mono font-bold text-sm">{calculations.resistanceMilliOhms} mΩ</p>
                  <span className="text-[9px] text-muted-foreground">{ui("for")} {traceLength} {ui("mm run")}</span>
                </div>

                <div className="p-3 rounded-xl border bg-muted/30 space-y-1">
                  <span className="text-[10px] text-muted-foreground">{ui("Voltage Drop")}</span>
                  <p className="font-mono font-bold text-sm">{calculations.voltageDropMv} mV</p>
                  <span className="text-[9px] text-muted-foreground">{ui("at")} {current} {ui("A load")}</span>
                </div>

                <div className="p-3 rounded-xl border bg-muted/30 space-y-1">
                  <span className="text-[10px] text-muted-foreground">{ui("Power Loss")}</span>
                  <p className="font-mono font-bold text-sm">{calculations.powerLossMw} mW</p>
                  <span className="text-[9px] text-muted-foreground">{ui("Joule Heat (I²R)")}</span>
                </div>

                <div className="p-3 rounded-xl border bg-muted/30 space-y-1">
                  <span className="text-[10px] text-muted-foreground">{ui("Trace Op. Temp")}</span>
                  <p className="font-mono font-bold text-sm text-amber-600 dark:text-amber-400">{calculations.operatingTemp} °C</p>
                  <span className="text-[9px] text-muted-foreground">{ui("Ambient + ΔT")}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* IPC-2221 Clearance & Creepage Guidelines Table */}
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-500" /> {ui("IPC-2221 Minimum Electrical Clearance (Spacing)")}
              </CardTitle>
              <CardDescription className="text-xs">
                {ui("Minimum required physical spacing between copper tracks to prevent electrical arcing & dielectric breakdown.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-1">
              <div className="overflow-x-auto">
                <Table className="text-xs">
                  <TableHeader>
                    <TableRow>
                      <TableHead className="py-2">{ui("Peak Voltage")}</TableHead>
                      <TableHead className="py-2">{ui("Bare External Trace")}</TableHead>
                      <TableHead className="py-2">{ui("Conformal Coated")}</TableHead>
                      <TableHead className="py-2">{ui("Internal Layers")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {clearanceData.map((row, idx) => (
                      <TableRow key={idx} className="hover:bg-muted/40 font-mono">
                        <TableCell className="font-semibold text-foreground">{row.voltage}</TableCell>
                        <TableCell className="text-amber-600 dark:text-amber-400">{row.bareExternal}</TableCell>
                        <TableCell className="text-emerald-600 dark:text-emerald-400">{row.coatedExternal}</TableCell>
                        <TableCell className="text-primary">{row.internal}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
