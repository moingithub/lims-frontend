import { API_BASE_URL } from "../config/api";
import { parseApiError } from "../utils/parseApiError";
import { authService } from "./authService";

export const REPORT_TEMPLATE_MAX_BYTES = 15 * 1024 * 1024;

export interface ReportTemplate {
  id: number;
  name: string;
  original_file_name: string;
  active: boolean;
  created_by_id: number | null;
  created_at: string;
  updated_at: string;
}

export class ReportTemplateUploadError extends Error {
  readonly missingCells: string[];

  constructor(message: string, missingCells: string[] = []) {
    super(message);
    this.name = "ReportTemplateUploadError";
    this.missingCells = missingCells;
  }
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

async function readApiErrorBody(
  response: Response,
): Promise<{ message: string; missing: string[] }> {
  const fallback =
    response.status === 403
      ? "You do not have permission to perform this action"
      : response.status === 404
        ? "Report template not found"
        : "Request failed";

  const raw = await response.text().catch(() => "");
  if (!raw.trim()) {
    return {
      message: response.statusText?.trim() || fallback,
      missing: [],
    };
  }

  try {
    const body = JSON.parse(raw) as {
      error?: string;
      message?: string;
      missing?: unknown;
    };
    const message =
      (typeof body.error === "string" && body.error.trim()) ||
      (typeof body.message === "string" && body.message.trim()) ||
      raw.trim() ||
      fallback;
    const missing = Array.isArray(body.missing)
      ? body.missing.map((cell) => String(cell)).filter(Boolean)
      : [];
    return { message, missing };
  } catch {
    return { message: raw.trim() || fallback, missing: [] };
  }
}

function parseFilenameFromContentDisposition(
  header: string | null,
): string | null {
  if (!header) return null;
  const utf8Match = header.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].trim());
    } catch {
      return utf8Match[1].trim();
    }
  }
  const match = header.match(/filename="?([^";]+)"?/i);
  return match?.[1]?.trim() || null;
}

export const reportTemplatesService = {
  fetchReportTemplates: async (options?: {
    includeInactive?: boolean;
  }): Promise<ReportTemplate[]> => {
    const params = new URLSearchParams();
    if (options?.includeInactive) {
      params.set("include_inactive", "true");
    }
    const query = params.toString();
    const response = await fetch(
      `${API_BASE_URL}/report_templates${query ? `?${query}` : ""}`,
      {
        method: "GET",
        headers: buildAuthHeaders(),
      },
    );
    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to load report templates"),
      );
    }
    const data = await response.json();
    return Array.isArray(data) ? data : [];
  },

  fetchReportTemplateById: async (id: number): Promise<ReportTemplate> => {
    const response = await fetch(`${API_BASE_URL}/report_templates/${id}`, {
      method: "GET",
      headers: buildAuthHeaders(),
    });
    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to load report template"),
      );
    }
    return response.json();
  },

  uploadReportTemplate: async (
    file: File,
    name?: string,
  ): Promise<ReportTemplate> => {
    const ext = file.name.toLowerCase().endsWith(".xlsx");
    if (!ext) {
      throw new Error("Only .xlsx files are allowed");
    }
    if (file.size > REPORT_TEMPLATE_MAX_BYTES) {
      throw new Error("File is too large (maximum 15 MB)");
    }

    const formData = new FormData();
    formData.append("file", file);
    if (name?.trim()) {
      formData.append("name", name.trim());
    }

    const response = await fetch(`${API_BASE_URL}/report_templates`, {
      method: "POST",
      headers: buildAuthHeaders(),
      body: formData,
    });

    if (!response.ok) {
      const { message, missing } = await readApiErrorBody(response);
      if (missing.length > 0) {
        throw new ReportTemplateUploadError(message, missing);
      }
      throw new Error(message);
    }

    return response.json();
  },

  updateReportTemplate: async (
    id: number,
    payload: { name?: string; active?: boolean },
  ): Promise<ReportTemplate> => {
    const response = await fetch(`${API_BASE_URL}/report_templates/${id}`, {
      method: "PATCH",
      headers: buildAuthHeaders(true),
      body: JSON.stringify(payload),
    });
    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to update report template"),
      );
    }
    return response.json();
  },

  deleteReportTemplate: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/report_templates/${id}`, {
      method: "DELETE",
      headers: buildAuthHeaders(),
    });
    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to delete report template"),
      );
    }
  },

  downloadReportTemplate: async (
    template: Pick<ReportTemplate, "id" | "original_file_name">,
  ): Promise<void> => {
    const response = await fetch(
      `${API_BASE_URL}/report_templates/${template.id}/download`,
      {
        method: "GET",
        headers: buildAuthHeaders(),
      },
    );
    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to download report template"),
      );
    }

    const blob = await response.blob();
    const fileName =
      parseFilenameFromContentDisposition(
        response.headers.get("Content-Disposition"),
      ) ||
      template.original_file_name ||
      `report-template-${template.id}.xlsx`;

    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = objectUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(objectUrl);
  },

  searchTemplates: (
    templates: ReportTemplate[],
    searchTerm: string,
  ): ReportTemplate[] => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return templates;
    return templates.filter(
      (template) =>
        template.name.toLowerCase().includes(term) ||
        template.original_file_name.toLowerCase().includes(term),
    );
  },
};