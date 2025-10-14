import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Wrench, Cog, Droplets, CircleDot, Zap, BellRing, ClipboardList } from "lucide-react";

const utilities = [
  { name: 'Belt & Pulley Speed', icon: Cog, description: 'Calculate speed and ratios' },
  { name: 'Pump Flow & Efficiency', icon: Droplets, description: 'Analyze pump performance' },
  { name: 'Bearing Life (L10)', icon: CircleDot, description: 'Estimate bearing lifespan' },
  { name: 'Motor RPM Calculator', icon: Zap, description: 'Determine motor speed' },
  { name: 'Lubrication Reminders', icon: BellRing, description: 'Set and manage schedules' },
  { name: 'Inspection Checklists', icon: ClipboardList, description: 'Standardize inspections' },
];

export default function MaintenancePage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Wrench className="w-8 h-8 mr-2 inline-block" />
          Maintenance Utilities
        </PageHeaderTitle>
        <PageHeaderDescription>Tools to streamline your maintenance workflow and ensure equipment reliability.</PageHeaderDescription>
      </PageHeader>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {utilities.map((util) => (
          <Card key={util.name} className="hover:border-primary/80 hover:shadow-lg transition-all duration-300 cursor-pointer group">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-lg font-medium">{util.name}</CardTitle>
              <util.icon className="w-6 h-6 text-muted-foreground group-hover:text-primary transition-colors" />
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{util.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
