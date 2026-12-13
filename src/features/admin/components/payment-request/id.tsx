"use client";

import BackNavigation from "@/components/BackNavigation";
import { Tabs, TabsList, TabsContent, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  useGetSinglePaymentRequestQuery,
  useReviewPaymentRequest,
  useAuthorizePaymentRequest,
  useApprovePaymentRequest,
  useRejectPaymentRequest,
} from "@/features/admin/controllers/paymentRequestController";
import { LoadingSpinner } from "@/components/Loading";
import DocumentCard from "@/features/projects/components/projects/create/DocumentCard";
import { useState } from "react";
import { toast } from "sonner";
import { FormProvider, useForm } from "react-hook-form";
import FormTextArea from "@/components/FormTextArea";
import FormButton from "@/components/FormButton";
import {
  CalendarIcon,
  UserIcon,
  CreditCardIcon,
  FileTextIcon,
  CheckCircleIcon,
  XCircleIcon,
  ClockIcon,
  BanknoteIcon,
  BuildingIcon,
  MailIcon,
  PhoneIcon,
  MapPinIcon,
  FileDownIcon
} from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";
import { usePermissions } from "@/hooks/usePermissions";
import AssignApproversCard from "./AssignApproversCard";
import { PaymentRequestDocumentsCard } from "./SupportingDocuments";
import DocumentClass from "@/features/finance/components/classes/DocumentClass";
import { useGetUserProfile } from "@/features/auth/controllers/userController";

