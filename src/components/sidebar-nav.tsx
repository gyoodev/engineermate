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
  CircuitBoard,
  Droplets,
  Sparkles,
  Layers,
  Gauge,
  FileCheck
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
import { useTranslation, useUiText } from '@/hooks/use-translation';
import { useToolAvailability } from './tool-availability';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';

const maintenanceLinks = [
  { href: '/maintenance', label: 'utilities', icon: Cog },
  { href: '/equipment', label: 'equipmentDb', icon: Database },
];

const matePlusLinks = [
  { href: '/mateplus', label: 'Overview & All Tools', icon: Layers },
  { href: '/tools/reliability-mtbf-mttr', label: 'Reliability & MTBF/MTTR', icon: Gauge },
  { href: '/tools/ai-copilot', label: 'AI Diagnostics Co-Pilot', icon: BrainCircuit },
  { href: '/tools/hydraulic-simulator', label: 'Hydraulic Simulator', icon: Droplets },
  { href: '/predictive-maintenance', label: 'Predictive Failure', icon: Sparkles },
  { href: '/tools/ai-maintenance-report', label: 'AI Maintenance Report', icon: FileCheck },
  { href: '/tools/machine-health-score', label: 'Machine Health Score', icon: Activity },
  { href: '/tools/sensor-anomaly-detector', label: 'Sensor Anomaly Detector', icon: Activity },
  { href: '/tools/spare-parts-optimizer', label: 'Spare Parts Optimizer', icon: Layers },
  { href: '/tools/plc-modbus-diagnostics', label: 'PLC / Modbus Diagnostics', icon: CircuitBoard },
  { href: '/tools/electrical-fault-analyzer', label: 'Electrical Fault Analyzer', icon: CircuitBoard },
  { href: '/tools/pump-system-optimizer', label: 'Pump System Optimizer', icon: Droplets },
  { href: '/tools/maintenance-sop-builder', label: 'Maintenance SOP Builder', icon: FileCheck },
];

export function SidebarNav() {
  const pathname = usePathname();
  const { setOpenMobile, isMobile } = useSidebar();
  const { t } = useTranslation('common');
  const ui = useUiText();
  const { user } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(
    () => (user ? doc(firestore, 'users', user.uid) : null),
    [user, firestore]
  );
  const { data: userProfile } = useDoc(userProfileRef);

  const isPremiumUser = userProfile?.roleId === 'admin' || userProfile?.roleId === 'mate+';

  const isMaintenanceActive = maintenanceLinks.some((link) => pathname.startsWith(link.href));
  const [isMaintenanceOpen, setMaintenanceOpen] = useState(isMaintenanceActive);

  const isMatePlusActive = matePlusLinks.some((link) => pathname.startsWith(link.href));
  const { enabled } = useToolAvailability();
  const [isMatePlusOpen, setMatePlusOpen] = useState(isMatePlusActive);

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
                    <span>{t(`sidebar.${link.label}`) || link.label}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            ))}
          </SidebarMenuSub>
        </CollapsibleContent>
      </Collapsible>

      {/* Mate+ Collapsible Menu */}
      <Collapsible open={isMatePlusOpen} onOpenChange={setMatePlusOpen}>
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton
              data-state={isMatePlusOpen ? 'open' : 'closed'}
              isActive={isMatePlusActive}
            >
              <Crown className={isPremiumUser ? "text-role-mateplus" : ""} />
              <span>{t('sidebar.mateplus') || 'Mate+'}</span>
              <ChevronDown className="ml-auto h-4 w-4 shrink-0 transition-transform duration-200 group-data-[collapsible=icon]:hidden data-[state=open]:rotate-180" />
            </SidebarMenuButton>
          </CollapsibleTrigger>
        </SidebarMenuItem>
        <CollapsibleContent>
          <SidebarMenuSub>
            {matePlusLinks.filter(link => enabled(link.href)).map((link) => (
              <SidebarMenuSubItem key={link.href}>
                <SidebarMenuSubButton asChild isActive={pathname === link.href} onClick={handleLinkClick}>
                  <Link href={link.href}>
                    <link.icon className="w-3.5 h-3.5" />
                    <span className="text-xs truncate">{ui(link.label)}</span>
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
