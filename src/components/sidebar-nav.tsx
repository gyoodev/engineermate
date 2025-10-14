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
  Droplets,
  CircleDot,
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
} from '@/components/ui/sidebar';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { useState } from 'react';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';

const maintenanceLinks = [
  { href: '/maintenance', label: 'Utilities', icon: Cog },
  { href: '/equipment', label: 'Equipment DB', icon: Database },
  { href: '/predictive-maintenance', label: 'Predictive AI', icon: BrainCircuit },
  { href: '/tools/vibration-analysis', label: 'Vibration Analysis', icon: Activity },
  { href: '/tools/shaft-alignment', label: 'Shaft Alignment', icon: GitCommitHorizontal },
];

export function SidebarNav() {
  const pathname = usePathname();
  const { user } = useUser();
  const firestore = useFirestore();

  const userProfileRef = useMemoFirebase(() => (user ? doc(firestore, 'users', user.uid) : null), [user, firestore]);
  const { data: userProfile } = useDoc(userProfileRef);

  const isMaintenanceActive = maintenanceLinks.some(link => pathname.startsWith(link.href));
  const [isMaintenanceOpen, setMaintenanceOpen] = useState(isMaintenanceActive);
  
  const isAdmin = userProfile?.roleId === 'admin';

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={pathname === '/'}
          tooltip="Dashboard"
        >
          <Link href="/">
            <LayoutDashboard />
            <span>Dashboard</span>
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
              <span>Maintenance</span>
              <ChevronDown className="ml-auto h-4 w-4 shrink-0 transition-transform duration-200 group-data-[collapsible=icon]:hidden data-[state=open]:rotate-180" />
            </SidebarMenuButton>
          </CollapsibleTrigger>
        </SidebarMenuItem>
        <CollapsibleContent>
          <SidebarMenuSub>
            {maintenanceLinks.map((link) => (
              <SidebarMenuSubItem key={link.href}>
                <SidebarMenuSubButton asChild isActive={pathname === link.href}>
                  <Link href={link.href}>
                    <link.icon />
                    <span>{link.label}</span>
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
          tooltip="Reference"
        >
          <Link href="/reference">
            <Book />
            <span>Reference Library</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>

      <SidebarMenuItem>
        <SidebarMenuButton
          asChild
          isActive={pathname.startsWith('/community')}
          tooltip="Community"
        >
          <Link href="/community">
            <Users />
            <span>Community</span>
          </Link>
        </SidebarMenuButton>
      </SidebarMenuItem>

      {isAdmin && (
        <SidebarMenuItem>
            <SidebarMenuButton
            asChild
            isActive={pathname.startsWith('/admin')}
            tooltip="Admin"
            >
            <Link href="/admin">
                <Shield />
                <span>Admin Panel</span>
            </Link>
            </SidebarMenuButton>
        </SidebarMenuItem>
      )}
    </SidebarMenu>
  );
}
