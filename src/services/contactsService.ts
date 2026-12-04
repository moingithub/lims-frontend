// Unified Contacts Service - Handles CRUD operations, search, validation, contact management, and helper methods
import { API_BASE_URL } from "../config/api";
import { parseApiError } from "../utils/parseApiError";
import { authService } from "./authService";
import { companyMasterService } from "./companyMasterService";
import { companyAreaService } from "./companyAreaService";

export interface Contact {
  id: number;
  company_id: number;
  company_area_id?: number | null;
  /** From API `company_name` / company master (display). */
  company_name: string;
  /** From API `company_code` / company master (display). */
  company_code: string;
  /** Linked company area label from API `area` / company areas cache. */
  area: string;
  name: string;
  phone: string;
  email: string;
  active: boolean;
  created_by: number;
}

type ApiContact = {
  id: number;
  company_id: number;
  company_area_id?: number | null;
  name: string;
  phone: string;
  email: string;
  active: boolean;
  created_by_id: number | null;
  company_name?: string | null;
  company_code?: string | null;
  area?: string | null;
  company?: { code?: string | null; name?: string | null } | null;
  company_area?: { area?: string | null } | null;
};

let contactsCache: Contact[] = [];
let contactsLoaded = false;

const resolveContactDisplayFields = (
  fromApi: Pick<
    ApiContact,
    | "company_id"
    | "company_area_id"
    | "company_name"
    | "company_code"
    | "area"
    | "company"
    | "company_area"
  >,
): Pick<Contact, "company_name" | "company_code" | "area"> => {
  let company_name = fromApi.company_name?.trim() ?? "";
  let company_code = fromApi.company_code?.trim() ?? "";
  let area = fromApi.area?.trim() ?? "";

  if (!company_name && fromApi.company?.name?.trim()) {
    company_name = fromApi.company.name.trim();
    company_code = fromApi.company.code?.trim() ?? "";
  }
  if (!company_name) {
    const company = companyMasterService.getCompanyById(fromApi.company_id);
    company_name = company?.company_name ?? "";
    company_code = company?.company_code ?? "";
  }

  if (!area && fromApi.company_area?.area?.trim()) {
    area = fromApi.company_area.area.trim();
  }
  if (!area && fromApi.company_area_id) {
    area =
      companyAreaService.getCompanyAreaById(fromApi.company_area_id)?.area ??
      "";
  }

  return { company_name, company_code, area };
};

/** Matches GET /company_contacts: company, area, name, id. */
export function sortContactsByCompanyAreaAndName(
  contacts: Contact[],
): Contact[] {
  return [...contacts].sort((a, b) => {
    const byCompany = a.company_name.localeCompare(b.company_name, undefined, {
      sensitivity: "base",
    });
    if (byCompany !== 0) return byCompany;
    const byArea = a.area.localeCompare(b.area, undefined, {
      sensitivity: "base",
    });
    if (byArea !== 0) return byArea;
    const byName = a.name.localeCompare(b.name, undefined, {
      sensitivity: "base",
    });
    if (byName !== 0) return byName;
    return a.id - b.id;
  });
}

export function formatContactCompanyDisplay(contact: Contact): string {
  const name = contact.company_name.trim();
  const code = contact.company_code.trim();
  if (name && code) return `${name} (${code})`;
  if (name) return name;
  if (code) return code;
  return `Company #${contact.company_id}`;
}

const mapApiContact = (contact: ApiContact): Contact => {
  const display = resolveContactDisplayFields(contact);
  return {
    id: contact.id,
    company_id: contact.company_id,
    company_area_id: contact.company_area_id ?? null,
    company_name: display.company_name,
    company_code: display.company_code,
    area: display.area,
    name: contact.name,
    phone: contact.phone,
    email: contact.email,
    active: contact.active,
    created_by: contact.created_by_id ?? 0,
  };
};

const commitContactsCache = (contacts: Contact[]): Contact[] => {
  contactsCache = sortContactsByCompanyAreaAndName(contacts);
  contactsLoaded = true;
  return contactsCache;
};

type ContactWritePayload = Omit<
  Contact,
  "id" | "created_by" | "company_name" | "company_code" | "area"
>;

