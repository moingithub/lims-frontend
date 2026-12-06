import { useRef } from "react";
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
import { Download, Loader2, Trash2, Upload } from "lucide-react";
import {
  AnalysisReport,
  hasCustomerReportUploaded,
} from "../../services/analysisReportsService";
import { resolveDisplayDate } from "../../utils/dateUtils";

interface AnalysisReportsTableProps {
  reports: AnalysisReport[];
  updatingReportSentIds: ReadonlySet<number>;
  uploadingReportIds: ReadonlySet<number>;
  downloadingReportIds: ReadonlySet<number>;
  deletingReportIds: ReadonlySet<number>;
  onUploadCustomerReport: (report: AnalysisReport, file: File) => void;
  onDownloadCustomerReport: (report: AnalysisReport) => void;
  onDeleteCustomerReport: (report: AnalysisReport) => void;
  onReportSentChange: (report: AnalysisReport, reportSent: boolean) => void;
}

export function AnalysisReportsTable({
  reports,
  updatingReportSentIds,
  uploadingReportIds,
  downloadingReportIds,
  deletingReportIds,
  onUploadCustomerReport,
  onDownloadCustomerReport,
  onDeleteCustomerReport,
  onReportSentChange,
}: AnalysisReportsTableProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const uploadTargetRef = useRef<AnalysisReport | null>(null);

  const handleUploadClick = (report: AnalysisReport) => {
    uploadTargetRef.current = report;
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    const report = uploadTargetRef.current;
    if (file && report) {
      onUploadCustomerReport(report, file);
    }
    event.target.value = "";
    uploadTargetRef.current = null;
  };

  return (
    <div className="border rounded-lg overflow-hidden">
      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        accept=".xlsx,.xls,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel"
        onChange={handleFileChange}
      />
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
              const isUploading = uploadingReportIds.has(rowId);
              const isDownloading = downloadingReportIds.has(rowId);
              const isDeleting = deletingReportIds.has(rowId);
              const rowBusy = isUploading || isDownloading || isDeleting;
              const canDownloadCustomerReport = hasCustomerReportUploaded(report);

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
                    <div className="flex justify-end gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleUploadClick(report)}
                        disabled={rowBusy}
                        title="Upload customer report"
                      >
                        {isUploading ? (
                          <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
                        ) : (
                          <Upload className="w-4 h-4 text-blue-600" />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDownloadCustomerReport(report)}
                        disabled={!canDownloadCustomerReport || rowBusy}
                        title={
                          canDownloadCustomerReport
                            ? "Download customer report"
                            : "Upload a customer report first"
                        }
                      >
                        {isDownloading ? (
                          <Loader2 className="w-4 h-4 animate-spin text-green-600" />
                        ) : (
                          <Download
                            className={`w-4 h-4 ${canDownloadCustomerReport ? "text-green-600" : "text-gray-400"}`}
                          />
                        )}
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onDeleteCustomerReport(report)}
                        disabled={!canDownloadCustomerReport || rowBusy}
                        title={
                          canDownloadCustomerReport
                            ? "Delete customer report"
                            : "No customer report to delete"
                        }
                      >
                        {isDeleting ? (
                          <Loader2 className="w-4 h-4 animate-spin text-red-600" />
                        ) : (
                          <Trash2
                            className={`w-4 h-4 ${canDownloadCustomerReport ? "text-red-600" : "text-gray-400"}`}
                          />
                        )}
                      </Button>
                    </div>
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