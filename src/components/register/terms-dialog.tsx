
'use client';

import { DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { TermsContent } from '@/components/terms-content';
import { useTranslation } from '@/hooks/use-translation';


export default function TermsDialogContent() {
    const { t } = useTranslation('register');
    return (
        <DialogContent className="max-w-3xl">
            <DialogHeader>
            <DialogTitle>{t('termsOfUse')}</DialogTitle>
            </DialogHeader>
            <ScrollArea className="h-96">
                <TermsContent />
            </ScrollArea>
        </DialogContent>
    );
}

