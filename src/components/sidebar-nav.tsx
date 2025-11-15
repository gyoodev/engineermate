
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Home,
  Wrench,
  Database,
  BrainCircuit,
  Book,
  Users,
  ChevronDown,
  Cog,
  Activity,
  GitCommitHorizontal,
  Crown,
  CircuitBoard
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
import { useTranslation } from '@/hooks/use-translation';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';


const maintenanceLinks = [
  { href: '/maintenance', label: 'utilities', icon: Cog },
  { href: '/equipment', label: 'equipmentDb', icon: Database },
];

export function SidebarNav() {
  const pathname = usePathname();
  const { setOpenMobile, isMobile } = useSidebar();
  const { t } = useTranslation('common');
  const { user } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile } = useDoc(userProfileRef);

  const isPremiumUser = userProfile?.roleId === 'admin' || userProfile?.roleId === 'mate+';

  const isMaintenanceActive = maintenanceLinks.some(link => pathname.startsWith(link.href));
  const [isMaintenanceOpen, setMaintenanceOpen] = useState(isMaintenanceActive);
  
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
          tooltip={t('sidebar.home')}
          onClick={handleLinkClick}
        >
          <Link href="/">
            <Home />
            <span>{t('sidebar.home')}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
      
       <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={pathname.startsWith('/electrical')}
          tooltip={t('sidebar.electrical')}
          onClick={handleLinkClick}
        >
          <Link href="/electrical">
            <CircuitBoard />
            <span>{t('sidebar.electrical')}</span>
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
              <span>{t('sidebar.maintenance')}</span>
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
                    <span>{t(`sidebar.${link.label}`)}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </Collapsible>

      {isPremiumUser && (
        <SidebarMenuItem>
          <SidebarMenuButton
            asChild
            isActive={pathname.startsWith('/mateplus')}
            tooltip={t('sidebar.mateplus')}
            onClick={handleLinkClick}
          >
            <Link href="/mateplus">
              <Crown />
              <span>{t('sidebar.mateplus')}</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      )}

      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={pathname.startsWith('/reference')}
          tooltip={t('sidebar.referenceLibrary')}
          onClick={handleLinkClick}
        >
          <Link href="/reference">
            <Book />
            <span>{t('sidebar.referenceLibrary')}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>

      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={pathname.startsWith('/community')}
          tooltip={t('sidebar.community')}
          onClick={handleLinkClick}
        >
          <Link href="/community">
            <Users />
            <span>{t('sidebar.community')}</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}
