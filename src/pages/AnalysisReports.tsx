import { useCallback, useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { FileDown } from "lucide-react";
import { toast } from "sonner@2.0.3";
import {
  analysisReportsService,
  AnalysisReport,
} from "../services/analysisReportsService";
import { SearchBar } from "../components/shared/SearchBar";
import { AnalysisReportsTable } from "../components/analysisReports/AnalysisReportsTable";
import { AnalysisReportsFilters } from "../components/analysisReports/AnalysisReportsFilters";
import { companyMasterService } from "../services/companyMasterService";
import { linkReportService } from "../services/linkReportService";

export function AnalysisReports() {
  const [searchTerm, setSearchTerm] = useState("");
  const [reportSentFilter, setReportSentFilter] = useState("all");
  const [updatingReportSentIds, setUpdatingReportSentIds] = useState<
    Set<number>
  >(() => new Set());
  const [customerFilter, setCustomerFilter] = useState("all");
  const [meterNumberFilter, setMeterNumberFilter] = useState("all");
  const [wellNameFilter, setWellNameFilter] = useState("all");
  const [analysisNumberFilter, setAnalysisNumberFilter] = useState("all");
  const [analysisData, setAnalysisData] = useState<AnalysisReport[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const loadReports = useCallback(async () => {
    try {
      setIsLoading(true);
      await companyMasterService.fetchCompanies();
      const data = await analysisReportsService.fetchReports();
      setAnalysisData(data);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load analysis reports",
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const customers = analysisReportsService.getUniqueCustomers(analysisData);
  const getCascadeFilteredReports = (
    customer: string,
    wellName: string,
    meterNumber: string,
  ): AnalysisReport[] => {
    let source =
      customer === "all"
        ? analysisData
        : analysisReportsService.filterByCustomer(analysisData, customer);

    if (wellName !== "all") {
      source = analysisReportsService.filterByWellName(source, wellName);
    }
    if (meterNumber !== "all") {
      source = analysisReportsService.filterByMeterNumber(source, meterNumber);
    }

    return source;
  };

  const resetAnalysisNumberIfInvalid = (
    customer: string,
    wellName: string,
    meterNumber: string,
  ) => {
    const availableAnalysisNumbers =
      analysisReportsService.getUniqueAnalysisNumbers(
        getCascadeFilteredReports(customer, wellName, meterNumber),
      );

    if (
      analysisNumberFilter !== "all" &&
      !availableAnalysisNumbers.includes(analysisNumberFilter)
    ) {
      setAnalysisNumberFilter("all");
    }
  };

  const customerFilteredData = getCascadeFilteredReports(
    customerFilter,
    "all",
    "all",
  );
  const meterNumbers = analysisReportsService.getUniqueMeterNumbers(
    getCascadeFilteredReports(customerFilter, wellNameFilter, "all"),
  );
  const wellNames =
    analysisReportsService.getUniqueWellNames(customerFilteredData);
  const analysisNumbers = analysisReportsService.getUniqueAnalysisNumbers(
    getCascadeFilteredReports(
      customerFilter,
      wellNameFilter,
      meterNumberFilter,
    ),
  );

  const handleCustomerChange = (value: string) => {
    setCustomerFilter(value);

    const filteredByCustomer = getCascadeFilteredReports(value, "all", "all");
    const availableWells =
      analysisReportsService.getUniqueWellNames(filteredByCustomer);
    const nextWell =
      wellNameFilter !== "all" && !availableWells.includes(wellNameFilter)
        ? "all"
        : wellNameFilter;

    if (nextWell !== wellNameFilter) {
      setWellNameFilter("all");
    }

    const availableMeters = analysisReportsService.getUniqueMeterNumbers(
      getCascadeFilteredReports(value, nextWell, "all"),
    );
    const nextMeter =
      meterNumberFilter !== "all" &&
      !availableMeters.includes(meterNumberFilter)
        ? "all"
        : meterNumberFilter;

    if (nextMeter !== meterNumberFilter) {
      setMeterNumberFilter("all");
    }

    resetAnalysisNumberIfInvalid(value, nextWell, nextMeter);
  };

  const handleWellNameChange = (value: string) => {
    setWellNameFilter(value);

    const availableMeters = analysisReportsService.getUniqueMeterNumbers(
      getCascadeFilteredReports(customerFilter, value, "all"),
    );
    const nextMeter =
      meterNumberFilter !== "all" &&
      !availableMeters.includes(meterNumberFilter)
        ? "all"
        : meterNumberFilter;

    if (nextMeter !== meterNumberFilter) {
      setMeterNumberFilter("all");
    }

    resetAnalysisNumberIfInvalid(customerFilter, value, nextMeter);
  };

  const handleMeterNumberChange = (value: string) => {
    setMeterNumberFilter(value);
    resetAnalysisNumberIfInvalid(customerFilter, wellNameFilter, value);
  };

  let filteredData = analysisReportsService.searchReports(
    analysisData,
    searchTerm,
  );
  filteredData = analysisReportsService.filterByCustomer(
    filteredData,
    customerFilter,
  );
  filteredData = analysisReportsService.filterByReportSent(
    filteredData,
    reportSentFilter,
  );
  filteredData = analysisReportsService.filterByMeterNumber(
    filteredData,
    meterNumberFilter,
  );
  filteredData = analysisReportsService.filterByWellName(
    filteredData,
    wellNameFilter,
  );
  filteredData = analysisReportsService.filterByAnalysisNumber(
    filteredData,
    analysisNumberFilter,
  );

  const handleReportSentChange = async (
    report: AnalysisReport,
    reportSent: boolean,
  ) => {
    const id = report.sample_checkin_id;
    const previous = analysisData;

    setAnalysisData((rows) =>
      rows.map((row) =>
        row.sample_checkin_id === id ? { ...row, report_sent: reportSent } : row,
      ),
    );
    setUpdatingReportSentIds((ids) => new Set(ids).add(id));

    try {
      await analysisReportsService.updateReportSent(id, reportSent);
      toast.success(
        reportSent
          ? "Report marked as sent to customer"
          : "Report marked as not sent",
      );
    } catch (error) {
      setAnalysisData(previous);
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update sent-to-customer status",
      );
    } finally {
      setUpdatingReportSentIds((ids) => {
        const next = new Set(ids);
        next.delete(id);
        return next;
      });
    }
  };

  const handleDownload = async (report: AnalysisReport) => {
    try {
      await linkReportService.downloadAnalysisReport(
        report.sample_checkin_id,
        `Analysis-${report.analysis_number}.xlsx`,
      );
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to download report",
      );
    }
  };

  const handleExportAll = () => {
    const csvContent = analysisReportsService.exportToCSV(filteredData);
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `analysis_reports_${new Date().toISOString().split("T")[0]}.csv`,
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Reports exported successfully");
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-bold">Analysis Reports</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 mb-6">
            <div className="flex justify-between items-center">
              <SearchBar
                value={searchTerm}
                onChange={setSearchTerm}
                placeholder="Search reports..."
              />
              <Button onClick={handleExportAll} disabled={isLoading}>
                <FileDown className="w-4 h-4 mr-2" />
                Export All
              </Button>
            </div>
            <AnalysisReportsFilters
              reportSentFilter={reportSentFilter}
              customerFilter={customerFilter}
              meterNumberFilter={meterNumberFilter}
              wellNameFilter={wellNameFilter}
              analysisNumberFilter={analysisNumberFilter}
              customers={customers}
              meterNumbers={meterNumbers}
              wellNames={wellNames}
              analysisNumbers={analysisNumbers}
              onReportSentFilterChange={setReportSentFilter}
              onCustomerChange={handleCustomerChange}
              onMeterNumberChange={handleMeterNumberChange}
              onWellNameChange={handleWellNameChange}
              onAnalysisNumberChange={setAnalysisNumberFilter}
            />
          </div>

          {isLoading ? (
            <p className="py-8 text-center text-sm text-muted-foreground">
              Loading analysis reports...
            </p>
          ) : (
            <AnalysisReportsTable
              reports={filteredData}
              updatingReportSentIds={updatingReportSentIds}
              onDownload={handleDownload}
              onReportSentChange={handleReportSentChange}
            />
          )}

          <div className="mt-4 text-sm text-muted-foreground">
            Showing {filteredData.length} of {analysisData.length} reports
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
