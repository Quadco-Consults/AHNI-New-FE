"use client";

import { useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { format } from "date-fns";
import { toast } from "sonner";
import { Download } from "lucide-react";
import { downloadDocumentPdf } from "@/components/documents/downloadDocumentPdf";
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
import Link from "next/link";
import { useGetSingleFuelConsumption } from "@/features/admin/controllers/fuelConsumptionController";
import { AdminRoutes } from "@/constants/RouterConstants";
import { problemsOf, useMe } from "@/lib/apiResource";
import { ReasonButton, ServerProblems } from "@/components/workflow/RecordUi";
import { fillUps } from "@/features/admin/controllers/fuelControlController";
import VehicleFuelHistory from "./_components/VehicleFuelHistory";
import { FlagList } from "./control/FuelRequestDetail";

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

  const me = useMe();
  const act = fillUps.useAction();
  const [problems, setProblems] = useState<string[]>([]);
  const isApproving = act.isPending;
  const isRejecting = act.isPending;

  const decide = async (action: "approve" | "reject") => {
    setProblems([]);
    try {
      const res = await act.mutateAsync({ id: id as string, action, payload: { comments } });
      toast.success(res.message || (action === "approve" ? "Fill-up approved." : "Fill-up rejected."));
      await refetch();
    } catch (error) {
      setProblems(problemsOf(error));
    } finally {
      setApprovalDialog(false);
      setRejectionDialog(false);
      setComments("");
    }
  };
  const handleApprove = () => decide("approve");
  const handleReject = () => decide("reject");

  // PDF Download function
  const handleDownloadPDF = async () => {
    try {
      await downloadDocumentPdf(document.getElementById('fuel-consumption-pdf-document'), `Fuel-Request-${(id as string).slice(0, 8)}-${format(new Date(), 'yyyy-MM-dd')}.pdf`);
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Could not open the document for saving. Please try again.');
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
        <p className="text-gray-500">This fill-up could not be found.</p>
      </div>
    );
  }

  const data = fuelConsumption.data;
  const isPending = data.status === "PENDING";
  // nobody approves a fill-up they recorded or drove
  const recordedBy = data.created_by;
  const driverId = (data.assigned_driver as { id?: string } | null)?.id;
  const decideReason = !isPending
    ? `Only a pending fill-up is approved or rejected (this one is ${String(data.status).toLowerCase()}).`
    : me.id && recordedBy === me.id
    ? "You recorded this fill-up, so someone else must approve it."
    : me.id && driverId === me.id
    ? "You are the driver on this fill-up, so someone else must approve it."
    : act.isPending
    ? "Working..."
    : null;
  const flags: string[] = Array.isArray(data.flags) ? data.flags : [];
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
          <BackNavigation extraText="Fill-up" />

          {/* PDF Download Button */}
          <Button
            onClick={handleDownloadPDF}
            variant="outline"
            className="flex items-center gap-2"
          >
            <Download size={16} />
            Save as PDF
          </Button>
        </div>

        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Fill-up details</h1>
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
              <div className="flex items-start gap-2">
                <ReasonButton variant="outline" disabledReason={decideReason} onClick={() => setRejectionDialog(true)}>
                  Reject
                </ReasonButton>
                <ReasonButton disabledReason={decideReason} onClick={() => setApprovalDialog(true)}>
                  Approve
                </ReasonButton>
              </div>
            )}
          </div>
        </div>
        <ServerProblems problems={problems} onDismiss={() => setProblems([])} />
        <div className="mt-3 space-y-2">
          {data.fuel_request && (
            <p className="text-sm text-gray-700">
              Recorded against{" "}
              <Link className="text-blue-700 hover:underline" href={AdminRoutes.FUEL_REQUEST_DETAIL.replace(":id", String(data.fuel_request))}>
                the fuel request
              </Link>
              {data.fuel_coupon ? `, coupon ${data.fuel_coupon}` : ""}.
            </p>
          )}
          <FlagList flags={flags} empty="No flags on this fill-up." />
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
          <DocFields
            rows={[
              ["Project", (data as any).project_name || "N/A"],
              ["Class", (data as any).charge_class_label || "N/A"],
              ["FCO number", data.fco?.name || "N/A"],
            ]}
            columns={1}
          />
        </DocSection>

        <DocSection title="Fuel consumption details">
          <table className={docTable}>
            <tbody>
              <tr><th className={`${docTh} w-[40%]`}>Fuel coupon</th><td className={docTd}>{data.fuel_coupon}</td></tr>
              <tr><th className={docTh}>Odometer reading (km)</th><td className={docTdRight}>{docNumber(data.odometer || 0)}</td></tr>
              <tr><th className={docTh}>Distance since last fill-up (km)</th><td className={docTdRight}>{(data as any).distance_covered === null || (data as any).distance_covered === undefined ? "First fill-up recorded" : `${docNumber((data as any).distance_covered)}${(data as any).previous_odometer != null ? ` (from ${docNumber((data as any).previous_odometer)})` : ""}`}</td></tr>
              <tr><th className={docTh}>Quantity (litres)</th><td className={docTdRight}>{docNumber(data.quantity || 0)}</td></tr>
              <tr><th className={docTh}>Price per litre (NGN)</th><td className={docTdRight}>{docMoney(data.price_per_litre)}</td></tr>
              <tr className="font-bold"><th className={docTh}>Total amount (NGN)</th><td className={docTdRight}>{docMoney(data.amount)}</td></tr>
            </tbody>
          </table>
        </DocSection>

        <SignatureBlock
          title="Approvals"
          signatories={[
            { label: "Recorded by", name: (data as any).created_by_name || "", date: data.date, done: !!(data as any).created_by_name, doneText: "Recorded in AHNi ERP" },
            { label: "Driver", name: driverName || "", date: data.date, done: false },
            {
              label: "Approved by",
              name: data.status === "APPROVED" ? (data as any).approved_by?.full_name || "" : "",
              date: data.approved_datetime,
              done: data.status === "APPROVED" && !!data.approved_by,
            },
          ]}
        />

        <DocumentFooter note="Computer-generated document." />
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
                    <p className="mt-1 text-sm">{data.quantity ? Number(data.quantity).toLocaleString("en-NG", { maximumFractionDigits: 2 }) : 0} L</p>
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
              <DialogTitle>Approve the fill-up</DialogTitle>
              <DialogDescription>
                Are you sure you want to approve this fill-up?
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
              <DialogTitle>Reject the fill-up</DialogTitle>
              <DialogDescription>
                Are you sure you want to reject this fill-up?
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