import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AbsenceReportTab from './AbsenceReportTab';
import ScanLogTab from './ScanLogTab';

export default function AttendanceReports() {
  return (
    <div className="flex flex-1 flex-col gap-4 py-6">
      <Tabs defaultValue="absence-report">
        <TabsList>
          <TabsTrigger value="absence-report">Absence Report</TabsTrigger>
          <TabsTrigger value="scan-log">Scan Log</TabsTrigger>
        </TabsList>
        <TabsContent value="absence-report" keepMounted>
          <AbsenceReportTab />
        </TabsContent>
        <TabsContent value="scan-log" keepMounted>
          <ScanLogTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
