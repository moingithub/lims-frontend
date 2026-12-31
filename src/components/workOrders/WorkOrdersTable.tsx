import type { ReactNode } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Button } from "../ui/button";
import { Badge } from "../ui/badge";
import { Pencil, Trash2, FileText, ClipboardCheck } from "lucide-react";
import {
  WorkOrderWithId,
  workOrdersService,
} from "../../services/workOrdersService";
import { getWorkOrderDaysInQueue } from "../../services/dashboardService";
import { isoToUSDate } from "../../utils/dateUtils";

interface WorkOrdersTableProps {
  orders: WorkOrderWithId[];
  onView: (order: WorkOrderWithId) => void;
  onEdit: (order: WorkOrderWithId) => void;
  onDelete: (order: WorkOrderWithId) => void;
  onSubmitOrder: (order: WorkOrderWithId) => void;
  onViewReport: (order: WorkOrderWithId) => void;
}

type GroupedWorkOrder = WorkOrderWithId & { cylinders: number };

function resolveCylinderCount(value: string | number | null | undefined): number {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return 1;
}

export function WorkOrdersTable({
  orders,
  onEdit,
  onDelete,
  onSubmitOrder,
  onViewReport,
}: WorkOrdersTableProps) {
  const groupedOrders = Object.values(
    orders.reduce(
      (acc, order) => {
        if (!acc[order.id]) {
          acc[order.id] = {
            ...order,
            cylinders: resolveCylinderCount(order.cylinders),
          };
        }
        // Additional rows share the same work order number; API already sets
        // cylinders to the total line count for the WO on each row — do not sum.
        return acc;
      },
      {} as Record<string, GroupedWorkOrder>,
    ),
  ).sort((a, b) => {
    const daysDiff =
      getWorkOrderDaysInQueue(b) - getWorkOrderDaysInQueue(a);
    if (daysDiff !== 0) return daysDiff;
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    if (!Number.isNaN(dateA) && !Number.isNaN(dateB) && dateA !== dateB) {
      return dateA - dateB;
    }
    return a.id.localeCompare(b.id);
  });

  const renderDataCells = (order: GroupedWorkOrder): ReactNode[] => {
    const daysPending = getWorkOrderDaysInQueue(order);
    const pendingColor = workOrdersService.getPendingColor(daysPending);

    return [
      <TableCell key="wo">{order.id}</TableCell>,
      <TableCell key="company">
        {order.customer?.trim() ? order.customer : "—"}
      </TableCell>,
      <TableCell key="area">
        {order.area?.trim() ? order.area : "—"}
      </TableCell>,
      <TableCell key="contact">
        {order.contact_name?.trim() ? order.contact_name : "—"}
      </TableCell>,
      <TableCell key="date">{isoToUSDate(order.date)}</TableCell>,
      <TableCell key="pending">
        <span className={`font-semibold ${pendingColor.text}`}>
          {daysPending} {daysPending === 1 ? "day" : "days"}
        </span>
      </TableCell>,
      <TableCell key="cylinders">{order.cylinders ?? "-"}</TableCell>,
      <TableCell key="status">
        <Badge
          className={workOrdersService.getStatusColor(order.status)}
          variant="outline"
        >
          {order.status}
        </Badge>
      </TableCell>,
      <TableCell key="actions" className="text-right">
        <div className="flex gap-1 justify-end">
          <Button
            variant="ghost"
            size="sm"
            title="Edit Line Items"
            onClick={() => onEdit(order)}
            disabled={
              order.status === "Invoiced" ||
              order.status === "Completed" ||
              order.status === "Submitted"
            }
          >
            <Pencil
              className={`w-4 h-4 ${order.status === "Invoiced" || order.status === "Completed" ? "text-gray-400" : "text-purple-600"}`}
            />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title="Delete"
            onClick={() => onDelete(order)}
            disabled={order.status !== "Pending"}
          >
            <Trash2
              className={`w-4 h-4 ${order.status !== "Pending" ? "text-gray-400" : "text-red-600"}`}
            />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title="View Report"
            onClick={() => onViewReport(order)}
          >
            <ClipboardCheck className="w-4 h-4 text-green-600" />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            title="Submit"
            disabled={order.status !== "Price Verified"}
            onClick={() => onSubmitOrder(order)}
          >
            <FileText
              className={`w-4 h-4 ${order.status === "Price Verified" ? "text-emerald-600" : "text-gray-400"}`}
            />
          </Button>
        </div>
      </TableCell>,
    ];
  };

  const columnCount = 9;

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Work Order #</TableHead>
            <TableHead>Company</TableHead>
            <TableHead>Area</TableHead>
            <TableHead>Contact</TableHead>
            <TableHead>Date</TableHead>
            <TableHead>Pending Since</TableHead>
            <TableHead>Cylinders</TableHead>
            <TableHead>Status</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {groupedOrders.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={columnCount}
                className="text-center text-muted-foreground py-8"
              >
                No records found
              </TableCell>
            </TableRow>
          ) : (
            groupedOrders.map((order) => {
              const pendingColor = workOrdersService.getPendingColor(
                getWorkOrderDaysInQueue(order),
              );
              return (
                <TableRow
                  key={order.id}
                  className={`${pendingColor.bg} border-l-4 ${pendingColor.border}`}
                >
                  {renderDataCells(order)}
                </TableRow>
              );
            })
          )}
        </TableBody>
      </Table>
    </div>
  );
}