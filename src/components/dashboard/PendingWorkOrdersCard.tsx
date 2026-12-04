import { useMemo, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Badge } from "../ui/badge";
import { Button } from "../ui/button";
import { Clock } from "lucide-react";
import {
  PendingWorkOrder,
  WorkOrderQueuePriorityFilter,
  dashboardService,
} from "../../services/dashboardService";
import { formatDateTimeUS } from "../../utils/dateUtils";

interface PendingWorkOrdersCardProps {
  orders: PendingWorkOrder[];
}

const PRIORITY_FILTER_OPTIONS: {
  value: WorkOrderQueuePriorityFilter;
  label: string;
  hint?: string;
  buttonClass?: (active: boolean) => string;
}[] = [
  {
    value: "all",
    label: "All",
    buttonClass: (active) =>
      active
        ? "bg-muted text-foreground border-border ring-2 ring-border"
        : "bg-background text-muted-foreground border-border hover:bg-muted/50",
  },
  {
    value: "normal",
    label: "Normal",
    hint: "≤ 3 days",
    buttonClass: (active) => {
      const styles = dashboardService.getWorkOrderPriorityFilterStyles().normal;
      return active ? styles.filterActive : styles.filterInactive;
    },
  },
  {
    value: "attention",
    label: "Attention",
    hint: "> 3 days, ≤ 7 days",
    buttonClass: (active) => {
      const styles =
        dashboardService.getWorkOrderPriorityFilterStyles().attention;
      return active ? styles.filterActive : styles.filterInactive;
    },
  },
  {
    value: "urgent",
    label: "Urgent",
    hint: "> 7 days",
    buttonClass: (active) => {
      const styles = dashboardService.getWorkOrderPriorityFilterStyles().urgent;
      return active ? styles.filterActive : styles.filterInactive;
    },
  },
];

export function PendingWorkOrdersCard({ orders }: PendingWorkOrdersCardProps) {
  const [priorityFilter, setPriorityFilter] =
    useState<WorkOrderQueuePriorityFilter>("all");

  const sortedOrders = useMemo(
    () => [...orders].sort((a, b) => b.days_in_queue - a.days_in_queue),
    [orders],
  );

  const filteredOrders = useMemo(
    () =>
      dashboardService.filterPendingWorkOrdersByPriority(
        sortedOrders,
        priorityFilter,
      ),
    [sortedOrders, priorityFilter],
  );

  return (
    <Card>
      <CardHeader className="space-y-4">
        <CardTitle className="flex items-center gap-2">
          <Clock className="w-5 h-5" />
          Pending Work Orders - Priority Queue
        </CardTitle>
        <div className="flex flex-wrap gap-2">
          {PRIORITY_FILTER_OPTIONS.map((option) => {
            const isActive = priorityFilter === option.value;
            return (
              <Button
                key={option.value}
                type="button"
                variant="outline"
                size="sm"
                className={`border ${option.buttonClass?.(isActive) ?? ""}`}
                onClick={(event) => {
                  event.preventDefault();
                  setPriorityFilter(option.value);
                }}
              >
                {option.label}
                {option.hint ? (
                  <span className="ml-1 text-xs opacity-80">({option.hint})</span>
                ) : null}
              </Button>
            );
          })}
        </div>
      </CardHeader>
      <CardContent>
        <div key={priorityFilter} className="space-y-3">
          {filteredOrders.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">
              No work orders match this priority filter.
            </p>
          ) : (
            filteredOrders.map((order) => {
              const priority = dashboardService.getPriorityColor(
                order.days_in_queue,
              );
              return (
                <div
                  key={`${order.id}-${order.work_order_number}`}
                  className={`flex items-center justify-between p-4 border rounded-lg ${priority.bg} ${priority.border} transition-all hover:shadow-md`}
                >
                  <div className="flex-1 grid grid-cols-1 md:grid-cols-5 gap-4 items-center">
                    <div>
                      <p className="text-sm font-medium">
                        {order.work_order_number}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {order.customer}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">
                        Analysis Type
                      </p>
                      <p className="text-sm">{order.analysis_type}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Cylinders</p>
                      <p className="text-sm font-medium">{order.cylinders}</p>
                    </div>
                    <div className="text-center">
                      <p className="text-xs text-muted-foreground">Received</p>
                      <p className="text-sm">
                        {formatDateTimeUS(order.date_received)}
                      </p>
                    </div>
                    <div className="flex items-center justify-end gap-3">
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground">
                          Time in Queue
                        </p>
                        <p
                          className={`text-sm font-semibold ${priority.text}`}
                        >
                          {dashboardService.formatQueueDays(
                            order.days_in_queue,
                          )}
                        </p>
                      </div>
                      <Badge className={priority.badge} variant="outline">
                        {priority.label}
                      </Badge>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="mt-6 pt-4 border-t">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-muted-foreground">
              Showing {filteredOrders.length} of {orders.length} pending work
              orders
            </p>
            <p className="text-sm font-medium">
              Total Pending: {orders.length}
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}