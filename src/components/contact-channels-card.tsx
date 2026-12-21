'use client';

import { Clock, LifeBuoy, Mail, ShieldCheck } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useTranslation } from '@/hooks/use-translation';
import { defaultSupportEmail, readContactChannels, type ContactChannels } from '@/lib/contact-channels';

export function ContactChannelsCard({ channels }: { channels?: Partial<ContactChannels> }) {
  const { t } = useTranslation('common');
  const values = readContactChannels(channels);
  const email = values.supportEmail || defaultSupportEmail;
  const text = (key: Exclude<keyof ContactChannels, 'supportEmail'>, fallback: string) =>
    values[key] || t(`contact.${key}`) || fallback;

  return (
    <Card className="glass-card min-w-0 [overflow-wrap:anywhere]">
      <CardHeader className="pb-3">
        <CardTitle className="text-base font-bold flex items-center gap-2">
          <LifeBuoy className="w-4 h-4 shrink-0 text-primary" />
          {text('directSupport', 'Direct Channels')}
        </CardTitle>
        <CardDescription className="text-xs whitespace-pre-line">
          {text('directSupportDesc', 'Dedicated engineering support for professionals and enterprises.')}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-xs">
        {[
          {
            icon: Mail,
            label: text('emailLabel', 'Support Desk Email'),
            content: <a href={`mailto:${email}`} className="text-primary hover:underline font-mono">{email}</a>,
          },
          {
            icon: Clock,
            label: text('slaLabel', 'Response Time'),
            content: text('slaDesc', 'Typical response within 24 hours on business days.'),
          },
          {
            icon: ShieldCheck,
            label: text('privacyLabel', 'Confidentiality'),
            content: text('privacyDesc', 'Your diagnostic schematics, calculations, and inquiry data are strictly protected.'),
          },
        ].map(({ icon: Icon, label, content }) => (
          <div key={Icon.displayName} className="flex items-start gap-3 p-3 rounded-xl bg-card/60 border">
            <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${Icon === Clock ? 'text-emerald-500' : 'text-primary'}`} />
            <div className="min-w-0 space-y-0.5">
              <span className="font-semibold text-foreground block">{label}</span>
              <span className="text-muted-foreground whitespace-pre-line">{content}</span>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
