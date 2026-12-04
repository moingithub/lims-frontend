import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Loader2, Trash2 } from "lucide-react";
import { ReportFileRecord } from "../../services/reportFilesService";

interface DeleteReportFileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  record: ReportFileRecord | null;
  isDeleting: boolean;
  onConfirm: () => void;
}

export function DeleteReportFileDialog({
  open,
  onOpenChange,
  record,
  isDeleting,
  onConfirm,
}: DeleteReportFileDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Delete sample check-in?</DialogTitle>
          <DialogDescription>
            {record ? (
              <>
                This will permanently delete analysis{" "}
                <span className="font-medium text-foreground">
                  {record.analysis_number}
                </span>
                {record.cylinder_number ? (
                  <>
                    {" "}
                    (cylinder {record.cylinder_number})
                  </>
                ) : null}
                . Only pending check-ins with no further processing can be
                removed.
              </>
            ) : (
              "This action cannot be undone."
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isDeleting}
          >
            Cancel
          </Button>
          <Button
            variant="destructive"
            onClick={onConfirm}
            disabled={isDeleting}
          >
            {isDeleting ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Trash2 className="w-4 h-4 mr-2" />
            )}
            Delete
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}