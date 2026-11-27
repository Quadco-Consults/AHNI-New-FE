"use client";

import { useState, useRef, useMemo } from "react";
import { useGetAllLocations } from "@/features/modules/controllers/config/locationController";
import { useLocationClusters } from "@/features/programs/hooks/useLocationClusters";
import { useGetAllUsersQuery } from "@/features/auth/controllers/userController";
import { filterAhniStaffOnly } from "@/utils/userFilters";
import { getApproverOptions, getAuthorizerOptions, getReviewerOptions } from "@/utils/approvalFilters";
import Card from "@/components/Card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Download, Upload, Loader2 } from "lucide-react";
import { toast } from "sonner";
import {
  useDownloadPaymentTemplate,
  useUploadPaymentTemplate,
} from "@/features/admin/controllers/paymentRequestController";
import { FieldLabel } from "@/components/ui/info-tip";
import { adminFormHelp } from "@/content/fieldHelp/admin";

const ALL_CLUSTERS = "__all__";

export default function BulkPaymentComponent() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Template download state
  const [downloadFilters, setDownloadFilters] = useState({
    payment_type: "CONSULTANT" as "CONSULTANT" | "ADHOC_STAFF",
    cluster_id: "",
    location_id: "",
  });

  // Upload state
  const [uploadData, setUploadData] = useState({
    file: null as File | null,
    payment_type: "CONSULTANT" as "CONSULTANT" | "ADHOC_STAFF",
    payment_date: "",
    payment_reason: "",
    reviewer: "",
    authorizer: "",
    approver: "",
  });

  const { downloadTemplate } = useDownloadPaymentTemplate();
  const { uploadTemplate, isLoading: isUploading, isSuccess: uploadSuccess } = useUploadPaymentTemplate();

  const [isDownloading, setIsDownloading] = useState(false);

  // pickers instead of typing ids (state office -> its clusters; AHNi staff for the approvers)
  const { data: locationsRes } = useGetAllLocations({ page: 1, size: 500 });
  const locationOptions = useMemo(() => {
    let d: any = locationsRes;
    while (d && !Array.isArray(d) && !d.results && d.data !== undefined) d = d.data;
    const rows: any[] = Array.isArray(d) ? d : d?.results ?? [];
    return rows.map((l) => ({ label: l.name, value: String(l.id) }));
  }, [locationsRes]);
  const { data: clusterOptions = [] } = useLocationClusters(downloadFilters.location_id || null);
  const { data: usersRes } = useGetAllUsersQuery({ page: 1, size: 2000000, search: "" });
  const staff = useMemo(() => filterAhniStaffOnly((usersRes as any)?.data?.results || []), [usersRes]);
  const reviewerOptions = useMemo(() => getReviewerOptions(staff as any), [staff]);
  const authorizerOptions = useMemo(() => getAuthorizerOptions(staff as any), [staff]);
  const approverOptions = useMemo(() => getApproverOptions(staff as any), [staff]);

  // Handle template download
  const handleDownload = async () => {
    if (!downloadFilters.cluster_id && !downloadFilters.location_id) {
      toast.error("Choose the state office (and a cluster if you want only one cluster).");
      return;
    }

    setIsDownloading(true);
    try {
      // a chosen cluster narrows the list; otherwise everyone in the state office
      await downloadTemplate(
        downloadFilters.cluster_id
          ? { ...downloadFilters, location_id: "" }
          : { ...downloadFilters, cluster_id: "" }
      );
      toast.success("Excel template has been downloaded successfully");
    } catch (error) {
      toast.error("Failed to download template. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  // Handle file selection
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setUploadData({ ...uploadData, file: e.target.files[0] });
    }
  };

  // Handle template upload
  const handleUpload = async () => {
    if (!uploadData.file) {
      toast.error("Please select an Excel file to upload");
      return;
    }

    if (!uploadData.payment_date || !uploadData.payment_reason) {
      toast.error("Please fill in payment date and reason");
      return;
    }

    if (!uploadData.reviewer || !uploadData.authorizer || !uploadData.approver) {
      toast.error("Please select reviewer, authorizer, and approver");
      return;
    }

    try {
      await uploadTemplate(uploadData);

      if (uploadSuccess) {
        toast.success("Bulk payment request created successfully");

        // Reset form
        setUploadData({
          file: null,
          payment_type: "CONSULTANT",
          payment_date: "",
          payment_reason: "",
          reviewer: "",
          authorizer: "",
          approver: "",
        });
        if (fileInputRef.current) {
          fileInputRef.current.value = "";
        }
      }
    } catch (error) {
      toast.error("Failed to create bulk payment. Please check the file and try again.");
    }
  };

  return (
    <div className="space-y-6">
      {/* Download Template Section */}
      <Card>
        <div className="p-6">
          <h2 className="text-xl font-semibold mb-4">
            1. Download Payment Template
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Download a pre-filled Excel template with staff information based on your filters.
          </p>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="download-payment-type">Payment Type</Label>
                <Select
                  value={downloadFilters.payment_type}
                  onValueChange={(value: "CONSULTANT" | "ADHOC_STAFF") =>
                    setDownloadFilters({ ...downloadFilters, payment_type: value })
                  }
                >
                  <SelectTrigger id="download-payment-type">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CONSULTANT">Consultant</SelectItem>
                    <SelectItem value="ADHOC_STAFF">Adhoc Staff</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <FieldLabel htmlFor="location" info={adminFormHelp.bulkLocation}>State office</FieldLabel>
                <Select
                  value={downloadFilters.location_id}
                  onValueChange={(v) => setDownloadFilters({ ...downloadFilters, location_id: v, cluster_id: "" })}
                >
                  <SelectTrigger id="location">
                    <SelectValue placeholder="Select state office" />
                  </SelectTrigger>
                  <SelectContent>
                    {locationOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <FieldLabel htmlFor="cluster" info={adminFormHelp.bulkCluster}>Cluster (optional)</FieldLabel>
                <Select
                  value={downloadFilters.cluster_id || ALL_CLUSTERS}
                  onValueChange={(v) =>
                    setDownloadFilters({ ...downloadFilters, cluster_id: v === ALL_CLUSTERS ? "" : v })
                  }
                  disabled={!downloadFilters.location_id}
                >
                  <SelectTrigger id="cluster">
                    <SelectValue placeholder={downloadFilters.location_id ? "All clusters" : "Choose the state office first"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={ALL_CLUSTERS}>All clusters in the state</SelectItem>
                    {clusterOptions.map((o) => (
                      <SelectItem key={o.value} value={o.value}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Button
              onClick={handleDownload}
              disabled={isDownloading}
              className="w-full md:w-auto"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Downloading...
                </>
              ) : (
                <>
                  <Download className="mr-2 h-4 w-4" />
                  Download Template
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>

      {/* Upload Template Section */}
      <Card>
        <div className="p-6">
          <h2 className="text-xl font-semibold mb-4">
            2. Upload Filled Template
          </h2>
          <p className="text-sm text-gray-600 mb-4">
            Fill in the downloaded template with payment details and upload it to create bulk payment requests.
          </p>

          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="upload-payment-type">Payment Type</Label>
                <Select
                  value={uploadData.payment_type}
                  onValueChange={(value: "CONSULTANT" | "ADHOC_STAFF") =>
                    setUploadData({ ...uploadData, payment_type: value })
                  }
                >
                  <SelectTrigger id="upload-payment-type">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CONSULTANT">Consultant</SelectItem>
                    <SelectItem value="ADHOC_STAFF">Adhoc Staff</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label htmlFor="payment-date">Payment Date</Label>
                <Input
                  id="payment-date"
                  type="date"
                  value={uploadData.payment_date}
                  onChange={(e) =>
                    setUploadData({ ...uploadData, payment_date: e.target.value })
                  }
                />
              </div>
            </div>

            <div>
              <Label htmlFor="payment-reason">Payment Reason</Label>
              <Input
                id="payment-reason"
                placeholder="Enter reason for payment"
                value={uploadData.payment_reason}
                onChange={(e) =>
                  setUploadData({ ...uploadData, payment_reason: e.target.value })
                }
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <FieldLabel htmlFor="reviewer" info={adminFormHelp.bulkReviewerId}>Reviewer</FieldLabel>
                <Select value={uploadData.reviewer} onValueChange={(v) => setUploadData({ ...uploadData, reviewer: v })}>
                  <SelectTrigger id="reviewer">
                    <SelectValue placeholder="Select reviewer" />
                  </SelectTrigger>
                  <SelectContent>
                    {reviewerOptions.map((o: any) => (
                      <SelectItem key={o.value} value={String(o.value)}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <FieldLabel htmlFor="authorizer" info={adminFormHelp.bulkAuthorizerId}>Authorizer</FieldLabel>
                <Select value={uploadData.authorizer} onValueChange={(v) => setUploadData({ ...uploadData, authorizer: v })}>
                  <SelectTrigger id="authorizer">
                    <SelectValue placeholder="Select authorizer" />
                  </SelectTrigger>
                  <SelectContent>
                    {authorizerOptions.map((o: any) => (
                      <SelectItem key={o.value} value={String(o.value)}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <FieldLabel htmlFor="approver" info={adminFormHelp.bulkApproverId}>Approver</FieldLabel>
                <Select value={uploadData.approver} onValueChange={(v) => setUploadData({ ...uploadData, approver: v })}>
                  <SelectTrigger id="approver">
                    <SelectValue placeholder="Select approver" />
                  </SelectTrigger>
                  <SelectContent>
                    {approverOptions.map((o: any) => (
                      <SelectItem key={o.value} value={String(o.value)}>
                        {o.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="file-upload" info={adminFormHelp.bulkExcelFile}>Excel File</FieldLabel>
              <Input
                id="file-upload"
                type="file"
                accept=".xlsx,.xls"
                ref={fileInputRef}
                onChange={handleFileChange}
                className="cursor-pointer"
              />
              {uploadData.file && (
                <p className="text-sm text-gray-600 mt-2">
                  Selected: {uploadData.file.name}
                </p>
              )}
            </div>

            <Button
              onClick={handleUpload}
              disabled={isUploading}
              className="w-full md:w-auto"
            >
              {isUploading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="mr-2 h-4 w-4" />
                  Upload & Create Payment Requests
                </>
              )}
            </Button>
          </div>
        </div>
      </Card>

      {/* Instructions */}
      <Card>
        <div className="p-6 bg-blue-50">
          <h3 className="font-semibold mb-2">Instructions</h3>
          <ol className="text-sm text-gray-700 space-y-1 list-decimal list-inside">
            <li>Select payment type and filter (cluster or location) to download template</li>
            <li>Open the downloaded Excel file and fill in payment details for each staff member</li>
            <li>Fill in the required fields: Days for This Payment, Payment Period Start/End</li>
            <li>Fill in structured deductions: WHT Deduction (5%), Pension, NHIS, Loan Repayment, Other Deductions</li>
            <li>Total deductions will be auto-calculated from the structured deduction fields</li>
            <li>Save the Excel file after making changes</li>
            <li>Upload the filled template along with payment date, reason, and approvers</li>
            <li>The system will create payment requests for all staff in the template</li>
          </ol>
        </div>
      </Card>
    </div>
  );
}
