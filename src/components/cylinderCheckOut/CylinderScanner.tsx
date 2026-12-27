import { useCallback, useEffect, useRef, useState } from "react";
import { Input } from "../ui/input";
import { Button } from "../ui/button";
import { Label } from "../ui/label";
import { Plus, AlertCircle } from "lucide-react";

interface CylinderScannerProps {
  onScan: (barcode: string) => void | Promise<void>;
  disabled: boolean;
  /** Increment to request focus (e.g. after check-out completes). */
  focusRequestId?: number;
}

export function CylinderScanner({
  onScan,
  disabled,
  focusRequestId = 0,
}: CylinderScannerProps) {
  const [barcodeInput, setBarcodeInput] = useState("");
  const barcodeInputRef = useRef<HTMLInputElement>(null);

  const focusBarcodeInput = useCallback(() => {
    window.setTimeout(() => {
      const input = barcodeInputRef.current;
      if (!input || input.disabled) return;
      input.focus({ preventScroll: true });
      input.select();
    }, 0);
  }, []);

  useEffect(() => {
    if (!disabled) {
      focusBarcodeInput();
    }
  }, [disabled, focusRequestId, focusBarcodeInput]);

  const handleScan = async () => {
    const value = barcodeInput.trim();
    if (!value) return;

    await onScan(value);
    setBarcodeInput("");
    focusBarcodeInput();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault();
      void handleScan();
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor="cylinder-checkout-scan">Scan Cylinder Barcode / Cylinder Number</Label>
      <div className="flex gap-2">
        <Input
          ref={barcodeInputRef}
          id="cylinder-checkout-scan"
          placeholder="Enter or scan cylinder number..."
          value={barcodeInput}
          onChange={(e) => setBarcodeInput(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          autoFocus={!disabled}
        />
        <Button
          type="button"
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => void handleScan()}
          disabled={disabled || !barcodeInput.trim()}
        >
          <Plus className="w-4 h-4 mr-2" />
          Add
        </Button>
      </div>
      {disabled && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <AlertCircle className="w-4 h-4" />
          <span>Please select a company first before scanning cylinders</span>
        </div>
      )}
      {!disabled && (
        <div className="text-xs text-muted-foreground">
          💡 Cylinder number must exist in Cylinder Master
        </div>
      )}
    </div>
  );
}