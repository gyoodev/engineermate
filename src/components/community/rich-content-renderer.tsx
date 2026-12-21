'use client';

import React from 'react';
import { CodeSnippetBlock } from './code-snippet-block';
import { InlineCalculatorEmbed } from './inline-calculator-embed';
import { CommunityPoll, PollData } from './community-poll';
import { cn } from '@/lib/utils';
import { useUiText, useTranslation } from '@/hooks/use-translation';

interface RichContentRendererProps {
  content: string;
  threadId?: string;
  poll?: PollData;
  markupImage?: string;
  className?: string;
}

export function RichContentRenderer({
  content,
  threadId,
  poll,
  markupImage,
  className,
}: RichContentRendererProps) {
  const ui = useUiText();
  const { t } = useTranslation('community');
  if (!content) return null;

  // Split by code blocks: ```lang ... ```
  const codeBlockRegex = /```([a-zA-Z0-9_\-\+]*)\n([\s\S]*?)```/g;
  const parts: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    const textBefore = content.substring(lastIndex, match.index);
    if (textBefore.trim()) {
      parts.push(renderTextAndInlineComponents(textBefore, `text-${lastIndex}`));
    }

    const language = match[1] || 'st';
    const code = match[2] || '';
    parts.push(
      <CodeSnippetBlock
        key={`code-${match.index}`}
        code={code}
        language={language}
      />
    );

    lastIndex = match.index + match[0].length;
  }

  const remainingText = content.substring(lastIndex);
  if (remainingText.trim()) {
    parts.push(renderTextAndInlineComponents(remainingText, `text-${lastIndex}`));
  }

  return (
    <div className={cn("space-y-3 font-body text-sm leading-relaxed text-foreground/90", className)}>
      {parts}

      {/* Embedded Schematic Markup if present */}
      {markupImage && (
        <div className="my-4 p-3 rounded-xl border border-primary/30 bg-muted/20 space-y-2">
          <span className="text-[11px] font-mono font-semibold uppercase text-primary tracking-wider">
            {t('markup.attachedTitle') || 'Attached Annotated Schematic:'}
          </span>
          <div className="rounded-lg overflow-hidden border shadow-sm max-w-2xl bg-white">
            <img src={markupImage} alt={ui("Annotated Schematic")} className="w-full object-contain max-h-[450px]" />
          </div>
        </div>
      )}

      {/* Community Poll if attached to this thread */}
      {poll && threadId && (
        <CommunityPoll threadId={threadId} poll={poll} />
      )}
    </div>
  );
}

function renderTextAndInlineComponents(text: string, keyPrefix: string): React.ReactNode {
  // Check for inline calculator tags like [calc:ohms-law] or [calc:cable-sizing] or [calc:hydraulic]
  const calcRegex = /\[calc:(ohms-law|cable-sizing|hydraulic)\]/g;
  const subParts: React.ReactNode[] = [];
  let lastIdx = 0;
  let calcMatch: RegExpExecArray | null;

  while ((calcMatch = calcRegex.exec(text)) !== null) {
    const before = text.substring(lastIdx, calcMatch.index);
    if (before) {
      subParts.push(
        <div key={`${keyPrefix}-txt-${lastIdx}`} className="whitespace-pre-wrap">
          {before}
        </div>
      );
    }

    const type = calcMatch[1] as 'ohms-law' | 'cable-sizing' | 'hydraulic';
    subParts.push(
      <InlineCalculatorEmbed key={`${keyPrefix}-calc-${calcMatch.index}`} type={type} />
    );

    lastIdx = calcMatch.index + calcMatch[0].length;
  }

  const rest = text.substring(lastIdx);
  if (rest) {
    subParts.push(
      <div key={`${keyPrefix}-txt-${lastIdx}`} className="whitespace-pre-wrap">
        {rest}
      </div>
    );
  }

  return <React.Fragment key={keyPrefix}>{subParts}</React.Fragment>;
}
