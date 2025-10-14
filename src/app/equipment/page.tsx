import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Database, PlusCircle, FileText, QrCode } from "lucide-react";
import { equipmentData } from '@/lib/placeholder-data';

const statusVariantMap: { [key: string]: 'default' | 'secondary' | 'destructive' } = {
  'Operational': 'default',
  'Warning': 'secondary',
  'Maintenance Due': 'destructive',
};

export default function EquipmentPage() {
  return (
    <div className="container mx-auto px-4 py-8">
      <PageHeader>
        <PageHeaderTitle>
          <Database className="w-8 h-8 mr-2 inline-block" />
          Equipment Database
        </PageHeaderTitle>
        <PageHeaderDescription>Manage and track all your equipment in one centralized location.</PageHeaderDescription>
      </PageHeader>
      
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <div>
            <CardTitle>All Equipment</CardTitle>
            <CardDescription>A list of all registered equipment.</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm"><QrCode /> Scan QR</Button>
            <Button variant="outline" size="sm"><FileText /> Generate Report</Button>
            <Button size="sm"><PlusCircle /> Add Equipment</Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Equipment ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Last Maintenance</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {equipmentData.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="font-medium font-code">{item.id}</TableCell>
                  <TableCell>{item.name}</TableCell>
                  <TableCell>{item.type}</TableCell>
                  <TableCell>{item.lastMaintenance}</TableCell>
                  <TableCell>
                    <Badge variant={statusVariantMap[item.status] || 'default'}>{item.status}</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="sm">Details</Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
