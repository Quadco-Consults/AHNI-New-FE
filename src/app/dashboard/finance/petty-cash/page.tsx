"use client";

import { AmountInWords, DocFields, DocSection, DocumentFooter, DocumentHeader, DocumentPage, SignatureBlock, docMoney } from "@/components/documents/DocumentShell";

import { FieldLabel } from "@/components/ui/info-tip";
import { financeFormHelp } from "@/content/fieldHelp/finance";
import { useState, useEffect } from "react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import PettyCashFloatCard from "@/features/finance/components/petty-cash/PettyCashFloatCard";
import PettyCashPaymentSteps from "@/features/finance/components/petty-cash/PettyCashPaymentSteps";
import PettyCashCounts from "@/features/finance/components/petty-cash/PettyCashCounts";
import { isFinanceUser } from "@/features/finance/components/classes/classApi";
import { getMe, sameId } from "@/features/finance/utils/financeApi";

/** Only the requester edits or submits their own draft certificate (others saw these buttons on it). */
const isOwnDraft = (request: any): boolean => {
  const me = getMe();
  const owner = request?.requested_by?.id ?? request?.requestedBy?.id ?? request?.created_by?.id ?? request?.created_by;
  return me.isAdmin || !owner || sameId(owner, me.id);
};
import DocumentClass from "@/features/finance/components/classes/DocumentClass";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  FileText,
  Download,
  Calendar,
  Plus,
  Edit2,
  Eye,
  CheckCircle,
  Clock,
  AlertCircle,
  DollarSign,
  FileSpreadsheet,
  Printer,
  Receipt,
  Users,
  Calculator,
  Send,
  ThumbsUp,
  ThumbsDown,
  FileCheck
} from "lucide-react";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  useGetPettyCashRequests,
  useCreatePettyCashRequest,
  useGetPettyCashAuthorizers,
  useDownloadCertificate,
  useExportPettyCash,
  useGetMyPendingApprovals,
} from "@/features/finance/controllers/pettyCashController";
import { CreatePettyCashRequest, AHNI_PROJECTS, AHNI_DEPARTMENTS, AHNI_LOCATIONS } from "@/features/finance/types/petty-cash.types";

// Form validation schema
const PettyCashFormSchema = z.object({
  payeeName: z.string().min(1, "Payee name is required"),
  purpose: z.string().min(10, "Purpose must be at least 10 characters"),
  // Manual md 575, 607: petty cash pays at most N10,000 at a time, and a payment can't be split
  amountFigures: z.number().min(1, "Amount must be greater than 0")
    .max(10000, "Petty cash pays at most ₦10,000 at a time. Raise a payment request for a larger amount."),
  currency: z.enum(["NGN", "USD"]).default("NGN"),
  project: z.string().min(1, "Project is required"),
  department: z.string().min(1, "Department is required"),
  location: z.string().min(1, "Location is required"),
  authorizerId: z.string().min(1, "Authorizer is required"),
  // what it is for (fuel, stationery ...): Finance maps each cost type to the project's class
  costInput: z.string().optional(),
  accountCode: z.string().optional(),
  accountDescription: z.string().optional(),
  notes: z.string().optional(),
});

type PettyCashFormData = z.infer<typeof PettyCashFormSchema>;

// AHNi Petty Cash (Honour Certificate) Data Structure - Legacy interface for demo data
interface LegacyPettyCashRequest {
  id: string;
  certificateNumber: string;
  date: string;
  payeeName: string;
  purpose: string;
  amountWords: string;
  amountFigures: number;
  currency: "NGN" | "USD";
  status: "draft" | "pending_approval" | "approved" | "paid" | "cancelled" | "rejected";
  authorizedBy?: {
    name: string;
    signature: string;
    date: string;
  };
  payeeSignature?: {
    name: string;
    signature: string;
    date: string;
  };
  project: string;
  department: string;
  location: string;
  requestedBy: {
    name: string;
    designation: string;
    date: string;
  };
  accountingEntry?: {
    accountCode: string;
    description: string;
    debit: number;
    credit: number;
  };
  attachments: string[];
  notes?: string;
}

// Common petty cash purposes
const commonPurposes = [
  "Local transport",
  "Office supplies",
  "Fuel for generator",
  "Refreshments for meeting",
  "Courier services",
  "Telephone recharge",
  "Emergency repairs",
  "Cleaning supplies",
  "Stationery purchase",
  "Taxi fare"
];

