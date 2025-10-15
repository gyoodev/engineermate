'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Wrench,
  Database,
  BrainCircuit,
  Book,
  Users,
  ChevronDown,
  Cog,
  Shield,
  Activity,
  GitCommitHorizontal,
} from 'lucide-react';
import {
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuSub,
  SidebarMenuSubItem,
  SidebarMenuSubButton,
  useSidebar,
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useState } from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useTranslation } from '@/hooks/use-translation';

const maintenanceLinks = [
  { href: '/maintenance', label: 'utilities', icon: Cog },
  { href: '/equipment', label: 'equipmentDb', icon: Database },
  { href: '/predictive-maintenance', label: 'predictiveAi', icon: BrainCircuit },
  { href: '/tools/vibration-analysis', label: 'vibrationAnalysis', icon: Activity },
  { href: '/tools/shaft-alignment', label: 'shaftAlignment', icon: GitCommitHorizontal },
];

export function SidebarNav() {
  const pathname = usePathname();
  const { user } = useUser();
  const firestore = useFirestore();
  const { setOpenMobile, isMobile } = useSidebar();
  const { t } = useTranslation('sidebar');

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile } = useDoc(userProfileRef);

  const isMaintenanceActive = maintenanceLinks.some(link => pathname.startsWith(link.href));
  const [isMaintenanceOpen, setMaintenanceOpen] = useState(isMaintenanceActive);
  
  const isAdmin = userProfile?.roleId === 'admin';

  const handleLinkClick = () => {
    if (isMobile) {
      setOpenMobile(false);
    }
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={pathname === '/'}
          tooltip={t('dashboard')}
          onClick={handleLinkClick}
        >
          <Link href="/">
            <LayoutDashboard />
            <span>{t('dashboard')}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>

      <Collapsible open={isMaintenanceOpen} onOpenChange={setMaintenanceOpen}>
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton
              data-state={isMaintenanceOpen ? 'open' : 'closed'}
              isActive={isMaintenanceActive}
            >
              <Wrench />
              <span>{t('maintenance')}</span>
              <ChevronDown className="ml-auto h-4 w-4 shrink-0 transition-transform duration-200 group-data-[collapsible=icon]:hidden data-[state=open]:rotate-180" />
            </SidebarMenuButton>
          </CollapsibleTrigger>
        </SidebarMenuItem>
        <CollapsibleContent>
          <SidebarMenuSub>
            {maintenanceLinks.map((link) => (
              <SidebarMenuSubItem key={link.href}>
                <SidebarMenuSubButton asChild isActive={pathname === link.href} onClick={handleLinkClick}>
                  <Link href={link.href}>
                    <link.icon />
                    <span>{t(link.label)}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </Collapsible>

      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={pathname.startsWith('/reference')}
          tooltip={t('referenceLibrary')}
          onClick={handleLinkClick}
        >
          <Link href="/reference">
            <Book />
            <span>{t('referenceLibrary')}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>

      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={pathname.startsWith('/community')}
          tooltip={t('community')}
          onClick={handleLinkClick}
        >
          <Link href="/community">
            <Users />
            <span>{t('community')}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>

      {isAdmin && (
        <SidebarMenuItem>
            <SidebarMenuButton
            asChild
            isActive={pathname.startsWith('/admin')}
            tooltip={t('adminPanel')}
            onClick={handleLinkClick}
            >
            <Link href="/admin">
                <Shield />
                <span>{t('adminPanel')}</span>
            </Link>
            </SidebarMenuButton>
        </SidebarMenuItem>
      )}
    </SidebarMenu>
  );
}
