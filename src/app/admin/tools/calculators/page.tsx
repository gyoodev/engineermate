'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, FileUp, Loader2, Search } from 'lucide-react';
import { doc, runTransaction, serverTimestamp } from 'firebase/firestore';
import { useFirestore } from '@/firebase';
import { useTranslation } from '@/hooks/use-translation';
import { ToolStatus, useToolAvailability } from '@/components/tool-availability';
import { CalculatorBackup } from '@/components/admin/calculator-backup';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { changesFor, hasConflict, managedTools, planChanges, restoreChanges, type Change } from '@/lib/calculator-settings';
import { isToolPlan } from '@/lib/tool-access';
import { unpublishedTools } from '@/lib/tool-catalog';

export default function AdminCalculatorsPage() {
  const { disabled, error } = useToolAvailability();
  return disabled && !error ? <Manager disabled={disabled} /> : <ToolStatus />;
}

function Manager({ disabled }: { disabled: ReadonlySet<string> }) {
  const db = useFirestore();
  const { plans, planFor } = useToolAvailability();
  const { t, lang } = useTranslation('admin');
  const { t: electrical } = useTranslation('calculators');
  const { t: maintenance } = useTranslation('maintenance');
  const bg = lang === 'bg';
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [planFilter, setPlanFilter] = useState('all');
  const [filter, setFilter] = useState('all');
  const [pending, setPending] = useState<Change[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const categories = {
    all: bg ? 'Всички категории' : 'All categories',
    electrical: bg ? 'Електротехника' : 'Electrical',
    maintenance: bg ? 'Поддръжка' : 'Maintenance',
    mateplus: bg ? 'Специализирани' : 'Specialized',
    workbench: 'Workbench',
  };
  const onLabel = bg ? 'Активни' : 'Enabled';
  const offLabel = bg ? 'Изключени' : 'Disabled';
  const planLabels = { free: bg ? 'Безплатен и Mate+' : 'Free + Mate+', 'mate+': bg ? 'Само Mate+' : 'Mate+ only' };
  const planOptions = Object.entries(planLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>);
  const rows = managedTools.map(tool => {
    const local = tool.category === 'electrical' ? electrical : maintenance;
    const title = local(tool.id) || t(`calculators.calculatorNames.${tool.id}`) || tool.title;
    const detail = local(`${tool.id}Desc`) || tool.detail || t(`calculators.calculatorDescriptions.${tool.descriptionKey}`);
    return { ...tool, title, detail, plan: planFor(tool.href) };
  });
  const matches = rows.filter(tool =>
    (category === 'all' || tool.category === category) &&
    (planFilter === 'all' || tool.plan === planFilter) &&
    `${tool.title} ${tool.detail || ''} ${tool.href} ${tool.id}`.toLowerCase().includes(query.trim().toLowerCase()));
  const offCount = matches.filter(tool => disabled.has(tool.id)).length;
  const visible = matches.filter(tool => filter === 'all' || disabled.has(tool.id) === (filter === 'off'));
  const toEnable = changesFor(visible, disabled, true);
  const toDisable = changesFor(visible, disabled, false);

  async function save(changes: Change[]) {
    if (busy || !db || !changes.length) return;
    setBusy(true);
    setMessage('');
    try {
      await runTransaction(db, async tx => {
        const refs = changes.map(change => doc(db, 'calculator_settings', change.id));
        const previous = await Promise.all(refs.map(ref => tx.get(ref)));
        // Abort the entire operation if another editor changed a reviewed row.
        if (previous.some((row, i) => hasConflict(changes[i], row.data()))) {
          throw new Error('conflict');
        }
        changes.forEach((change, index) => {
          tx.set(refs[index], {
            ...change, name: change.id, updatedAt: serverTimestamp(),
          }, { merge: true });
        });
      });
      setMessage(bg ? `Запазени промени: ${changes.length}.` : `Changes saved: ${changes.length}.`);
    } catch (e) {
      setMessage(e instanceof Error && e.message === 'conflict'
        ? (bg ? 'Състоянието се промени. Прегледайте списъка и опитайте отново.' : 'Availability changed. Review the list and try again.')
        : (bg ? 'Записът не успя. Проверете връзката и правата си.' : 'Save failed. Check your connection and permissions.'));
    } finally {
      setBusy(false);
    }
  }

  async function previewBackup(input: File) {
    try {
      if (input.size > 64 * 1024) throw new Error();
      const changes = restoreChanges(await input.text(), disabled, plans);
      setPending(changes);
      setMessage(changes.length ? '' : bg ? 'Архивът съвпада с текущите настройки.' : 'Backup matches the current settings.');
    } catch {
      setMessage(bg ? 'Невалиден или несъвместим архив на калкулаторите.' : 'Invalid or incompatible calculator backup.');
    }
  }

  function reset() {
    setCategory('all');
    setPlanFilter('all');
    setFilter('all');
    setQuery('');
  }

  return (
    <div className="space-y-4">
      <Link href="/admin/tools" className="inline-flex items-center gap-2 text-sm text-primary">
        <ArrowLeft size={16} /> {t('tools.title') || 'Admin tools'}
      </Link>
      <Card className="glass-card space-y-4 p-4 sm:p-5">
        <div id="backup" className="flex scroll-mt-24 flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">{t('calculators.title') || 'Calculator Management'}</h2>
          <div className="flex flex-wrap gap-2">
            <CalculatorBackup busy={busy} />
            <input ref={file} type="file" hidden accept=".json,application/json" onChange={event => {
              const input = event.target.files?.[0];
              event.target.value = '';
              if (input) void previewBackup(input);
            }} />
            <Button size="sm" variant="outline" disabled={busy} onClick={() => file.current?.click()}>
              <FileUp size={15} className="mr-2" /> {bg ? 'Възстанови' : 'Restore'}
            </Button>
          </div>
        </div>
        <p className="text-sm leading-6 text-muted-foreground">
          {bg
            ? 'Планът и статусът се записват веднага. Безплатните инструменти са достъпни и за гости. Изключването спира достъпа за всички, без да променя плана. MTTR, MTBF и честотата на отказите споделят настройката на RAMS.'
            : 'Plan and status changes save immediately. Free tools include guest access. Disabling a tool blocks everyone and keeps its plan. MTTR, MTBF and failure rate share the RAMS setting.'}
        </p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_auto_auto]">
          <div className="relative sm:col-span-2 xl:col-span-1">
            <Search size={16} className="absolute left-3 top-3 text-muted-foreground" />
            <Input type="search" className="pl-9" value={query} onChange={e => setQuery(e.target.value)}
              placeholder={bg ? 'Търси по име, описание или адрес' : 'Search by name, description or URL'}
              aria-label={bg ? 'Търси инструмент' : 'Search tools'} />
          </div>
          <select className="h-10 rounded-lg border bg-background px-3 text-sm" aria-label={categories.all}
            value={category} onChange={e => setCategory(e.target.value)}>
            {Object.entries(categories).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          <select className="h-10 rounded-lg border bg-background px-3 text-sm" aria-label={bg ? 'Филтър по план' : 'Filter by plan'}
            value={planFilter} onChange={e => setPlanFilter(e.target.value)}>
            <option value="all">{bg ? 'Всички планове' : 'All plans'}</option>
            {planOptions}
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {[
            ['all', bg ? 'Всички' : 'All', matches.length],
            ['on', onLabel, matches.length - offCount],
            ['off', offLabel, offCount],
          ].map(([id, label, count]) => (
            <Button key={id} size="sm" className="h-8 px-2.5 text-xs" aria-pressed={filter === id}
              variant={filter === id ? 'default' : 'outline'} onClick={() => setFilter(String(id))}>
              {label} · {count}
            </Button>
          ))}
          {(query || filter !== 'all' || category !== 'all' || planFilter !== 'all') &&
            <Button variant="ghost" size="sm" onClick={reset}>{bg ? 'Изчисти' : 'Reset'}</Button>}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          <span className="mr-auto text-sm font-medium">{bg ? 'Показани' : 'Showing'} {visible.length} / {rows.length}</span>
          <select value="" className="h-9 max-w-full rounded-lg border bg-background px-2 text-sm"
            aria-label={bg ? 'План за показаните инструменти' : 'Set plan for visible tools'}
            disabled={busy || !visible.length} onChange={e => {
              const next = e.target.value;
              if (!isToolPlan(next)) return;
              const changes = planChanges(visible, plans, next);
              setPending(changes);
              setMessage(changes.length ? '' : bg ? 'Всички вече са с този план.' : 'All matching tools already have this plan.');
            }}>
            <option value="" disabled>{bg ? 'План за показаните…' : 'Set plan for shown…'}</option>
            {planOptions}
          </select>
          <Button size="sm" variant="outline" disabled={busy || !toEnable.length} onClick={() => setPending(toEnable)}>
            {bg ? 'Включи' : 'Enable'} ({toEnable.length})
          </Button>
          <Button size="sm" variant="outline" className="text-amber-400" disabled={busy || !toDisable.length} onClick={() => setPending(toDisable)}>
            {bg ? 'Изключи' : 'Disable'} ({toDisable.length})
          </Button>
        </div>
        {(busy || message) && <div role="status" className="flex items-center gap-2 text-sm">
          {busy ? <><Loader2 className="animate-spin" size={16} />{bg ? 'Записване…' : 'Saving…'}</> : message}
        </div>}
      </Card>
      <Card className="glass-card divide-y px-4 sm:px-5" aria-busy={busy}>
        {!visible.length && <div className="py-8 text-center text-sm">
          {bg ? 'Няма намерени инструменти.' : 'No tools match these filters.'}
          <Button variant="link" onClick={reset}>{bg ? 'Изчисти филтрите' : 'Clear filters'}</Button>
        </div>}
        {visible.map(tool => {
          const on = !disabled.has(tool.id);
          return (
            <div key={tool.id} className="flex flex-col gap-3 py-4 md:flex-row md:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h3 className="text-sm font-semibold">{tool.title}</h3>
                  <span className="text-xs text-muted-foreground">{categories[tool.category]}</span>
                </div>
                {tool.detail && <p className="mt-1 text-xs leading-5 text-muted-foreground">{tool.detail}</p>}
                <div className="mt-1 break-all font-mono text-[11px]">
                  {on ? <a href={tool.href} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    {tool.href} <ArrowUpRight size={12} className="inline" />
                  </a> : <span className="text-muted-foreground">{tool.href}</span>}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3 md:justify-end">
                <select className={`h-9 max-w-full rounded-lg border bg-background px-2 text-xs font-medium md:w-40 ${tool.plan === 'mate+' ? 'border-primary/40 text-primary' : 'text-foreground'}`}
                  aria-label={`${bg ? 'Достъп' : 'Plan access'}: ${tool.title}`} value={tool.plan} disabled={busy}
                  onChange={event => {
                    const next = event.target.value;
                    if (isToolPlan(next)) void save([{ id: tool.id, requiredPlan: next }]);
                  }}>
                  {planOptions}
                </select>
                <div className="flex items-center justify-end gap-2 md:w-32">
                  <span className={`text-xs ${on ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {on ? (bg ? 'Включен' : onLabel) : (bg ? 'Изключен' : offLabel)}
                  </span>
                  <Switch checked={on} disabled={busy} aria-label={tool.title} onCheckedChange={enabled => save([{ id: tool.id, enabled }])} />
                </div>
              </div>
            </div>
          );
        })}
      </Card>
      <details className="rounded-xl border p-4 text-sm">
        <summary className="cursor-pointer">{bg ? 'Без публикувана страница' : 'Unpublished pages'} ({unpublishedTools.length})</summary>
        {unpublishedTools.map(tool => <p key={tool.href} className="mt-3 break-words text-muted-foreground">{tool.title} · {tool.href}</p>)}
      </details>
      <AlertDialog open={pending.length > 0} onOpenChange={open => { if (!open) setPending([]); }}>
        <AlertDialogContent className="max-w-[94vw] sm:max-w-lg">
          <AlertDialogHeader>
            <AlertDialogTitle>{bg ? 'Потвърдете промените' : 'Review changes'} ({pending.length})</AlertDialogTitle>
            <AlertDialogDescription>
              {bg ? 'Промените ще важат за всички потребители на сайта.' : 'These changes will apply to all site users.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <ul className="max-h-[45vh] divide-y overflow-y-auto text-sm">
            {pending.map(change => (
              <li key={change.id} className="flex justify-between gap-3 py-2">
                <span>{rows.find(tool => tool.id === change.id)?.title}</span>
                <div className="shrink-0 text-right">
                  {change.requiredPlan && <p className="text-primary">{planLabels[change.requiredPlan]}</p>}
                  {change.enabled !== undefined && <span className={change.enabled ? 'text-emerald-400' : 'text-amber-400'}>
                    {change.enabled ? (bg ? 'Включи' : 'Enable') : (bg ? 'Изключи' : 'Disable')}
                  </span>}
                </div>
              </li>
            ))}
          </ul>
          <AlertDialogFooter>
            <AlertDialogCancel>{bg ? 'Отказ' : 'Cancel'}</AlertDialogCancel>
            <AlertDialogAction disabled={busy} onClick={() => save(pending)}>{bg ? 'Потвърди' : 'Confirm'}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