export default function PaymentRequestDetails() {
  const { id } = useParams() as { id: string };
  const { canManageApprovals } = usePermissions();

  console.log('PAYMENT REQUEST PERMISSIONS:', {
    canManageApprovals,
    paymentRequestId: id,
    context: 'payment_request_detail'
  });

  const [pageNumber] = useState<number>(1);

  function onDocumentLoadSuccess(): void {
    // Document loaded successfully
  }

  const { data, isLoading } = useGetSinglePaymentRequestQuery(id || "", !!id);

  // Approval hooks
  const { reviewPaymentRequest, isLoading: isReviewing } =
    useReviewPaymentRequest(id);
  const { authorizePaymentRequest, isLoading: isAuthorizing } =
    useAuthorizePaymentRequest(id);
  const { approvePaymentRequest, isLoading: isApproving } =
    useApprovePaymentRequest(id);
  const { rejectPaymentRequest, isLoading: isRejecting } =
    useRejectPaymentRequest(id);

  const form = useForm();

  // Portal requests (consultants / ad hoc staff): the requester's supervisor reviews and, while
  // reviewing, chooses the authorizer and approver. Steps without a person are "open".
  const { data: meRes } = useGetUserProfile();
  const meId = (meRes as any)?.data?.id;
  const approvalsList: any[] = (data?.data as any)?.approvals ?? [];
  const openLevels: string[] = ["REVIEW", "AUTHORIZE", "APPROVE"].filter(
    (lvl) => !approvalsList.some((a) => a.approval_level === lvl && (a.user?.id || a.user))
  );
  const needsApprovers = data?.data?.status === "PENDING" && openLevels.length > 0;
  const isReviewer = approvalsList.some(
    (a) => a.approval_level === "REVIEW" && (a.user?.id ?? a.user) === meId
  );
  // the requester names the approvers too (requests raised from a certificate, repair or invoice arrive with none)
  const isRequester = !!meId && [(data?.data as any)?.requested_by?.id ?? (data?.data as any)?.requested_by,
    (data?.data as any)?.created_by?.id ?? (data?.data as any)?.created_by].map(String).includes(String(meId));
  const canAssign = canManageApprovals || isReviewer || isRequester;
  // a step chosen but not yet signed can be changed (e.g. the approver named cannot approve the amount)
  const unsignedLevels: string[] = ["REVIEW", "AUTHORIZE", "APPROVE"].filter((lvl) =>
    approvalsList.some((a) => a.approval_level === lvl && (a.user?.id || a.user) && !String(a.comments || "").trim()));
  const canChange = canAssign && !openLevels.length && unsignedLevels.length > 0 &&
    ["PENDING", "REVIEWED", "AUTHORIZED"].includes(String(data?.data?.status || ""));
  const [changing, setChanging] = useState(false);
  // Only the person assigned to the step the request is at may act on it (the server refuses anyone
  // else); the panel used to show the next step to the reviewer and to approval managers.
  const stepLevel: Record<string, string> = { PENDING: "REVIEW", REVIEWED: "AUTHORIZE", AUTHORIZED: "APPROVE" };
  const isMyTurn = approvalsList.some(
    (a) => a.approval_level === stepLevel[String(data?.data?.status || "")] && (a.user?.id ?? a.user) === meId
  );

  // Check if payment request is in final state
  const isInFinalState = () => {
    if (!data?.data) return false;
    const status = data.data.status;
    return status === "APPROVED" || status === "REJECTED";
  };

  // Get status badge color
  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { color: string; icon: any }> = {
      PENDING: { color: "bg-yellow-100 text-yellow-800 border-yellow-200", icon: ClockIcon },
      REVIEWED: { color: "bg-blue-100 text-blue-800 border-blue-200", icon: CheckCircleIcon },
      AUTHORIZED: { color: "bg-purple-100 text-purple-800 border-purple-200", icon: CheckCircleIcon },
      APPROVED: { color: "bg-green-100 text-green-800 border-green-200", icon: CheckCircleIcon },
      REJECTED: { color: "bg-red-100 text-red-800 border-red-200", icon: XCircleIcon },
    };

    const config = statusConfig[status] || { color: "bg-gray-100 text-gray-800 border-gray-200", icon: ClockIcon };
    const Icon = config.icon;

    return (
      <Badge variant="outline" className={cn("font-medium", config.color)}>
        <Icon className="w-3 h-3 mr-1" />
        {status}
      </Badge>
    );
  };

  // Determine what action button to show based on current status
  const getApprovalAction = () => {
    if (!data?.data) return null;

    const status = data.data.status;
    switch (status) {
      case "PENDING":
        return {
          action: "review",
          label: "Review",
          handler: reviewPaymentRequest,
          loading: isReviewing,
        };
      case "REVIEWED":
        return {
          action: "authorize",
          label: "Authorize",
          handler: authorizePaymentRequest,
          loading: isAuthorizing,
        };
      case "AUTHORIZED":
        return {
          action: "approve",
          label: "Approve",
          handler: approvePaymentRequest,
          loading: isApproving,
        };
      default:
        return null;
    }
  };

  const handleApproval = async (formData: any) => {
    const approvalAction = getApprovalAction();
    if (!approvalAction || !formData.comment) {
      toast.error("Please enter a comment");
      return;
    }

    try {
      await approvalAction.handler(formData.comment);
      form.reset({
        comment: "",
      });
    } catch (error: any) {
      toast.error(error.message || "Something went wrong");
    }
  };

  const handleRejection = async (formData: any) => {
    if (!formData.comment) {
      toast.error("Please enter a comment");
      return;
    }

    try {
      await rejectPaymentRequest(formData.comment);
      form.reset({
        comment: "",
      });
    } catch (error: any) {
      toast.error(error.message || "Something went wrong");
    }
  };

  // Format currency
  const formatCurrency = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return new Intl.NumberFormat('en-NG', {
      style: 'currency',
      currency: 'NGN',
    }).format(num);
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue='details'>
        <TabsList>
          <BackNavigation />
          <TabsTrigger value='details'>Details</TabsTrigger>
          <TabsTrigger value='uploads'>Supporting documents</TabsTrigger>
        </TabsList>

        <TabsContent value='details' className="space-y-6">
          {isLoading ? (
            <Card>
              <CardContent className="py-20">
                <LoadingSpinner />
              </CardContent>
            </Card>
          ) : (
            data && (
              <>
                {/* Header Card with Summary */}
                <Card className="border-l-4 border-l-blue-500">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center gap-3">
                          <h1 className="text-2xl font-bold text-gray-900">
                            Payment Request
                          </h1>
                          {getStatusBadge(data.data.status)}
                        </div>
                        <p className="text-sm text-gray-600">
                          Request ID: <span className="font-mono font-medium">{data.data.id}</span>
                        </p>
                      </div>
                      <div className="text-right space-y-3">
                        <div>
                          <p className="text-3xl font-bold text-gray-900">
                            {formatCurrency(data.data.total_amount)}
                          </p>
                          <p className="text-sm text-gray-600 mt-1">Total Amount</p>
                        </div>
                        {/* AHNi Payment Request Form with its supporting documents (any stage but rejected; the form shows the status) */}
                        {String(data.data.status) !== "REJECTED" && (
                          <Link href={`/dashboard/admin/payment-request/${id}/form`}>
                            <Button className="w-full">
                              <FileDownIcon className="w-4 h-4 mr-2" />
                              Payment request form & documents
                            </Button>
                          </Link>
                        )}
                      </div>
                    </div>
                  </CardHeader>
                  <Separator />
                  <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-blue-100 rounded-lg">
                          <CalendarIcon className="w-5 h-5 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Payment Date</p>
                          <p className="font-medium text-gray-900">
                            {format(new Date(data.data.payment_date), "dd MMM yyyy")}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-purple-100 rounded-lg">
                          <FileTextIcon className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Payment Type</p>
                          <p className="font-medium text-gray-900">
                            {data.data.payment_type_display}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-green-100 rounded-lg">
                          <UserIcon className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Requested By</p>
                          <p className="font-medium text-gray-900">
                            {typeof data.data.requested_by === "string"
                              ? data.data.requested_by || "Not recorded"
                              : (data.data.requested_by as any)?.full_name || "Not recorded"}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-start gap-3">
                        <div className="p-2 bg-orange-100 rounded-lg">
                          <CreditCardIcon className="w-5 h-5 text-orange-600" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-600">Payment Items</p>
                          <p className="font-medium text-gray-900">
                            {data.data.payment_items_count} {data.data.is_bulk_payment ? "(Bulk)" : "Item(s)"}
                          </p>
                        </div>
                      </div>
                    </div>

                    {data.data.payment_type === "PURCHASE_ORDER" && data.data.purchase_order && (
                      <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                        <p className="text-sm font-medium text-gray-700 mb-1">Purchase Order</p>
                        <p className="text-lg font-semibold text-gray-900">
                          {typeof data.data.purchase_order === "string" ? data.data.purchase_order : (data.data.purchase_order as any)?.purchase_order_number || (data.data as any)?.purchase_order_details?.purchase_order_number}
                        </p>
                      </div>
                    )}

                    <div className="mt-6 rounded-lg border border-gray-200 bg-gray-50 p-3">
                      <DocumentClass document="payment_request" id={data.data.id} projectId={(data.data as any).project}
                                     label={(data.data as any).charge_class_label} classId={(data.data as any).charge_class} />
                    </div>

                    {/* what it is charged to (asked on the form; it was never shown) */}
                    {((data.data as any).project_name || (data.data as any).fco_code || (data.data as any).budget_line_name) && (
                      <p className="mt-3 text-sm text-gray-700">
                        <span className="font-medium">Charged to: </span>
                        {[(data.data as any).project_name, (data.data as any).fco_code, (data.data as any).budget_line_name].filter(Boolean).join(" · ")}
                      </p>
                    )}

                    {data.data.payment_reason && (
                      <div className="mt-6">
                        <p className="text-sm font-medium text-gray-700 mb-2">Payment Reason</p>
                        <p className="text-gray-900 bg-gray-50 p-4 rounded-lg border border-gray-200">
                          {data.data.payment_reason}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                {/* Payment Items Section */}
                <Card>
                  <CardHeader>
                    <h3 className="text-xl font-semibold text-gray-900">
                      Payment Items Details
                    </h3>
                  </CardHeader>
                  <Separator />
                  <CardContent className="pt-6 space-y-6">
                    {data.data.payment_items?.map((item: any, index: number) => (
                      <Card key={item.id} className="border-l-4 border-l-gray-300">
                        <CardHeader className="bg-gray-50">
                          <div className="flex items-center justify-between">
                            <h4 className="font-semibold text-gray-900">
                              Payment Item {index + 1}
                            </h4>
                            <Badge variant="outline" className="bg-white">
                              {formatCurrency(item.amount_in_figures)}
                            </Badge>
                          </div>
                        </CardHeader>
                        <CardContent className="pt-6">
                          {/* Recipient Info */}
                          <div className="mb-6">
                            <h5 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">
                              Recipient Information
                            </h5>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="flex items-start gap-3">
                                <UserIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                                <div>
                                  <p className="text-xs text-gray-600">Payment To</p>
                                  <p className="font-medium text-gray-900">{item.payment_to}</p>
                                </div>
                              </div>
                              {item.email && (
                                <div className="flex items-start gap-3">
                                  <MailIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                                  <div>
                                    <p className="text-xs text-gray-600">Email</p>
                                    <p className="font-medium text-gray-900">{item.email}</p>
                                  </div>
                                </div>
                              )}
                              {item.phone_number && (
                                <div className="flex items-start gap-3">
                                  <PhoneIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                                  <div>
                                    <p className="text-xs text-gray-600">Phone</p>
                                    <p className="font-medium text-gray-900">{item.phone_number}</p>
                                  </div>
                                </div>
                              )}
                              {item.address && (
                                <div className="flex items-start gap-3">
                                  <MapPinIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                                  <div>
                                    <p className="text-xs text-gray-600">Address</p>
                                    <p className="font-medium text-gray-900">{item.address}</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Banking Info */}
                          <div className="mb-6">
                            <h5 className="text-sm font-semibold text-gray-700 mb-3 uppercase tracking-wide">
                              Banking Information
                            </h5>
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div className="flex items-start gap-3">
                                <BuildingIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                                <div>
                                  <p className="text-xs text-gray-600">Bank Name</p>
                                  <p className="font-medium text-gray-900">{item.bank_name}</p>
                                </div>
                              </div>
                              <div className="flex items-start gap-3">
                                <CreditCardIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                                <div>
                                  <p className="text-xs text-gray-600">Account Number</p>
                                  <p className="font-medium text-gray-900 font-mono">{item.account_number}</p>
                                </div>
                              </div>
                              {item.tax_identification_number && (
                                <div className="flex items-start gap-3">
                                  <FileTextIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                                  <div>
                                    <p className="text-xs text-gray-600">Tax ID</p>
                                    <p className="font-medium text-gray-900">{item.tax_identification_number}</p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Amount Info */}
                          <div className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                            <div className="flex items-start gap-3 mb-3">
                              <BanknoteIcon className="w-5 h-5 text-gray-400 mt-0.5" />
                              <div className="flex-1">
                                <p className="text-xs text-gray-600">Amount in Figures</p>
                                <p className="text-xl font-bold text-gray-900">
                                  {formatCurrency(item.amount_in_figures)}
                                </p>
                              </div>
                            </div>
                            {Number((item as any).gross_amount || 0) > 0 && Number((item as any).deduction_amount || 0) > 0 && (
                              <dl className="mb-3 grid gap-1 border-t border-gray-200 pt-3 text-sm sm:max-w-md">
                                {[
                                  ["Gross amount", (item as any).gross_amount, false],
                                  ["Less: WHT", (item as any).wht_deduction, true],
                                  ["Less: Stamp duty", (item as any).stamp_duty, true],
                                  ["Less: Pension", (item as any).pension_deduction, true],
                                  ["Less: NHIS", (item as any).nhis_deduction, true],
                                  ["Less: Loan repayment", (item as any).loan_deduction, true],
                                  ["Less: Other deductions", (item as any).other_deductions, true],
                                ]
                                  .filter(([, v, isLess]) => !isLess || Number(v || 0) > 0)
                                  .map(([label, v]) => (
                                    <div key={label as string} className="flex justify-between gap-4">
                                      <dt className="text-gray-600">{label as string}</dt>
                                      <dd className="tabular-nums text-gray-900">{formatCurrency(v as string)}</dd>
                                    </div>
                                  ))}
                                <div className="flex justify-between gap-4 border-t border-gray-200 pt-1 font-semibold">
                                  <dt>Net amount payable</dt>
                                  <dd className="tabular-nums">{formatCurrency(item.amount_in_figures)}</dd>
                                </div>
                              </dl>
                            )}
                            <div className="pt-3 border-t border-gray-200">
                              <p className="text-xs text-gray-600 mb-1">Amount in Words</p>
                              <p className="font-medium text-gray-900 italic">{item.amount_in_words}</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </CardContent>
                </Card>

                {/* User-friendly status message for regular users */}
                {!canManageApprovals && (
                  <Card className="border-l-4 border-l-blue-500">
                    <CardContent className="pt-6">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-100 rounded-full">
                          <CheckCircleIcon className="w-6 h-6 text-blue-600" />
                        </div>
                        <div>
                          <p className="text-blue-700 font-medium">
                            Payment Request Status: <strong>{data.data.status}</strong>
                          </p>
                          <p className="text-blue-600 text-sm mt-1">
                            {(() => {
                              const st = String(data.data.status || "").toUpperCase();
                              // the rejecting step's comment is the most recently updated one
                              const latest = [...((data.data as any).approvals || [])].filter((a: any) => a?.comments)
                                .sort((a: any, b: any) => String(b.updated_datetime).localeCompare(String(a.updated_datetime)))[0];
                              if (st === "REJECTED") return `Not approved.${latest ? " Reason: " + latest.comments : ""}`;
                              if (st === "APPROVED") return "Approved. Finance will pay it.";
                              if (st === "PAID") return "Paid.";
                              return "Waiting for approval. You will be notified at each step.";
                            })()}
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {/* Approval History - Only visible to users with approval management permissions */}
                {(canManageApprovals || isReviewer) && data.data.approvals?.length > 0 && (
                  <Card>
                    <CardHeader>
                      <h3 className="text-xl font-semibold text-gray-900">
                        Approval History
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        Track the approval workflow for this payment request
                      </p>
                    </CardHeader>
                    <Separator />
                    <CardContent className="pt-6 space-y-4">
                      {(() => {
                        // A step is ticked only once it has happened (the history ticked every step,
                        // even on a brand-new request). Workflow order; the API lists them reversed.
                        const ORDER = ["REVIEW", "AUTHORIZE", "APPROVE"];
                        const DONE_AT: Record<string, string[]> = {
                          REVIEW: ["REVIEWED", "AUTHORIZED", "APPROVED"],
                          AUTHORIZE: ["AUTHORIZED", "APPROVED"],
                          APPROVE: ["APPROVED"],
                        };
                        const LABEL: Record<string, string> = { REVIEW: "Review", AUTHORIZE: "Authorize", APPROVE: "Approve" };
                        const status = data.data.status;
                        const steps = [...data.data.approvals].sort(
                          (x: any, y: any) => ORDER.indexOf(x.approval_level) - ORDER.indexOf(y.approval_level)
                        );
                        const firstOpen = steps.find((st: any) => !(DONE_AT[st.approval_level] || []).includes(status));
                        return steps.map((approval: any, index: number) => {
                          const done = (DONE_AT[approval.approval_level] || []).includes(status);
                          const rejectedHere = status === "REJECTED" && firstOpen?.id === approval.id;
                          const current = !done && !rejectedHere && status !== "REJECTED" && firstOpen?.id === approval.id;
                          return (
                            <div key={approval.id} className="flex gap-4">
                              <div className="flex flex-col items-center">
                                <div
                                  className={cn(
                                    "w-10 h-10 rounded-full flex items-center justify-center",
                                    done ? "bg-green-100" : rejectedHere ? "bg-red-100" : current ? "bg-amber-100" : "bg-gray-100"
                                  )}
                                >
                                  {done ? (
                                    <CheckCircleIcon className="w-5 h-5 text-green-600" />
                                  ) : rejectedHere ? (
                                    <XCircleIcon className="w-5 h-5 text-red-600" />
                                  ) : (
                                    <ClockIcon className={cn("w-5 h-5", current ? "text-amber-600" : "text-gray-400")} />
                                  )}
                                </div>
                                {index < steps.length - 1 && <div className="w-0.5 h-full bg-gray-200 my-2" />}
                              </div>
                              <Card
                                className={cn(
                                  "flex-1 border-l-4",
                                  done ? "border-l-green-500" : rejectedHere ? "border-l-red-500" : current ? "border-l-amber-500" : "border-l-gray-200"
                                )}
                              >
                                <CardContent className="pt-4">
                                  <div className="flex items-start justify-between mb-3">
                                    <div>
                                      <Badge variant="outline" className="mb-2">
                                        {LABEL[approval.approval_level] ?? approval.approval_level}
                                      </Badge>
                                      <p className="font-semibold text-gray-900">
                                        {approval.user?.full_name || "Not assigned yet"}
                                      </p>
                                      <p className="text-sm text-gray-600">{approval.user?.email || ""}</p>
                                    </div>
                                    <div className="text-right">
                                      <p className={cn("text-sm font-medium", done ? "text-green-700" : rejectedHere ? "text-red-700" : current ? "text-amber-700" : "text-gray-500")}>
                                        {done ? "Done" : rejectedHere ? "Rejected" : current ? "Waiting" : "Not started"}
                                      </p>
                                      {(done || rejectedHere) && approval.updated_datetime && (
                                        <p className="text-xs text-gray-500">
                                          {format(new Date(approval.updated_datetime), "dd MMM yyyy, HH:mm")}
                                        </p>
                                      )}
                                    </div>
                                  </div>
                                  {approval.comments && (
                                    <div className="mt-3 p-3 bg-gray-50 rounded-lg border border-gray-200">
                                      <p className="text-sm text-gray-700 italic">&quot;{approval.comments}&quot;</p>
                                    </div>
                                  )}
                                </CardContent>
                              </Card>
                            </div>
                          );
                        });
                      })()}
                    </CardContent>
                  </Card>
                )}

                {/* Portal requests arrive without approvers: assign them first */}
                {canAssign && needsApprovers && (
                  <AssignApproversCard paymentRequestId={id} openLevels={openLevels} asReviewer={isReviewer} />
                )}
                {canChange && !changing && (
                  <Button variant="outline" onClick={() => setChanging(true)}>Change approvers (steps not yet signed)</Button>
                )}
                {canChange && changing && (
                  <AssignApproversCard paymentRequestId={id} openLevels={unsignedLevels} asReviewer={false} />
                )}

                {/* Approval Action Section - Only visible to users with approval management permissions */}
                {isMyTurn && !needsApprovers && getApprovalAction() && (
                  <Card className="border-l-4 border-l-amber-500">
                    <CardHeader className="bg-amber-50">
                      <h3 className="text-xl font-semibold text-gray-900">
                        Approval Action Required
                      </h3>
                      <p className="text-sm text-gray-600 mt-1">
                        This payment request requires your {getApprovalAction()?.label.toLowerCase()}
                      </p>
                    </CardHeader>
                    <Separator />
                    <CardContent className="pt-6">
                      <FormProvider {...form}>
                        <div className='space-y-4'>
                          <FormTextArea
                            label='Comment'
                            name='comment'
                            placeholder={`Enter your comment for ${getApprovalAction()?.label.toLowerCase()}`}
                            required
                            disabled={isInFinalState()}
                            rows={4}
                          />

                          <div className='flex gap-3'>
                            <FormButton
                              size='lg'
                              className={
                                isInFinalState()
                                  ? 'bg-gray-400 hover:bg-gray-400 cursor-not-allowed'
                                  : 'bg-green-600 hover:bg-green-700'
                              }
                              loading={getApprovalAction()?.loading || false}
                              type='button'
                              disabled={isInFinalState()}
                              onClick={form.handleSubmit(handleApproval)}
                            >
                              <CheckCircleIcon className="w-4 h-4 mr-2" />
                              {getApprovalAction()?.label}
                            </FormButton>

                            <FormButton
                              size='lg'
                              className={
                                isInFinalState()
                                  ? 'bg-gray-400 hover:bg-gray-400 cursor-not-allowed'
                                  : 'bg-red-600 hover:bg-red-700'
                              }
                              loading={isRejecting}
                              type='button'
                              disabled={isInFinalState()}
                              onClick={form.handleSubmit(handleRejection)}
                            >
                              <XCircleIcon className="w-4 h-4 mr-2" />
                              Reject
                            </FormButton>
                          </div>

                          {isInFinalState() && (
                            <div className="p-4 bg-gray-100 rounded-lg">
                              <p className='text-sm text-gray-700'>
                                This payment request has been <span className="font-semibold">{data?.data.status?.toLowerCase()}</span>. No further actions are allowed.
                              </p>
                            </div>
                          )}
                        </div>
                      </FormProvider>
                    </CardContent>
                  </Card>
                )}
              </>
            )
          )}
        </TabsContent>

        <TabsContent value='uploads'>
          {/* invoice, delivery notes / GRNs and completion certificates from the system, plus uploads */}
          <PaymentRequestDocumentsCard
            requestId={id}
            canAdd={!["PAID", "REJECTED"].includes(String(data?.data?.status || ""))}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
