// Unified Company Area Service - Handles CRUD operations, search, validation, geographic management, and helper methods
import { API_BASE_URL } from "../config/api";
import { parseApiError } from "../utils/parseApiError";
import { authService } from "./authService";
import { companyMasterService } from "./companyMasterService";

export interface CompanyArea {
  id: number;
  company_id: number;
  /** From API `company_name` (or legacy nested company) / company master. */
  company_name: string;
  /** From API `company_code` (or legacy nested company) / company master. */
  company_code: string;
  area: string;
  description: string;
  gl_code: string;
  pay_key: string;
  po: string;
  authorized_by: string;
  cost_code: string;
  active: boolean;
  created_by: number;
}

type ApiCompanyArea = {
  id: number;
  company_id: number;
  area: string;
  description?: string | null;
  gl_code?: string | null;
  pay_key?: string | null;
  po?: string | null;
  authorized_by?: string | null;
  cost_code?: string | null;
  active: boolean;
  created_by_id: number | null;
  company_name?: string | null;
  company_code?: string | null;
  /** @deprecated API flattens company fields; kept for older payloads */
  company?: { code?: string | null; name?: string | null } | null;
};

let companyAreasCache: CompanyArea[] = [];
let companyAreasLoaded = false;

const resolveCompanyLabels = (
  companyId: number,
  fromApi: Pick<ApiCompanyArea, "company_name" | "company_code" | "company">,
): { company_name: string; company_code: string } => {
  const flatName = fromApi.company_name?.trim();
  if (flatName) {
    return {
      company_name: flatName,
      company_code: fromApi.company_code?.trim() ?? "",
    };
  }
  const nestedName = fromApi.company?.name?.trim();
  if (nestedName) {
    return {
      company_name: nestedName,
      company_code: fromApi.company?.code?.trim() ?? "",
    };
  }
  const company = companyMasterService.getCompanyById(companyId);
  return {
    company_name: company?.company_name ?? "",
    company_code: company?.company_code ?? "",
  };
};

/** Matches GET /company_areas order: company name, area, id. */
export function sortCompanyAreasByCompanyAndArea(
  areas: CompanyArea[],
): CompanyArea[] {
  return [...areas].sort((a, b) => {
    const byCompany = a.company_name.localeCompare(b.company_name, undefined, {
      sensitivity: "base",
    });
    if (byCompany !== 0) return byCompany;
    const byArea = a.area.localeCompare(b.area, undefined, {
      sensitivity: "base",
    });
    if (byArea !== 0) return byArea;
    return a.id - b.id;
  });
}

export function formatCompanyAreaCompanyDisplay(area: CompanyArea): string {
  const name = area.company_name.trim();
  const code = area.company_code.trim();
  if (name && code) return `${name} (${code})`;
  if (name) return name;
  if (code) return code;
  return `Company #${area.company_id}`;
}

const mapApiCompanyArea = (area: ApiCompanyArea): CompanyArea => {
  const labels = resolveCompanyLabels(area.company_id, area);
  return {
    id: area.id,
    company_id: area.company_id,
    company_name: labels.company_name,
    company_code: labels.company_code,
    area: area.area,
    description: area.description?.trim() ?? "",
    gl_code: area.gl_code?.trim() ?? "",
    pay_key: area.pay_key?.trim() ?? "",
    po: area.po?.trim() ?? "",
    authorized_by: area.authorized_by?.trim() ?? "",
    cost_code: area.cost_code?.trim() ?? "",
    active: area.active,
    created_by: area.created_by_id ?? 0,
  };
};

const commitCompanyAreasCache = (areas: CompanyArea[]): CompanyArea[] => {
  companyAreasCache = sortCompanyAreasByCompanyAndArea(areas);
  companyAreasLoaded = true;
  return companyAreasCache;
};

type CompanyAreaWritePayload = Omit<
  CompanyArea,
  "id" | "created_by" | "company_name" | "company_code"
>;

const serializeCompanyAreaPayload = (companyArea: CompanyAreaWritePayload) => ({
  company_id: companyArea.company_id,
  area: companyArea.area,
  description: companyArea.description,
  gl_code: companyArea.gl_code.trim() || null,
  pay_key: companyArea.pay_key.trim() || null,
  po: companyArea.po.trim() || null,
  authorized_by: companyArea.authorized_by.trim() || null,
  cost_code: companyArea.cost_code.trim() || null,
  active: companyArea.active,
});

