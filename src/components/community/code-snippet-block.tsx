'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Check, Copy, Download, Code2, Terminal, ChevronDown, ChevronUp } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { useUiText, useTranslation } from '@/hooks/use-translation';

interface CodeSnippetBlockProps {
  code: string;
  language?: string;
  filename?: string;
  title?: string;
  className?: string;
}

const LANGUAGE_MAP: Record<string, { label: string; ext: string; color: string }> = {
  scl: { label: 'Siemens SCL', ext: 'scl', color: 'bg-teal-500/15 text-teal-400 border-teal-500/30' },
  siemens: { label: 'Siemens SCL', ext: 'scl', color: 'bg-teal-500/15 text-teal-400 border-teal-500/30' },
  st: { label: 'Structured Text', ext: 'st', color: 'bg-blue-500/15 text-blue-400 border-blue-500/30' },
  rockwell: { label: 'Rockwell ST', ext: 'st', color: 'bg-red-500/15 text-red-400 border-red-500/30' },
  twincat: { label: 'Beckhoff TwinCAT', ext: 'st', color: 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30' },
  ladder: { label: 'Ladder ASCII', ext: 'txt', color: 'bg-amber-500/15 text-amber-400 border-amber-500/30' },
  python: { label: 'Python (Modbus/OPC-UA)', ext: 'py', color: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30' },
  cpp: { label: 'C++ / Arduino', ext: 'ino', color: 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30' },
  text: { label: 'Code Snippet', ext: 'txt', color: 'bg-muted text-muted-foreground' },
};

export function CodeSnippetBlock({
  code,
  language = 'st',
  filename,
  title,
  className,
}: CodeSnippetBlockProps) {
  const ui = useUiText();
  const [copied, setCopied] = useState(false);
  const [expanded, setExpanded] = useState(true);
  const { toast } = useToast();
  const { t } = useTranslation('community');

  const langKey = (language || 'st').toLowerCase();
  const langConfig = LANGUAGE_MAP[langKey] || LANGUAGE_MAP.st;
  const lines = code.trim().split('\n');
  const isLong = lines.length > 25;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast({
        title: t('code.copiedTitle') || 'Code Copied',
        description: t('code.copiedDesc') || 'Snippet copied to your clipboard.',
      });
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({
        variant: 'destructive',
        title: ui("Copy Failed"),
        description: ui("Please select and copy manually."),
      });
    }
  };

  const handleDownload = () => {
    const defaultName = filename || `routine_${Date.now()}.${langConfig.ext}`;
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = defaultName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    toast({
      title: t('code.downloadedTitle') || 'File Exported',
      description: `Saved as ${defaultName}`,
    });
  };

  return (
    <div className={cn("rounded-xl border border-border/80 bg-neutral-950 text-neutral-100 shadow-md overflow-hidden font-mono my-3", className)}>
      {/* Header Bar */}
      <div className="flex items-center justify-between px-3.5 py-2 bg-neutral-900 border-b border-neutral-800 text-xs">
        <div className="flex items-center gap-2">
          <Terminal className="w-3.5 h-3.5 text-primary" />
          <Badge variant="outline" className={cn("text-[10px] font-mono px-2 py-0 h-4.5", langConfig.color)}>
            {langConfig.label}
          </Badge>
          {title && <span className="text-neutral-400 font-sans text-xs truncate max-w-[200px]">{title}</span>}
          {filename && <span className="text-neutral-500 text-[11px]">({filename})</span>}
        </div>

        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleCopy}
            className="h-7 px-2 text-[11px] text-neutral-300 hover:text-white hover:bg-neutral-800"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400 mr-1" /> : <Copy className="w-3.5 h-3.5 mr-1" />}
            {copied ? (t('code.copied') || 'Copied') : (t('code.copy') || 'Copy')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleDownload}
            className="h-7 px-2 text-[11px] text-neutral-300 hover:text-white hover:bg-neutral-800"
            title={ui("Download Code File")}
          >
            <Download className="w-3.5 h-3.5 mr-1" />
            {t('code.export') || 'Export'}
          </Button>
        </div>
      </div>

      {/* Code Body */}
      <div className={cn("overflow-x-auto text-xs leading-relaxed p-3.5", isLong && !expanded && "max-h-72")}>
        <pre className="flex">
          {/* Line Numbers */}
          <div className="select-none pr-4 text-right text-neutral-600 border-r border-neutral-800 font-mono text-[11px] space-y-0.5">
            {lines.map((_, i) => (
              <div key={i}>{i + 1}</div>
            ))}
          </div>
          {/* Code Text */}
          <div className="pl-4 font-mono text-[11.5px] text-neutral-200 whitespace-pre overflow-x-visible">
            {code}
          </div>
        </pre>
      </div>

      {/* Collapse Toggle for Long Routines */}
      {isLong && (
        <div className="border-t border-neutral-800/80 bg-neutral-900/60 p-1 text-center">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setExpanded(!expanded)}
            className="h-6 text-[10px] text-neutral-400 hover:text-neutral-200"
          >
            {expanded ? (
              <>
                <ChevronUp className="w-3 h-3 mr-1" /> {t('code.collapse') || 'Collapse Snippet'}
              </>
            ) : (
              <>
                <ChevronDown className="w-3 h-3 mr-1" /> {t('code.expand') || `Show all ${lines.length} lines`}
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
