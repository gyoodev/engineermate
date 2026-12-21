'use client';

import { useUiText } from '@/hooks/use-translation';
import React, { useState, useMemo } from 'react';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from '@/components/page-header';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Network, Copy, Check, Hash, Cpu, ArrowRightLeft, Radio, Binary, Sparkles, AlertCircle, ShieldCheck } from 'lucide-react';
import { ToolHelpBanner } from '@/components/tool-help-banner';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// Modbus CRC-16 Calculation (Polynomial: 0xA001)
function calculateModbusCRC16(buffer: number[]): { crc: number; lowByte: number; highByte: number; hexString: string } {
  let crc = 0xFFFF;
  for (let i = 0; i < buffer.length; i++) {
    crc ^= buffer[i];
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x0001) !== 0) {
        crc = (crc >> 1) ^ 0xA001;
      } else {
        crc = crc >> 1;
      }
    }
  }
  const lowByte = crc & 0xFF;
  const highByte = (crc >> 8) & 0xFF;
  const lowHex = lowByte.toString(16).padStart(2, '0').toUpperCase();
  const highHex = highByte.toString(16).padStart(2, '0').toUpperCase();
  return {
    crc,
    lowByte,
    highByte,
    hexString: `${lowHex} ${highHex}`,
  };
}

// Convert 2 x 16-bit registers into 32-bit data representations
function decode32BitRegisters(reg1: number, reg2: number) {
  const r1 = (reg1 || 0) & 0xFFFF;
  const r2 = (reg2 || 0) & 0xFFFF;

  const abcdBytes = [(r1 >> 8) & 0xFF, r1 & 0xFF, (r2 >> 8) & 0xFF, r2 & 0xFF];
  const cdabBytes = [(r2 >> 8) & 0xFF, r2 & 0xFF, (r1 >> 8) & 0xFF, r1 & 0xFF]; // Word Swapped
  const badcBytes = [r1 & 0xFF, (r1 >> 8) & 0xFF, r2 & 0xFF, (r2 >> 8) & 0xFF]; // Byte Swapped
  const dcbaBytes = [r2 & 0xFF, (r2 >> 8) & 0xFF, r1 & 0xFF, (r1 >> 8) & 0xFF]; // Little Endian

  function bytesToFloat(bytes: number[]): number {
    const buffer = new ArrayBuffer(4);
    const view = new DataView(buffer);
    bytes.forEach((b, idx) => view.setUint8(idx, b));
    return view.getFloat32(0, false);
  }

  function bytesToInt32(bytes: number[]): number {
    const buffer = new ArrayBuffer(4);
    const view = new DataView(buffer);
    bytes.forEach((b, idx) => view.setUint8(idx, b));
    return view.getInt32(0, false);
  }

  function bytesToUint32(bytes: number[]): number {
    const buffer = new ArrayBuffer(4);
    const view = new DataView(buffer);
    bytes.forEach((b, idx) => view.setUint8(idx, b));
    return view.getUint32(0, false);
  }

  return {
    bigEndian: {
      float: bytesToFloat(abcdBytes),
      int32: bytesToInt32(abcdBytes),
      uint32: bytesToUint32(abcdBytes),
      hex: abcdBytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' '),
    },
    wordSwapped: {
      float: bytesToFloat(cdabBytes),
      int32: bytesToInt32(cdabBytes),
      uint32: bytesToUint32(cdabBytes),
      hex: cdabBytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' '),
    },
    byteSwapped: {
      float: bytesToFloat(badcBytes),
      int32: bytesToInt32(badcBytes),
      uint32: bytesToUint32(badcBytes),
      hex: badcBytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' '),
    },
    littleEndian: {
      float: bytesToFloat(dcbaBytes),
      int32: bytesToInt32(dcbaBytes),
      uint32: bytesToUint32(dcbaBytes),
      hex: dcbaBytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' '),
    },
  };
}

