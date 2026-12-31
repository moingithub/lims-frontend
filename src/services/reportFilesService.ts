import { API_BASE_URL } from "../config/api";
import {
  dateTimeLocalInputToIso,
  formatDateUS,
  getCurrentDateTimeLocalInputValue,
  toDateTimeLocalInputValue,
  toIsoDateInputValue,
} from "../utils/dateUtils";
import { authService } from "./authService";
import { sampleCheckInService } from "./sampleCheckInService";

export interface ReportFileRecord {
  company_id: number;
  sample_checkin_id: number;
  company_name: string;
  analysis_type: string;
  cylinder_number: string;
  analysis_number: string;
  well_name: string;
  meter_number: string;
  sample_date: string;
  status: string;
  work_order_number: string;
  sample_pressure: string;
  pressure_measured: string | null;
  pressure_unit: string;
  tag_image: string;
  instrument?: string | null;
  analyzed_on?: string | null;
  analyzed_by?: string | null;
  effective_start_date?: string | null;
  effective_end_date?: string | null;
  sample_method?: string | null;
  report_sent?: boolean | null;
}

export type FetchReportFilesOptions = {
  reportSent?: boolean;
};

function coercePressureField(
  value: string | number | null | undefined,
): string | null {
  if (value == null) return null;
  const trimmed = String(value).trim();
  return trimmed === "" ? null : trimmed;
}

export function normalizeReportFileRecord(
  raw: ReportFileRecord,
): ReportFileRecord {
  return {
    ...raw,
    sample_pressure: String(raw.sample_pressure ?? "").trim(),
    pressure_measured: coercePressureField(raw.pressure_measured),
    report_sent: raw.report_sent === true,
  };
}

const buildAuthHeaders = (jsonBody = false): HeadersInit => {
  const token = authService.getAccessToken();
  if (!token) {
    throw new Error("Your session has expired. Please log in again.");
  }
  return {
    Authorization: `Bearer ${token}`,
    ...(jsonBody ? { "Content-Type": "application/json" } : {}),
  };
};

async function parseApiError(
  response: Response,
  fallback: string,
): Promise<string> {
  const contentType = response.headers.get("Content-Type") ?? "";
  try {
    if (contentType.includes("application/json")) {
      const body = await response.json();
      const detail = typeof body?.detail === "string" ? body.detail : undefined;
      return (
        body?.error ||
        body?.message ||
        detail ||
        `${fallback} (${response.status})`
      );
    }
    const text = (await response.text()).trim();
    if (text) return text;
  } catch {
    // ignore parse errors
  }
  return `${fallback} (${response.status})`;
}