// AHNi Projects and Departments
const ahniProjects = ["GF-NAHI", "ACEBAY", "PLANE", "SIDHAS", "SHARP+", "UNHCR", "UNFPA", "EPiC"];
const ahniDepartments = ["Finance", "Admin", "HR", "Programs", "Procurement", "Facilities", "IT"];
const ahniLocations = ["Abuja", "Lagos", "Kano", "Gombe", "Nasarawa", "Kaduna"];

export default function PettyCashPage() {
  const [selectedProject, setSelectedProject] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [selectedPeriod, setSelectedPeriod] = useState("all");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<LegacyPettyCashRequest | null>(null);
  const [showCertificateView, setShowCertificateView] = useState(false);
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [currentTab, setCurrentTab] = useState("all");
  // real projects (the request's charge code); the list used to be hard-coded names the API rejected
  const [projects, setProjects] = useState<{ id: string; label: string }[]>([]);
  const [costInputs, setCostInputs] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    AxiosWithToken.get("projects/", { params: { page: 1, size: 500 } })
      .then((r: any) => {
        const rows = r?.data?.data?.results || r?.data?.results || r?.data?.data || [];
        setProjects((Array.isArray(rows) ? rows : []).map((p: any) => ({
          id: String(p.id), label: p.project_id ? `${p.project_id}: ${p.title}` : p.title,
        })));
      })
      .catch(() => setProjects([]));
    AxiosWithToken.get("finance/cost-inputs/", { params: { page: 1, size: 1000 } })
      .then((r: any) => {
        const rows = r?.data?.data?.results || r?.data?.results || r?.data?.data || [];
        setCostInputs((Array.isArray(rows) ? rows : []).map((c: any) => ({ id: String(c.id), name: c.name })));
      })
      .catch(() => setCostInputs([]));
  }, []);
  const apiError = (e: any, fallback: string) => {
    const d = e?.response?.data;
    const errs = d?.errors;
    if (errs && typeof errs === "object") {
      const first: any = Object.entries(errs)[0];
      if (first) return `${first[0]}: ${[].concat(first[1]).join(" ")}`;
    }
    return d?.message || d?.detail || e?.message || fallback;
  };

  // API hooks
  const { data: pettyCashData, isLoading: isLoadingRequests, isError: isRequestsError, refetch } = useGetPettyCashRequests({
    status: selectedStatus !== "all" ? selectedStatus : undefined,
    project: selectedProject !== "all" ? selectedProject : undefined,
  });

  const { data: authorizersData, isLoading: isLoadingAuthorizers } = useGetPettyCashAuthorizers();
  const { data: pendingApprovalsData, refetch: refetchPending } = useGetMyPendingApprovals();
  const { createRequest, isLoading: isCreating } = useCreatePettyCashRequest();
  const { downloadCertificate } = useDownloadCertificate();
  const { exportToExcel } = useExportPettyCash();

  // Form handling
  const form = useForm<PettyCashFormData>({
    resolver: zodResolver(PettyCashFormSchema),
    defaultValues: {
      currency: "NGN",
      amountFigures: 0,
    },
  });

  // Offices are the real AHNi locations (the staff directory's), starting with the requester's own:
  // a request filed under another office's name was hidden from the requester, since staff see their
  // own records only within their location.
  const [officeOptions, setOfficeOptions] = useState<string[]>([...AHNI_LOCATIONS]);
  useEffect(() => {
    let own = "";
    try {
      const u = JSON.parse(localStorage.getItem("user") || "{}");
      own = u?.location?.name || "";
      if (own && !form.getValues("location")) form.setValue("location", own);
    } catch {
      /* no stored user */
    }
    AxiosWithToken.get("users/directory/")
      .then((r: any) => {
        let d = r?.data;
        while (d && !Array.isArray(d?.locations) && d?.data) d = d.data;
        const names: string[] = (d?.locations || []).map((l: any) => l?.name).filter(Boolean);
        const all = Array.from(new Set([own, ...names].filter(Boolean)));
        if (all.length) setOfficeOptions(all);
      })
      .catch(() => {
        if (own) setOfficeOptions((prev) => Array.from(new Set([own, ...prev])));
      });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // the endpoint returns the authorizers as a plain list (data: [...]); reading data.results left the
  // dropdown empty, so no request could be created
  const authorizersRaw: any = authorizersData?.data;
  const authorizers: any[] = Array.isArray(authorizersRaw) ? authorizersRaw : authorizersRaw?.results || [];

  // Convert API PettyCashRequest (backend returns snake_case, see finance/serializers/petty_cash.py)
  // to the LegacyPettyCashRequest shape this page renders
  const convertToLegacy = (apiRequest: any): LegacyPettyCashRequest => ({
    ...apiRequest,
    certificateNumber: apiRequest.certificateNumber ?? apiRequest.certificate_number ?? "",
    date: apiRequest.date ?? "",
    payeeName: apiRequest.payeeName ?? apiRequest.payee_name ?? "",
    purpose: apiRequest.purpose ?? "",
    amountWords: apiRequest.amountWords ?? apiRequest.amount_words ?? "",
    amountFigures: Number(apiRequest.amountFigures ?? apiRequest.amount_figures ?? 0),
    currency: apiRequest.currency ?? "NGN",
    requestedBy: {
      name: apiRequest.requestedBy?.name ?? apiRequest.requested_by?.name ?? "",
      designation: apiRequest.requestedBy?.designation ?? apiRequest.requested_by?.designation ?? "",
      date: apiRequest.requestedBy?.date ?? apiRequest.requested_by?.date ?? "",
    },
    attachments: apiRequest.attachments?.map((att: any) => (typeof att === "string" ? att : att.filename || att.url || '')) || []
  });

  // Real API data only (no sample-data fallback)
  const rawRequests: any[] = (pettyCashData as any)?.data?.results ?? (pettyCashData as any)?.results ?? [];
  const requests: LegacyPettyCashRequest[] = rawRequests.map(convertToLegacy);

  const pendingApprovals = pendingApprovalsData?.data?.map(convertToLegacy) || [];

  // Filter requests
  const filteredRequests = requests.filter((req: any) => {
    if (selectedProject !== "all" && req.project !== selectedProject) return false;
    if (selectedStatus !== "all" && req.status !== selectedStatus) return false;
    if (selectedPeriod && selectedPeriod !== "all" && !req.date.includes(selectedPeriod.replace("-", "-"))) return false;
    return true;
  });

  const formatCurrency = (amount: number, currency: "NGN" | "USD" = "NGN") => {
    const symbol = currency === "NGN" ? "₦" : "$";
    return `${symbol}${Number(amount || 0).toLocaleString()}`;
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      draft: "outline",
      pending_approval: "secondary",
      approved: "default",
      paid: "default",
      cancelled: "destructive"
    };

    const colors: Record<string, string> = {
      draft: "text-gray-600",
      pending_approval: "text-yellow-600",
      approved: "text-green-600",
      paid: "text-blue-600",
      cancelled: "text-red-600"
    };

    return (
      <Badge variant={variants[status]} className={colors[status]}>
        {status.replace("_", " ").toUpperCase()}
      </Badge>
    );
  };

  const numberToWords = (amount: number): string => {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
    const teens = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    const thousands = ['', 'Thousand', 'Million', 'Billion'];

    if (amount === 0) return 'Zero Naira Only';

    function convertHundreds(num: number): string {
      let result = '';

      if (num > 99) {
        result += ones[Math.floor(num / 100)] + ' Hundred ';
        num %= 100;
      }

      if (num > 19) {
        result += tens[Math.floor(num / 10)] + ' ';
        num %= 10;
      } else if (num > 9) {
        result += teens[num - 10] + ' ';
        return result;
      }

      if (num > 0) {
        result += ones[num] + ' ';
      }

      return result;
    }

    let result = '';
    let thousandCounter = 0;

    while (amount > 0) {
      if (amount % 1000 !== 0) {
        result = convertHundreds(amount % 1000) + thousands[thousandCounter] + ' ' + result;
      }
      amount = Math.floor(amount / 1000);
      thousandCounter++;
    }

    return result.trim() + ' Naira Only';
  };

  // Form submission handler
  const onSubmitForm = async (data: PettyCashFormData) => {
    try {
      // the API reads snake_case; the camelCase form fields were never recognised, so every create failed
      await AxiosWithToken.post("finance/petty-cash/", {
        payee_name: data.payeeName,
        purpose: data.purpose,
        amount_figures: data.amountFigures,
        amount_words: numberToWords(data.amountFigures || 0),
        currency: data.currency,
        project: data.project,
        department: data.department,
        location: data.location,
        authorizer_id: data.authorizerId,
        account_code: data.accountCode || undefined,
        cost_input: data.costInput || undefined,
        notes: data.notes || undefined,
      });
      toast.success("Petty cash request created successfully!");
      setShowCreateDialog(false);
      form.reset();
      refetch(); // Refresh the data
    } catch (error: any) {
      toast.error(apiError(error, "Failed to create petty cash request"));
    }
  };

  // Submit for approval
  const handleSubmitForApproval = async (request: LegacyPettyCashRequest) => {
    try {
      await AxiosWithToken.post(`finance/petty-cash/${request.id}/submit/`);
      toast.success("Request submitted for approval");
      refetch();
    } catch (error: any) {
      toast.error(apiError(error, "Failed to submit for approval"));
    }
  };

  // Approve/Reject handler
  const handleApprovalAction = async (action: "approve" | "reject", comments?: string) => {
    if (!selectedRequest) return;

    try {
      await AxiosWithToken.post(`finance/petty-cash/${selectedRequest.id}/approve/`, { action, comments });
      toast.success(`Request ${action}d successfully`);
      setShowApprovalDialog(false);
      setSelectedRequest(null);
      refetch();
      refetchPending();
    } catch (error: any) {
      toast.error(apiError(error, `Failed to ${action} request`));
    }
  };

  // Download certificate
  const handleDownloadCertificate = async (request: LegacyPettyCashRequest) => {
    try {
      await downloadCertificate(request.id);
      toast.success("Certificate downloaded successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to download certificate");
    }
  };

  // Export to Excel
  const handleExportToExcel = async () => {
    try {
      await exportToExcel({
        format: "excel",
        includeAttachments: false,
        filters: {
          status: selectedStatus !== "all" ? selectedStatus : undefined,
          project: selectedProject !== "all" ? selectedProject : undefined,
        }
      });
      toast.success("Petty cash records exported successfully");
    } catch (error: any) {
      toast.error(error.message || "Failed to export records");
    }
  };

  const printCertificate = (request: LegacyPettyCashRequest) => {
    setSelectedRequest(request);
    setShowCertificateView(true);
  };

  const calculateTotalByStatus = (status: string) => {
    return requests
      .filter((req: any) => req.status === status)
      .reduce((total, req) => total + req.amountFigures, 0);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-3xl font-bold tracking-tight">Petty Cash Management</h1>
          </div>
          <p className="text-gray-600">
            ACHIEVING HEALTH NIGERIA INITIATIVE - Petty Cash Requests & Approvals
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button onClick={handleExportToExcel} variant="outline">
            <FileSpreadsheet size={16} className="mr-2" />
            Export Excel
          </Button>
          <Button onClick={() => setShowCreateDialog(true)}>
            <Plus size={16} className="mr-2" />
            New Certificate
          </Button>
        </div>
      </div>

      {/* The float (top-ups) and cash counts are Finance's; staff raising a certificate don't manage them */}
      {isFinanceUser() && <PettyCashFloatCard onChange={refetch} />}

      {isFinanceUser() && <PettyCashCounts />}

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{requests.length}</div>
            <p className="text-xs text-muted-foreground">All certificates</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Approval</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">
              {requests.filter((r: any) => r.status === "pending_approval").length}
            </div>
            <p className="text-xs text-muted-foreground">
              {formatCurrency(calculateTotalByStatus("pending_approval"))}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Approved</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {requests.filter((r: any) => r.status === "approved").length}
            </div>
            <p className="text-xs text-muted-foreground">
              {formatCurrency(calculateTotalByStatus("approved"))}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Paid Out</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {requests.filter((r: any) => r.status === "paid").length}
            </div>
            <p className="text-xs text-muted-foreground">
              {formatCurrency(calculateTotalByStatus("paid"))}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <Calculator className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">
              {formatCurrency(requests.reduce((total, req) => total + req.amountFigures, 0))}
            </div>
            <p className="text-xs text-muted-foreground">All certificates</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4 p-4 bg-white rounded-lg border">
        <div className="flex items-center space-x-2">
          <Calendar className="w-4 h-4 text-gray-400" />
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-32">
              <SelectValue placeholder="Period" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All periods</SelectItem>
              <SelectItem value="2024-10">Oct 2024</SelectItem>
              <SelectItem value="2024-09">Sep 2024</SelectItem>
              <SelectItem value="2024-08">Aug 2024</SelectItem>
              <SelectItem value="2024-07">Jul 2024</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <Select value={selectedProject} onValueChange={setSelectedProject}>
          <SelectTrigger className="w-32">
            <SelectValue placeholder="Project" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Projects</SelectItem>
            {projects.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={selectedStatus} onValueChange={setSelectedStatus}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="pending_approval">Pending Approval</SelectItem>
            <SelectItem value="approved">Approved</SelectItem>
            <SelectItem value="paid">Paid</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
          </SelectContent>
        </Select>

        <div className="ml-auto flex items-center space-x-2 text-sm text-gray-600">
          <Receipt className="w-4 h-4" />
          <span>
            {filteredRequests.length} certificate{filteredRequests.length !== 1 ? 's' : ''}
          </span>
        </div>
      </div>

      {/* Tabs for different views */}
      <Tabs value={currentTab} onValueChange={setCurrentTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="all">All Requests</TabsTrigger>
          <TabsTrigger value="pending-approval">
            Pending My Approval ({pendingApprovals.length})
          </TabsTrigger>
          <TabsTrigger value="my-requests">My Requests</TabsTrigger>
        </TabsList>

        <TabsContent value="all">
          <Card>
            <CardHeader>
              <CardTitle>All Honour Certificates (Petty Cash)</CardTitle>
            </CardHeader>
            <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Certificate #</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Payee</TableHead>
                <TableHead>Purpose</TableHead>
                <TableHead>Project</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(isLoadingRequests || isRequestsError || filteredRequests.length === 0) && (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-gray-500">
                    {isLoadingRequests
                      ? "Loading petty cash requests..."
                      : isRequestsError
                        ? "Failed to load petty cash requests."
                        : "No petty cash requests found."}
                  </TableCell>
                </TableRow>
              )}
              {filteredRequests.map((request) => (
                <TableRow key={request.id}>
                  <TableCell className="font-mono">{request.certificateNumber}</TableCell>
                  <TableCell>{request.date}</TableCell>
                  <TableCell>
                    <div>
                      <div className="font-medium">{request.payeeName}</div>
                      <div className="text-sm text-gray-500">{request.requestedBy.designation}</div>
                    </div>
                  </TableCell>
                  <TableCell className="max-w-xs">
                    <div className="truncate" title={request.purpose}>
                      {request.purpose}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{(request as any).project_name || request.project}</Badge>
                  </TableCell>
                  <TableCell className="font-mono">
                    {formatCurrency(request.amountFigures, request.currency)}
                  </TableCell>
                  <TableCell>{getStatusBadge(request.status)}</TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => printCertificate(request)}
                        title="View Certificate"
                      >
                        <Eye className="w-4 h-4" />
                      </Button>

                      {request.status === "draft" && isOwnDraft(request) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setSelectedRequest(request);
                            setShowCreateDialog(true);
                          }}
                          title="Edit Certificate"
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      )}

                      {request.status === "draft" && isOwnDraft(request) && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleSubmitForApproval(request)}
                          title="Submit for Approval"
                        >
                          <Send className="w-4 h-4" />
                        </Button>
                      )}

                      {request.status === "approved" && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDownloadCertificate(request)}
                          title="Download Certificate"
                        >
                          <Download className="w-4 h-4" />
                        </Button>
                      )}

                      {request.status === "approved" && (
                        <PettyCashPaymentSteps requestId={request.id} amount={request.amountFigures} onChange={refetch} />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="pending-approval">
          <Card>
            <CardHeader>
              <CardTitle>Pending My Approval ({pendingApprovals.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {pendingApprovals.length === 0 ? (
                <div className="text-center py-8">
                  <AlertCircle className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600">No requests pending your approval</p>
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Certificate #</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead>Payee</TableHead>
                      <TableHead>Purpose</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Requested By</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingApprovals.map((request) => (
                      <TableRow key={request.id}>
                        <TableCell className="font-mono">{request.certificateNumber}</TableCell>
                        <TableCell>{request.date}</TableCell>
                        <TableCell className="font-medium">{request.payeeName}</TableCell>
                        <TableCell className="max-w-xs">
                          <div className="truncate" title={request.purpose}>
                            {request.purpose}
                          </div>
                        </TableCell>
                        <TableCell className="font-mono">
                          {formatCurrency(request.amountFigures, request.currency)}
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">{request.requestedBy.name}</div>
                            <div className="text-sm text-gray-500">{request.requestedBy.designation}</div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center space-x-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => printCertificate(request)}
                              title="View Details"
                            >
                              <Eye className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedRequest(request);
                                setShowApprovalDialog(true);
                              }}
                              className="text-green-600 hover:text-green-700"
                              title="Approve"
                            >
                              <ThumbsUp className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedRequest(request);
                                setShowApprovalDialog(true);
                              }}
                              className="text-red-600 hover:text-red-700"
                              title="Reject"
                            >
                              <ThumbsDown className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="my-requests">
          <Card>
            <CardHeader>
              <CardTitle>My Requests</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Certificate #</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Purpose</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRequests
                    .filter((req: any) => req.requestedBy.name === "Current User") // This should be dynamic
                    .map((request) => (
                    <TableRow key={request.id}>
                      <TableCell className="font-mono">{request.certificateNumber}</TableCell>
                      <TableCell>{request.date}</TableCell>
                      <TableCell className="max-w-xs">
                        <div className="truncate" title={request.purpose}>
                          {request.purpose}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono">
                        {formatCurrency(request.amountFigures, request.currency)}
                      </TableCell>
                      <TableCell>{getStatusBadge(request.status)}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => printCertificate(request)}
                            title="View Certificate"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>

                          {request.status === "approved" && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDownloadCertificate(request)}
                              title="Download Certificate"
                            >
                              <Download className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Honour Certificate View Dialog */}
      {selectedRequest && showCertificateView && (
        <Dialog open={showCertificateView} onOpenChange={setShowCertificateView}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="sr-only">Honour Certificate</DialogTitle>
            </DialogHeader>

            <DocumentPage className="!px-6 !py-5">
              <DocumentHeader
                title="Honour Certificate"
                subtitle="Petty Cash"
                reference={selectedRequest.certificateNumber}
                referenceLabel="Certificate No"
                date={selectedRequest.date}
              />
              <DocFields
                columns={1}
                rows={[
                  ["Name of payee", selectedRequest.payeeName],
                  ["Purpose", selectedRequest.purpose],
                  ["Amount", docMoney(selectedRequest.amountFigures, selectedRequest.currency === "USD" ? "USD " : "NGN ")],
                ]}
              />
              <AmountInWords label="Amount in words">{selectedRequest.amountWords}</AmountInWords>
              <DocSection title="Charged to">
                <DocFields
                  rows={[
                    ["Project", (selectedRequest as any).project_name || selectedRequest.project],
                    ["FCO", (selectedRequest as any).fco_name || ""],
                    ["Department", selectedRequest.department],
                  ]}
                />
                <DocumentClass className="mt-2 print:hidden" document="petty_cash" id={selectedRequest.id}
                               projectId={(selectedRequest as any).project} label={(selectedRequest as any).charge_class_label}
                               classId={(selectedRequest as any).charge_class} onChanged={() => refetch()} />
              </DocSection>
              {(() => {
                const r: any = selectedRequest;
                const authorised = ["approved", "paid"].includes(String(r.status)) || !!r.approval_date;
                const signatories: any[] = [
                  {
                    label: "Requested by",
                    name: r.requestedBy?.name,
                    date: r.requestedBy?.date,
                    done: !!r.requestedBy?.name,
                    doneText: "Requested in AHNi ERP",
                  },
                  {
                    label: "Authorised by",
                    name: r.authorized_by_name || r.authorizer_details?.name,
                    position: r.authorizer_details?.designation || "",
                    date: authorised ? r.approval_date : null,
                    done: authorised,
                  },
                ];
                if (r.finance_approved_by_name || r.finance_approved_at) signatories.push({
                  label: "Director of Finance",
                  name: r.finance_approved_by_name,
                  date: r.finance_approved_at,
                  done: true,
                });
                signatories.push({
                  label: "Payee",
                  name: r.payeeName,
                  date: r.payee_signature_date,
                  done: !!r.payee_signature_date,
                  doneText: "Signed",
                });
                return <SignatureBlock signatories={signatories} />;
              })()}
              <DocumentFooter />
            </DocumentPage>

            <DialogFooter className="flex justify-between">
              <div className="flex space-x-2">
                <Button variant="outline" onClick={() => {
                  window.print();
                  toast.success("Certificate sent to printer");
                }}>
                  <Printer className="w-4 h-4 mr-2" />
                  Print
                </Button>
                <Button variant="outline" onClick={() => handleDownloadCertificate(selectedRequest)}
                        disabled={!["approved", "paid"].includes(String(selectedRequest.status))}
                        title={["approved", "paid"].includes(String(selectedRequest.status)) ? undefined : "Available once the request is approved"}>
                  <FileText className="w-4 h-4 mr-2" />
                  Export PDF
                </Button>
              </div>
              <Button onClick={() => setShowCertificateView(false)}>
                Close
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Create/Edit Certificate Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedRequest ? "Edit" : "Create New"} Honour Certificate
            </DialogTitle>
            <DialogDescription>
              Create a new petty cash honour certificate for AHNI. All requests require approval before payment.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={form.handleSubmit(onSubmitForm)} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="payeeName">Name of Payee *</Label>
                <Input
                  id="payeeName"
                  placeholder="Enter payee name"
                  {...form.register("payeeName")}
                />
                {form.formState.errors.payeeName && (
                  <p className="text-sm text-red-600">{form.formState.errors.payeeName.message}</p>
                )}
              </div>
              <div>
                <FieldLabel htmlFor="authorizerId" infoLabel="Authorizer" info={financeFormHelp.pettyCashAuthorizer}>Select Authorizer *</FieldLabel>
                <Select
                  value={form.watch("authorizerId")}
                  onValueChange={(value) => form.setValue("authorizerId", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Choose an authorizer" />
                  </SelectTrigger>
                  <SelectContent>
                    {authorizers.map((authorizer) => (
                      <SelectItem key={authorizer.id} value={authorizer.id}>
                        {authorizer.name} - {authorizer.designation}
                        <span className="text-sm text-gray-500 ml-2">
                          (Limit: {formatCurrency(Number(authorizer.approvalLimit ?? authorizer.approval_limit ?? 0))})
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.authorizerId && (
                  <p className="text-sm text-red-600">{form.formState.errors.authorizerId.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="amountFigures">Amount (₦, at most ₦10,000) *</Label>
                <Input
                  id="amountFigures"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  {...form.register("amountFigures", { valueAsNumber: true })}
                  onChange={(e) => {
                    const amount = parseFloat(e.target.value) || 0;
                    // validate as the amount is typed, so the N10,000 cap shows straight away
                    form.setValue("amountFigures", amount, { shouldValidate: true });
                    // Update amount in words display
                    const wordsElement = document.getElementById("amountWords");
                    if (wordsElement) {
                      wordsElement.textContent = numberToWords(amount);
                    }
                  }}
                />
                {form.formState.errors.amountFigures ? (
                  <p className="text-sm text-red-600">{form.formState.errors.amountFigures.message}</p>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    Petty cash pays up to ₦10,000 per payment. Don&apos;t split a larger payment into several requests
                    (your requests on the same day are added together); raise a payment request instead.
                  </p>
                )}
              </div>
              <div>
                <Label htmlFor="currency">Currency</Label>
                <Select
                  value={form.watch("currency")}
                  onValueChange={(value: "NGN" | "USD") => form.setValue("currency", value)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="NGN">Nigerian Naira (₦)</SelectItem>
                    <SelectItem value="USD">US Dollar ($)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="amountWords">Amount in Words</Label>
              <div
                id="amountWords"
                className="p-2 bg-gray-50 border rounded text-sm min-h-[40px] flex items-center"
              >
                {numberToWords(form.watch("amountFigures") || 0)}
              </div>
            </div>

            <div>
              <Label htmlFor="purpose">Purpose *</Label>
              <Textarea
                id="purpose"
                placeholder="Enter purpose of payment"
                rows={2}
                {...form.register("purpose")}
              />
              {form.formState.errors.purpose && (
                <p className="text-sm text-red-600">{form.formState.errors.purpose.message}</p>
              )}
            </div>

            <div>
              <Label htmlFor="costInput">What is it for</Label>
              <Select
                value={form.watch("costInput") || ""}
                onValueChange={(value) => form.setValue("costInput", value)}
                disabled={costInputs.length === 0}
              >
                <SelectTrigger id="costInput">
                  <SelectValue placeholder={costInputs.length ? "Choose the cost type (for example Fuel)" : "No cost types set up yet"} />
                </SelectTrigger>
                <SelectContent>
                  {costInputs.map((c) => (
                    <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="mt-1 text-xs text-gray-500">Finance charges it to the right budget line.</p>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label htmlFor="project">Project *</Label>
                <Select
                  value={form.watch("project")}
                  onValueChange={(value) => form.setValue("project", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((p) => (
                      <SelectItem key={p.id} value={p.id}>
                        {p.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.project && (
                  <p className="text-sm text-red-600">{form.formState.errors.project.message}</p>
                )}
              </div>
              <div>
                <Label htmlFor="department">Department *</Label>
                <Select
                  value={form.watch("department")}
                  onValueChange={(value) => form.setValue("department", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select department" />
                  </SelectTrigger>
                  <SelectContent>
                    {AHNI_DEPARTMENTS.map((dept) => (
                      <SelectItem key={dept} value={dept}>
                        {dept}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.department && (
                  <p className="text-sm text-red-600">{form.formState.errors.department.message}</p>
                )}
              </div>
              <div>
                <Label htmlFor="location">Location *</Label>
                <Select
                  value={form.watch("location")}
                  onValueChange={(value) => form.setValue("location", value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select location" />
                  </SelectTrigger>
                  <SelectContent>
                    {officeOptions.map((location) => (
                      <SelectItem key={location} value={location}>
                        {location}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {form.formState.errors.location && (
                  <p className="text-sm text-red-600">{form.formState.errors.location.message}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <FieldLabel htmlFor="accountCode" info={financeFormHelp.pettyCashAccountCode}>Account Code</FieldLabel>
                <Input
                  id="accountCode"
                  placeholder="e.g., 5100-001"
                  {...form.register("accountCode")}
                />
              </div>
              <div>
                <Label htmlFor="accountDescription">Account Description</Label>
                <Input
                  id="accountDescription"
                  placeholder="e.g., Travel & Transport"
                  {...form.register("accountDescription")}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="notes">Additional Notes</Label>
              <Textarea
                id="notes"
                placeholder="Any additional notes or comments"
                rows={2}
                {...form.register("notes")}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowCreateDialog(false);
                  setSelectedRequest(null);
                  form.reset();
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isCreating}>
                {isCreating ? "Creating..." : selectedRequest ? "Update" : "Create"} Certificate
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Approval Dialog */}
      <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Review Petty Cash Request</DialogTitle>
            <DialogDescription>
              Review the request details and approve or reject
            </DialogDescription>
          </DialogHeader>

          {selectedRequest && (
            <div className="space-y-4">
              {/* Request Summary */}
              <div className="bg-gray-50 p-4 rounded-lg space-y-2">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="font-medium">Certificate #:</span>
                    <span className="ml-2">{selectedRequest.certificateNumber}</span>
                  </div>
                  <div>
                    <span className="font-medium">Amount:</span>
                    <span className="ml-2 font-mono">
                      {formatCurrency(selectedRequest.amountFigures, selectedRequest.currency)}
                    </span>
                  </div>
                </div>
                <div>
                  <span className="font-medium">Payee:</span>
                  <span className="ml-2">{selectedRequest.payeeName}</span>
                </div>
                <div>
                  <span className="font-medium">Purpose:</span>
                  <span className="ml-2">{selectedRequest.purpose}</span>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="font-medium">Project:</span>
                    <span className="ml-2">{(selectedRequest as any).project_name || selectedRequest.project}</span>
                  </div>
                  <div>
                    <span className="font-medium">Department:</span>
                    <span className="ml-2">{selectedRequest.department}</span>
                  </div>
                </div>
                <DocumentClass document="petty_cash" id={selectedRequest.id} projectId={(selectedRequest as any).project}
                               label={(selectedRequest as any).charge_class_label} classId={(selectedRequest as any).charge_class}
                               onChanged={() => refetch()} />
              </div>

              {/* Approval Actions */}
              <div className="space-y-4">
                <div>
                  <Label htmlFor="approvalComments">Comments (Optional)</Label>
                  <Textarea
                    id="approvalComments"
                    placeholder="Add any comments about your decision..."
                    rows={3}
                  />
                </div>

                <div className="flex justify-end space-x-2">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setShowApprovalDialog(false);
                      setSelectedRequest(null);
                    }}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      const comments = (document.getElementById("approvalComments") as HTMLTextAreaElement)?.value;
                      handleApprovalAction("reject", comments);
                    }}
                  >
                    <ThumbsDown className="w-4 h-4 mr-2" />
                    Reject
                  </Button>
                  <Button
                    onClick={() => {
                      const comments = (document.getElementById("approvalComments") as HTMLTextAreaElement)?.value;
                      handleApprovalAction("approve", comments);
                    }}
                  >
                    <ThumbsUp className="w-4 h-4 mr-2" />
                    Approve
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}