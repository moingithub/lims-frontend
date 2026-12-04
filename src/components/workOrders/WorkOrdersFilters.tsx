import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Filter } from "lucide-react";

interface WorkOrdersFiltersProps {
  workOrderFilter: string;
  companyFilter: string;
  areaFilter: string;
  contactFilter: string;
  statusFilter: string;
  workOrderNumbers: string[];
  companies: string[];
  areas: string[];
  contacts: string[];
  onWorkOrderChange: (value: string) => void;
  onCompanyChange: (value: string) => void;
  onAreaChange: (value: string) => void;
  onContactChange: (value: string) => void;
  onStatusChange: (value: string) => void;
}

export function WorkOrdersFilters({
  workOrderFilter,
  companyFilter,
  areaFilter,
  contactFilter,
  statusFilter,
  workOrderNumbers,
  companies,
  areas,
  contacts,
  onWorkOrderChange,
  onCompanyChange,
  onAreaChange,
  onContactChange,
  onStatusChange,
}: WorkOrdersFiltersProps) {
  return (
    <div className="flex flex-wrap gap-3 items-center">
      <Filter className="w-4 h-4 text-muted-foreground" />
      <Select value={workOrderFilter} onValueChange={onWorkOrderChange}>
        <SelectTrigger className="w-[200px]">
          <SelectValue placeholder="Filter by work order #" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Work Orders</SelectItem>
          {workOrderNumbers.map((workOrderNumber) => (
            <SelectItem key={workOrderNumber} value={workOrderNumber}>
              {workOrderNumber}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={companyFilter} onValueChange={onCompanyChange}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Filter by company" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Companies</SelectItem>
          {companies.map((company) => (
            <SelectItem key={company} value={company}>
              {company}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={areaFilter} onValueChange={onAreaChange}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Filter by area" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Areas</SelectItem>
          {areas.map((area) => (
            <SelectItem key={area} value={area}>
              {area}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={contactFilter} onValueChange={onContactChange}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Filter by contact" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Contacts</SelectItem>
          {contacts.map((contact) => (
            <SelectItem key={contact} value={contact}>
              {contact}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={statusFilter} onValueChange={onStatusChange}>
        <SelectTrigger className="w-[160px]">
          <SelectValue placeholder="Status" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All Status</SelectItem>
          <SelectItem value="Pending">Pending</SelectItem>
          <SelectItem value="Price Verified">Price Verified</SelectItem>
          <SelectItem value="Submitted">Submitted</SelectItem>
          <SelectItem value="Invoiced">Invoiced</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}