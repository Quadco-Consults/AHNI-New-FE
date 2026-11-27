"use client";

import { toast } from "sonner";
import { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useBulkUploadTestQuestions } from "@/features/hr/controllers/aptitudeTestController";
import { Upload, FileText, Download, AlertCircle, CheckCircle2 } from "lucide-react";

interface BulkUploadQuestionsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const BulkUploadQuestionsDialog = ({
  open,
  onOpenChange,
}: BulkUploadQuestionsDialogProps) => {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadResult, setUploadResult] = useState<{
    total_uploaded: number;
    failed: number;
    errors: string[];
  } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const bulkUpload = useBulkUploadTestQuestions();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type
      const extension = file.name.split(".").pop()?.toLowerCase();
      if (!["csv", "xlsx", "xls"].includes(extension || "")) {
        toast.error("Please upload a CSV or Excel file (.csv, .xlsx, .xls)");
        return;
      }
      setSelectedFile(file);
      setUploadResult(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error("Please select a file first");
      return;
    }

    try {
      const response: any = await bulkUpload.mutateAsync(selectedFile);
      // The result is wrapped twice ({data: {data: {...}}}); reading one level crashed
      // the page ("errors" undefined) so HR never saw which rows were rejected.
      const payload = response?.data?.data ?? response?.data ?? {};
      const result = {
        total_uploaded: Number(payload.total_uploaded ?? 0),
        failed: Number(payload.failed ?? 0),
        skipped: Number(payload.skipped ?? 0),
        errors: Array.isArray(payload.errors) ? payload.errors : [],
      };
      setUploadResult(result as any);

      // Close dialog if upload was successful and no errors
      if (result.failed === 0 && result.skipped === 0) {
        setTimeout(() => {
          handleClose();
        }, 2000);
      }
    } catch (error) {
      console.error("Upload failed:", error);
    }
  };

  const handleClose = () => {
    setSelectedFile(null);
    setUploadResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
    onOpenChange(false);
  };

  const handleDownloadTemplate = () => {
    // Create CSV template
    const csvContent = `question_text,question_type,category,option_a,option_b,option_c,option_d,correct_answer,marks
"What does PPE stand for?","Multiple Choice","General Knowledge","Personal Protective Equipment","Public Project Estimate","Primary Patient Exam","Partner Payment Entry","A","5"
"AHNi is a non-governmental organisation.","True/False","General Knowledge","","","","","True","2"
"In two or three sentences, explain the role of an Admin Officer in a field office.","Short Answer","Communication","","","","","","10"
"Describe how you would plan logistics for a 3-day training of 40 participants.","Essay","Analytical","","","","","","20"`;

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "AHNi_question_bank_template.csv";
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Bulk Upload Test Questions</DialogTitle>
          <DialogDescription>
            Upload multiple test questions from a CSV or Excel file
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Instructions */}
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-2">
                <p className="font-medium">How to fill the sheet (Excel or CSV):</p>
                <ul className="list-disc list-inside text-sm space-y-1 ml-2">
                  <li>
                    <strong>Columns:</strong> question_text, question_type, category, marks, and for multiple
                    choice option_a, option_b, option_c, option_d (up to option_f) and correct_answer
                  </li>
                  <li>
                    <strong>Question type:</strong> Multiple Choice, True/False, Short Answer (or Subjective), Essay
                  </li>
                  <li>
                    <strong>Category:</strong> Technical, Analytical, Communication, General Knowledge, Behavioural
                  </li>
                  <li>
                    <strong>Correct answer:</strong> the option letter (A, B…) or its exact text for multiple choice;
                    True or False for true/false; leave blank for short answer and essay (marked by hand)
                  </li>
                  <li>Questions already in the bank are skipped, and any row with a problem is listed with the reason.</li>
                </ul>
              </div>
            </AlertDescription>
          </Alert>

          {/* Download Template */}
          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="flex items-center gap-2">
              <Download className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-medium">Download Template</p>
                <p className="text-sm text-muted-foreground">
                  Get a sample CSV file with example questions
                </p>
              </div>
            </div>
            <Button variant="outline" onClick={handleDownloadTemplate}>
              <Download className="h-4 w-4 mr-2" />
              Download
            </Button>
          </div>

          {/* File Upload */}
          <div className="space-y-2">
            <label className="text-sm font-medium">Select File</label>
            <div
              className="border-2 border-dashed rounded-lg p-8 text-center cursor-pointer hover:bg-gray-50 transition-colors"
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileChange}
                className="hidden"
              />
              {selectedFile ? (
                <div className="flex items-center justify-center gap-2">
                  <FileText className="h-8 w-8 text-blue-600" />
                  <div className="text-left">
                    <p className="font-medium">{selectedFile.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {(selectedFile.size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                </div>
              ) : (
                <div>
                  <Upload className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <p className="font-medium mb-2">Click to upload or drag and drop</p>
                  <p className="text-sm text-muted-foreground">
                    CSV, XLSX, or XLS files only
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Upload Result */}
          {uploadResult && (
            <Alert
              variant={uploadResult.failed === 0 ? "default" : "destructive"}
              className={uploadResult.failed === 0 ? "border-green-500" : ""}
            >
              {uploadResult.failed === 0 ? (
                <CheckCircle2 className="h-4 w-4 text-green-600" />
              ) : (
                <AlertCircle className="h-4 w-4" />
              )}
              <AlertDescription>
                <div className="space-y-2">
                  <p className="font-medium">
                    {uploadResult.total_uploaded} questions uploaded
                    {uploadResult.failed > 0 && `, ${uploadResult.failed} rejected`}
                    {(uploadResult as any).skipped > 0 && `, ${(uploadResult as any).skipped} already in the bank (skipped)`}
                  </p>
                  {uploadResult.errors?.length > 0 && (
                    <div className="text-sm max-h-48 overflow-y-auto">
                      <p className="font-medium mb-1">Rows not added — fix these and upload them again:</p>
                      <ul className="list-disc list-inside space-y-1">
                        {uploadResult.errors.map((error, index) => (
                          <li key={index}>{error}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </AlertDescription>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={handleClose}>
            Cancel
          </Button>
          <Button
            onClick={handleUpload}
            disabled={!selectedFile || bulkUpload.isPending}
          >
            {bulkUpload.isPending ? (
              <>Uploading...</>
            ) : (
              <>
                <Upload className="h-4 w-4 mr-2" />
                Upload Questions
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default BulkUploadQuestionsDialog;
