'use client';

import { useUiText } from '@/hooks/use-translation';
import React, { useState, useMemo } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Cpu, Hash, Sparkles, Layers, Box, Info, Check, Copy } from 'lucide-react';
import { ToolHelpBanner } from '@/components/tool-help-banner';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

// EIA-96 2-Digit Base Values Map
const EIA96_VALUES: Record<string, number> = {
  '01': 100, '02': 102, '03': 105, '04': 107, '05': 110, '06': 113, '07': 115, '08': 118, '09': 121, '10': 124,
  '11': 127, '12': 130, '13': 133, '14': 137, '15': 140, '16': 143, '17': 147, '18': 150, '19': 154, '20': 158,
  '21': 162, '22': 165, '23': 169, '24': 174, '25': 178, '26': 182, '27': 187, '28': 191, '29': 196, '30': 200,
  '31': 205, '32': 210, '33': 215, '34': 221, '35': 226, '36': 232, '37': 237, '38': 243, '39': 249, '40': 255,
  '41': 261, '42': 267, '43': 274, '44': 280, '45': 287, '46': 294, '47': 301, '48': 309, '49': 316, '50': 324,
  '51': 332, '52': 340, '53': 348, '54': 357, '55': 365, '56': 374, '57': 383, '58': 392, '59': 402, '60': 412,
  '61': 422, '62': 432, '63': 442, '64': 453, '65': 464, '66': 475, '67': 487, '68': 499, '69': 511, '70': 523,
  '71': 536, '72': 549, '73': 562, '74': 576, '75': 590, '76': 604, '77': 619, '78': 634, '79': 649, '80': 665,
  '81': 681, '82': 698, '83': 715, '84': 732, '85': 750, '86': 768, '87': 787, '88': 806, '89': 825, '90': 845,
  '91': 866, '92': 887, '93': 909, '94': 931, '95': 953, '96': 976,
};

// EIA-96 Multipliers
const EIA96_MULTIPLIERS: Record<string, number> = {
  Z: 0.001,
  Y: 0.01,
  X: 0.1,
  S: 0.1, // alternative
  A: 1,
  B: 10,
  H: 10,  // alternative
  C: 100,
  D: 1000,
  E: 10000,
  F: 100000,
};

function formatResistance(ohms: number): string {
  if (ohms >= 1_000_000) {
    return `${Number((ohms / 1_000_000).toFixed(3))} MΩ (Megaohms)`;
  }
  if (ohms >= 1_000) {
    return `${Number((ohms / 1_000).toFixed(3))} kΩ (Kilohms)`;
  }
  if (ohms >= 1) {
    return `${Number(ohms.toFixed(3))} Ω (Ohms)`;
  }
  return `${Number((ohms * 1000).toFixed(3))} mΩ (Milliohms)`;
}

