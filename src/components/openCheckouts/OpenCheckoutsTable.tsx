import { useMemo, useState } from "react";
import { OpenCheckout } from "../../services/openCheckoutsService";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "../ui/table";
import { formatDateUS } from "../../utils/dateUtils";
import { Button } from "../ui/button";
import { ChevronDown, ChevronUp, Trash2 } from "lucide-react";
import { cn } from "../ui/utils";

interface Props {
  checkouts: OpenCheckout[];
  searchTerm: string;
  onDelete: (checkout: OpenCheckout) => void;
}

type SortableColumn = keyof Pick<
  OpenCheckout,
  | "company_name"
  | "cylinder_type"
  | "cylinder_number"
  | "contact_name"
  | "phone"
  | "email"
  | "checkout_date"
>;

type SortDirection = "asc" | "desc";

const SORTABLE_COLUMNS: { key: SortableColumn; label: string }[] = [
  { key: "company_name", label: "Company" },
  { key: "cylinder_type", label: "Cylinder Type" },
  { key: "cylinder_number", label: "Cylinder Number" },
  { key: "contact_name", label: "Contact Name" },
  { key: "phone", label: "Phone" },
  { key: "email", label: "Email" },
  { key: "checkout_date", label: "Checkout Date" },
];

function compareCheckouts(
  a: OpenCheckout,
  b: OpenCheckout,
  column: SortableColumn,
  direction: SortDirection,
): number {
  const factor = direction === "asc" ? 1 : -1;

  if (column === "checkout_date") {
    const timeA = new Date(a.checkout_date).getTime();
    const timeB = new Date(b.checkout_date).getTime();
    const safeA = Number.isNaN(timeA) ? 0 : timeA;
    const safeB = Number.isNaN(timeB) ? 0 : timeB;
    if (safeA !== safeB) return (safeA - safeB) * factor;
    return a.id - b.id;
  }

  const valueA = String(a[column] ?? "").trim();
  const valueB = String(b[column] ?? "").trim();
  const compared = valueA.localeCompare(valueB, undefined, {
    sensitivity: "base",
    numeric: true,
  });
  if (compared !== 0) return compared * factor;
  return a.id - b.id;
}

const SORT_CHEVRON_STROKE = 1.75;

function SortColumnIndicator({
  isActive,
  direction,
}: {
  isActive: boolean;
  direction: SortDirection;
}) {
  const upClass = cn(
    "h-3 w-3 -mb-1.5 shrink-0",
    isActive && direction === "asc"
      ? "text-foreground opacity-100"
      : isActive
        ? "text-muted-foreground opacity-30"
        : "text-muted-foreground opacity-35",
  );
  const downClass = cn(
    "h-3 w-3 -mt-1.5 shrink-0",
    isActive && direction === "desc"
      ? "text-foreground opacity-100"
      : isActive
        ? "text-muted-foreground opacity-30"
        : "text-muted-foreground opacity-35",
  );

  return (
    <span
      className="inline-flex w-3.5 flex-col items-center justify-center shrink-0"
      aria-hidden
    >
      <ChevronUp className={upClass} strokeWidth={SORT_CHEVRON_STROKE} />
      <ChevronDown className={downClass} strokeWidth={SORT_CHEVRON_STROKE} />
    </span>
  );
}

interface SortableHeaderProps {
  label: string;
  column: SortableColumn;
  activeColumn: SortableColumn;
  direction: SortDirection;
  onSort: (column: SortableColumn) => void;
  className?: string;
}

function SortableHeader({
  label,
  column,
  activeColumn,
  direction,
  onSort,
  className,
}: SortableHeaderProps) {
  const isActive = activeColumn === column;

  return (
    <TableHead className={className}>
      <button
        type="button"
        className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground -ml-1 px-1 py-0.5 rounded-md"
        onClick={() => onSort(column)}
      >
        <span className={cn(isActive && "text-foreground")}>{label}</span>
        <SortColumnIndicator isActive={isActive} direction={direction} />
      </button>
    </TableHead>
  );
}

export function OpenCheckoutsTable({
  checkouts,
  searchTerm,
  onDelete,
}: Props) {
  const [sortColumn, setSortColumn] = useState<SortableColumn>("checkout_date");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

  const handleSort = (column: SortableColumn) => {
    if (sortColumn === column) {
      setSortDirection((current) => (current === "asc" ? "desc" : "asc"));
      return;
    }
    setSortColumn(column);
    setSortDirection("asc");
  };

  const displayedRows = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    const filtered = Array.isArray(checkouts)
      ? checkouts.filter((row) => {
          if (!term) return true;
          return (
            row.company_name.toLowerCase().includes(term) ||
            row.cylinder_type.toLowerCase().includes(term) ||
            row.cylinder_number.toLowerCase().includes(term) ||
            row.contact_name.toLowerCase().includes(term) ||
            row.phone.toLowerCase().includes(term) ||
            row.email.toLowerCase().includes(term)
          );
        })
      : [];

    return [...filtered].sort((a, b) =>
      compareCheckouts(a, b, sortColumn, sortDirection),
    );
  }, [checkouts, searchTerm, sortColumn, sortDirection]);

  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            {SORTABLE_COLUMNS.map((col) => (
              <SortableHeader
                key={col.key}
                label={col.label}
                column={col.key}
                activeColumn={sortColumn}
                direction={sortDirection}
                onSort={handleSort}
              />
            ))}
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {displayedRows.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={8}
                className="text-center text-muted-foreground py-8"
              >
                No open checkouts found
              </TableCell>
            </TableRow>
          ) : (
            displayedRows.map((row) => (
              <TableRow key={row.id}>
                <TableCell>{row.company_name}</TableCell>
                <TableCell>{row.cylinder_type}</TableCell>
                <TableCell>{row.cylinder_number}</TableCell>
                <TableCell>{row.contact_name}</TableCell>
                <TableCell>{row.phone}</TableCell>
                <TableCell>{row.email}</TableCell>
                <TableCell>{formatDateUS(row.checkout_date)}</TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label={`Delete checkout ${row.id}`}
                    onClick={() => onDelete(row)}
                  >
                    <Trash2 className="w-4 h-4 text-red-600" />
                  </Button>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}