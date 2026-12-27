import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../ui/table";
import { Button } from "../ui/button";
import { Download, Edit, Trash2 } from "lucide-react";
import { ReportTemplate } from "../../services/reportTemplatesService";
import { ActiveBadge } from "../shared/ActiveBadge";
import { isoToUSDate } from "../../utils/dateUtils";

interface ReportTemplatesTableProps {
  templates: ReportTemplate[];
  onDownload: (template: ReportTemplate) => void;
  onEdit: (template: ReportTemplate) => void;
  onRemove: (template: ReportTemplate) => void;
  downloadingId: number | null;
}

export function ReportTemplatesTable({
  templates,
  onDownload,
  onEdit,
  onRemove,
  downloadingId,
}: ReportTemplatesTableProps) {
  return (
    <div className="border rounded-lg overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>File Name</TableHead>
            <TableHead>Active</TableHead>
            <TableHead>Updated</TableHead>
            <TableHead className="text-right">Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {templates.length === 0 ? (
            <TableRow>
              <TableCell
                colSpan={5}
                className="text-center text-muted-foreground py-8"
              >
                No report templates found
              </TableCell>
            </TableRow>
          ) : (
            templates.map((template) => (
              <TableRow key={template.id}>
                <TableCell className="font-medium">{template.name}</TableCell>
                <TableCell>{template.original_file_name}</TableCell>
                <TableCell>
                  <ActiveBadge active={template.active} />
                </TableCell>
                <TableCell>{isoToUSDate(template.updated_at)}</TableCell>
                <TableCell className="text-right">
                  <div className="flex justify-end gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      title="Download blank template"
                      disabled={downloadingId === template.id}
                      onClick={() => onDownload(template)}
                    >
                      <Download className="w-4 h-4 text-blue-600" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      title="Edit name or active status"
                      onClick={() => onEdit(template)}
                    >
                      <Edit className="w-4 h-4 text-green-600" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      title="Delete template"
                      onClick={() => onRemove(template)}
                    >
                      <Trash2 className="w-4 h-4 text-red-600" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            ))
          )}
        </TableBody>
      </Table>
    </div>
  );
}