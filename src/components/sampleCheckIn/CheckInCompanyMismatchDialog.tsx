import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";

interface CheckInCompanyMismatchDialogProps {
  open: boolean;
  checkoutCompanyName: string;
  checkInCompanyName: string;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}

export function CheckInCompanyMismatchDialog({
  open,
  checkoutCompanyName,
  checkInCompanyName,
  onOpenChange,
  onConfirm,
}: CheckInCompanyMismatchDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Company mismatch</DialogTitle>
          <DialogDescription asChild>
            <div className="space-y-2 text-sm text-muted-foreground">
              <p>
                Checked out to <strong>{checkoutCompanyName}</strong>, checking
                in sample for <strong>{checkInCompanyName}</strong>.
              </p>
              <p>
                Confirm only if the sample and work order should be recorded
                under the selected check-in company.
              </p>
            </div>
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={onConfirm}>Confirm</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}