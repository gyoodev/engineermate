
'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Cpu, ChevronsRight } from 'lucide-react';
import { useUiText, useTranslation } from '@/hooks/use-translation';
import { ToolHelpBanner } from '@/components/tool-help-banner';

const formSchema = z.object({
  address: z.string().min(1, 'Address is required'),
});

const decToHex = (d: number) => "0x" + d.toString(16).toUpperCase();
const decToBin = (d: number) => "0b" + d.toString(2);
const hexToDec = (h: string) => parseInt(h, 16);
const binToDec = (b: string) => parseInt(b, 2);


export default function PlcIoPage() {
  const ui = useUiText();
  const { t } = useTranslation('tools');
  const [result, setResult] = useState<{ dec: number; hex: string; bin: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      address: '',
    },
  });

  function onSubmit(values: z.infer<typeof formSchema>) {
    const { address } = values;
    let decValue: number;

    try {
        setError(null);
        if (address.startsWith('0x')) {
            decValue = hexToDec(address);
        } else if (address.startsWith('0b')) {
            decValue = binToDec(address);
        } else {
            decValue = parseInt(address, 10);
            if (isNaN(decValue)) throw new Error(t('plcIo.invalidInput'));
        }

        if (isNaN(decValue)) throw new Error(t('plcIo.invalidInput'));

        setResult({
            dec: decValue,
            hex: decToHex(decValue),
            bin: decToBin(decValue),
        });
    } catch(e: any) {
        setError(e.message || t('plcIo.conversionError'));
        setResult(null);
    }
  }

  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Cpu className="w-8 h-8 mr-2 inline-block" />
          {t('plcIo.title')}
        </PageHeaderTitle>
        <PageHeaderDescription>{t('plcIo.description')}</PageHeaderDescription>
      </PageHeader>

      <ToolHelpBanner
        toolKey="plcIo"
        badge="PLC Memory &amp; Radix"
        standards={["IEC 61131-3", "Modbus RTU/TCP"]}
        howItWorks="Industrial controllers (Siemens, Rockwell, Schneider, Mitsubishi) address physical I/O and data registers in binary bits, 8-bit bytes, 16-bit words, and 32-bit double words. This tool converts memory offsets and register values between Decimal, Hexadecimal (0x), and Binary (0b)."
        howToUse={[
          "Input the PLC register, tag offset, or bitmask in Decimal (e.g. 255), Hex (e.g. 0xFF), or Binary (0b11111111).",
          "Click Convert to view the synchronized representation across all bases.",
          "Use the binary bit pattern for digital I/O card diagnosis and hex values for Modbus/SCADA register mapping."
        ]}
        formula="Binary (Base 2) ↔ Hexadecimal (Base 16: 4 bits/nibble) ↔ Decimal (Base 10)"
        tips={[
          "Prefix hexadecimal values with '0x' and binary values with '0b'.",
          "A single 16-bit PLC word (INT/WORD) spans 0 to 65,535 in unsigned decimal (0x0000 to 0xFFFF)."
        ]}
      />

      <Card>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
            <CardHeader>
              <CardTitle>{t('plcIo.inputAddress')}</CardTitle>
            </CardHeader>
            <CardContent>
              <FormField
                control={form.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('plcIo.addressLabel')}</FormLabel>
                    <FormControl>
                      <Input placeholder={ui("e.g., 255, 0xFF, or 0b11111111")} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </CardContent>
            <CardFooter className="flex-col items-start gap-4">
              <Button type="submit">{t('plcIo.convert')}</Button>
              {error && <p className="text-destructive">{error}</p>}
              {result && (
                <Card className="w-full bg-muted/50">
                  <CardHeader>
                    <CardTitle>{t('result')}</CardTitle>
                  </CardHeader>
                  <CardContent className="font-code text-lg space-y-2">
                    <p><strong>{t('plcIo.decimal')}:</strong> <span className="text-primary">{result.dec}</span></p>
                    <p><strong>{t('plcIo.hexadecimal')}:</strong> <span className="text-primary">{result.hex}</span></p>
                    <p><strong>{t('plcIo.binary')}:</strong> <span className="text-primary">{result.bin}</span></p>
                  </CardContent>
                </Card>
              )}
            </CardFooter>
          </form>
        </Form>
      </Card>
    </div>
  );
}
