import React, { useEffect, useState } from "react";
import {
  openCheckoutsService,
  OpenCheckout,
} from "../services/openCheckoutsService";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "../components/ui/card";
import { SearchBar } from "../components/shared/SearchBar";
import { OpenCheckoutsTable } from "../components/openCheckouts/OpenCheckoutsTable";
import { DeleteOpenCheckoutDialog } from "../components/openCheckouts/DeleteOpenCheckoutDialog";
import { toast } from "sonner";

export default function OpenCheckouts() {
  const [data, setData] = useState<OpenCheckout[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [checkoutToDelete, setCheckoutToDelete] =
    useState<OpenCheckout | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    openCheckoutsService
      .fetchOpenCheckouts()
      .then(setData)
      .catch((err) => setError(err.message || "Failed to load open checkouts"))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = (checkout: OpenCheckout) => {
    setCheckoutToDelete(checkout);
    setIsDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!checkoutToDelete) return;

    setIsDeleting(true);
    try {
      await openCheckoutsService.deleteOpenCheckout(checkoutToDelete.id);
      setData((currentData) =>
        currentData.filter((checkout) => checkout.id !== checkoutToDelete.id),
      );
      toast.success("Checkout deleted successfully");
      setIsDeleteDialogOpen(false);
      setCheckoutToDelete(null);
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to delete open checkout",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="font-bold">Open Cylinder Checkouts</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex justify-between items-center mb-4">
            <SearchBar
              value={searchTerm}
              onChange={setSearchTerm}
              placeholder="Search checkouts..."
            />
          </div>
          {loading && <div>Loading...</div>}
          {error && <div className="text-red-500 mb-4">{error}</div>}
          {!loading && !error && (
            <OpenCheckoutsTable
              checkouts={data}
              searchTerm={searchTerm}
              onDelete={handleDelete}
            />
          )}
          <div className="mt-4 text-sm text-muted-foreground">
            Showing {data.length} open checkouts
          </div>
        </CardContent>
      </Card>
      <DeleteOpenCheckoutDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        checkoutId={checkoutToDelete?.id ?? null}
        isDeleting={isDeleting}
        onConfirm={confirmDelete}
      />
    </div>
  );
}