export default function SmdCodeCalculatorPage() {
  const ui = useUiText();
  // Resistor Code Input
  const [resistorCode, setResistorCode] = useState('103');
  // Capacitor Code Input
  const [capacitorCode, setCapacitorCode] = useState('104');

  // Decode Resistor Code
  const decodedResistor = useMemo(() => {
    const code = resistorCode.trim().toUpperCase();
    if (!code) return null;

    // 1. Zero ohm jumper
    if (code === '0' || code === '00' || code === '000' || code === '0000' || code === '0R' || code === '0R0' || code === '0R00') {
      return {
        type: 'Zero-Ohm Jumper / Link',
        resistance: '0 Ω (0.000 Ω)',
        tolerance: '±5% (or unrated link)',
        rawOhms: 0,
        explanation: 'Used as a zero-ohm bridge or jumper link in place of zero-resistance wire.',
      };
    }

    // 2. R Decimal Notation (e.g. 4R7, R050, 0R22, 2R2)
    if (code.includes('R') || code.includes('K') || code.includes('M')) {
      let multiplier = 1;
      let char = 'R';
      if (code.includes('K')) {
        multiplier = 1000;
        char = 'K';
      } else if (code.includes('M')) {
        multiplier = 1000000;
        char = 'M';
      }

      const parts = code.split(char);
      const wholePart = parts[0] ? parseFloat(parts[0]) : 0;
      const fracPart = parts[1] ? parseFloat('0.' + parts[1]) : 0;
      const totalOhms = (wholePart + fracPart) * multiplier;

      return {
        type: 'Decimal Multiplier Notation',
        resistance: formatResistance(totalOhms),
        tolerance: '±1% to ±5%',
        rawOhms: totalOhms,
        explanation: `Letter '${char}' acts as the decimal point (${wholePart}.${parts[1] || '0'}) with multiplier ×${multiplier}.`,
      };
    }

    // 3. EIA-96 (3-character: 2 digits + 1 letter, e.g. 01C, 68X, 01Y)
    if (code.length === 3 && /^[0-9]{2}[A-Z]$/.test(code)) {
      const codeDigits = code.substring(0, 2);
      const letter = code.charAt(2);
      const base = EIA96_VALUES[codeDigits];
      const mult = EIA96_MULTIPLIERS[letter];

      if (base !== undefined && mult !== undefined) {
        const totalOhms = base * mult;
        return {
          type: 'EIA-96 Precision SMD Standard',
          resistance: formatResistance(totalOhms),
          tolerance: '±1% (Precision Metal Film)',
          rawOhms: totalOhms,
          explanation: `Digits '${codeDigits}' indicate base value ${base}; Suffix '${letter}' represents multiplier ×${mult}.`,
        };
      }
    }

    // 4. Standard 3-Digit Code (e.g. 103 = 10 * 10^3 = 10k)
    if (/^[0-9]{3}$/.test(code)) {
      const significant = parseInt(code.substring(0, 2), 10);
      const exponent = parseInt(code.charAt(2), 10);
      const totalOhms = significant * Math.pow(10, exponent);

      return {
        type: 'Standard 3-Digit SMD Code',
        resistance: formatResistance(totalOhms),
        tolerance: '±5% (Standard Thick Film)',
        rawOhms: totalOhms,
        explanation: `Significant digits: ${significant}; Multiplier: 10^${exponent} (×${Math.pow(10, exponent)}).`,
      };
    }

    // 5. Standard 4-Digit Code (e.g. 4702 = 470 * 10^2 = 47k)
    if (/^[0-9]{4}$/.test(code)) {
      const significant = parseInt(code.substring(0, 3), 10);
      const exponent = parseInt(code.charAt(3), 10);
      const totalOhms = significant * Math.pow(10, exponent);

      return {
        type: 'Precision 4-Digit SMD Code',
        resistance: formatResistance(totalOhms),
        tolerance: '±1% (Precision 4-Digit)',
        rawOhms: totalOhms,
        explanation: `Significant digits: ${significant}; Multiplier: 10^${exponent} (×${Math.pow(10, exponent)}).`,
      };
    }

    return null;
  }, [resistorCode]);

  // Decode Capacitor Code
  const decodedCapacitor = useMemo(() => {
    const code = capacitorCode.trim().toUpperCase();
    if (!code) return null;

    // Standard 3-Digit Code in picofarads (pF)
    if (/^[0-9]{3}$/.test(code)) {
      const significant = parseInt(code.substring(0, 2), 10);
      const exponent = parseInt(code.charAt(2), 10);
      const pF = significant * Math.pow(10, exponent);
      const nF = pF / 1000;
      const uF = pF / 1000000;

      return {
        pF: `${pF.toLocaleString()} pF`,
        nF: `${Number(nF.toFixed(4))} nF`,
        uF: `${Number(uF.toFixed(6))} µF`,
        rawPf: pF,
        explanation: `Base digits ${significant} × 10^${exponent} pF.`,
      };
    }

    // Direct decimal (e.g. 0.1uF, 10nF)
    return null;
  }, [capacitorCode]);

  // SMD Package sizes reference table
  const packageSizes = [
    { imperial: '0201', metric: '0603', lengthMm: '0.6 mm', widthMm: '0.3 mm', power: '1/20 W (50 mW)', voltage: '25 V' },
    { imperial: '0402', metric: '1005', lengthMm: '1.0 mm', widthMm: '0.5 mm', power: '1/16 W (62.5 mW)', voltage: '50 V' },
    { imperial: '0603', metric: '1608', lengthMm: '1.6 mm', widthMm: '0.8 mm', power: '1/10 W (100 mW)', voltage: '75 V' },
    { imperial: '0805', metric: '2012', lengthMm: '2.0 mm', widthMm: '1.25 mm', power: '1/8 W (125 mW)', voltage: '150 V' },
    { imperial: '1206', metric: '3216', lengthMm: '3.2 mm', widthMm: '1.6 mm', power: '1/4 W (250 mW)', voltage: '200 V' },
    { imperial: '1210', metric: '3225', lengthMm: '3.2 mm', widthMm: '2.5 mm', power: '1/2 W (500 mW)', voltage: '200 V' },
    { imperial: '2010', metric: '5025', lengthMm: '5.0 mm', widthMm: '2.5 mm', power: '3/4 W (750 mW)', voltage: '200 V' },
    { imperial: '2512', metric: '6432', lengthMm: '6.4 mm', widthMm: '3.2 mm', power: '1.0 W (1000 mW)', voltage: '250 V' },
  ];

  return (
    <div className="container mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8 max-w-7xl">
      <PageHeader>
        <div className="flex items-center gap-2 mb-1">
          <Badge className="bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/30 text-xs font-semibold px-2.5 py-0.5">
            <Cpu className="w-3.5 h-3.5 mr-1 inline" /> {ui("Hardware & PCB Assembly")}
          </Badge>
        </div>
        <PageHeaderTitle className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
          <Hash className="w-7 h-7 text-primary" /> {ui("SMD Component Code & EIA-96 Package Decoder")}
        </PageHeaderTitle>
        <PageHeaderDescription className="text-xs sm:text-sm text-muted-foreground">
          {ui("Decode 3-digit, 4-digit, and EIA-96 precision SMD resistor codes, ceramic/tantalum capacitor markings, and reference standard SMD package footprints.")}
        </PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="smdDecoder"
        badge="SMD Package &amp; EIA Codes"
        standards={["EIA-96", "EIA-RS-198", "IPC-SM-782"]}
        howItWorks="Surface-mount devices (SMD/SMT) use compact marking codes due to physical size limitations. 3-digit codes (±5%) use 2 significant digits plus a power of 10 multiplier; 4-digit codes (±1%) use 3 digits plus multiplier; EIA-96 uses a 2-digit index from the 96-value decade plus a multiplier letter (Z, Y, X, A, B, C, D, E, F)."
        howToUse={[
          "SMD Resistors: Type 3-digit (e.g. 103), 4-digit (e.g. 4702), decimal notation (e.g. 4R7, R050), or EIA-96 codes (e.g. 01C, 68X).",
          "SMD Capacitors: Enter 3-digit capacitor markings (e.g. 104) to calculate value in pF, nF, and µF.",
          "SMD Footprints: Consult the package dimension reference table to identify component wattage, working voltage, and pad geometry."
        ]}
        formula="3-Digit: (D1 D2) × 10^D3 Ω | 4-Digit: (D1 D2 D3) × 10^D4 Ω | EIA-96: Base(Index) × Multiplier"
        tips={[
          "Letter 'R' represents a decimal point for fractional ohm values: e.g. R050 = 0.050 Ω (50 mΩ current sense resistor).",
          "0805 and 0603 are the most common package sizes for industrial embedded controls and PLC sub-boards."
        ]}
      />

      <Tabs defaultValue="resistor" className="w-full space-y-6">
        <TabsList className="grid grid-cols-3 w-full max-w-md h-auto p-1 glass-card gap-1">
          <TabsTrigger value="resistor" className="text-xs py-2 gap-1.5">
            <Hash className="w-3.5 h-3.5" /> {ui("SMD Resistor")}
          </TabsTrigger>
          <TabsTrigger value="capacitor" className="text-xs py-2 gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> {ui("SMD Capacitor")}
          </TabsTrigger>
          <TabsTrigger value="packages" className="text-xs py-2 gap-1.5">
            <Box className="w-3.5 h-3.5" /> {ui("Package Sizes")}
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: SMD Resistor Decoder */}
        <TabsContent value="resistor" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-5 glass-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Hash className="w-4 h-4 text-primary" /> {ui("Enter Resistor Marking")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {ui("Supports 3-digit, 4-digit, R-notation, and EIA-96 codes.")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">{ui("SMD Resistor Top Marking Code")}</Label>
                  <Input
                    value={resistorCode}
                    onChange={(e) => setResistorCode(e.target.value)}
                    placeholder="e.g. 103, 4702, 01C, 4R7, R050"
                    className="font-mono text-base font-bold tracking-widest uppercase"
                  />
                </div>

                {/* Quick Example Presets */}
                <div className="space-y-2 pt-2 border-t">
                  <Label className="text-xs text-muted-foreground">{ui("Quick Presets:")}</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {['103', '472', '1001', '4702', '01C', '68X', '4R7', 'R050', '0R0'].map((preset) => (
                      <Button
                        key={preset}
                        variant="outline"
                        size="sm"
                        onClick={() => setResistorCode(preset)}
                        className="h-7 text-xs font-mono px-2"
                      >
                        {preset}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7 glass-card card-top-accent">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" /> {ui("Decoded Resistance Value")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {decodedResistor ? (
                  <div className="space-y-4">
                    {/* Primary Highlight */}
                    <div className="p-4 rounded-xl border bg-primary/10 border-primary/30 space-y-1">
                      <span className="text-xs text-primary font-semibold">{ui("Nominal Resistance Value")}</span>
                      <p className="font-mono font-bold text-2xl sm:text-3xl text-primary">
                        {decodedResistor.resistance}
                      </p>
                      <span className="text-xs text-muted-foreground block">
                        {ui("Tolerance:")} <strong className="text-foreground">{decodedResistor.tolerance}</strong>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl border bg-muted/30 space-y-1">
                        <span className="text-[10px] text-muted-foreground">{ui("Encoding Format")}</span>
                        <p className="font-semibold text-xs text-foreground">{decodedResistor.type}</p>
                      </div>
                      <div className="p-3 rounded-xl border bg-muted/30 space-y-1">
                        <span className="text-[10px] text-muted-foreground">{ui("Absolute Value (Ohms)")}</span>
                        <p className="font-mono font-bold text-xs text-foreground">{decodedResistor.rawOhms} Ω</p>
                      </div>
                    </div>

                    <div className="p-3 rounded-xl border bg-background/60 text-xs text-muted-foreground space-y-1">
                      <span className="font-semibold text-foreground">{ui("Formula Breakdown:")}</span>
                      <p>{decodedResistor.explanation}</p>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center text-muted-foreground">
                    <p className="text-xs">{ui("Invalid or unrecognized SMD code. Enter a standard 3-digit, 4-digit, or EIA-96 code.")}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: SMD Capacitor Decoder */}
        <TabsContent value="capacitor" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-5 glass-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" /> {ui("SMD Capacitor Marking")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {ui("Enter 3-digit EIA capacitor code (e.g. 104, 221, 475).")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label className="text-xs">{ui("Capacitor 3-Digit Code")}</Label>
                  <Input
                    value={capacitorCode}
                    onChange={(e) => setCapacitorCode(e.target.value)}
                    placeholder="e.g. 104"
                    className="font-mono text-base font-bold tracking-widest"
                  />
                </div>

                <div className="space-y-2 pt-2 border-t">
                  <Label className="text-xs text-muted-foreground">{ui("Common Presets:")}</Label>
                  <div className="flex flex-wrap gap-1.5">
                    {['101', '102', '103', '104', '105', '473', '475', '224'].map((preset) => (
                      <Button
                        key={preset}
                        variant="outline"
                        size="sm"
                        onClick={() => setCapacitorCode(preset)}
                        className="h-7 text-xs font-mono px-2"
                      >
                        {preset}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-7 glass-card card-top-accent">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" /> {ui("Capacitance Equivalencies")}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {decodedCapacitor ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                    <div className="p-4 rounded-xl border bg-primary/10 border-primary/30 space-y-1">
                      <span className="text-[10px] text-primary font-semibold">{ui("Microfarads (µF)")}</span>
                      <p className="font-mono font-bold text-xl text-primary">{decodedCapacitor.uF}</p>
                    </div>
                    <div className="p-4 rounded-xl border bg-teal-500/10 border-teal-500/30 space-y-1">
                      <span className="text-[10px] text-teal-600 dark:text-teal-400 font-semibold">{ui("Nanofarads (nF)")}</span>
                      <p className="font-mono font-bold text-xl text-teal-600 dark:text-teal-400">{decodedCapacitor.nF}</p>
                    </div>
                    <div className="p-4 rounded-xl border bg-muted/30 space-y-1">
                      <span className="text-[10px] text-muted-foreground">{ui("Picofarads (pF)")}</span>
                      <p className="font-mono font-bold text-xl text-foreground">{decodedCapacitor.pF}</p>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center text-muted-foreground">
                    <p className="text-xs">{ui("Enter a valid 3-digit capacitor code.")}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 3: Package Sizes Reference Table */}
        <TabsContent value="packages" className="space-y-6">
          <Card className="glass-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-base flex items-center gap-2">
                <Box className="w-4 h-4 text-primary" /> {ui("Standard SMD Footprint Dimensions & Power Ratings")}
              </CardTitle>
              <CardDescription className="text-xs">
                {ui("Imperial vs Metric SMD package specifications, typical power limits, and max working voltages.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-2">
              <div className="overflow-x-auto">
                <Table className="text-xs font-mono">
                  <TableHeader>
                    <TableRow>
                      <TableHead>{ui("Imperial")}</TableHead>
                      <TableHead>{ui("Metric (mm)")}</TableHead>
                      <TableHead>{ui("Length (L)")}</TableHead>
                      <TableHead>{ui("Width (W)")}</TableHead>
                      <TableHead>{ui("Typical Power Rating")}</TableHead>
                      <TableHead>{ui("Working Voltage")}</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {packageSizes.map((pkg, idx) => (
                      <TableRow key={idx} className="hover:bg-muted/40">
                        <TableCell className="font-bold text-primary">{pkg.imperial}</TableCell>
                        <TableCell className="text-foreground">{pkg.metric}</TableCell>
                        <TableCell>{pkg.lengthMm}</TableCell>
                        <TableCell>{pkg.widthMm}</TableCell>
                        <TableCell className="text-amber-600 dark:text-amber-400 font-semibold">{pkg.power}</TableCell>
                        <TableCell className="text-muted-foreground">{pkg.voltage}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
