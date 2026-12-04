import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { toast } from "sonner";
import {
  WorkOrderWithId,
  LineItem,
  workOrdersService,
} from "../services/workOrdersService";
import { SearchBar } from "../components/workOrders/SearchBar";
import { WorkOrdersFilters } from "../components/workOrders/WorkOrdersFilters";
import { PendingLegend } from "../components/workOrders/PendingLegend";
import { WorkOrdersTable } from "../components/workOrders/WorkOrdersTable";
import { EditLineItemsDialog } from "../components/workOrders/EditLineItemsDialog";
import { ViewWorkOrderDialog } from "../components/workOrders/ViewWorkOrderDialog";
import { DeleteWorkOrderDialog } from "../components/workOrders/DeleteWorkOrderDialog";
import { Pagination } from "../components/workOrders/Pagination";
import { WorkOrderReportDialog } from "../components/sampleCheckIn/WorkOrderReportDialog";
import { useAuth } from "../contexts/AuthContext";
import { analysisPricingService } from "../services/analysisPricingService";
import { workorderHeadersService } from "../services/workorderHeadersService";
import { sampleCheckInService, CheckedInSample } from "../services/sampleCheckInService";
import { companyMasterService } from "../services/companyMasterService";
import { contactsService } from "../services/contactsService";
import { resolveWorkOrderReportContact } from "../utils/workOrderReportContact";
import { resolveDisplayDate } from "../utils/dateUtils";
import {
  filterWorkOrdersByArea,
  filterWorkOrdersByCompany,
  filterWorkOrdersByContact,
  filterWorkOrdersByStatus,
  filterWorkOrdersByWorkOrderNumber,
  getUniqueWorkOrderAreas,
  getUniqueWorkOrderCompanies,
  getUniqueWorkOrderContacts,
  getUniqueWorkOrderNumbers,
  searchWorkOrders,
} from "../services/workOrderListFilters";
export function WorkOrders() {
  const { filterDataByAccess, hasOwnDataRestriction } = useAuth();
  const moduleId = 4;
  const [searchTerm, setSearchTerm] = useState("");
  const [workOrderFilter, setWorkOrderFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [areaFilter, setAreaFilter] = useState("all");
  const [contactFilter, setContactFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isReportDialogOpen, setIsReportDialogOpen] = useState(false);
  const [isReportLoading, setIsReportLoading] = useState(false);
  const [reportCylinders, setReportCylinders] = useState<CheckedInSample[]>([]);
  const [reportCustomerCode, setReportCustomerCode] = useState("");
  const [reportContactName, setReportContactName] = useState("");
  const [reportContactEmail, setReportContactEmail] = useState("");
  const [reportContactPhone, setReportContactPhone] = useState("");
  const [reportDate, setReportDate] = useState("");
  const [selectedOrder, setSelectedOrder] = useState<WorkOrderWithId | null>(
    null,
  );
  const [orderToDelete, setOrderToDelete] = useState<WorkOrderWithId | null>(
    null,
  );
  const [lineItems, setLineItems] = useState<LineItem[]>([]);
  const [miles, setMiles] = useState<number>(0);
  const [ratePerMile, setRatePerMile] = useState<number>(0);
  const [mileageFee, setMileageFee] = useState<number>(0);
  const [miscellaneousCharges, setMiscellaneousCharges] = useState<number>(0);
  const [hourlyFee, setHourlyFee] = useState<number>(0);

  const handleMilesChange = (value: number) => {
    setMiles(value);
    setMileageFee(value * ratePerMile);
  };

  const handleRatePerMileChange = (value: number) => {
    setRatePerMile(value);
    setMileageFee(miles * value);
  };

  const [orders, setOrders] = useState<WorkOrderWithId[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadOrders = useCallback(async () => {
    try {
      setIsLoading(true);
      const data = await workOrdersService.fetchWorkOrders();
      const uniqueOrders = Array.from(
        new Map(
          data.map((order) => [order.api_id ?? order.id, order]),
        ).values(),
      );

      let visibleOrders = uniqueOrders;
      const canFilterByAccess = uniqueOrders.some(
        (order) => order.created_by !== undefined && order.created_by !== 0,
      );

      if (hasOwnDataRestriction(moduleId) && canFilterByAccess) {
        visibleOrders = filterDataByAccess(uniqueOrders, moduleId);
      }

      setOrders(visibleOrders);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to load work orders";
      toast.error(message);
    } finally {
      setIsLoading(false);
    }
  }, [filterDataByAccess, hasOwnDataRestriction, moduleId]);

  useEffect(() => {
    let isMounted = true;
    const runLoad = async () => {
      if (!isMounted) return;
      await loadOrders();
    };

    runLoad();

    return () => {
      isMounted = false;
    };
  }, [loadOrders]);

  useEffect(() => {
    if (
      companyFilter !== "all" &&
      !getUniqueWorkOrderCompanies(orders).includes(companyFilter)
    ) {
      setCompanyFilter("all");
    }
    if (
      areaFilter !== "all" &&
      !getUniqueWorkOrderAreas(
        filterWorkOrdersByCompany(orders, companyFilter),
      ).includes(areaFilter)
    ) {
      setAreaFilter("all");
    }
    if (
      contactFilter !== "all" &&
      !getUniqueWorkOrderContacts(
        filterWorkOrdersByArea(
          filterWorkOrdersByCompany(orders, companyFilter),
          areaFilter,
        ),
      ).includes(contactFilter)
    ) {
      setContactFilter("all");
    }
    if (
      workOrderFilter !== "all" &&
      !getUniqueWorkOrderNumbers(orders).includes(workOrderFilter)
    ) {
      setWorkOrderFilter("all");
    }
  }, [orders, companyFilter, areaFilter, contactFilter, workOrderFilter]);

  const getCascadeFilteredOrders = useCallback(
    (company: string, area: string, contact: string): WorkOrderWithId[] => {
      let source = orders;
      source = filterWorkOrdersByCompany(source, company);
      source = filterWorkOrdersByArea(source, area);
      source = filterWorkOrdersByContact(source, contact);
      return source;
    },
    [orders],
  );

  const resetWorkOrderFilterIfInvalid = useCallback(
    (company: string, area: string, contact: string) => {
      const available = getUniqueWorkOrderNumbers(
        getCascadeFilteredOrders(company, area, contact),
      );
      if (
        workOrderFilter !== "all" &&
        !available.includes(workOrderFilter)
      ) {
        setWorkOrderFilter("all");
      }
    },
    [getCascadeFilteredOrders, workOrderFilter],
  );

  const companies = useMemo(
    () => getUniqueWorkOrderCompanies(orders),
    [orders],
  );
  const areas = useMemo(
    () =>
      getUniqueWorkOrderAreas(
        getCascadeFilteredOrders(companyFilter, "all", "all"),
      ),
    [getCascadeFilteredOrders, companyFilter],
  );
  const contacts = useMemo(
    () =>
      getUniqueWorkOrderContacts(
        getCascadeFilteredOrders(companyFilter, areaFilter, "all"),
      ),
    [getCascadeFilteredOrders, companyFilter, areaFilter],
  );
  const workOrderNumbers = useMemo(
    () =>
      getUniqueWorkOrderNumbers(
        getCascadeFilteredOrders(companyFilter, areaFilter, contactFilter),
      ),
    [
      getCascadeFilteredOrders,
      companyFilter,
      areaFilter,
      contactFilter,
    ],
  );

  const handleCompanyChange = (value: string) => {
    setCompanyFilter(value);

    const availableAreas = getUniqueWorkOrderAreas(
      getCascadeFilteredOrders(value, "all", "all"),
    );
    const nextArea =
      areaFilter !== "all" && !availableAreas.includes(areaFilter)
        ? "all"
        : areaFilter;
    if (nextArea !== areaFilter) {
      setAreaFilter("all");
    }

    const availableContacts = getUniqueWorkOrderContacts(
      getCascadeFilteredOrders(value, nextArea, "all"),
    );
    const nextContact =
      contactFilter !== "all" && !availableContacts.includes(contactFilter)
        ? "all"
        : contactFilter;
    if (nextContact !== contactFilter) {
      setContactFilter("all");
    }

    resetWorkOrderFilterIfInvalid(value, nextArea, nextContact);
  };

  const handleAreaChange = (value: string) => {
    setAreaFilter(value);

    const availableContacts = getUniqueWorkOrderContacts(
      getCascadeFilteredOrders(companyFilter, value, "all"),
    );
    const nextContact =
      contactFilter !== "all" && !availableContacts.includes(contactFilter)
        ? "all"
        : contactFilter;
    if (nextContact !== contactFilter) {
      setContactFilter("all");
    }

    resetWorkOrderFilterIfInvalid(companyFilter, value, nextContact);
  };

  const handleContactChange = (value: string) => {
    setContactFilter(value);
    resetWorkOrderFilterIfInvalid(companyFilter, areaFilter, value);
  };

  const filteredOrders = useMemo(() => {
    let data = searchWorkOrders(orders, searchTerm);
    data = filterWorkOrdersByWorkOrderNumber(data, workOrderFilter);
    data = filterWorkOrdersByCompany(data, companyFilter);
    data = filterWorkOrdersByArea(data, areaFilter);
    data = filterWorkOrdersByContact(data, contactFilter);
    data = filterWorkOrdersByStatus(data, statusFilter);
    return data;
  }, [
    orders,
    searchTerm,
    workOrderFilter,
    companyFilter,
    areaFilter,
    contactFilter,
    statusFilter,
  ]);

  const loadWorkOrderDetails = async (order: WorkOrderWithId) => {
    await analysisPricingService.fetchAnalysisPrices();
    const [details, header] = await Promise.all([
      workOrdersService.fetchWorkOrderDetailsByNumber(order.id),
      workorderHeadersService.getByNumber(order.id),
    ]);
    setLineItems(details.lineItems);
    const loadedMiles =
      header?.miles != null ? Number(header.miles) : details.miles;
    const loadedRatePerMile =
      header?.rate_per_mile != null
        ? Number(header.rate_per_mile)
        : details.ratePerMile;
    setMiles(loadedMiles);
    setRatePerMile(loadedRatePerMile);
    setMileageFee(
      header?.mileage_fee != null
        ? Number(header.mileage_fee)
        : details.mileageFee,
    );
    setMiscellaneousCharges(
      header?.miscellaneous_charges != null
        ? Number(header.miscellaneous_charges)
        : details.miscCharges,
    );
    setHourlyFee(
      header?.hourly_fee != null ? Number(header.hourly_fee) : details.hourlyFee,
    );
  };

  const handleEditOrder = async (order: WorkOrderWithId) => {
    setSelectedOrder(order);
    try {
      await loadWorkOrderDetails(order);
      setIsEditDialogOpen(true);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to load work order details";
      toast.error(message);
    }
  };

  const handleLineItemChange = (
    id: string,
    field: keyof LineItem,
    value: string | number | boolean,
  ) => {
    const updatedItems = workOrdersService.updateLineItem(
      lineItems,
      id,
      field,
      value,
    );
    setLineItems(updatedItems);
  };

  const handleSaveLineItems = async () => {
    if (!selectedOrder) return;
    let allSucceeded = true;
    let errorMessages: string[] = [];
    try {
      // Ensure company_id is present
      if (!selectedOrder.company_id) {
        toast.error("Company is required for this work order.");
        return;
      }
      // Save header (fees)
      const header = await workorderHeadersService.getByNumber(
        selectedOrder.id,
      );
      const cylinders = lineItems.length;
      const payload = {
        company_id: selectedOrder.company_id,
        work_order_date: selectedOrder.date,
        work_order_number: selectedOrder.id,
        miles,
        rate_per_mile: ratePerMile,
        mileage_fee: mileageFee,
        miscellaneous_charges: miscellaneousCharges,
        hourly_fee: hourlyFee,
        created_by_id: selectedOrder.created_by || 1,
        status: "Pending",
        cylinders,
      };
      if (!header) {
        await workorderHeadersService.create(payload);
      } else {
        await workorderHeadersService.updateByNumber(selectedOrder.id, {
          miles,
          rate_per_mile: ratePerMile,
          mileage_fee: mileageFee,
          miscellaneous_charges: miscellaneousCharges,
          hourly_fee: hourlyFee,
          created_by_id: selectedOrder.created_by || 1,
          status: "Pending",
          cylinders,
        });
      }

      // Save each line item using sampleCheckInApi.updateWOLine
      const { sampleCheckInService } =
        await import("../services/sampleCheckInService");
      const { analysisPricingService } =
        await import("../services/analysisPricingService");
      // Ensure analysis prices are loaded
      await analysisPricingService.fetchAnalysisPrices();

      for (const item of lineItems) {
        try {
          // Find analysis type id
          const analysis = analysisPricingService
            .getAnalysisPrices()
            .find((a) => a.analysis_code === item.analysis_type);
          const analysis_type_id = analysis ? analysis.id : null;
          if (!analysis_type_id) {
            allSucceeded = false;
            errorMessages.push(
              `Line item ${item.analysis_number}: Invalid analysis type.`,
            );
            continue;
          }
          // Pass standard_rate as in textbox (item.standard_rate)
          await sampleCheckInService.updateWOLine(item.id, {
            analysis_type_id,
            rushed: item.rushed,
            standard_rate: item.standard_rate,
            applied_rate: item.applied_rate,
            sample_fee: item.sample_fee,
            h2_pop_fee: item.h2_pop_fee,
            spot_composite_fee: item.spot_composite_fee,
          });
        } catch (err: any) {
          allSucceeded = false;
          errorMessages.push(
            `Line item ${item.analysis_number}: ${err?.detail || err?.error || "Failed to update line item"}`,
          );
        }
      }

      if (allSucceeded) {
        toast.success(
          `Work Order ${selectedOrder.id} line items updated successfully`,
        );
        setIsEditDialogOpen(false);
        // Reload work orders after successful save
        await loadOrders();
      } else {
        toast.error(
          `Some line items failed to update:\n${errorMessages.join("\n")}`,
        );
      }
    } catch (error: any) {
      toast.error(
        error?.detail ||
          error?.error ||
          "Failed to save work order header or line items",
      );
    }
  };

  const handleViewOrder = async (order: WorkOrderWithId) => {
    setSelectedOrder(order);
    try {
      await loadWorkOrderDetails(order);
      setIsViewDialogOpen(true);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to load work order details";
      toast.error(message);
    }
  };

  const handleDeleteOrder = (order: WorkOrderWithId) => {
    setOrderToDelete(order);
    setIsDeleteDialogOpen(true);
  };

  const confirmDeleteOrder = async () => {
    if (!orderToDelete) return;

    if (!orderToDelete.api_id) {
      toast.error("Unable to delete this work order");
      return;
    }

    try {
      await workOrdersService.deleteWorkOrder(orderToDelete.api_id);
      await loadOrders();
      toast.success(`Work Order ${orderToDelete.id} deleted successfully`);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to delete work order";
      toast.error(message);
    } finally {
      setIsDeleteDialogOpen(false);
      setOrderToDelete(null);
    }
  };

  const handleSubmitOrder = async (order: WorkOrderWithId) => {
    try {
      await workorderHeadersService.updateByNumber(order.id, {
        status: "Submitted",
      });
      // Also update status in sample_checkin
      await sampleCheckInService.updateStatusByWorkOrderNumber(order.id, {
        status: "Submitted",
      });
      toast.success(`Work Order ${order.id} submitted successfully.`);
      await loadOrders();
    } catch (error: any) {
      // Improved error logging
      console.error("Submit Order Error:", error);
      if (error instanceof Response) {
        error.text().then((text: string) => {
          console.error("Raw response:", text);
        });
      } else {
        if (error && error.message) {
          console.error("Error message:", error.message);
        }
        if (error && error.stack) {
          console.error("Error stack:", error.stack);
        }
      }
      const message =
        error instanceof Error ? error.message : JSON.stringify(error);
      toast.error(message);
    }
  };

  const handleGenerateReport = async (order: WorkOrderWithId) => {
    setSelectedOrder(order);
    setIsReportDialogOpen(true);
    setIsReportLoading(true);
    setReportCylinders([]);
    setReportCustomerCode("");
    setReportContactName("");
    setReportContactEmail("");
    setReportContactPhone("");
    setReportDate("");

    try {
      await Promise.all([
        analysisPricingService.fetchAnalysisPrices(),
        companyMasterService.fetchCompanies(),
        contactsService.fetchContacts(),
      ]);

      const [samples, header] = await Promise.all([
        workOrdersService.fetchWorkOrderReportSamples(
          order.id,
          order.company_id ?? 0,
        ),
        workorderHeadersService.getByNumber(order.id),
      ]);

      const company = order.company_id
        ? companyMasterService.getCompanyById(order.company_id)
        : undefined;
      const contact = resolveWorkOrderReportContact(
        samples,
        header,
        (id) => contactsService.getContactById(id),
      );

      setReportCylinders(samples);
      setReportCustomerCode(company?.company_code ?? "");
      setReportContactName(contact.name);
      setReportContactEmail(contact.email);
      setReportContactPhone(contact.phone);
      setReportDate(
        resolveDisplayDate(
          order.date,
          typeof header?.date === "string" ? header.date : undefined,
          typeof header?.work_order_date === "string"
            ? header.work_order_date
            : undefined,
          samples[0]?.date,
          samples[0]?.check_in_time,
          samples[0]?.sample_date ?? samples[0]?.sampled_date,
        ),
      );
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to load work order report";
      toast.error(message);
    } finally {
      setIsReportLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-bold">Work Orders</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4 mb-6">
            <SearchBar
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
            />
            <WorkOrdersFilters
              workOrderFilter={workOrderFilter}
              companyFilter={companyFilter}
              areaFilter={areaFilter}
              contactFilter={contactFilter}
              statusFilter={statusFilter}
              workOrderNumbers={workOrderNumbers}
              companies={companies}
              areas={areas}
              contacts={contacts}
              onWorkOrderChange={setWorkOrderFilter}
              onCompanyChange={handleCompanyChange}
              onAreaChange={handleAreaChange}
              onContactChange={handleContactChange}
              onStatusChange={setStatusFilter}
            />
          </div>

          <WorkOrdersTable
            orders={isLoading ? [] : filteredOrders}
            onView={handleViewOrder}
            onEdit={handleEditOrder}
            onDelete={handleDeleteOrder}
            onSubmitOrder={handleSubmitOrder}
            onViewReport={handleGenerateReport}
          />

          <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <div className="flex items-center gap-6">
              <p>
                Showing {filteredOrders.length} of {orders.length} orders
              </p>
              <PendingLegend />
            </div>
            <Pagination
              currentPage={1}
              totalPages={1}
              onPageChange={() => {}}
            />
          </div>
        </CardContent>
      </Card>

      {/* Edit Line Items Dialog */}
      <EditLineItemsDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        order={
          selectedOrder
            ? { ...selectedOrder, well_name: selectedOrder.well_name || "" }
            : null
        }
        lineItems={lineItems}
        miles={miles}
        ratePerMile={ratePerMile}
        mileageFee={mileageFee}
        miscellaneousCharges={miscellaneousCharges}
        hourlyFee={hourlyFee}
        onLineItemChange={handleLineItemChange}
        onMilesChange={handleMilesChange}
        onRatePerMileChange={handleRatePerMileChange}
        onMiscellaneousChargesChange={setMiscellaneousCharges}
        onHourlyFeeChange={setHourlyFee}
        onSave={handleSaveLineItems}
      />

      {/* View Work Order Dialog - Printable Format */}
      <ViewWorkOrderDialog
        open={isViewDialogOpen}
        onOpenChange={setIsViewDialogOpen}
        order={
          selectedOrder
            ? { ...selectedOrder, well_name: selectedOrder.well_name || "" }
            : null
        }
        lineItems={lineItems}
        mileageFee={mileageFee}
        miscellaneousCharges={miscellaneousCharges}
        hourlyFee={hourlyFee}
      />

      {/* Delete Work Order Dialog */}
      <DeleteWorkOrderDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        orderId={orderToDelete?.id || null}
        onConfirm={confirmDeleteOrder}
      />

      {/* Work Order Report Dialog */}
      <WorkOrderReportDialog
        open={isReportDialogOpen}
        onOpenChange={setIsReportDialogOpen}
        isLoading={isReportLoading}
        order={
          selectedOrder
            ? {
                ...selectedOrder,
                well_name: selectedOrder.well_name || "",
                meter_number: selectedOrder.meter_number || "",
                cylinders:
                  typeof selectedOrder.cylinders === "number"
                    ? selectedOrder.cylinders
                    : typeof selectedOrder.cylinders === "string" &&
                        !isNaN(Number(selectedOrder.cylinders))
                      ? Number(selectedOrder.cylinders)
                      : undefined,
              }
            : null
        }
        cylinders={reportCylinders}
        customerCode={reportCustomerCode}
        contactName={reportContactName}
        contactEmail={reportContactEmail}
        contactPhone={reportContactPhone}
        reportDate={reportDate}
      />
    </div>
  );
}