const buildAuthHeaders = (): HeadersInit => {
  const token = authService.getAuthState().token;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const companyAreaService = {
  // ========== CRUD Operations ==========

  // Get all company areas
  getCompanyAreas: (): CompanyArea[] => {
    return companyAreasCache;
  },

  // Fetch company areas from API (cached)
  fetchCompanyAreas: async (force = false): Promise<CompanyArea[]> => {
    if (companyAreasLoaded && !force) return companyAreasCache;

    const response = await fetch(`${API_BASE_URL}/company_areas`, {
      method: "GET",
      headers: buildAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to load company areas"),
      );
    }

    const data: ApiCompanyArea[] = await response.json();
    return commitCompanyAreasCache(
      Array.isArray(data) ? data.map(mapApiCompanyArea) : [],
    );
  },

  // Replace cached company areas (local updates)
  setCompanyAreas: (areas: CompanyArea[]): void => {
    commitCompanyAreasCache(areas);
  },

  sortByCompanyAndArea: sortCompanyAreasByCompanyAndArea,

  formatCompanyAreaCompanyDisplay,

  // Add a new company area
  addCompanyArea: async (
    companyArea: CompanyAreaWritePayload,
  ): Promise<CompanyArea> => {
    const response = await fetch(`${API_BASE_URL}/company_areas`, {
      method: "POST",
      headers: buildAuthHeaders(),
      body: JSON.stringify(serializeCompanyAreaPayload(companyArea)),
    });

    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to create company area"),
      );
    }

    const data: ApiCompanyArea = await response.json();
    const createdArea = mapApiCompanyArea(data);
    commitCompanyAreasCache([...companyAreasCache, createdArea]);
    return createdArea;
  },

  // Update an existing company area
  updateCompanyArea: async (
    id: number,
    updatedCompanyArea: CompanyAreaWritePayload & { id?: number },
  ): Promise<CompanyArea> => {
    const response = await fetch(`${API_BASE_URL}/company_areas/${id}`, {
      method: "PUT",
      headers: buildAuthHeaders(),
      body: JSON.stringify(serializeCompanyAreaPayload(updatedCompanyArea)),
    });

    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to update company area"),
      );
    }

    const data: ApiCompanyArea = await response.json();
    const savedArea = mapApiCompanyArea(data);
    commitCompanyAreasCache(
      companyAreasCache.map((area) => (area.id === id ? savedArea : area)),
    );
    return savedArea;
  },

  // Delete a company area
  deleteCompanyArea: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/company_areas/${id}`, {
      method: "DELETE",
      headers: buildAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to delete company area"),
      );
    }

    commitCompanyAreasCache(
      companyAreasCache.filter((area) => area.id !== id),
    );
  },

  // Search company areas by multiple fields
  searchCompanyAreas: (
    companyAreas: CompanyArea[],
    searchTerm: string,
  ): CompanyArea[] => {
    const normalized = searchTerm.trim().toLowerCase();
    if (!normalized) return companyAreas;

    return companyAreas.filter(
      (area) =>
        area.company_id.toString().includes(normalized) ||
        area.company_name.toLowerCase().includes(normalized) ||
        area.company_code.toLowerCase().includes(normalized) ||
        area.area.toLowerCase().includes(normalized) ||
        area.description.toLowerCase().includes(normalized) ||
        area.gl_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        area.pay_key.toLowerCase().includes(searchTerm.toLowerCase()) ||
        area.po.toLowerCase().includes(searchTerm.toLowerCase()) ||
        area.authorized_by.toLowerCase().includes(searchTerm.toLowerCase()) ||
        area.cost_code.toLowerCase().includes(searchTerm.toLowerCase()),
    );
  },

  // Validate company area data
  validateCompanyArea: (
    companyArea: Partial<CompanyArea>,
  ): { valid: boolean; error?: string } => {
    if (!companyArea.company_id) {
      return { valid: false, error: "Company is required" };
    }
    if (!companyArea.area || companyArea.area.trim() === "") {
      return { valid: false, error: "Area is required" };
    }
    return { valid: true };
  },

  // ========== Helper Methods ==========

  // Get a single company area by ID
  getCompanyAreaById: (id: number): CompanyArea | undefined => {
    return companyAreasCache.find((area) => area.id === id);
  },

  // Get company areas by company ID
  getAreasByCompanyId: (companyId: number): CompanyArea[] => {
    return companyAreasCache.filter((area) => area.company_id === companyId);
  },

  // Get active company areas by company ID
  getActiveAreasByCompanyId: (companyId: number): CompanyArea[] => {
    return companyAreasCache.filter(
      (area) => area.company_id === companyId && area.active,
    );
  },

  // Get company area by area name (first match — prefer getAreaByNameForCompany)
  getAreaByName: (areaName: string): CompanyArea | undefined => {
    return companyAreasCache.find(
      (area) => area.area.toLowerCase() === areaName.toLowerCase(),
    );
  },

  getAreaByNameForCompany: (
    areaName: string,
    companyId: number,
  ): CompanyArea | undefined => {
    return companyAreasCache.find(
      (area) =>
        area.company_id === companyId &&
        area.area.toLowerCase() === areaName.toLowerCase(),
    );
  },

  // Check if area exists for company
  areaExistsForCompany: (
    companyId: number,
    areaName: string,
    excludeId?: number,
  ): boolean => {
    return companyAreasCache.some(
      (area) =>
        area.company_id === companyId &&
        area.area === areaName &&
        area.id !== excludeId,
    );
  },

  // Get active company areas only
  getActiveCompanyAreas: (): CompanyArea[] => {
    return companyAreasCache.filter((area) => area.active);
  },

  // Get inactive company areas only
  getInactiveCompanyAreas: (): CompanyArea[] => {
    return companyAreasCache.filter((area) => !area.active);
  },

  // Get primary area for company (first active area)
  getPrimaryAreaForCompany: (companyId: number): CompanyArea | undefined => {
    return companyAreasCache.find(
      (area) => area.company_id === companyId && area.active,
    );
  },

  // Get all areas for company sorted by area name
  getAllAreasForCompany: (companyId: number): CompanyArea[] => {
    return companyAreasCache
      .filter((area) => area.company_id === companyId)
      .sort((a, b) => a.area.localeCompare(b.area));
  },

  // Count active areas
  countActiveAreas: (): number => {
    return companyAreasCache.filter((area) => area.active).length;
  },

  // Count inactive areas
  countInactiveAreas: (): number => {
    return companyAreasCache.filter((area) => !area.active).length;
  },

  // Count areas by company ID
  countAreasByCompanyId: (companyId: number): number => {
    return companyAreasCache.filter((area) => area.company_id === companyId)
      .length;
  },

  // Count active areas by company ID
  countActiveAreasByCompanyId: (companyId: number): number => {
    return companyAreasCache.filter(
      (area) => area.company_id === companyId && area.active,
    ).length;
  },

  // Get unique company IDs from areas
  getUniqueCompanyIds: (): number[] => {
    const ids = companyAreasCache.map((a) => a.company_id);
    return Array.from(new Set(ids));
  },

  // Get unique areas
  getUniqueAreas: (): string[] => {
    const areas = companyAreasCache.map((a) => a.area);
    return Array.from(new Set(areas));
  },

  // ========== Company-Related Methods ==========

  // Get companies with areas
  getCompaniesWithAreas: (): { company_id: number; areaCount: number }[] => {
    const companyIds = companyAreaService.getUniqueCompanyIds();
    return companyIds.map((id) => ({
      company_id: id,
      areaCount: companyAreaService.countAreasByCompanyId(id),
    }));
  },

  // Check if company has areas
  hasAreasForCompany: (companyId: number): boolean => {
    return companyAreasCache.some((area) => area.company_id === companyId);
  },

  // Check if company has active areas
  hasActiveAreasForCompany: (companyId: number): boolean => {
    return companyAreasCache.some(
      (area) => area.company_id === companyId && area.active,
    );
  },

  // Group areas by company ID
  getAreasGroupedByCompanyId: (): { [companyId: number]: CompanyArea[] } => {
    const grouped: { [companyId: number]: CompanyArea[] } = {};
    companyAreasCache.forEach((area) => {
      if (!grouped[area.company_id]) {
        grouped[area.company_id] = [];
      }
      grouped[area.company_id].push(area);
    });
    return grouped;
  },

  // ========== Statistics & Reporting Methods ==========

  // Get company area statistics
  getCompanyAreaStatistics: (): {
    total: number;
    active: number;
    inactive: number;
    byCompanyId: { [companyId: number]: number };
  } => {
    const stats = {
      total: companyAreasCache.length,
      active: companyAreasCache.filter((a) => a.active).length,
      inactive: companyAreasCache.filter((a) => !a.active).length,
      byCompanyId: {} as { [companyId: number]: number },
    };

    companyAreasCache.forEach((area) => {
      stats.byCompanyId[area.company_id] =
        (stats.byCompanyId[area.company_id] || 0) + 1;
    });

    return stats;
  },

  // Get company area summary
  getCompanyAreaSummary: (): {
    company_id: number;
    total: number;
    active: number;
    inactive: number;
    primaryArea: string;
  }[] => {
    const companyIds = companyAreaService.getUniqueCompanyIds();
    return companyIds.map((id) => {
      const areas = companyAreaService.getAreasByCompanyId(id);
      const primaryArea = companyAreaService.getPrimaryAreaForCompany(id);
      return {
        company_id: id,
        total: areas.length,
        active: areas.filter((a) => a.active).length,
        inactive: areas.filter((a) => !a.active).length,
        primaryArea: primaryArea ? primaryArea.area : "N/A",
      };
    });
  },

  // Get coverage analysis (areas per company)
  getCoverageAnalysis: (): {
    averageAreasPerCompany: number;
    maxAreasCompanyId: number;
    maxAreasCount: number;
    minAreasCompanyId: number;
    minAreasCount: number;
  } => {
    const companyIds = companyAreaService.getUniqueCompanyIds();
    const areaCounts = companyIds.map((id) => ({
      company_id: id,
      count: companyAreaService.countAreasByCompanyId(id),
    }));

    const total = areaCounts.reduce((sum, item) => sum + item.count, 0);
    const max = areaCounts.reduce((prev, curr) =>
      curr.count > prev.count ? curr : prev,
    );
    const min = areaCounts.reduce((prev, curr) =>
      curr.count < prev.count ? curr : prev,
    );

    return {
      averageAreasPerCompany: total / companyIds.length,
      maxAreasCompanyId: max.company_id,
      maxAreasCount: max.count,
      minAreasCompanyId: min.company_id,
      minAreasCount: min.count,
    };
  },

  // ========== UI Helper Methods ==========

  // Get area names for dropdown
  getAreaNames: (): string[] => {
    return companyAreasCache.map((area) => area.area);
  },

  // Get active area names for dropdown
  getActiveAreaNames: (): string[] => {
    return companyAreasCache
      .filter((area) => area.active)
      .map((area) => area.area);
  },

  // Get area names by company for dropdown
  getAreaNamesByCompanyId: (companyId: number): string[] => {
    return companyAreasCache
      .filter((area) => area.company_id === companyId && area.active)
      .map((area) => area.area);
  },

  // Get company area options for select components
  getCompanyAreaOptions: (): { value: number; label: string }[] => {
    return companyAreasCache.map((area) => ({
      value: area.id,
      label: area.area,
    }));
  },

  // Get active company area options for select components
  getActiveCompanyAreaOptions: (): { value: number; label: string }[] => {
    return companyAreasCache
      .filter((area) => area.active)
      .map((area) => ({
        value: area.id,
        label: area.area,
      }));
  },

  // Get area options by company ID
  getAreaOptionsByCompanyId: (
    companyId: number,
  ): { value: number; label: string }[] => {
    return companyAreasCache
      .filter((area) => area.company_id === companyId && area.active)
      .map((area) => ({
        value: area.id,
        label: area.area,
      }));
  },

  // Get company area options with full details
  getCompanyAreaOptionsDetailed: (): {
    value: number;
    label: string;
    company_id: number;
    description: string;
  }[] => {
    return companyAreasCache.map((area) => ({
      value: area.id,
      label: area.area,
      company_id: area.company_id,
      description: area.description,
    }));
  },

  // Format company area display
  formatCompanyAreaDisplay: (areaId: number): string => {
    const area = companyAreasCache.find((a) => a.id === areaId);
    return area ? area.area : `Area ${areaId}`;
  },

  // Get status badge styling
  getStatusBadge: (active: boolean): string => {
    return active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800";
  },

  // Format area description (truncate if too long)
  formatAreaDescription: (
    description: string,
    maxLength: number = 50,
  ): string => {
    if (description.length <= maxLength) return description;
    return description.substring(0, maxLength) + "...";
  },
};
