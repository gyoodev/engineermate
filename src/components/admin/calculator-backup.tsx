'use client';

import { Download } from 'lucide-react';
import { useTranslation } from '@/hooks/use-translation';
import { useToolAvailability } from '@/components/tool-availability';
import { Button } from '@/components/ui/button';
import { exportSettings } from '@/lib/calculator-settings';

export function CalculatorBackup({ busy }: { busy?: boolean }) {
  const { disabled, error, plans } = useToolAvailability();
  const { lang } = useTranslation('admin');
  function download() {
    if (!disabled) return;
    const file = new Blob([exportSettings(disabled, plans)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = `engineermate-calculators-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
  return (
    <Button size="sm" variant="outline" disabled={busy || !disabled || error} onClick={download}>
      <Download size={15} className="mr-2" />{lang === 'bg' ? 'Изтегли JSON' : 'Export JSON'}
    </Button>
  );
}
