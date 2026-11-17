import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Trash2 } from "lucide-react";

interface DeleteOpenCheckoutDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  checkoutId: number | null;
  isDeleting: boolean;
  onConfirm: () => void;
}

export function DeleteOpenCheckoutDialog({
  open,
  onOpenChange,
  checkoutId,
  isDeleting,
  onConfirm,
}: DeleteOpenCheckoutDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Delete Checkout</DialogTitle>
          <DialogDescription>
            Are you sure you want to delete checkout {checkoutId}? This action
            cannot be undone.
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
            <Trash2 className="w-4 h-4 mr-2" />
            {isDeleting ? "Deleting..." : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