const buildAuthHeaders = (): HeadersInit => {
  const token = authService.getAuthState().token;
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const contactsService = {
  // ========== CRUD Operations ==========

  getContacts: (): Contact[] => {
    return contactsCache;
  },

  fetchContacts: async (force = false): Promise<Contact[]> => {
    if (contactsLoaded && !force) return contactsCache;

    const response = await fetch(`${API_BASE_URL}/company_contacts`, {
      method: "GET",
      headers: buildAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(await parseApiError(response, "Failed to load contacts"));
    }

    const data: ApiContact[] = await response.json();
    return commitContactsCache(
      Array.isArray(data) ? data.map(mapApiContact) : [],
    );
  },

  setContacts: (contacts: Contact[]): void => {
    commitContactsCache(contacts);
  },

  sortByCompanyAreaAndName: sortContactsByCompanyAreaAndName,

  formatContactCompanyDisplay,

  addContact: async (
    contact: ContactWritePayload,
  ): Promise<Contact> => {
    const response = await fetch(`${API_BASE_URL}/company_contacts`, {
      method: "POST",
      headers: buildAuthHeaders(),
      body: JSON.stringify({
        company_id: contact.company_id,
        company_area_id: contact.company_area_id ?? null,
        name: contact.name,
        phone: contact.phone,
        email: contact.email,
        active: contact.active,
      }),
    });

    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to create contact"),
      );
    }

    const data: ApiContact = await response.json();
    const createdContact = mapApiContact(data);
    commitContactsCache([...contactsCache, createdContact]);
    return createdContact;
  },

  updateContact: async (
    id: number,
    updatedContact: ContactWritePayload & { id?: number },
  ): Promise<Contact> => {
    const response = await fetch(`${API_BASE_URL}/company_contacts/${id}`, {
      method: "PUT",
      headers: buildAuthHeaders(),
      body: JSON.stringify({
        company_id: updatedContact.company_id,
        company_area_id: updatedContact.company_area_id ?? null,
        name: updatedContact.name,
        phone: updatedContact.phone,
        email: updatedContact.email,
        active: updatedContact.active,
      }),
    });

    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to update contact"),
      );
    }

    const data: ApiContact = await response.json();
    const savedContact = mapApiContact(data);
    commitContactsCache(
      contactsCache.map((contact) =>
        contact.id === id ? savedContact : contact,
      ),
    );
    return savedContact;
  },

  deleteContact: async (id: number): Promise<void> => {
    const response = await fetch(`${API_BASE_URL}/company_contacts/${id}`, {
      method: "DELETE",
      headers: buildAuthHeaders(),
    });

    if (!response.ok) {
      throw new Error(
        await parseApiError(response, "Failed to delete contact"),
      );
    }

    commitContactsCache(contactsCache.filter((contact) => contact.id !== id));
  },

  searchContacts: (contacts: Contact[], searchTerm: string): Contact[] => {
    const normalized = searchTerm.trim().toLowerCase();
    if (!normalized) return contacts;

    return contacts.filter(
      (contact) =>
        contact.name.toLowerCase().includes(normalized) ||
        contact.phone.toLowerCase().includes(normalized) ||
        contact.email.toLowerCase().includes(normalized) ||
        contact.company_id.toString().includes(normalized) ||
        contact.company_name.toLowerCase().includes(normalized) ||
        contact.company_code.toLowerCase().includes(normalized) ||
        contact.area.toLowerCase().includes(normalized),
    );
  },

  validateContact: (
    contact: Partial<ContactWritePayload & { id?: number }>,
  ): { valid: boolean; error?: string } => {
    if (!contact.company_id) {
      return { valid: false, error: "Company is required" };
    }
    if (!contact.name || contact.name.trim() === "") {
      return { valid: false, error: "Name is required" };
    }

    const phone = contact.phone?.trim() ?? "";
    if (phone && !contactsService.isValidPhone(phone)) {
      return { valid: false, error: "Invalid phone format" };
    }

    const email = contact.email?.trim() ?? "";
    if (email && !contactsService.isValidEmail(email)) {
      return { valid: false, error: "Invalid email format" };
    }

    return { valid: true };
  },

  // ========== Helper Methods ==========

  getContactById: (id: number): Contact | undefined => {
    return contactsCache.find((contact) => contact.id === id);
  },

  getContactByName: (name: string): Contact | undefined => {
    return contactsCache.find((contact) => contact.name === name);
  },

  getContactByEmail: (email: string): Contact | undefined => {
    return contactsCache.find((contact) => contact.email === email);
  },

  nameExists: (name: string, excludeId?: number): boolean => {
    return contactsCache.some(
      (contact) => contact.name === name && contact.id !== excludeId,
    );
  },

  emailExists: (email: string, excludeId?: number): boolean => {
    return contactsCache.some(
      (contact) => contact.email === email && contact.id !== excludeId,
    );
  },

  getActiveContacts: (): Contact[] => {
    return contactsCache.filter((contact) => contact.active);
  },

  getInactiveContacts: (): Contact[] => {
    return contactsCache.filter((contact) => !contact.active);
  },

  getContactsByCompanyId: (companyId: number): Contact[] => {
    return contactsCache.filter((contact) => contact.company_id === companyId);
  },

  getActiveContactsByCompanyId: (companyId: number): Contact[] => {
    return contactsCache.filter(
      (contact) => contact.company_id === companyId && contact.active,
    );
  },

  getContactsByEmailDomain: (domain: string): Contact[] => {
    return contactsCache.filter((contact) => contact.email.endsWith(domain));
  },

  getContactsByName: (nameSearch: string): Contact[] => {
    return contactsCache.filter((contact) =>
      contact.name.toLowerCase().includes(nameSearch.toLowerCase()),
    );
  },

  getContactsByAreaCode: (areaCode: string): Contact[] => {
    return contactsCache.filter((contact) => contact.phone.includes(areaCode));
  },

  getPrimaryContactForCompany: (companyId: number): Contact | undefined => {
    return contactsCache.find(
      (contact) => contact.company_id === companyId && contact.active,
    );
  },

  getAllContactsForCompany: (companyId: number): Contact[] => {
    return contactsCache
      .filter((contact) => contact.company_id === companyId)
      .sort((a, b) => a.name.localeCompare(b.name));
  },

  countActiveContacts: (): number => {
    return contactsCache.filter((contact) => contact.active).length;
  },

  countInactiveContacts: (): number => {
    return contactsCache.filter((contact) => !contact.active).length;
  },

  countContactsByCompanyId: (companyId: number): number => {
    return contactsCache.filter((contact) => contact.company_id === companyId)
      .length;
  },

  countActiveContactsByCompanyId: (companyId: number): number => {
    return contactsCache.filter(
      (contact) => contact.company_id === companyId && contact.active,
    ).length;
  },

  getUniqueCompanyIds: (): number[] => {
    const companyIds = contactsCache.map((c) => c.company_id);
    return Array.from(new Set(companyIds));
  },

  getUniqueEmailDomains: (): string[] => {
    const domains = contactsCache.map((c) => c.email.split("@")[1]);
    return Array.from(new Set(domains));
  },

  getContactInfo: (
    contactId: number,
  ): {
    name: string;
    phone: string;
    email: string;
    company_id: number;
  } | null => {
    const contact = contactsCache.find((c) => c.id === contactId);
    if (!contact) return null;
    return {
      name: contact.name,
      phone: contact.phone,
      email: contact.email,
      company_id: contact.company_id,
    };
  },

  getContactPhone: (contactId: number): string | null => {
    const contact = contactsCache.find((c) => c.id === contactId);
    return contact ? contact.phone : null;
  },

  getContactEmail: (contactId: number): string | null => {
    const contact = contactsCache.find((c) => c.id === contactId);
    return contact ? contact.email : null;
  },

  getContactCompanyId: (contactId: number): number | null => {
    const contact = contactsCache.find((c) => c.id === contactId);
    return contact ? contact.company_id : null;
  },

  isContactActive: (contactId: number): boolean => {
    const contact = contactsCache.find((c) => c.id === contactId);
    return contact ? contact.active : false;
  },

  isValidEmail: (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  isValidPhone: (phone: string): boolean => {
    const phoneRegex = /^\+?\d{1,3}[-.\s]?\d{1,4}[-.\s]?\d{1,4}[-.\s]?\d{1,9}$/;
    return phoneRegex.test(phone);
  },

  parseName: (fullName: string): { firstName: string; lastName: string } => {
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) {
      return { firstName: parts[0], lastName: "" };
    }
    const firstName = parts[0];
    const lastName = parts.slice(1).join(" ");
    return { firstName, lastName };
  },

  getContactInitials: (name: string): string => {
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) {
      return parts[0].charAt(0).toUpperCase();
    }
    return (
      parts[0].charAt(0).toUpperCase() +
      parts[parts.length - 1].charAt(0).toUpperCase()
    );
  },

  getContactsGroupedByCompanyId: (): { [companyId: number]: Contact[] } => {
    const grouped: { [companyId: number]: Contact[] } = {};
    contactsCache.forEach((contact) => {
      if (!grouped[contact.company_id]) {
        grouped[contact.company_id] = [];
      }
      grouped[contact.company_id].push(contact);
    });
    return grouped;
  },

  getCompaniesWithContactCounts: (): {
    company_id: number;
    total: number;
    active: number;
  }[] => {
    const companyIds = contactsService.getUniqueCompanyIds();
    return companyIds.map((companyId) => ({
      company_id: companyId,
      total: contactsService.countContactsByCompanyId(companyId),
      active: contactsService.countActiveContactsByCompanyId(companyId),
    }));
  },

  hasContactsForCompany: (companyId: number): boolean => {
    return contactsCache.some((contact) => contact.company_id === companyId);
  },

  hasActiveContactsForCompany: (companyId: number): boolean => {
    return contactsCache.some(
      (contact) => contact.company_id === companyId && contact.active,
    );
  },

  getContactStatistics: (): {
    total: number;
    active: number;
    inactive: number;
    byCompanyId: { [companyId: number]: number };
    byEmailDomain: { [domain: string]: number };
  } => {
    const stats = {
      total: contactsCache.length,
      active: contactsCache.filter((c) => c.active).length,
      inactive: contactsCache.filter((c) => !c.active).length,
      byCompanyId: {} as { [companyId: number]: number },
      byEmailDomain: {} as { [domain: string]: number },
    };

    contactsCache.forEach((contact) => {
      stats.byCompanyId[contact.company_id] =
        (stats.byCompanyId[contact.company_id] || 0) + 1;
      const domain = contact.email.split("@")[1];
      stats.byEmailDomain[domain] = (stats.byEmailDomain[domain] || 0) + 1;
    });

    return stats;
  },

  getCompanyContactSummary: (): {
    company_id: number;
    total: number;
    active: number;
    inactive: number;
    primaryContact: string;
  }[] => {
    const companyIds = contactsService.getUniqueCompanyIds();
    return companyIds.map((companyId) => {
      const primaryContact =
        contactsService.getPrimaryContactForCompany(companyId);
      return {
        company_id: companyId,
        total: contactsService.countContactsByCompanyId(companyId),
        active: contactsService.countActiveContactsByCompanyId(companyId),
        inactive:
          contactsService.countContactsByCompanyId(companyId) -
          contactsService.countActiveContactsByCompanyId(companyId),
        primaryContact: primaryContact ? primaryContact.name : "N/A",
      };
    });
  },

  getContactNames: (): string[] => {
    return contactsCache.map((contact) => contact.name);
  },

  getActiveContactNames: (): string[] => {
    return contactsCache
      .filter((contact) => contact.active)
      .map((contact) => contact.name);
  },

  getContactIds: (): number[] => {
    return contactsCache.map((contact) => contact.id);
  },

  getActiveContactIds: (): number[] => {
    return contactsCache
      .filter((contact) => contact.active)
      .map((contact) => contact.id);
  },

  getContactOptions: (): { value: number; label: string }[] => {
    return contactsCache.map((contact) => ({
      value: contact.id,
      label: contact.name,
    }));
  },

  getActiveContactOptions: (): { value: number; label: string }[] => {
    return contactsCache
      .filter((contact) => contact.active)
      .map((contact) => ({
        value: contact.id,
        label: contact.name,
      }));
  },

  getContactOptionsByCompanyId: (
    companyId: number,
  ): { value: number; label: string }[] => {
    return contactsCache
      .filter((contact) => contact.company_id === companyId && contact.active)
      .map((contact) => ({
        value: contact.id,
        label: contact.name,
      }));
  },

  getContactOptionsDetailed: (): {
    value: number;
    label: string;
    email: string;
    phone: string;
    company_id: number;
  }[] => {
    return contactsCache.map((contact) => ({
      value: contact.id,
      label: contact.name,
      email: contact.email,
      phone: contact.phone,
      company_id: contact.company_id,
    }));
  },

  formatContactDisplay: (contactId: number): string => {
    const contact = contactsCache.find((c) => c.id === contactId);
    return contact ? contact.name : `Contact #${contactId}`;
  },

  formatContactDisplayWithEmail: (contactId: number): string => {
    const contact = contactsCache.find((c) => c.id === contactId);
    return contact
      ? `${contact.name} - ${contact.email}`
      : `Contact #${contactId}`;
  },

  formatPhoneDisplay: (phone: string): string => {
    const cleaned = phone.replace(/\D/g, "");

    if (cleaned.length >= 10) {
      if (cleaned.length === 10) {
        return `+1-${cleaned.slice(0, 3)}-${cleaned.slice(3, 7)}-${cleaned.slice(7)}`;
      } else if (cleaned.length === 11 && cleaned.startsWith("1")) {
        return `+1-${cleaned.slice(1, 4)}-${cleaned.slice(4, 8)}-${cleaned.slice(8)}`;
      }
    }
    return phone;
  },

  getStatusBadge: (active: boolean): string => {
    return active ? "bg-green-100 text-green-800" : "bg-gray-100 text-gray-800";
  },
};