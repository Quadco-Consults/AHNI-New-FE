"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FieldLabel } from "@/components/ui/info-tip";
import { portalsFormHelp } from "@/content/fieldHelp/portals";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  ArrowLeft,
  Upload,
  Download,
  AlertCircle,
  CheckCircle,
  Users,
  FileSpreadsheet,
  Info
} from "lucide-react";
import {
  useClusterMembers,
  useUploadBulkPaymentTemplate
} from "@/features/consultant-portal/controllers/paymentRequestController";
import { LoadingSpinner } from "@/components/Loading";
import { toast } from "sonner";
import ConsultantAxiosWithToken from "@/constants/api_management/ConsultantHttpHelper";

export default function BulkPaymentRequestPage() {
  const router = useRouter();
  const { data: clusterData, isLoading: clusterLoading } = useClusterMembers();
  const { mutate: uploadTemplate, isPending } = useUploadBulkPaymentTemplate();

  const [paymentReason, setPaymentReason] = useState("");
  const [paymentDate, setPaymentDate] = useState("");
  const [templateFile, setTemplateFile] = useState<File | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isDownloading, setIsDownloading] = useState(false);

  const clusterMembers = clusterData?.data?.members || [];
  const cluster = clusterData?.data?.cluster;

  const handleDownloadTemplate = async () => {
    setIsDownloading(true);
    try {
      const response = await ConsultantAxiosWithToken.get(
        'contract-grants/consultant-portal/payment-requests/download-payment-template/',
        {
          responseType: 'blob',
        }
      );

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;

      // Extract filename from content-disposition header or use default
      const contentDisposition = response.headers['content-disposition'];
      let filename = 'bulk_payment_template.xlsx';
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="?(.+)"?/);
        if (filenameMatch) {
          filename = filenameMatch[1];
        }
      }

      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      toast.success('Template downloaded successfully!');
    } catch (error: any) {
      const errorMessage = error?.response?.data?.message ||
                         error?.message ||
                         'Failed to download template';
      toast.error(errorMessage);
    } finally {
      setIsDownloading(false);
    }
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!paymentReason.trim()) {
      newErrors.paymentReason = "Payment reason is required";
    }

    if (!paymentDate) {
      newErrors.paymentDate = "Payment date is required";
    }

    if (!templateFile) {
      newErrors.templateFile = "Please upload the filled template";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Please fill in all required fields");
      return;
    }

    const formData = new FormData();
    formData.append('file', templateFile!);
    formData.append('payment_date', paymentDate);
    formData.append('payment_reason', paymentReason);

    uploadTemplate(formData, {
      onSuccess: (data) => {
        const recipientCount = data.number_of_recipients || data.recipients?.length || 0;
        toast.success(data.message || `Bulk payment request created for ${recipientCount} team members!`);
        router.push('/consultant-portal/payment-requests');
      },
      onError: (error: any) => {
        const errorMessage = error?.response?.data?.message ||
                           error?.message ||
                           "Failed to create bulk payment request";
        toast.error(errorMessage);
      },
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Validate file type (Excel files only)
      const allowedTypes = [
        'application/vnd.ms-excel',
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      ];

      if (!allowedTypes.includes(file.type) && !file.name.endsWith('.xlsx') && !file.name.endsWith('.xls')) {
        setErrors({ ...errors, templateFile: "Only Excel files (.xlsx, .xls) are allowed" });
        return;
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        setErrors({ ...errors, templateFile: "File size must be less than 10MB" });
        return;
      }

      setTemplateFile(file);
      setErrors({ ...errors, templateFile: "" });
      toast.success(`File selected: ${file.name}`);
    }
  };

  if (clusterLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <LoadingSpinner />
        <span className="ml-2">Loading cluster information...</span>
      </div>
    );
  }

  // Check if consultant has a cluster
  if (!cluster) {
    return (
      <div className="w-full space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Bulk Payment Request</h1>
          </div>
        </div>

        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <div className="font-semibold">No Cluster Assigned</div>
            <div className="text-sm mt-1">
              You need to be assigned to a cluster to create bulk payment requests for your team.
              Please contact your supervisor or HR.
            </div>
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button variant="outline" size="icon" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-3xl font-bold">Bulk Payment Request</h1>
          <p className="text-gray-600 mt-1">Request payment for multiple team members using Excel template</p>
        </div>
      </div>

      {/* Cluster Info */}
      <Card className="border-blue-200 bg-blue-50">
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 text-blue-800">
            <Users className="h-5 w-5" />
            <div>
              <span className="font-semibold">Your Cluster:</span> {cluster.name}
              {cluster.location && ` (${cluster.location})`}
            </div>
          </div>
          <div className="text-blue-700 text-sm mt-1">
            {clusterMembers.length} team member{clusterMembers.length !== 1 ? 's' : ''} available
          </div>
        </CardContent>
      </Card>

      {/* Instructions Alert */}
      <Alert>
        <Info className="h-4 w-4" />
        <AlertDescription>
          <div className="font-semibold mb-2">How it works</div>
          <ol className="text-sm space-y-2 list-decimal list-inside">
            <li>Download the Excel template pre-populated with your team members</li>
            <li>Fill in the green-highlighted columns:
              <ul className="ml-6 mt-1 list-disc">
                <li><span className="font-semibold text-green-700">"Number of Days Worked"</span> - actual days worked</li>
                <li><span className="font-semibold text-green-700">"Reporting Period"</span> (e.g., "01-04-2026 to 30-04-2026")</li>
              </ul>
            </li>
            <li>Deductions are calculated automatically:
              <ul className="ml-6 mt-1 list-disc text-xs">
                <li>Total Gross Pay = Days Worked × Daily Rate</li>
                <li>Less 5% WHT (Withholding Tax)</li>
                <li>Stamp Duty (₦1,000 per person)</li>
                <li>Total Net Pay (final amount)</li>
              </ul>
            </li>
            <li>Save the Excel file</li>
            <li>Upload the filled template along with payment details below</li>
          </ol>
        </AlertDescription>
      </Alert>

      {/* Step 1: Download Template */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5" />
            Step 1: Download Template
          </CardTitle>
          <CardDescription>
            Download Excel template with your team members' information
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            type="button"
            onClick={handleDownloadTemplate}
            disabled={isDownloading || clusterMembers.length === 0}
            className="w-full sm:w-auto"
          >
            {isDownloading ? (
              <>
                <LoadingSpinner className="mr-2" />
                Downloading...
              </>
            ) : (
              <>
                <Download className="h-4 w-4 mr-2" />
                Download Excel Template
              </>
            )}
          </Button>

          {clusterMembers.length === 0 && (
            <Alert variant="destructive" className="mt-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                No team members with complete banking information found in your cluster.
                Team members must have their banking details set up before they can be included in bulk payments.
              </AlertDescription>
            </Alert>
          )}

          <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
            <p className="text-sm font-semibold text-gray-700 mb-2">Template will include:</p>
            <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
              <li>Staff ID, Name, Account Name, Designation for each team member</li>
              <li>Approved Number of Consultancy Days & Daily Rate (₦)</li>
              <li>Bank Name and Account Number</li>
              <li>Editable columns (highlighted in green):</li>
              <ul className="ml-6 mt-1 space-y-1">
                <li><span className="font-semibold text-green-700">"Number of Days Worked"</span> - days actually worked</li>
                <li><span className="font-semibold text-green-700">"Reporting Period"</span> - e.g., "01-04-2026 to 30-04-2026"</li>
              </ul>
              <li>Auto-calculated deductions columns:</li>
              <ul className="ml-6 mt-1 space-y-1">
                <li>Total Gross Pay, Less 5% WHT, Total Net Pay after Tax, Stamp Duty, Total Net Pay</li>
              </ul>
              <li>Only team members with complete banking information are included</li>
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Step 2: Upload Template */}
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="h-5 w-5" />
              Step 2: Upload Filled Template
            </CardTitle>
            <CardDescription>
              Upload the completed Excel template and provide payment details
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Template File Upload */}
            <div>
              <FieldLabel htmlFor="template_file" className="flex items-center gap-2" info={portalsFormHelp.bulkTemplateFile} infoLabel="Filled Excel Template">
                <FileSpreadsheet className="h-4 w-4" />
                Filled Excel Template *
              </FieldLabel>
              <Input
                id="template_file"
                type="file"
                onChange={handleFileChange}
                accept=".xlsx,.xls"
                className={errors.templateFile ? "border-red-500" : ""}
              />
              {templateFile && (
                <p className="text-sm text-green-600 mt-1 flex items-center gap-1">
                  <CheckCircle className="h-4 w-4" />
                  {templateFile.name}
                </p>
              )}
              {errors.templateFile && (
                <p className="text-sm text-red-600 mt-1">{errors.templateFile}</p>
              )}
              <p className="text-xs text-gray-500 mt-1">
                Upload the Excel template after filling in the payment amounts
              </p>
            </div>

            {/* Payment Date */}
            <div>
              <FieldLabel htmlFor="payment_date" info={portalsFormHelp.paymentDate} infoLabel="Payment Date">Payment Date *</FieldLabel>
              <Input
                id="payment_date"
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className={errors.paymentDate ? "border-red-500" : ""}
              />
              {errors.paymentDate && (
                <p className="text-sm text-red-600 mt-1">{errors.paymentDate}</p>
              )}
            </div>

            {/* Payment Reason */}
            <div>
              <FieldLabel htmlFor="payment_reason" info={portalsFormHelp.paymentReason} infoLabel="Payment Reason">Payment Reason *</FieldLabel>
              <Textarea
                id="payment_reason"
                placeholder="e.g., Monthly consultancy fee for April 2026"
                value={paymentReason}
                onChange={(e) => setPaymentReason(e.target.value)}
                rows={3}
                className={errors.paymentReason ? "border-red-500" : ""}
              />
              {errors.paymentReason && (
                <p className="text-sm text-red-600 mt-1">{errors.paymentReason}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex gap-4 mt-6">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={isPending}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={isPending || !templateFile}
            className="flex-1"
          >
            {isPending ? (
              <>
                <LoadingSpinner className="mr-2" />
                Submitting...
              </>
            ) : (
              <>Submit Bulk Payment Request</>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
}
