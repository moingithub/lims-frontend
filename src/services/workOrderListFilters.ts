import type { WorkOrderWithId } from "./workOrdersService";

const companyLabel = (order: WorkOrderWithId): string =>
  (order.customer ?? "").trim();

export const filterWorkOrdersByWorkOrderNumber = (
  orders: WorkOrderWithId[],
  workOrderNumber: string,
): WorkOrderWithId[] => {
  if (workOrderNumber === "all") return orders;
  return orders.filter((order) => order.id === workOrderNumber);
};

export const filterWorkOrdersByCompany = (
  orders: WorkOrderWithId[],
  company: string,
): WorkOrderWithId[] => {
  if (company === "all") return orders;
  return orders.filter((order) => companyLabel(order) === company);
};

export const filterWorkOrdersByArea = (
  orders: WorkOrderWithId[],
  area: string,
): WorkOrderWithId[] => {
  if (area === "all") return orders;
  return orders.filter((order) => (order.area ?? "").trim() === area);
};

export const filterWorkOrdersByContact = (
  orders: WorkOrderWithId[],
  contact: string,
): WorkOrderWithId[] => {
  if (contact === "all") return orders;
  return orders.filter(
    (order) => (order.contact_name ?? "").trim() === contact,
  );
};

export const filterWorkOrdersByStatus = (
  orders: WorkOrderWithId[],
  status: string,
): WorkOrderWithId[] => {
  if (status === "all") return orders;
  return orders.filter((order) => order.status === status);
};

export const getUniqueWorkOrderNumbers = (
  orders: WorkOrderWithId[],
): string[] => {
  return Array.from(
    new Set(orders.map((order) => order.id).filter(Boolean)),
  ).sort();
};

export const getUniqueWorkOrderCompanies = (
  orders: WorkOrderWithId[],
): string[] => {
  return Array.from(
    new Set(
      orders.map(companyLabel).filter((value) => value.length > 0),
    ),
  ).sort();
};

export const getUniqueWorkOrderAreas = (
  orders: WorkOrderWithId[],
): string[] => {
  return Array.from(
    new Set(
      orders
        .map((order) => (order.area ?? "").trim())
        .filter((value) => value.length > 0),
    ),
  ).sort();
};

export const getUniqueWorkOrderContacts = (
  orders: WorkOrderWithId[],
): string[] => {
  return Array.from(
    new Set(
      orders
        .map((order) => (order.contact_name ?? "").trim())
        .filter((value) => value.length > 0),
    ),
  ).sort();
};

export const searchWorkOrders = (
  orders: WorkOrderWithId[],
  searchTerm: string,
): WorkOrderWithId[] => {
  const term = searchTerm.trim().toLowerCase();
  if (!term) return orders;

  return orders.filter(
    (order) =>
      (order.id ?? "").toLowerCase().includes(term) ||
      companyLabel(order).toLowerCase().includes(term) ||
      (order.area ?? "").toLowerCase().includes(term) ||
      (order.contact_name ?? "").toLowerCase().includes(term) ||
      String(order.status ?? "")
        .toLowerCase()
        .includes(term),
  );
};