export default function ModbusCalculatorPage() {
  const ui = useUiText();
  const { toast } = useToast();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Tab 1: CRC-16 & Frame Dissector
  const [hexInput, setHexInput] = useState('01 03 00 00 00 0A');

  // Tab 2: Frame Builder
  const [slaveId, setSlaveId] = useState('1');
  const [funcCode, setFuncCode] = useState('03');
  const [startAddress, setStartAddress] = useState('0');
  const [quantityOrValue, setQuantityOrValue] = useState('10');
  const [transactionId, setTransactionId] = useState('1');

  // Tab 3: Register Address Map
  const [plcRegisterInput, setPlcRegisterInput] = useState('40001');

  // Tab 4: 32-Bit Float / Word Decoder
  const [regHighInput, setRegHighInput] = useState('16896'); // 0x4200
  const [regLowInput, setRegLowInput] = useState('0'); // 0x0000 -> Float = 32.0

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    toast({ title: ui("Copied to Clipboard"), description: text });
    setTimeout(() => setCopiedKey(null), 2000);
  };

  // Parsed CRC Input
  const crcResult = useMemo(() => {
    const cleaned = hexInput.replace(/[^0-9a-fA-F]/g, '');
    const bytes: number[] = [];
    for (let i = 0; i < cleaned.length; i += 2) {
      const byteHex = cleaned.substr(i, 2);
      if (byteHex.length === 2) {
        bytes.push(parseInt(byteHex, 16));
      }
    }
    if (bytes.length === 0) return null;
    const calc = calculateModbusCRC16(bytes);
    const fullFrameWithCRC = bytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ') + ' ' + calc.hexString;

    return {
      bytesCount: bytes.length,
      crc: calc,
      fullFrame: fullFrameWithCRC,
    };
  }, [hexInput]);

  // Frame Builder Result
  const builtFrame = useMemo(() => {
    const sId = Math.min(255, Math.max(1, parseInt(slaveId, 10) || 1));
    const fn = parseInt(funcCode, 16) || 3;
    const addr = Math.min(65535, Math.max(0, parseInt(startAddress, 10) || 0));
    const qty = Math.min(65535, Math.max(0, parseInt(quantityOrValue, 10) || 1));
    const txId = Math.min(65535, Math.max(0, parseInt(transactionId, 10) || 1));

    const pduBytes = [
      sId,
      fn,
      (addr >> 8) & 0xFF,
      addr & 0xFF,
      (qty >> 8) & 0xFF,
      qty & 0xFF,
    ];

    const crc = calculateModbusCRC16(pduBytes);
    const rtuHex = pduBytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ') + ' ' + crc.hexString;

    // Modbus TCP MBAP: TxID (2B), Protocol (0x0000 2B), Length (6B), UnitID (1B) + PDU (FN, Addr, Qty)
    const tcpBytes = [
      (txId >> 8) & 0xFF,
      txId & 0xFF,
      0x00,
      0x00,
      0x00,
      0x06,
      sId,
      fn,
      (addr >> 8) & 0xFF,
      addr & 0xFF,
      (qty >> 8) & 0xFF,
      qty & 0xFF,
    ];
    const tcpHex = tcpBytes.map((b) => b.toString(16).padStart(2, '0').toUpperCase()).join(' ');

    return {
      rtu: rtuHex,
      tcp: tcpHex,
      pduLength: pduBytes.length,
      crc: crc.hexString,
    };
  }, [slaveId, funcCode, startAddress, quantityOrValue, transactionId]);

  // Register Address Calculations
  const regAddressMap = useMemo(() => {
    const rawVal = parseInt(plcRegisterInput.trim(), 10);
    if (isNaN(rawVal)) return null;

    let zeroBasedOffset = 0;
    let registerType = 'Unknown';
    let functionCode = '03 (Read Holding Registers)';

    if (rawVal >= 40001 && rawVal <= 49999) {
      zeroBasedOffset = rawVal - 40001;
      registerType = 'Holding Register (4x, Read/Write)';
      functionCode = '03 (Read) / 06 / 16 (Write)';
    } else if (rawVal >= 400001 && rawVal <= 465536) {
      zeroBasedOffset = rawVal - 400001;
      registerType = 'Holding Register Extended (6-digit)';
      functionCode = '03 (Read) / 06 / 16 (Write)';
    } else if (rawVal >= 30001 && rawVal <= 39999) {
      zeroBasedOffset = rawVal - 30001;
      registerType = 'Input Register (3x, Read-Only Analog)';
      functionCode = '04 (Read Input Registers)';
    } else if (rawVal >= 300001 && rawVal <= 365536) {
      zeroBasedOffset = rawVal - 300001;
      registerType = 'Input Register Extended (6-digit)';
      functionCode = '04 (Read Input Registers)';
    } else if (rawVal >= 10001 && rawVal <= 19999) {
      zeroBasedOffset = rawVal - 10001;
      registerType = 'Discrete Input (1x, Read-Only Digital)';
      functionCode = '02 (Read Discrete Inputs)';
    } else if (rawVal >= 1 && rawVal <= 9999) {
      zeroBasedOffset = rawVal - 1;
      registerType = 'Coil (0x, Read/Write Digital)';
      functionCode = '01 (Read) / 05 / 15 (Write)';
    } else {
      zeroBasedOffset = rawVal;
      registerType = 'Direct 0-Based Offset';
    }

    const hexOffset = '0x' + zeroBasedOffset.toString(16).padStart(4, '0').toUpperCase();

    return {
      plcRegister: rawVal,
      zeroBasedDecimal: zeroBasedOffset,
      zeroBasedHex: hexOffset,
      registerType,
      functionCode,
    };
  }, [plcRegisterInput]);

  // 32-bit float decoder
  const decodedData = useMemo(() => {
    const regH = parseInt(regHighInput.trim(), 10) || 0;
    const regL = parseInt(regLowInput.trim(), 10) || 0;
    return decode32BitRegisters(regH, regL);
  }, [regHighInput, regLowInput]);

  return (
    <div className="container mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-8 space-y-6 sm:space-y-8 max-w-7xl">
      <PageHeader>
        <div className="flex items-center gap-2 mb-1">
          <Badge className="bg-teal-500/15 text-teal-600 dark:text-teal-400 border-teal-500/30 text-xs font-semibold px-2.5 py-0.5">
            <Network className="w-3.5 h-3.5 mr-1 inline" /> {ui("Industrial Communications")}
          </Badge>
        </div>
        <PageHeaderTitle className="text-2xl sm:text-3xl font-bold tracking-tight flex items-center gap-2">
          <Radio className="w-7 h-7 text-primary" /> {ui("Modbus RTU / TCP Frame & CRC-16 Inspector")}
        </PageHeaderTitle>
        <PageHeaderDescription className="text-xs sm:text-sm text-muted-foreground">
          {ui("Dissect request frames, compute Modbus CRC-16 checksums, translate 0-based wire offsets to 1-based PLC registers, and decode 32-bit IEEE-754 Floats.")}
        </PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="modbusCalculator"
        badge="Fieldbus Communications"
        standards={["Modbus-IDA v1.1b", "EIA-485 / RS-485", "IEC 61158"]}
        howItWorks="Modbus RTU operates over RS-485 serial networks using binary byte framing with a 16-bit Cyclic Redundancy Check (CRC-16 polynomial 0xA001, seed 0xFFFF). Modbus TCP encapsulates the application protocol inside a 7-byte MBAP header over Ethernet port 502 without serial CRC."
        howToUse={[
          "CRC-16 & Frame Dissector: Paste raw hex message bytes to calculate checksum and generate ready-to-transmit RTU packets.",
          "Frame Builder: Select Function Code (01, 02, 03, 04, 05, 06, 16), Slave ID, and Register Address to build valid RTU & TCP packet strings.",
          "Register Addressing: Convert between 1-based PLC / SCADA tag addresses (40001, 30001, 00001) and raw 0-based wire hex offsets (0x0000).",
          "32-Bit Float Decoder: Combine two 16-bit holding registers into IEEE-754 Single Precision Floats across Big-Endian, Little-Endian, and Byte-Swapped formats."
        ]}
        formula="CRC-16/Modbus: Poly = 0xA001 (0x8005 reversed), Init = 0xFFFF, Low Byte First (LSB then MSB)"
        tips={[
          "Modbus RTU requires 3.5 character times of silent bus idle between consecutive frames.",
          "RS-485 buses require 120Ω termination resistors at both physical line ends to eliminate signal reflections."
        ]}
      />

      <Tabs defaultValue="builder" className="w-full space-y-6">
        <TabsList className="grid grid-cols-2 md:grid-cols-4 w-full h-auto p-1 glass-card gap-1">
          <TabsTrigger value="builder" className="text-xs py-2 gap-1.5">
            <Cpu className="w-3.5 h-3.5" /> {ui("Frame Builder")}
          </TabsTrigger>
          <TabsTrigger value="crc" className="text-xs py-2 gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" /> {ui("CRC-16 Checksum")}
          </TabsTrigger>
          <TabsTrigger value="addressing" className="text-xs py-2 gap-1.5">
            <ArrowRightLeft className="w-3.5 h-3.5" /> {ui("Register Addressing")}
          </TabsTrigger>
          <TabsTrigger value="decoder" className="text-xs py-2 gap-1.5">
            <Binary className="w-3.5 h-3.5" /> {ui("32-Bit Float Decoder")}
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Frame Builder */}
        <TabsContent value="builder" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <Card className="lg:col-span-6 glass-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-primary" /> {ui("Request Frame Parameters")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {ui("Configure Modbus slave node and target register parameters.")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">{ui("Slave / Unit ID (1 - 247)")}</Label>
                    <Input
                      type="number"
                      min={1}
                      max={247}
                      value={slaveId}
                      onChange={(e) => setSlaveId(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">{ui("TCP Transaction ID")}</Label>
                    <Input
                      type="number"
                      min={1}
                      max={65535}
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      className="font-mono text-xs"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label className="text-xs">{ui("Function Code (FC)")}</Label>
                  <Select value={funcCode} onValueChange={setFuncCode}>
                    <SelectTrigger className="text-xs font-mono">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="text-xs font-mono">
                      <SelectItem value="01">{ui("0x01 - Read Coils (0x / Boolean)")}</SelectItem>
                      <SelectItem value="02">{ui("0x02 - Read Discrete Inputs (1x / Digital In)")}</SelectItem>
                      <SelectItem value="03">{ui("0x03 - Read Holding Registers (4x / Word)")}</SelectItem>
                      <SelectItem value="04">{ui("0x04 - Read Input Registers (3x / Analog In)")}</SelectItem>
                      <SelectItem value="05">{ui("0x05 - Write Single Coil (0x)")}</SelectItem>
                      <SelectItem value="06">{ui("0x06 - Write Single Holding Register (4x)")}</SelectItem>
                      <SelectItem value="10">{ui("0x10 (16) - Write Multiple Registers (4x)")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs">{ui("0-Based Start Address (Dec)")}</Label>
                    <Input
                      type="number"
                      min={0}
                      max={65535}
                      value={startAddress}
                      onChange={(e) => setStartAddress(e.target.value)}
                      className="font-mono text-xs"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      {ui("Hex: 0x")}{((parseInt(startAddress, 10) || 0)).toString(16).padStart(4, '0').toUpperCase()}
                    </p>
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">{ui("Quantity / Value to Write")}</Label>
                    <Input
                      type="number"
                      min={1}
                      max={65535}
                      value={quantityOrValue}
                      onChange={(e) => setQuantityOrValue(e.target.value)}
                      className="font-mono text-xs"
                    />
                    <p className="text-[10px] text-muted-foreground">
                      {ui("Hex: 0x")}{((parseInt(quantityOrValue, 10) || 0)).toString(16).padStart(4, '0').toUpperCase()}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="lg:col-span-6 glass-card card-top-accent">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" /> {ui("Generated Packet Frames")}
                </CardTitle>
                <CardDescription className="text-xs">
                  {ui("Ready-to-transmit serial RS-485 byte stream and Ethernet TCP ADU.")}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* RTU Frame */}
                <div className="p-3 rounded-xl border bg-muted/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Badge className="bg-primary/10 text-primary text-[10px]">{ui("Modbus RTU (Serial RS-485)")}</Badge>
                      <span className="text-[10px] text-muted-foreground">{ui("with CRC-16 (")}{builtFrame.crc})</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(builtFrame.rtu, 'rtu')}
                      className="h-6 text-xs gap-1 px-2"
                    >
                      {copiedKey === 'rtu' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span className="text-[10px]">{ui("Copy")}</span>
                    </Button>
                  </div>
                  <pre className="font-mono text-xs font-bold text-primary bg-background/80 p-2.5 rounded-lg overflow-x-auto tracking-widest">
                    {builtFrame.rtu}
                  </pre>
                </div>

                {/* TCP Frame */}
                <div className="p-3 rounded-xl border bg-muted/40 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <Badge className="bg-teal-500/10 text-teal-600 dark:text-teal-400 text-[10px]">{ui("Modbus TCP / IP (Port 502)")}</Badge>
                      <span className="text-[10px] text-muted-foreground">MBAP Header + PDU</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(builtFrame.tcp, 'tcp')}
                      className="h-6 text-xs gap-1 px-2"
                    >
                      {copiedKey === 'tcp' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span className="text-[10px]">{ui("Copy")}</span>
                    </Button>
                  </div>
                  <pre className="font-mono text-xs font-bold text-teal-600 dark:text-teal-400 bg-background/80 p-2.5 rounded-lg overflow-x-auto tracking-widest">
                    {builtFrame.tcp}
                  </pre>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab 2: CRC-16 Checksum */}
        <TabsContent value="crc" className="space-y-6">
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-primary" /> {ui("Modbus CRC-16 Calculator")}
              </CardTitle>
              <CardDescription className="text-xs">
                {ui("Enter or paste hex byte message to compute standard Modbus CRC-16 (Polynomial 0xA001).")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs">{ui("Hex Bytes (Space or continuous format)")}</Label>
                <Input
                  value={hexInput}
                  onChange={(e) => setHexInput(e.target.value)}
                  placeholder="e.g., 01 03 00 00 00 0A"
                  className="font-mono text-xs tracking-wider"
                />
              </div>

              {crcResult && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
                  <div className="p-3 rounded-xl border bg-muted/30 space-y-1">
                    <span className="text-[10px] text-muted-foreground">{ui("Payload Size")}</span>
                    <p className="font-mono font-bold text-sm">{crcResult.bytesCount} {ui("Bytes")}</p>
                  </div>
                  <div className="p-3 rounded-xl border bg-primary/10 border-primary/20 space-y-1">
                    <span className="text-[10px] text-primary">{ui("CRC-16 Bytes (LSB MSB)")}</span>
                    <p className="font-mono font-bold text-base text-primary">{crcResult.crc.hexString}</p>
                  </div>
                  <div className="p-3 rounded-xl border bg-muted/30 space-y-1">
                    <span className="text-[10px] text-muted-foreground">{ui("CRC Integer Value")}</span>
                    <p className="font-mono font-bold text-sm">0x{crcResult.crc.crc.toString(16).toUpperCase()} ({crcResult.crc.crc})</p>
                  </div>
                </div>
              )}

              {crcResult && (
                <div className="p-3 rounded-xl border bg-background/60 space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-semibold">{ui("Complete RTU Packet (Payload + CRC):")}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => copyToClipboard(crcResult.fullFrame, 'fullFrame')}
                      className="h-6 text-xs gap-1"
                    >
                      {copiedKey === 'fullFrame' ? <Check className="w-3 h-3 text-emerald-500" /> : <Copy className="w-3 h-3" />}
                      <span className="text-[10px]">{ui("Copy Full Frame")}</span>
                    </Button>
                  </div>
                  <pre className="font-mono text-xs text-primary font-bold tracking-widest overflow-x-auto p-2 bg-muted/40 rounded">
                    {crcResult.fullFrame}
                  </pre>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Register Addressing */}
        <TabsContent value="addressing" className="space-y-6">
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <ArrowRightLeft className="w-4 h-4 text-primary" /> {ui("Modbus Register Map & Offset Translator")}
              </CardTitle>
              <CardDescription className="text-xs">
                {ui("Translate PLC / SCADA tag register numbers (e.g. 40001, 30001, 00001) into raw 0-based protocol wire addresses.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="max-w-md space-y-1.5">
                <Label className="text-xs">{ui("Enter PLC Tag Register (e.g., 40001, 40100, 30005, 00016)")}</Label>
                <Input
                  value={plcRegisterInput}
                  onChange={(e) => setPlcRegisterInput(e.target.value)}
                  className="font-mono text-xs"
                />
              </div>

              {regAddressMap && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
                  <div className="p-3.5 rounded-xl border bg-muted/30 space-y-1">
                    <span className="text-[10px] text-muted-foreground">{ui("Register Type")}</span>
                    <p className="font-semibold text-xs text-primary">{regAddressMap.registerType}</p>
                  </div>
                  <div className="p-3.5 rounded-xl border bg-muted/30 space-y-1">
                    <span className="text-[10px] text-muted-foreground">{ui("Applicable Function Codes")}</span>
                    <p className="font-mono text-xs font-semibold">{regAddressMap.functionCode}</p>
                  </div>
                  <div className="p-3.5 rounded-xl border bg-primary/10 border-primary/20 space-y-1">
                    <span className="text-[10px] text-primary">{ui("0-Based Wire Offset (Dec)")}</span>
                    <p className="font-mono font-bold text-lg text-primary">{regAddressMap.zeroBasedDecimal}</p>
                  </div>
                  <div className="p-3.5 rounded-xl border bg-primary/10 border-primary/20 space-y-1">
                    <span className="text-[10px] text-primary">{ui("0-Based Wire Offset (Hex)")}</span>
                    <p className="font-mono font-bold text-lg text-primary">{regAddressMap.zeroBasedHex}</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: 32-Bit Float Decoder */}
        <TabsContent value="decoder" className="space-y-6">
          <Card className="glass-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Binary className="w-4 h-4 text-primary" /> {ui("32-Bit Float & Double-Word Endianness Decoder")}
              </CardTitle>
              <CardDescription className="text-xs">
                {ui("Combine two 16-bit Modbus holding registers into 32-bit Floating Point and Integer values.")}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-lg">
                <div className="space-y-1.5">
                  <Label className="text-xs">{ui("Register 1 / High Word (Dec: 0 - 65535)")}</Label>
                  <Input
                    type="number"
                    value={regHighInput}
                    onChange={(e) => setRegHighInput(e.target.value)}
                    className="font-mono text-xs"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    {ui("Hex: 0x")}{((parseInt(regHighInput, 10) || 0)).toString(16).padStart(4, '0').toUpperCase()}
                  </p>
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs">{ui("Register 2 / Low Word (Dec: 0 - 65535)")}</Label>
                  <Input
                    type="number"
                    value={regLowInput}
                    onChange={(e) => setRegLowInput(e.target.value)}
                    className="font-mono text-xs"
                  />
                  <p className="text-[10px] text-muted-foreground">
                    {ui("Hex: 0x")}{((parseInt(regLowInput, 10) || 0)).toString(16).padStart(4, '0').toUpperCase()}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                {/* Big Endian (ABCD) */}
                <div className="p-3.5 rounded-xl border bg-muted/30 space-y-2">
                  <div className="flex justify-between items-center">
                    <Badge className="text-[10px] bg-primary/10 text-primary">{ui("Big-Endian (ABCD / Standard)")}</Badge>
                    <span className="font-mono text-[10px] text-muted-foreground">{decodedData.bigEndian.hex}</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <p><span className="text-muted-foreground">Float32:</span> <strong className="font-mono text-primary text-sm">{decodedData.bigEndian.float.toPrecision(6)}</strong></p>
                    <p><span className="text-muted-foreground">Int32:</span> <strong className="font-mono">{decodedData.bigEndian.int32}</strong></p>
                    <p><span className="text-muted-foreground">UInt32:</span> <strong className="font-mono">{decodedData.bigEndian.uint32}</strong></p>
                  </div>
                </div>

                {/* Word Swapped (CDAB) */}
                <div className="p-3.5 rounded-xl border bg-muted/30 space-y-2">
                  <div className="flex justify-between items-center">
                    <Badge className="text-[10px] bg-teal-500/10 text-teal-600 dark:text-teal-400">{ui("Word-Swapped (CDAB / Modicon)")}</Badge>
                    <span className="font-mono text-[10px] text-muted-foreground">{decodedData.wordSwapped.hex}</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <p><span className="text-muted-foreground">Float32:</span> <strong className="font-mono text-teal-600 dark:text-teal-400 text-sm">{decodedData.wordSwapped.float.toPrecision(6)}</strong></p>
                    <p><span className="text-muted-foreground">Int32:</span> <strong className="font-mono">{decodedData.wordSwapped.int32}</strong></p>
                    <p><span className="text-muted-foreground">UInt32:</span> <strong className="font-mono">{decodedData.wordSwapped.uint32}</strong></p>
                  </div>
                </div>

                {/* Byte Swapped (BADC) */}
                <div className="p-3.5 rounded-xl border bg-muted/30 space-y-2">
                  <div className="flex justify-between items-center">
                    <Badge className="text-[10px] bg-amber-500/10 text-amber-600 dark:text-amber-400">{ui("Byte-Swapped (BADC)")}</Badge>
                    <span className="font-mono text-[10px] text-muted-foreground">{decodedData.byteSwapped.hex}</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <p><span className="text-muted-foreground">Float32:</span> <strong className="font-mono text-amber-600 dark:text-amber-400 text-sm">{decodedData.byteSwapped.float.toPrecision(6)}</strong></p>
                    <p><span className="text-muted-foreground">Int32:</span> <strong className="font-mono">{decodedData.byteSwapped.int32}</strong></p>
                    <p><span className="text-muted-foreground">UInt32:</span> <strong className="font-mono">{decodedData.byteSwapped.uint32}</strong></p>
                  </div>
                </div>

                {/* Little Endian (DCBA) */}
                <div className="p-3.5 rounded-xl border bg-muted/30 space-y-2">
                  <div className="flex justify-between items-center">
                    <Badge className="text-[10px] bg-purple-500/10 text-purple-600 dark:text-purple-400">{ui("Little-Endian (DCBA / Intel)")}</Badge>
                    <span className="font-mono text-[10px] text-muted-foreground">{decodedData.littleEndian.hex}</span>
                  </div>
                  <div className="space-y-1 text-xs">
                    <p><span className="text-muted-foreground">Float32:</span> <strong className="font-mono text-purple-600 dark:text-purple-400 text-sm">{decodedData.littleEndian.float.toPrecision(6)}</strong></p>
                    <p><span className="text-muted-foreground">Int32:</span> <strong className="font-mono">{decodedData.littleEndian.int32}</strong></p>
                    <p><span className="text-muted-foreground">UInt32:</span> <strong className="font-mono">{decodedData.littleEndian.uint32}</strong></p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
