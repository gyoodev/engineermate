'use client';

import { useState } from 'react';
import { ExternalLink, Loader2, UploadCloud } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTranslation } from '@/hooks/use-translation';
import { authFetch } from '@/lib/auth-fetch';
import { megaFolderId } from '@/lib/mega-folder';

export function MegaConnection({ folder }: { folder: string }) {
  const { t } = useTranslation('admin');
  // Keep login details outside the platform settings submitted to Firestore.
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ message: string; url?: string; folder: string }>();

  async function test(connect: boolean) {
    const folderId = megaFolderId(folder);
    if (folderId === null) {
      setResult({ message: t('settings.mega.folderHelp'), folder });
      return;
    }
    setBusy(true);
    setResult(undefined);
    try {
      const res = await authFetch('/api/admin/test-mega', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          folderId,
          connect: connect ? { email, password, secondFactorCode: code || undefined } : undefined,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setResult({
          folder, url: data.data.downloadPage,
          message: `${t(connect ? 'settings.mega.connected' : 'settings.mega.success')} · ${data.latency}`,
        });
        if (connect) setEmail('');
      } else {
        setResult({ folder, message: data.error || t('settings.mega.failed') });
      }
    } catch {
      setResult({ folder, message: t('settings.mega.failed') });
    } finally {
      if (connect) {
        setPassword('');
        setCode('');
      }
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3 border-t pt-3 text-xs">
      <p className="text-muted-foreground">{t('settings.mega.testHelp')}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button type="button" size="sm" variant="outline" disabled={busy} onClick={() => test(false)}>
          {busy ? <Loader2 className="mr-2 size-4 animate-spin" /> : <UploadCloud className="mr-2 size-4" />}
          {t('settings.mega.test')}
        </Button>
        {result?.folder === folder && (
          <div role="status" className={result.url ? 'text-emerald-500' : 'text-destructive'}>
            {result.message}
            {result.url && <a className="ml-2 inline-flex items-center gap-1 underline" href={result.url} target="_blank" rel="noreferrer">
              {t('settings.mega.open')} <ExternalLink size={12} />
            </a>}
          </div>
        )}
      </div>
      <details className="rounded-lg border bg-card/60 p-3">
        <summary className="cursor-pointer font-semibold">{t('settings.mega.account')}</summary>
        <p className="my-3 text-muted-foreground">{t('settings.mega.accountHelp')}</p>
        <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2" onKeyDown={e => {
          if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault();
        }}>
          <label>{t('settings.mega.email')}
            <Input className="mt-1" autoComplete="off" value={email} onChange={e => setEmail(e.target.value)} />
          </label>
          <label>{t('settings.mega.password')}
            <Input className="mt-1" type="password" autoComplete="new-password" value={password} onChange={e => setPassword(e.target.value)} />
          </label>
          <label>{t('settings.mega.code')}
            <Input className="mt-1" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
              onChange={e => setCode(e.target.value.replace(/\D/g, ''))} />
          </label>
          <Button type="button" className="self-end" disabled={!email.trim() || !password || (code.length > 0 && code.length !== 6)}
            onClick={() => test(true)}>{t('settings.mega.connect')}</Button>
        </fieldset>
      </details>
    </div>
  );
}
