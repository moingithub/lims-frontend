import { useEffect, useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Input } from "../ui/input";
import { Label } from "../ui/label";
import { Switch } from "../ui/switch";
import { Loader2 } from "lucide-react";
import {
  ReportTemplate,
  reportTemplatesService,
} from "../../services/reportTemplatesService";

interface EditReportTemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  template: ReportTemplate | null;
  onSaved: () => void;
}

export function EditReportTemplateDialog({
  open,
  onOpenChange,
  template,
  onSaved,
}: EditReportTemplateDialogProps) {
  const [name, setName] = useState("");
  const [active, setActive] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !template) return;
    setName(template.name);
    setActive(template.active);
    setErrorMessage(null);
  }, [open, template]);

  const handleSave = async () => {
    if (!template) return;
    const trimmedName = name.trim();
    if (!trimmedName) {
      setErrorMessage("Name is required");
      return;
    }

    setIsSaving(true);
    setErrorMessage(null);
    try {
      await reportTemplatesService.updateReportTemplate(template.id, {
        name: trimmedName,
        active,
      });
      onOpenChange(false);
      onSaved();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to update template",
      );
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit Report Template</DialogTitle>
          <DialogDescription>
            Update the display name or active status. Names must be unique.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="edit-report-template-name">Name</Label>
            <Input
              id="edit-report-template-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={isSaving}
            />
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="space-y-0.5">
              <Label htmlFor="edit-report-template-active">Active</Label>
              <p className="text-xs text-muted-foreground">
                Inactive templates are hidden from active template lists.
              </p>
            </div>
            <Switch
              id="edit-report-template-active"
              checked={active}
              onCheckedChange={setActive}
              disabled={isSaving}
            />
          </div>

          {errorMessage ? (
            <p className="text-sm text-destructive">{errorMessage}</p>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSaving}
          >
            Cancel
          </Button>
          <Button onClick={() => void handleSave()} disabled={isSaving}>
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving…
              </>
            ) : (
              "Save"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}