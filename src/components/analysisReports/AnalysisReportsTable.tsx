import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Button } from "../ui/button";
import { Checkbox } from "../ui/checkbox";
import { Download, Eye } from "lucide-react";
import { AnalysisReport } from "../../services/analysisReportsService";
import { resolveDisplayDate } from "../../utils/dateUtils";

interface AnalysisReportsTableProps {
  reports: AnalysisReport[];
  updatingReportSentIds: ReadonlySet<number>;
  onDownload: (report: AnalysisReport) => void;
  onReportSentChange: (report: AnalysisReport, reportSent: boolean) => void;
}

export function AnalysisReportsTable({
  reports,
  updatingReportSentIds,
  onDownload,
  onReportSentChange,
}: AnalysisReportsTableProps) {
  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Customer</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Analysis Type</TableHead>
            <TableHead>Analysis #</TableHead>
            <TableHead>Cylinder #</TableHead>
            <TableHead>Well/Facility</TableHead>
            <TableHead>Meter #</TableHead>
            <TableHead>Sent to customer</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reports.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={9}
                className="text-center text-muted-foreground py-8"
              >
                No records found
              </TableCell>
            </TableRow>
          ) : (
            reports.map((report) => {
              const rowId = report.sample_checkin_id;
              const isUpdating = updatingReportSentIds.has(rowId);

              return (
                <TableRow key={report.id}>
                  <TableCell>{report.customer}</TableCell>
                  <TableCell>
                    {resolveDisplayDate(report.date) || "N/A"}
                  </TableCell>
                  <TableCell>{report.analysis_type || "N/A"}</TableCell>
                  <TableCell>{report.analysis_number}</TableCell>
                  <TableCell>{report.cylinder_number}</TableCell>
                  <TableCell>{report.well_name}</TableCell>
                  <TableCell>{report.meter_number}</TableCell>
                  <TableCell>
                    <Checkbox
                      id={`report-sent-${rowId}`}
                      checked={report.report_sent}
                      disabled={isUpdating}
                      aria-label="Sent to customer"
                      onCheckedChange={(checked) => {
                        onReportSentChange(report, checked === true);
                      }}
                    />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDownload(report)}
                      disabled={!report.import_machine_report_id}
                      title="Download uploaded report"
                    >
                      <Download className="w-4 h-4 text-green-600" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled
                      title="View report (unavailable)"
                      aria-disabled="true"
                    >
                      <Eye className="w-4 h-4 text-muted-foreground" />
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}