async function downloadFileFromResponse(
  response: Response,
  fallbackFileName: string,
): Promise<void> {
  const contentType = response.headers.get("Content-Type") ?? "";
  if (contentType.includes("application/json")) {
    throw new Error(
      await parseApiError(response, "Failed to download report template"),
    );
  }

  const blob = await response.blob();
  if (blob.size === 0) {
    throw new Error("Downloaded report template is empty");
  }

  const contentDisposition = response.headers.get("Content-Disposition");
  const fileNameMatch = contentDisposition?.match(
    /filename\*?=(?:UTF-8'')?["']?([^;"']+)["']?/i,
  );
  const fileName = fileNameMatch?.[1]
    ? decodeURIComponent(fileNameMatch[1])
    : fallbackFileName;
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function getDisplayPressure(record: ReportFileRecord): string {
  const measured = coercePressureField(record.pressure_measured);
  if (measured) return measured;
  return String(record.sample_pressure ?? "").trim();
}

/** Sample check-in status when measured pressure is at or below 25% of sample pressure. */
export const REJECTED_LOW_PRESSURE_STATUS = "Rejected – Low Pressure";

export const PENDING_PRESSURE_STATUS = "Pending";

export function canDeleteReportFile(record: ReportFileRecord): boolean {
  return String(record.status ?? "").trim() === PENDING_PRESSURE_STATUS;
}

export const REPORT_TEMPLATE_INSTRUMENTS = [
  "Inficon_1",
  "Scion GC_1",
  "Scion GC_2",
  "Scion GC_3",
  "Scion GC_4",
  "Inficon_2",
  "PetraMax",
  "Eravap",
  "DMA 4100",
  "DMA 4200",
  "Mettler Toledo",
  "Diana 700",
  "Clora",
] as const;

export const REPORT_TEMPLATE_ANALYZED_BY = [
  "Johannes Xie",
  "Jarrett Lee",
  "Stefan Carrasco",
  "Jared Goldsmith",
] as const;

/** Fields accepted by PATCH /report_files/:sample_checkin_id */
export type ReportFilePatchPayload = {
  pressure_measured?: string | null;
  status?: string;
  instrument?: string | null;
  analyzed_on?: string | null;
  analyzed_by?: string | null;
  effective_start_date?: string | null;
  effective_end_date?: string | null;
  sample_method?: string | null;
};

export const REPORT_TEMPLATE_SAMPLE_METHODS = [
  "Purge & Fill",
  "H2 Pop",
  "Sample Pump",
  "Tedlar Bag",
] as const;

export const DEFAULT_REPORT_SAMPLE_METHOD = REPORT_TEMPLATE_SAMPLE_METHODS[0];

export type ReportTemplateDownloadFields = {
  instrument: string;
  analyzedOn: string;
  analyzedBy: string;
  effectiveStartDate: string;
  effectiveEndDate: string;
  sampleMethod: string;
};

/** HTML date input (YYYY-MM-DD) → backend effective_* (DD-MM-YYYY). */
export function isoDateInputToEffectiveApiDate(isoDate: string): string {
  const [year, month, day] = isoDate.trim().split("-");
  if (!year || !month || !day) return isoDate;
  return `${day.padStart(2, "0")}-${month.padStart(2, "0")}-${year}`;
}

/** datetime-local input → ISO datetime for analyzed_on. */
export function isoDateInputToAnalyzedOnIso(isoDate: string): string {
  return dateTimeLocalInputToIso(isoDate);
}

export function buildReportTemplatePatchPayload(
  pressureMeasured: string,
  samplePressure: string | null | undefined,
  fields: ReportTemplateDownloadFields,
): ReportFilePatchPayload {
  const pressurePatch = buildPressurePatchPayload(
    pressureMeasured,
    samplePressure,
  );
  return {
    ...pressurePatch,
    instrument: fields.instrument.trim(),
    analyzed_on: fields.analyzedOn.trim()
      ? isoDateInputToAnalyzedOnIso(fields.analyzedOn)
      : null,
    analyzed_by: fields.analyzedBy.trim(),
    effective_start_date: fields.effectiveStartDate.trim()
      ? isoDateInputToEffectiveApiDate(fields.effectiveStartDate)
      : null,
    effective_end_date: fields.effectiveEndDate.trim()
      ? isoDateInputToEffectiveApiDate(fields.effectiveEndDate)
      : null,
    sample_method: fields.sampleMethod.trim() || null,
  };
}

function todayDateTimeLocalInputValue(): string {
  return getCurrentDateTimeLocalInputValue();
}

function firstNonEmpty(...values: (string | null | undefined)[]): string {
  for (const value of values) {
    const trimmed = value?.trim();
    if (trimmed) return trimmed;
  }
  return "";
}

function dateToIsoInput(value: string | null | undefined): string {
  if (!value?.trim()) return "";
  return toIsoDateInputValue(String(value)) || "";
}

/** Prefill Download Report Template from report list row and/or sample check-in. */
export async function loadReportTemplateDownloadFields(
  record: ReportFileRecord,
): Promise<ReportTemplateDownloadFields> {
  const sample = await sampleCheckInService.fetchSampleCheckInById(
    record.sample_checkin_id,
  );

  const instrument = firstNonEmpty(record.instrument, sample?.instrument);
  const analyzedBy = firstNonEmpty(record.analyzed_by, sample?.analyzed_by);
  const analyzedOn =
    toDateTimeLocalInputValue(record.analyzed_on ?? "") ||
    toDateTimeLocalInputValue(sample?.analyzed_on ?? "") ||
    todayDateTimeLocalInputValue();
  const effectiveStartDate =
    dateToIsoInput(record.effective_start_date) ||
    dateToIsoInput(sample?.effective_start_date);
  const effectiveEndDate =
    dateToIsoInput(record.effective_end_date) ||
    dateToIsoInput(sample?.effective_end_date);
  const sampleMethodRaw = firstNonEmpty(
    record.sample_method,
    sample?.sample_method,
  );
  const sampleMethod = sampleMethodRaw || DEFAULT_REPORT_SAMPLE_METHOD;

  return {
    instrument: instrument || REPORT_TEMPLATE_INSTRUMENTS[0],
    analyzedBy: analyzedBy || REPORT_TEMPLATE_ANALYZED_BY[0],
    analyzedOn,
    effectiveStartDate,
    effectiveEndDate,
    sampleMethod,
  };
}

export function instrumentOptionsForSelect(
  currentValue: string,
): readonly string[] {
  const trimmed = currentValue.trim();
  if (
    trimmed &&
    !(REPORT_TEMPLATE_INSTRUMENTS as readonly string[]).includes(trimmed)
  ) {
    return [trimmed, ...REPORT_TEMPLATE_INSTRUMENTS];
  }
  return REPORT_TEMPLATE_INSTRUMENTS;
}

export function analyzedByOptionsForSelect(
  currentValue: string,
): readonly string[] {
  const trimmed = currentValue.trim();
  if (
    trimmed &&
    !(REPORT_TEMPLATE_ANALYZED_BY as readonly string[]).includes(trimmed)
  ) {
    return [trimmed, ...REPORT_TEMPLATE_ANALYZED_BY];
  }
  return REPORT_TEMPLATE_ANALYZED_BY;
}

export function sampleMethodOptionsForSelect(
  currentValue: string,
): readonly string[] {
  const trimmed = currentValue.trim();
  if (
    trimmed &&
    !(REPORT_TEMPLATE_SAMPLE_METHODS as readonly string[]).includes(trimmed)
  ) {
    return [trimmed, ...REPORT_TEMPLATE_SAMPLE_METHODS];
  }
  return REPORT_TEMPLATE_SAMPLE_METHODS;
}

export function isLowPressureRejection(
  pressureMeasured: string,
  samplePressure: string | null | undefined,
): boolean {
  const measured = Number.parseFloat(pressureMeasured.trim());
  const sample = Number.parseFloat(String(samplePressure ?? "").trim());
  if (!Number.isFinite(measured) || !Number.isFinite(sample) || sample <= 0) {
    return false;
  }
  return measured <= sample * 0.25;
}

export function buildPressurePatchPayload(
  pressureMeasured: string,
  samplePressure?: string | null,
): Pick<ReportFilePatchPayload, "pressure_measured" | "status"> {
  const trimmed = pressureMeasured.trim();
  const status = isLowPressureRejection(trimmed, samplePressure)
    ? REJECTED_LOW_PRESSURE_STATUS
    : PENDING_PRESSURE_STATUS;
  return {
    pressure_measured: trimmed,
    status,
  };
}

export const reportFilesService = {
  loadReportTemplateDownloadFields,

  fetchReportFiles: async (
    options?: FetchReportFilesOptions,
  ): Promise<ReportFileRecord[]> => {
    const params = new URLSearchParams();
    if (options?.reportSent === true) {
      params.set("report_sent", "true");
    } else if (options?.reportSent === false) {
      params.set("report_sent", "false");
    }
    const query = params.toString();
    const url = `${API_BASE_URL}/report_files${query ? `?${query}` : ""}`;
    const response = await fetch(url, {
      method: "GET",
      headers: buildAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to load report files"),
      );
    }

    const data = (await response.json()) as ReportFileRecord[];
    return Array.isArray(data)
      ? data.map((row) => normalizeReportFileRecord(row))
      : [];
  },

  deleteSampleCheckin: async (sampleCheckinId: number): Promise<void> => {
    await sampleCheckInService.deleteSampleCheckIn(sampleCheckinId);
  },

  patchReportFile: async (
    sampleCheckinId: number,
    patch: ReportFilePatchPayload,
  ): Promise<ReportFileRecord> => {
    const response = await fetch(
      `${API_BASE_URL}/report_files/${sampleCheckinId}`,
      {
        method: "PATCH",
        headers: buildAuthHeaders(true),
        body: JSON.stringify(patch),
      },
    );

    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to update report file"),
      );
    }

    const raw = await response.json().catch(() => null);
    if (raw && typeof raw === "object" && "sample_checkin_id" in raw) {
      return normalizeReportFileRecord(raw as ReportFileRecord);
    }

    return {
      sample_checkin_id: sampleCheckinId,
      ...patch,
    } as ReportFileRecord;
  },

  updatePressureMeasured: async (
    sampleCheckinId: number,
    pressureMeasured: string,
    currentRecord?: ReportFileRecord | null,
  ): Promise<ReportFileRecord> => {
    const patchBody = buildPressurePatchPayload(
      pressureMeasured,
      currentRecord?.sample_pressure,
    );
    return reportFilesService.patchReportFile(sampleCheckinId, patchBody);
  },

  downloadReportTemplate: async (
    sampleCheckinId: number,
    reportTemplateId: number,
    fallbackFileName = "report.xlsx",
  ): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/report_files`, {
      method: "POST",
      headers: buildAuthHeaders(true),
      body: JSON.stringify({
        sample_checkin: sampleCheckinId,
        report_template_id: reportTemplateId,
      }),
    });

    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to download report template"),
      );
    }

    const downloadName = fallbackFileName.endsWith(".xlsx")
      ? fallbackFileName
      : `${fallbackFileName}.xlsx`;
    await downloadFileFromResponse(response, downloadName);
  },

  /** PATCH report fields, then POST download (workbook uses saved check-in data). */
  updatePressureAndDownloadTemplate: async (
    sampleCheckinId: number,
    reportTemplateId: number,
    pressureMeasured: string,
    currentRecord: ReportFileRecord | null | undefined,
    templateFields: ReportTemplateDownloadFields,
    fallbackFileName?: string,
  ): Promise<ReportFileRecord> => {
    const trimmed = pressureMeasured.trim();
    const updated = await reportFilesService.patchReportFile(
      sampleCheckinId,
      buildReportTemplatePatchPayload(
        trimmed,
        currentRecord?.sample_pressure,
        templateFields,
      ),
    );

    await reportFilesService.downloadReportTemplate(
      sampleCheckinId,
      reportTemplateId,
      fallbackFileName,
    );
    return updated;
  },

  searchRecords: (
    records: ReportFileRecord[],
    searchTerm: string,
  ): ReportFileRecord[] => {
    if (!searchTerm.trim()) return records;

    const term = searchTerm.toLowerCase();
    return records.filter((record) =>
      [
        record.company_name,
        record.analysis_number,
        record.work_order_number,
        record.cylinder_number,
        record.status,
        record.analysis_type,
        record.well_name,
        record.meter_number,
      ].some(
        (value) => value != null && String(value).toLowerCase().includes(term),
      ),
    );
  },

  filterByCompany: (
    records: ReportFileRecord[],
    company: string,
  ): ReportFileRecord[] => {
    if (company === "all") return records;
    return records.filter((record) => record.company_name === company);
  },

  filterByStatus: (
    records: ReportFileRecord[],
    status: string,
  ): ReportFileRecord[] => {
    if (status === "all") return records;
    return records.filter((record) => record.status === status);
  },

  filterByMeterNumber: (
    records: ReportFileRecord[],
    meterNumber: string,
  ): ReportFileRecord[] => {
    if (meterNumber === "all") return records;
    return records.filter((record) => record.meter_number === meterNumber);
  },

  filterByWellName: (
    records: ReportFileRecord[],
    wellName: string,
  ): ReportFileRecord[] => {
    if (wellName === "all") return records;
    return records.filter((record) => record.well_name === wellName);
  },

  filterByAnalysisNumber: (
    records: ReportFileRecord[],
    analysisNumber: string,
  ): ReportFileRecord[] => {
    if (analysisNumber === "all") return records;
    return records.filter(
      (record) => record.analysis_number === analysisNumber,
    );
  },

  getUniqueStatuses: (records: ReportFileRecord[]): string[] => {
    return Array.from(new Set(records.map((record) => record.status))).sort();
  },

  getUniqueCompanies: (records: ReportFileRecord[]): string[] => {
    return Array.from(
      new Set(records.map((record) => record.company_name)),
    ).sort();
  },

  getUniqueMeterNumbers: (records: ReportFileRecord[]): string[] => {
    return Array.from(
      new Set(
        records
          .map((record) => record.meter_number.trim())
          .filter((value) => value.length > 0),
      ),
    ).sort();
  },

  getUniqueWellNames: (records: ReportFileRecord[]): string[] => {
    return Array.from(
      new Set(
        records
          .map((record) => record.well_name.trim())
          .filter((value) => value.length > 0),
      ),
    ).sort();
  },

  getUniqueAnalysisNumbers: (records: ReportFileRecord[]): string[] => {
    return Array.from(
      new Set(
        records
          .map((record) => record.analysis_number.trim())
          .filter((value) => value.length > 0),
      ),
    ).sort();
  },

  exportToCSV: (records: ReportFileRecord[]): string => {
    const headers = [
      "Work Order #",
      "Company",
      "Analysis Type",
      "Cylinder #",
      "Analysis #",
      "Well/Facility",
      "Meter #",
      "Sample Date",
      "Status",
    ];

    const formatSampleDateForExport = (value: string): string => {
      if (!value?.trim()) return "";
      try {
        return formatDateUS(value);
      } catch {
        return value;
      }
    };

    const rows = records.map((record) => [
      record.work_order_number,
      record.company_name,
      record.analysis_type,
      record.cylinder_number,
      record.analysis_number,
      record.well_name,
      record.meter_number,
      formatSampleDateForExport(record.sample_date),
      record.status,
    ]);

    return [headers.join(","), ...rows.map((row) => row.join(","))].join("\n");
  },

  uploadCustomerReport: async (
    sampleCheckinId: number,
    file: File,
  ): Promise<{
    sample_checkin_id: number;
    stored_file_name: string;
    original_file_name: string;
    uploaded_at: string;
    path: string;
  }> => {
    const formData = new FormData();
    formData.append("file", file);

    const response = await fetch(
      `${API_BASE_URL}/report_files/${sampleCheckinId}/customer_report/upload`,
      {
        method: "POST",
        headers: buildAuthHeaders(),
        body: formData,
      },
    );

    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to upload customer report"),
      );
    }

    return response.json();
  },

  downloadCustomerReport: async (
    sampleCheckinId: number,
    fallbackFileName: string,
  ): Promise<void> => {
    const response = await fetch(
      `${API_BASE_URL}/report_files/${sampleCheckinId}/customer_report/download`,
      {
        method: "GET",
        headers: buildAuthHeaders(),
      },
    );

    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to download customer report"),
      );
    }

    await downloadFileFromResponse(response, fallbackFileName);
  },

  deleteCustomerReport: async (sampleCheckinId: number): Promise<void> => {
    const response = await fetch(
      `${API_BASE_URL}/report_files/${sampleCheckinId}/customer_report`,
      {
        method: "DELETE",
        headers: buildAuthHeaders(),
      },
    );

    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to delete customer report"),
      );
    }
  },
};
