"use client";

import BackNavigation from "@/components/BackNavigation";
import { Card } from "@/components/ui/card";
import { useParams } from "next/navigation";
import DescriptionCard from "@/components/DescriptionCard";
import {
  useGetSingleFacilityMaintenanceQuery,
  useReviewFacilityMaintenance,
  useAuthorizeFacilityMaintenance,
  useApproveFacilityMaintenance,
} from "@/features/admin/controllers/facilityMaintenanceController";
import { LoadingSpinner } from "@/components/Loading";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import FormButton from "@/components/FormButton";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { format } from "date-fns";
import { formatNumberCurrency } from "@/utils/utls";
import { Download, FileText } from "lucide-react";
import { usePermissions } from "@/hooks/usePermissions";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

export default function ViewFacilityMaintenance() {
  const { id } = useParams();
  const { canManageApprovals } = usePermissions();

  const [comments, setComments] = useState("");
  const [showApprovalForm, setShowApprovalForm] = useState(false);
  const [approvalAction, setApprovalAction] = useState<
    "review" | "authorize" | "approve" | null
  >(null);

  console.log('FACILITY MAINTENANCE PERMISSIONS:', {
    canManageApprovals,
    userId: id,
    context: 'facility_maintenance_detail'
  });

  const {
    data: facilityMaintenance,
    isLoading,
    refetch,
  } = useGetSingleFacilityMaintenanceQuery(id as string, !!id);

  const {
    reviewFacilityMaintenance,
    isLoading: isReviewing,
    isSuccess: reviewSuccess,
  } = useReviewFacilityMaintenance(id as string);

  const {
    authorizeFacilityMaintenance,
    isLoading: isAuthorizing,
    isSuccess: authorizeSuccess,
  } = useAuthorizeFacilityMaintenance(id as string);

  const {
    approveFacilityMaintenance,
    isLoading: isApproving,
    isSuccess: approveSuccess,
  } = useApproveFacilityMaintenance(id as string);

  const currentStatus = facilityMaintenance?.data?.status;

  // decline at the current step (reviewer, then authorizer, then approver); the comment is the reason
  const [isRejecting, setIsRejecting] = useState(false);
  const handleReject = async () => {
    if (!comments.trim()) {
      toast.error("Give the reason for rejecting in the comments");
      return;
    }
    setIsRejecting(true);
    try {
      await AxiosWithToken.post(`/admins/facilities/maintenance/tickets/${id}/reject/`, { comments: comments.trim() });
      toast.success("Ticket rejected");
      setComments("");
      closeApprovalForm();
      refetch();
    } catch (error: any) {
      const d = error?.response?.data;
      toast.error(d?.message || d?.errors?.[0]?.detail || d?.detail || "Failed to reject the ticket");
    } finally {
      setIsRejecting(false);
    }
  };

  const handleApproval = async () => {
    if (!comments.trim()) {
      toast.error("Please enter approval comments");
      return;
    }

    try {
      const payload = { comments: comments.trim() };

      switch (approvalAction) {
        case "review":
          await reviewFacilityMaintenance(payload);
          break;
        case "authorize":
          await authorizeFacilityMaintenance(payload);
          break;
        case "approve":
          await approveFacilityMaintenance(payload);
          break;
      }
    } catch (error) {
      console.error("Approval failed:", error);
      toast.error("Failed to process approval. Please try again.");
    }
  };

  const openApprovalForm = (action: "review" | "authorize" | "approve") => {
    setApprovalAction(action);
    setShowApprovalForm(true);
    setComments("");
  };

  const closeApprovalForm = () => {
    setShowApprovalForm(false);
    setApprovalAction(null);
    setComments("");
  };

  // Handle success for all approval actions
  useEffect(() => {
    if (reviewSuccess || authorizeSuccess || approveSuccess) {
      closeApprovalForm();
      refetch(); // Refresh data to show updated status
    }
  }, [reviewSuccess, authorizeSuccess, approveSuccess, refetch]);

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Pending":
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
      case "Reviewed":
        return "bg-blue-100 text-blue-800 border-blue-200";
      case "Authorized":
        return "bg-purple-100 text-purple-800 border-purple-200";
      case "Approved":
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const getNextAction = () => {
    switch (currentStatus) {
      case "Pending":
        return {
          action: "review",
          label: "Review",
          color: "bg-blue-500 hover:bg-blue-600",
        };
      case "Reviewed":
        return {
          action: "authorize",
          label: "Authorize",
          color: "bg-purple-500 hover:bg-purple-600",
        };
      case "Authorized":
        return {
          action: "approve",
          label: "Approve",
          color: "bg-green-500 hover:bg-green-600",
        };
      default:
        return null;
    }
  };

  const nextAction = getNextAction();

  console.log({ facilityMaintenance, currentStatus });

  const generatePDF = () => {
    if (!facilityMaintenance?.data) return;

    const data = facilityMaintenance.data;
    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      toast.error("Please allow popups to generate PDF");
      return;
    }

    const esc = (v: unknown) =>
      String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const longDate = (v?: string | null) => (v ? format(new Date(v), "d MMMM yyyy") : "N/A");
    const row = (k1: string, v1: unknown, k2?: string, v2?: unknown) =>
      `<tr><th>${k1}</th><td${k2 ? "" : ' colspan="3"'}>${esc(v1) || "N/A"}</td>${k2 ? `<th>${k2}</th><td>${esc(v2) || "N/A"}</td>` : ""}</tr>`;
    const levelLabel: Record<string, string> = { REVIEW: "Reviewed by", AUTHORIZE: "Authorised by", APPROVE: "Approved by" };
    const approvals = [...(data.approvals || [])].sort(
      (a, b) => new Date(a.created_datetime).getTime() - new Date(b.created_datetime).getTime()
    );

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Facility Maintenance Request - ${esc(data.facility?.name || "N/A")}</title>
          <style>
            @page { size: A4; margin: 14mm 12mm 16mm; @bottom-right { content: "Page " counter(page) " of " counter(pages); font-size: 9pt; } }
            * { box-sizing: border-box; }
            body { font-family: "Times New Roman", Times, serif; font-size: 14px; color: #000; background: #fff; margin: 0 auto; max-width: 190mm; }
            .top { display: flex; justify-content: space-between; align-items: flex-start; }
            .org { font-weight: bold; font-size: 13px; margin: 6px 0 0; }
            .addr { font-size: 12px; margin: 0; }
            .meta { font-size: 13px; border-collapse: collapse; }
            .meta th { text-align: left; padding: 0 6px 0 0; }
            h1 { text-align: center; font-size: 17px; text-transform: uppercase; letter-spacing: 0.5px; margin: 18px 0 0; padding-bottom: 6px; border-bottom: 1px solid #000; }
            h2 { font-size: 14px; text-transform: uppercase; margin: 18px 0 6px; }
            table.f { width: 100%; border-collapse: collapse; font-size: 13px; }
            table.f th, table.f td { border: 1px solid #000; padding: 4px 8px; text-align: left; vertical-align: top; }
            table.f th { width: 22%; }
            .num { text-align: right !important; }
            .signs { display: grid; grid-template-columns: 1fr 1fr; border-left: 1px solid #000; border-top: 1px solid #000; margin-top: 6px; }
            .sign { border-right: 1px solid #000; border-bottom: 1px solid #000; padding: 6px 8px; font-size: 13px; break-inside: avoid; }
            .sign p { margin: 2px 0; }
            footer { margin-top: 28px; border-top: 1px solid #000; padding-top: 4px; font-size: 11px; }
            footer p { margin: 0; }
          </style>
        </head>
        <body>
          <div class="top">
            <div>
              <img src="/imgs/logo.png" alt="AHNi" width="130" />
              <p class="org">Achieving Health Nigeria Initiative (AHNi)</p>
              <p class="addr">No. 30 Anthony Enahoro Street, Utako District, Abuja, Nigeria</p>
            </div>
            <table class="meta">
              <tr><th>Request ID:</th><td>${esc(data.id?.substring(0, 8) || "N/A")}</td></tr>
              <tr><th>Date:</th><td>${longDate(data.created_datetime)}</td></tr>
              <tr><th>Status:</th><td>${esc(data.status || "Pending")}</td></tr>
            </table>
          </div>

          <h1>Facility Maintenance Request Form</h1>

          <h2>Request information</h2>
          <table class="f">
            ${row("Requested by", data.created_by?.full_name, "Department", data.department?.name)}
            ${row("Date created", data.created_datetime ? format(new Date(data.created_datetime), "d MMMM yyyy, HH:mm") : "N/A")}
          </table>

          <h2>Facility details</h2>
          <table class="f">
            ${row("Facility name", data.facility?.name, "Location", data.location?.name)}
            ${row("Maintenance type", data.maintenance_type, "Maintenance date", data.maintenance_datetime ? longDate(data.maintenance_datetime) : "N/A")}
          </table>

          <h2>Cost information</h2>
          <table class="f">
            <tr><th style="width:40%">Rate</th><td class="num">${esc(formatNumberCurrency(data.rate, "NGN"))}</td></tr>
            <tr><th>Cost estimate</th><td class="num">${esc(formatNumberCurrency(data.cost_estimate, "NGN"))}</td></tr>
            <tr><th>Total cost estimate</th><td class="num"><b>${esc(formatNumberCurrency(data.total_cost_estimate, "NGN"))}</b></td></tr>
          </table>

          <h2>Problem description</h2>
          <table class="f">
            ${row("Type", data.description)}
            ${row("Details", data.problem_description)}
          </table>

          ${approvals.length > 0 ? `
            <h2>Approvals</h2>
            <div class="signs">
              ${approvals.map((approval, i) => `
                <div class="sign">
                  <p><b>${String.fromCharCode(65 + i)}. ${esc(levelLabel[approval.approval_level] || approval.approval_level)}</b></p>
                  <p>Name: <b>${esc(approval.user?.full_name || "N/A")}</b></p>
                  ${approval.user?.email ? `<p>Email: ${esc(approval.user.email)}</p>` : ""}
                  ${approval.user?.employee_id ? `<p>Staff ID: ${esc(approval.user.employee_id)}</p>` : ""}
                  <p>Signed: <i>Recorded in AHNi ERP</i></p>
                  <p>Date: ${format(new Date(approval.created_datetime), "d MMMM yyyy, HH:mm")}</p>
                  ${approval.comments ? `<p><i>Comments: ${esc(approval.comments)}</i></p>` : ""}
                </div>
              `).join("")}
            </div>
          ` : ""}

          <footer>
            <p>Facility Management - Maintenance Request Form. This is a computer-generated document and does not require a signature.</p>
            <p>Generated from AHNi ERP on ${format(new Date(), "d MMMM yyyy, HH:mm")}.</p>
          </footer>

          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 100);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div className='space-y-4'>
      <BackNavigation extraText='View Facility Maintenance Ticket' />
      <Card className='p-6 mx-auto space-y-5'>
        {isLoading ? (
          <LoadingSpinner />
        ) : (
          facilityMaintenance && (
            <>
              {/* Status Badge */}
              <div className='flex justify-between items-center'>
                <div
                  className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(
                    currentStatus || ""
                  )}`}
                >
                  Status: {currentStatus}
                </div>
                <div className='text-sm text-gray-500'>
                  Created:{" "}
                  {format(
                    new Date(facilityMaintenance.data.created_datetime),
                    "dd-MMM-yyyy HH:mm"
                  )}
                </div>
              </div>

              {/* Main Details */}
              <div className='grid grid-cols-3 gap-5 mb-6'>
                <DescriptionCard
                  label='Name of Staff'
                  description={`${facilityMaintenance?.data?.created_by?.full_name}`}
                />

                <DescriptionCard
                  label='Department'
                  description={
                    facilityMaintenance?.data.department?.name || "N/A"
                  }
                />

                <DescriptionCard
                  label='Location'
                  description={facilityMaintenance?.data.location?.name}
                />

                <DescriptionCard
                  label='Facility'
                  description={facilityMaintenance?.data.facility.name}
                />

                <DescriptionCard
                  label='Maintenance Type'
                  description={facilityMaintenance?.data.maintenance_type}
                />

                <DescriptionCard
                  label='Rate'
                  description={formatNumberCurrency(
                    facilityMaintenance?.data.rate,
                    "NGN"
                  )}
                />

                <DescriptionCard
                  label='Cost Estimate'
                  description={formatNumberCurrency(
                    facilityMaintenance?.data.cost_estimate,
                    "NGN"
                  )}
                />

                <DescriptionCard
                  label='Total Cost Estimate'
                  description={formatNumberCurrency(
                    facilityMaintenance?.data.total_cost_estimate,
                    "NGN"
                  )}
                />

                <DescriptionCard
                  label='Updated'
                  description={
                    facilityMaintenance?.data.updated_datetime
                      ? format(
                          new Date(facilityMaintenance.data.updated_datetime),
                          "dd-MMM-yyyy"
                        )
                      : "N/A"
                  }
                />
              </div>

              <DescriptionCard
                label='Description'
                description={facilityMaintenance?.data.description}
              />

              <DescriptionCard
                label='Description of Problem'
                description={facilityMaintenance?.data.problem_description}
              />

              {/* User-friendly message for regular users */}
              {!canManageApprovals && (
                <div className='mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg'>
                  <h3 className='text-lg font-semibold mb-2 text-blue-800'>
                    Ticket Status
                  </h3>
                  <p className='text-blue-700'>
                    Your facility maintenance request has been submitted successfully.
                    The current status is <strong>{currentStatus}</strong>.
                  </p>
                  <p className='text-blue-600 text-sm mt-2'>
                    You will be notified when there are updates to your request.
                  </p>
                </div>
              )}

              {/* Approvals History - Only visible to users with approval management permissions */}
              {canManageApprovals &&
                facilityMaintenance?.data.approvals &&
                facilityMaintenance.data.approvals.length > 0 && (
                  <div className='mt-6'>
                    <h3 className='text-lg font-semibold mb-3'>
                      Approval History
                    </h3>
                    <div className='space-y-3'>
                      {facilityMaintenance.data.approvals
                        .sort(
                          (a, b) =>
                            new Date(a.created_datetime).getTime() -
                            new Date(b.created_datetime).getTime()
                        )
                        .map((approval) => (
                          <div
                            key={approval.id}
                            className='bg-gray-50 p-4 rounded-lg border-l-4 border-l-blue-400'
                          >
                            <div className='flex justify-between items-start'>
                              <div className='flex-1'>
                                <div className='flex items-center gap-2 mb-2'>
                                  <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                      approval.approval_level === "REVIEW"
                                        ? "bg-blue-100 text-blue-800"
                                        : approval.approval_level ===
                                          "AUTHORIZE"
                                        ? "bg-purple-100 text-purple-800"
                                        : "bg-green-100 text-green-800"
                                    }`}
                                  >
                                    {approval.approval_level}
                                  </span>
                                </div>

                                {approval.user && (
                                  <div className='text-sm text-gray-700 mb-1'>
                                    <span className='font-medium'>
                                      {approval.approval_level === "REVIEW"
                                        ? "Reviewed by:"
                                        : approval.approval_level ===
                                          "AUTHORIZE"
                                        ? "Authorized by:"
                                        : "Approved by:"}
                                    </span>{" "}
                                    {approval.user.full_name}
                                    {approval.user.email && (
                                      <span className='text-gray-500 ml-2'>
                                        ({approval.user.email})
                                      </span>
                                    )}
                                    {approval.user.employee_id && (
                                      <span className='text-gray-500 ml-1'>
                                        - ID: {approval.user.employee_id}
                                      </span>
                                    )}
                                  </div>
                                )}

                                {approval.comments ? (
                                  <div className='mt-2'>
                                    <span className='text-sm font-medium text-gray-700'>
                                      Comments:
                                    </span>
                                    <p className='text-sm text-gray-600 mt-1 bg-white p-2 rounded border'>
                                      {approval.comments}
                                    </p>
                                  </div>
                                ) : (
                                  <p className='text-sm text-gray-500 italic'>
                                    No comments provided
                                  </p>
                                )}
                              </div>

                              <div className='text-right ml-4'>
                                <span className='text-xs text-gray-500'>
                                  {format(
                                    new Date(approval.created_datetime),
                                    "dd-MMM-yyyy"
                                  )}
                                </span>
                                <br />
                                <span className='text-xs text-gray-400'>
                                  {format(
                                    new Date(approval.created_datetime),
                                    "HH:mm"
                                  )}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                    </div>
                  </div>
                )}

              {/* Approval Actions - Only visible to users with approval management permissions */}
              {canManageApprovals && nextAction && (
                <div className='mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg'>
                  <p className='text-sm text-blue-700 mb-3'>
                    This ticket is ready for {nextAction.label.toLowerCase()}.
                  </p>
                  <Button
                    onClick={() => openApprovalForm(nextAction.action as any)}
                    className={`${nextAction.color} text-white`}
                  >
                    {nextAction.label} Ticket
                  </Button>
                </div>
              )}

              {/* Approval Form Modal - Only accessible to users with approval management permissions */}
              {canManageApprovals && showApprovalForm && (
                <div className='fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50'>
                  <Card className='p-6 w-96 max-w-md'>
                    <h3 className='text-lg font-semibold mb-4'>
                      {approvalAction === "review" && "Review Ticket"}
                      {approvalAction === "authorize" && "Authorize Ticket"}
                      {approvalAction === "approve" && "Approve Ticket"}
                    </h3>

                    <div className='space-y-4'>
                      <div>
                        <label className='block text-sm font-medium text-gray-700 mb-2'>
                          Comments *
                        </label>
                        <Textarea
                          value={comments}
                          onChange={(e) => setComments(e.target.value)}
                          placeholder='Enter your approval comments...'
                          rows={4}
                          className='w-full'
                        />
                      </div>

                      <div className='flex gap-3 justify-end'>
                        <Button
                          variant='outline'
                          onClick={closeApprovalForm}
                          disabled={isReviewing || isAuthorizing || isApproving}
                        >
                          Cancel
                        </Button>
                        <Button
                          variant='outline'
                          className='border-red-500 text-red-600'
                          onClick={handleReject}
                          disabled={!comments.trim() || isRejecting || isReviewing || isAuthorizing || isApproving}
                        >
                          {isRejecting ? "Rejecting…" : "Reject"}
                        </Button>
                        <FormButton
                          onClick={handleApproval}
                          loading={isReviewing || isAuthorizing || isApproving}
                          disabled={!comments.trim()}
                          className={nextAction?.color}
                        >
                          Confirm {nextAction?.label}
                        </FormButton>
                      </div>
                    </div>
                  </Card>
                </div>
              )}

              {currentStatus === "Approved" && (
                <div className='mt-6 space-y-4'>
                  <div className='p-4 bg-green-50 border border-green-200 rounded-lg'>
                    <p className='text-green-700 font-medium'>
                      This maintenance ticket has been fully approved and can
                      proceed to execution.
                    </p>
                  </div>

                  {/* PDF Generation Buttons */}
                  <div className='flex gap-3'>
                    <Button
                      onClick={generatePDF}
                      className='bg-red-600 hover:bg-red-700 text-white flex items-center gap-2'
                    >
                      <FileText size={18} />
                      Generate PDF Form
                    </Button>
                    <Button
                      onClick={generatePDF}
                      variant='outline'
                      className='border-red-600 text-red-600 hover:bg-red-50 flex items-center gap-2'
                    >
                      <Download size={18} />
                      Download & Print
                    </Button>
                  </div>
                </div>
              )}
            </>
          )
        )}
      </Card>
    </div>
  );
}
