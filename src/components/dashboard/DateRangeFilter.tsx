import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select";
import { Calendar } from "lucide-react";
import { toIsoDateInputValue } from "../../utils/dateUtils";

interface DateRangeFilterProps {
  dateFrom: string;
  dateTo: string;
  selectedAnalysisType: string;
  analysisTypeOptions: { value: string; label: string }[];
  onDateFromChange: (value: string) => void;
  onDateToChange: (value: string) => void;
  onAnalysisTypeChange: (value: string) => void;
}

export function DateRangeFilter({
  dateFrom,
  dateTo,
  selectedAnalysisType,
  analysisTypeOptions,
  onDateFromChange,
  onDateToChange,
  onAnalysisTypeChange,
}: DateRangeFilterProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Calendar className="w-5 h-5" />
          Analytics Period
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-2">
            <Label htmlFor="dashboard-date-from">Date From</Label>
            <Input
              id="dashboard-date-from"
              type="date"
              value={toIsoDateInputValue(dateFrom)}
              onChange={(e) => onDateFromChange(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="dashboard-date-to">Date To</Label>
            <Input
              id="dashboard-date-to"
              type="date"
              value={toIsoDateInputValue(dateTo)}
              onChange={(e) => onDateToChange(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label>Analysis Type</Label>
            <Select
              value={selectedAnalysisType}
              onValueChange={onAnalysisTypeChange}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Types</SelectItem>
                {analysisTypeOptions.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
