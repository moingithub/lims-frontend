import { useRef, useState } from "react";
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
import { Alert, AlertDescription, AlertTitle } from "../ui/alert";
import { AlertCircle, Loader2, Upload } from "lucide-react";
import {
  REPORT_TEMPLATE_MAX_BYTES,
  ReportTemplateUploadError,
  reportTemplatesService,
} from "../../services/reportTemplatesService";

interface UploadReportTemplateDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUploaded: () => void;
}

export function UploadReportTemplateDialog({
  open,
  onOpenChange,
  onUploaded,
}: UploadReportTemplateDialogProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [missingCells, setMissingCells] = useState<string[]>([]);

  const resetForm = () => {
    setName("");
    setSelectedFile(null);
    setErrorMessage(null);
    setMissingCells([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen && isUploading) return;
    if (!nextOpen) resetForm();
    onOpenChange(nextOpen);
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setSelectedFile(file);
    setErrorMessage(null);
    setMissingCells([]);
    if (file && !name.trim()) {
      setName(file.name.replace(/\.xlsx$/i, "").trim());
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setErrorMessage("Please choose an .xlsx file to upload");
      return;
    }

    setIsUploading(true);
    setErrorMessage(null);
    setMissingCells([]);

    try {
      await reportTemplatesService.uploadReportTemplate(
        selectedFile,
        name.trim() || undefined,
      );
      resetForm();
      onOpenChange(false);
      onUploaded();
    } catch (error) {
      if (error instanceof ReportTemplateUploadError) {
        setErrorMessage(error.message);
        setMissingCells(error.missingCells);
      } else {
        setErrorMessage(
          error instanceof Error ? error.message : "Failed to upload template",
        );
      }
    } finally {
      setIsUploading(false);
    }
  };

  const maxSizeMb = REPORT_TEMPLATE_MAX_BYTES / (1024 * 1024);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Upload Report Template</DialogTitle>
          <DialogDescription>
            Upload an Excel (.xlsx) template that matches the required report
            cell layout. Maximum file size: {maxSizeMb} MB.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="report-template-name">Display name (optional)</Label>
            <Input
              id="report-template-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Defaults to file name without .xlsx"
              disabled={isUploading}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="report-template-file">Template file (.xlsx)</Label>
            <Input
              ref={fileInputRef}
              id="report-template-file"
              type="file"
              accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
              onChange={handleFileChange}
              disabled={isUploading}
            />
            {selectedFile ? (
              <p className="text-xs text-muted-foreground">
                Selected: {selectedFile.name} (
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
              </p>
            ) : null}
          </div>

          {errorMessage ? (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Upload failed</AlertTitle>
              <AlertDescription className="space-y-2">
                <p>{errorMessage}</p>
                {missingCells.length > 0 ? (
                  <div>
                    <p className="font-medium">Missing cells:</p>
                    <p className="text-sm break-words">
                      {missingCells.join(", ")}
                    </p>
                  </div>
                ) : null}
              </AlertDescription>
            </Alert>
          ) : null}
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={isUploading}
          >
            Cancel
          </Button>
          <Button
            onClick={() => void handleUpload()}
            disabled={isUploading || !selectedFile}
          >
            {isUploading ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Uploading…
              </>
            ) : (
              <>
                <Upload className="w-4 h-4 mr-2" />
                Upload
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}