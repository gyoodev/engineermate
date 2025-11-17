
'use client';

import { DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { PrivacyContent } from '@/components/privacy-content';
import { useTranslation } from '@/hooks/use-translation';


export default function PrivacyDialogContent() {
    const { t } = useTranslation('register');
    return (
        <DialogContent className="max-w-3xl">
            <DialogHeader>
            <DialogTitle>{t('privacyPolicy')}</DialogTitle>
            </DialogHeader>
            <ScrollArea className="h-96">
                <PrivacyContent />
            </ScrollArea>
        </DialogContent>
    );
}
