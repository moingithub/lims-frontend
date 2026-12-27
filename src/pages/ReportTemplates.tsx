import { useCallback, useEffect, useState } from "react";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Checkbox } from "../components/ui/checkbox";
import { Label } from "../components/ui/label";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { SearchBar } from "../components/shared/SearchBar";
import {
  ReportTemplate,
  reportTemplatesService,
} from "../services/reportTemplatesService";
import { ReportTemplatesTable } from "../components/reportTemplates/ReportTemplatesTable";
import { UploadReportTemplateDialog } from "../components/reportTemplates/UploadReportTemplateDialog";
import { EditReportTemplateDialog } from "../components/reportTemplates/EditReportTemplateDialog";
import { RemoveReportTemplateDialog } from "../components/reportTemplates/RemoveReportTemplateDialog";

export function ReportTemplates() {
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [includeInactive, setIncludeInactive] = useState(true);
  const [downloadingId, setDownloadingId] = useState<number | null>(null);

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isRemoveOpen, setIsRemoveOpen] = useState(false);
  const [selectedTemplate, setSelectedTemplate] =
    useState<ReportTemplate | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);

  const loadTemplates = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await reportTemplatesService.fetchReportTemplates({
        includeInactive,
      });
      setTemplates(data);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Failed to load report templates";
      toast.error(message);
      setTemplates([]);
    } finally {
      setIsLoading(false);
    }
  }, [includeInactive]);

  useEffect(() => {
    void loadTemplates();
  }, [loadTemplates]);

  const filteredTemplates = reportTemplatesService.searchTemplates(
    templates,
    searchTerm,
  );

  const handleDownload = async (template: ReportTemplate) => {
    setDownloadingId(template.id);
    try {
      await reportTemplatesService.downloadReportTemplate(template);
      toast.success(`Downloaded ${template.name}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to download report template",
      );
    } finally {
      setDownloadingId(null);
    }
  };

  const handleEdit = (template: ReportTemplate) => {
    setSelectedTemplate(template);
    setIsEditOpen(true);
  };

  const handleRemoveRequest = (template: ReportTemplate) => {
    setSelectedTemplate(template);
    setIsRemoveOpen(true);
  };

  const confirmRemove = async () => {
    if (!selectedTemplate) return;

    setIsRemoving(true);
    try {
      await reportTemplatesService.deleteReportTemplate(selectedTemplate.id);
      toast.success("Report template deleted");
      setIsRemoveOpen(false);
      setSelectedTemplate(null);
      await loadTemplates();
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to update report template",
      );
    } finally {
      setIsRemoving(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-bold">Report Templates</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex-1">
              <SearchBar
                value={searchTerm}
                onChange={setSearchTerm}
                placeholder="Search by name or file name..."
              />
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <Checkbox
                  id="include-inactive-templates"
                  checked={includeInactive}
                  onCheckedChange={(checked) =>
                    setIncludeInactive(checked === true)
                  }
                />
                <Label
                  htmlFor="include-inactive-templates"
                  className="text-sm cursor-pointer"
                >
                  Show inactive
                </Label>
              </div>
              <Button onClick={() => setIsUploadOpen(true)}>
                <Plus className="w-4 h-4 mr-2" />
                Upload Template
              </Button>
            </div>
          </div>

          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading templates…</p>
          ) : (
            <ReportTemplatesTable
              templates={filteredTemplates}
              onDownload={(template) => void handleDownload(template)}
              onEdit={handleEdit}
              onRemove={handleRemoveRequest}
              downloadingId={downloadingId}
            />
          )}

          <p className="text-sm text-muted-foreground">
            Showing {filteredTemplates.length} of {templates.length} templates
          </p>
        </CardContent>
      </Card>

      <UploadReportTemplateDialog
        open={isUploadOpen}
        onOpenChange={setIsUploadOpen}
        onUploaded={() => {
          toast.success("Report template uploaded");
          void loadTemplates();
        }}
      />

      <EditReportTemplateDialog
        open={isEditOpen}
        onOpenChange={setIsEditOpen}
        template={selectedTemplate}
        onSaved={() => {
          toast.success("Report template updated");
          void loadTemplates();
        }}
      />

      <RemoveReportTemplateDialog
        open={isRemoveOpen}
        onOpenChange={setIsRemoveOpen}
        template={selectedTemplate}
        isRemoving={isRemoving}
        onConfirm={() => void confirmRemove()}
      />
    </div>
  );
}