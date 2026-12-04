"use client";

import { useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import { Download } from "lucide-react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import {
  DocFields,
  DocSection,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  SignatureBlock,
  docDate,
  docMoney,
  docNumber,
  docTable,
  docTd,
  docTdRight,
  docTh,
} from "@/components/documents/DocumentShell";
import BackNavigation from "@/components/BackNavigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  useGetSingleFuelConsumption,
  useApproveFuelConsumption,
  useRejectFuelConsumption,
} from "@/features/admin/controllers/fuelConsumptionController";
import { AdminRoutes } from "@/constants/RouterConstants";
import VehicleFuelHistory from "./_components/VehicleFuelHistory";

export default function FuelConsumptionDetail() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [approvalDialog, setApprovalDialog] = useState(false);
  const [rejectionDialog, setRejectionDialog] = useState(false);
  const [comments, setComments] = useState("");

  // Check if this is a vehicle view request
  const viewType = searchParams?.get('type');
  const isVehicleView = viewType === 'vehicle';

  const { data: fuelConsumption, isLoading, refetch } = useGetSingleFuelConsumption(
    id as string,
    true
  );

  // Debug fuel consumption data structure
  console.log("VEHICLE FUEL REQUEST DEBUG:", {
    fuelConsumptionData: fuelConsumption,
    data: fuelConsumption?.data,
    assignedDriver: fuelConsumption?.data?.assigned_driver,
    driverKeys: fuelConsumption?.data?.assigned_driver ? Object.keys(fuelConsumption.data.assigned_driver) : null,
    requestedBy: fuelConsumption?.data?.created_by,
    createdByKeys: fuelConsumption?.data?.created_by ? Object.keys(fuelConsumption.data.created_by) : null
  });


  const { approveFuelConsumption, isLoading: isApproving } =
    useApproveFuelConsumption(id as string);

  const { rejectFuelConsumption, isLoading: isRejecting } =
    useRejectFuelConsumption(id as string);

  const handleApprove = async () => {
    try {
      await approveFuelConsumption({ comments });
      toast.success("Fuel consumption approved successfully");
      setApprovalDialog(false);
      setComments("");
      // Refetch the data to update the UI
      await refetch();
    } catch (error: any) {
      toast.error(error?.data?.message ?? "Something went wrong");
    }
  };

  const handleReject = async () => {
    try {
      await rejectFuelConsumption({ comments });
      toast.success("Fuel consumption rejected successfully");
      setRejectionDialog(false);
      setComments("");
      // Refetch the data to update the UI
      await refetch();
    } catch (error: any) {
      toast.error(error?.data?.message ?? "Something went wrong");
    }
  };

  // PDF Download function
  const handleDownloadPDF = async () => {
    try {
      toast.info('Generating PDF...');

      const element = document.getElementById('fuel-consumption-pdf-document');
      if (!element) {
        toast.error('Fuel request content not found');
        console.error('PDF Element not found: fuel-consumption-pdf-document');
        return;
      }

      console.log('PDF Element found:', element);
      console.log('Element dimensions:', element.offsetWidth, 'x', element.offsetHeight);

      // Hide all action buttons during capture
      const actionButtons = document.querySelectorAll('.action-buttons') as NodeListOf<HTMLElement>;
      const originalDisplays: string[] = [];

      actionButtons.forEach((element, index) => {
        originalDisplays[index] = element.style.display;
        element.style.display = 'none';
      });

      // Also hide any other elements that shouldn't be in PDF
      const hiddenElements = document.querySelectorAll('.hide-in-pdf, .tabs, .dialog') as NodeListOf<HTMLElement>;
      const originalHiddenDisplays: string[] = [];
      hiddenElements.forEach((element, index) => {
        originalHiddenDisplays[index] = element.style.display;
        element.style.display = 'none';
      });

      // Allow DOM to update
      await new Promise(resolve => setTimeout(resolve, 200));

      // Convert HTML to canvas
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      // Restore all action buttons
      actionButtons.forEach((element, index) => {
        element.style.display = originalDisplays[index] || '';
      });

      // Restore hidden elements
      hiddenElements.forEach((element, index) => {
        element.style.display = originalHiddenDisplays[index] || '';
      });

      if (!canvas || canvas.width === 0 || canvas.height === 0) {
        toast.error('Failed to capture content for PDF');
        return;
      }

      // Create PDF with A4 dimensions
      const imgWidth = 210; // A4 width in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pageHeight = 297; // A4 height in mm

      // Handle multi-page PDFs
      if (imgHeight <= pageHeight) {
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
      } else {
        let sourceHeight = canvas.height;
        let position = 0;
        let pageNumber = 1;

        while (sourceHeight > 0) {
          const pageCanvas = document.createElement('canvas');
          const pageContext = pageCanvas.getContext('2d');

          pageCanvas.width = canvas.width;
          pageCanvas.height = Math.min(canvas.height * pageHeight / imgHeight, sourceHeight);

          if (pageContext) {
            pageContext.drawImage(
              canvas,
              0, position,
              canvas.width, pageCanvas.height,
              0, 0,
              pageCanvas.width, pageCanvas.height
            );

            const pageImgData = pageCanvas.toDataURL('image/jpeg', 0.95);

            if (pageNumber > 1) {
              pdf.addPage();
            }

            pdf.addImage(pageImgData, 'JPEG', 0, 0, imgWidth, pageHeight);
          }

          sourceHeight -= pageCanvas.height;
          position += pageCanvas.height;
          pageNumber++;
        }
      }

      // Generate filename with fuel request ID and date
      const requestId = (id as string).slice(0, 8); // Short ID for filename
      const fileName = `Fuel-Request-${requestId}-${format(new Date(), 'yyyy-MM-dd')}.pdf`;

      // Use blob URL method for better compatibility
      const pdfBlob = pdf.output('blob');
      const url = URL.createObjectURL(pdfBlob);

      // Create download link
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.style.display = 'none';

      // Append to body, click, and remove
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up URL
      URL.revokeObjectURL(url);

      toast.success('PDF downloaded successfully');
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Failed to generate PDF. Please try again.');
    }
  };


  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!fuelConsumption?.data) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Fuel consumption record not found</p>
      </div>
    );
  }

  const data = fuelConsumption.data;
  const isPending = data.status === "PENDING";
  const driverName = data.assigned_driver
    ? (typeof data.assigned_driver === "string"
        ? data.assigned_driver
        : data.assigned_driver?.full_name ||
          `${data.assigned_driver?.first_name || ""} ${data.assigned_driver?.last_name || ""}`.trim()) || ""
    : "";

  return (
    <div className="space-y-6">
      {/* Navigation and Action Header */}
      <div className="action-buttons">
        <div className="flex items-center justify-between">
          <BackNavigation extraText="Fuel Consumption Details" />

          {/* PDF Download Button */}
          <Button
            onClick={handleDownloadPDF}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Download size={16} />
            Download PDF
          </Button>
        </div>

        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Fuel Consumption Details</h1>
          <div className="flex items-center gap-4">
            <Badge
              variant="default"
              className={cn(
                "p-2 rounded-lg font-medium",
                data.status === "PENDING" && "bg-yellow-100 text-yellow-800 border-yellow-200",
                data.status === "APPROVED" && "bg-green-100 text-green-800 border-green-200",
                data.status === "REJECTED" && "bg-red-100 text-red-800 border-red-200"
              )}
            >
              {data.status}
            </Badge>

            {/* Action Buttons */}
            {isPending && (
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={() => setRejectionDialog(true)}
                  disabled={isRejecting}
                >
                  Reject
                </Button>
                <Button
                  onClick={() => setApprovalDialog(true)}
                  disabled={isApproving}
                >
                  Approve
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Printable fuel consumption record */}
      <DocumentPage id="fuel-consumption-pdf-document">
        <DocumentHeader
          title="Fuel Consumption Record"
          reference={`FC/${(id as string).slice(0, 8).toUpperCase()}`}
          date={new Date()}
        />

        <DocFields
          rows={[
            ["Request date", docDate(data.date)],
            ["Status", data.status],
            ["Vehicle/asset", <>{data.asset?.name || "N/A"}<br />{data.asset?.category?.name || "N/A"}</>],
            ["Assigned driver", driverName || "N/A"],
            ["Location", data.location?.name || "N/A"],
            ["Vendor", data.vendor?.company_name || "N/A"],
          ]}
        />

        <DocSection title="Charged to">
          <DocFields rows={[["FCO number", data.fco?.name || "N/A"]]} columns={1} />
        </DocSection>

        <DocSection title="Fuel consumption details">
          <table className={docTable}>
            <tbody>
              <tr><th className={`${docTh} w-[40%]`}>Fuel coupon</th><td className={docTd}>{data.fuel_coupon}</td></tr>
              <tr><th className={docTh}>Odometer reading (km)</th><td className={docTdRight}>{docNumber(data.odometer || 0)}</td></tr>
              <tr><th className={docTh}>Distance covered (km)</th><td className={docTdRight}>{docNumber(data.distance_covered || 0)}</td></tr>
              <tr><th className={docTh}>Quantity (litres)</th><td className={docTdRight}>{docNumber(data.quantity || 0)}</td></tr>
              <tr><th className={docTh}>Price per litre (NGN)</th><td className={docTdRight}>{docMoney(data.price_per_litre)}</td></tr>
              <tr className="font-bold"><th className={docTh}>Total amount (NGN)</th><td className={docTdRight}>{docMoney(data.amount)}</td></tr>
            </tbody>
          </table>
        </DocSection>

        <SignatureBlock
          columns={3}
          title="Approvals"
          signatories={[
            { label: "Requested by", name: driverName || "Driver/Staff", position: "Driver/Requesting Staff", date: data.date },
            { label: "Verified by", name: "Fleet Supervisor", position: "Fleet Management Unit", date: data.updated_datetime },
            { label: "Approved by", name: data.status === "APPROVED" ? "Fleet Manager" : "Pending Approval", position: "Fleet Management Unit", date: data.approved_datetime, done: data.status === "APPROVED" },
          ]}
        />

        <DocumentFooter note="Tel: +234-09-4615555 / +234-09-461500 | Fax: +234-09-4615511 | Email: info@ahnigeria.org.ng. Computer-generated document." />
      </DocumentPage>

      {/* Action Tabs Section (Hidden in PDF) */}
      <div className="action-buttons hide-in-pdf">
        <Tabs defaultValue={isVehicleView ? "history" : "details"} className="w-full hide-in-pdf">
          <TabsList>
            <TabsTrigger value="details">Details</TabsTrigger>
            <TabsTrigger value="history">Vehicle History</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Vehicle Information */}
              <Card>
                <CardHeader>
                  <CardTitle>Vehicle Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Asset</Label>
                    <p className="mt-1 text-sm font-semibold">{data.asset?.name || "N/A"}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Asset Category</Label>
                    <p className="mt-1 text-sm">{data.asset?.category?.name || "N/A"}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Assigned Driver</Label>
                    <p className="mt-1 text-sm">
                      {data.assigned_driver ?
                        (typeof data.assigned_driver === 'string' ?
                          data.assigned_driver :
                          data.assigned_driver?.full_name ||
                          `${data.assigned_driver?.first_name || ''} ${data.assigned_driver?.last_name || ''}`.trim()
                        ) || "N/A" :
                        "N/A"
                      }
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Odometer Reading</Label>
                    <p className="mt-1 text-sm">{data.odometer ? data.odometer.toLocaleString() : 0} km</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Distance Covered</Label>
                    <p className="mt-1 text-sm">{data.distance_covered ? data.distance_covered.toLocaleString() : 0} km</p>
                  </div>
                </CardContent>
              </Card>

              {/* Fuel Details */}
              <Card>
                <CardHeader>
                  <CardTitle>Fuel Details</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Date</Label>
                    <p className="mt-1 text-sm">
                      {format(new Date(data.date), "dd MMM yyyy")}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Fuel Coupon</Label>
                    <p className="mt-1 text-sm font-semibold">{data.fuel_coupon}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Quantity</Label>
                    <p className="mt-1 text-sm">{data.quantity ? data.quantity.toLocaleString() : 0} L</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Price per Litre</Label>
                    <p className="mt-1 text-sm">₦{data.price_per_litre ? parseFloat(data.price_per_litre).toLocaleString() : '0'}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Total Amount</Label>
                    <p className="mt-1 text-lg font-bold text-green-600">
                      ₦{data.amount ? parseFloat(data.amount).toLocaleString() : '0'}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Location & Vendor */}
              <Card>
                <CardHeader>
                  <CardTitle>Location & Vendor</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Location</Label>
                    <p className="mt-1 text-sm">{data.location?.name || "N/A"}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Vendor</Label>
                    <p className="mt-1 text-sm">{data.vendor?.company_name || "N/A"}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">FCO Number</Label>
                    <p className="mt-1 text-sm">{data.fco?.name || "N/A"}</p>
                  </div>
                </CardContent>
              </Card>

              {/* Timestamps & Approval Info */}
              <Card>
                <CardHeader>
                  <CardTitle>Record Information</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Created Date</Label>
                    <p className="mt-1 text-sm">
                      {format(new Date(data.created_datetime), "dd MMM yyyy, hh:mm a")}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Last Updated</Label>
                    <p className="mt-1 text-sm">
                      {format(new Date(data.updated_datetime), "dd MMM yyyy, hh:mm a")}
                    </p>
                  </div>
                  {data.approved_datetime && (
                    <div>
                      <Label className="text-sm font-medium text-gray-500">Approved Date</Label>
                      <p className="mt-1 text-sm text-green-600">
                        {format(new Date(data.approved_datetime), "dd MMM yyyy, hh:mm a")}
                      </p>
                    </div>
                  )}
                  {data.rejected_datetime && (
                    <div>
                      <Label className="text-sm font-medium text-gray-500">Rejected Date</Label>
                      <p className="mt-1 text-sm text-red-600">
                        {format(new Date(data.rejected_datetime), "dd MMM yyyy, hh:mm a")}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <VehicleFuelHistory
              vehicleId={data.asset?.id || ""}
              vehicleName={data.asset?.name}
              showTitle={false}
            />
          </TabsContent>
        </Tabs>
      </div>

      {/* Dialogs (Hidden in PDF) */}
      <div className="action-buttons hide-in-pdf">
        {/* Approval Dialog */}
        <Dialog open={approvalDialog} onOpenChange={setApprovalDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Approve Fuel Consumption</DialogTitle>
              <DialogDescription>
                Are you sure you want to approve this fuel consumption record?
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="approval-comments">Comments (Optional)</Label>
                <Textarea
                  id="approval-comments"
                  placeholder="Add any comments..."
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setApprovalDialog(false);
                  setComments("");
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={handleApprove}
                disabled={isApproving}
              >
                {isApproving ? "Approving..." : "Approve"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Rejection Dialog */}
        <Dialog open={rejectionDialog} onOpenChange={setRejectionDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Fuel Consumption</DialogTitle>
              <DialogDescription>
                Are you sure you want to reject this fuel consumption record?
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="rejection-comments">Comments (Optional)</Label>
                <Textarea
                  id="rejection-comments"
                  placeholder="Add rejection reason..."
                  value={comments}
                  onChange={(e) => setComments(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setRejectionDialog(false);
                  setComments("");
                }}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleReject}
                disabled={isRejecting}
              >
                {isRejecting ? "Rejecting..." : "Reject"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Print Styles for Professional PDF Output */}
      <style jsx global>{`
        @media print {
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          @page {
            size: A4;
            margin: 0.5cm;
          }
        }
      `}</style>
    </div>
  );
}