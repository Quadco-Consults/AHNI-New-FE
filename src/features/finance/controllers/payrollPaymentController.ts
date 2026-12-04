/**
 * Payroll Payment Controller
 *
 * React Query hooks for Finance to process HR-approved payrolls.
 */

import useApiManager from "@/constants/mainController";
import { useQuery } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { AxiosError } from "axios";
import {
  PendingPayroll,
  PayrollDetails,
  ProcessPayrollPaymentRequest,
  ProcessPayrollPaymentResponse,
  PayrollPaymentSummary,
} from "../types/payroll-payment.types";

const BASE_URL = "/finance/payroll-payments/";

// ===== GET OPERATIONS =====

/**
 * Get all pending payrolls (Finance queue)
 */
export const useGetPendingPayrolls = () => {
  return useQuery<{ status: string; data: PendingPayroll[] }>({
    queryKey: ["pending-payrolls"],
    queryFn: async () => {
      try {
        const response = await AxiosWithToken.get(BASE_URL);
        return response.data;
      } catch (error) {
        const axiosError = error as AxiosError;
        throw new Error(
          "Sorry: " + (axiosError.response?.data as any)?.message
        );
      }
    },
    refetchOnWindowFocus: false,
  });
};

/**
 * Get payroll details
 */
export const useGetPayrollDetails = (id: string, enabled: boolean = true) => {
  return useQuery<{ status: string; data: PayrollDetails }>({
    queryKey: ["payroll-details", id],
    queryFn: async () => {
      try {
        const response = await AxiosWithToken.get(`${BASE_URL}${id}/`);
        return response.data;
      } catch (error) {
        const axiosError = error as AxiosError;
        throw new Error(
          "Sorry: " + (axiosError.response?.data as any)?.message
        );
      }
    },
    enabled: enabled && !!id,
    refetchOnWindowFocus: false,
  });
};

/**
 * Get payroll payment summary
 */
export const useGetPayrollPaymentSummary = () => {
  return useQuery<{ status: string; data: PayrollPaymentSummary }>({
    queryKey: ["payroll-payment-summary"],
    queryFn: async () => {
      try {
        const response = await AxiosWithToken.get(`${BASE_URL}summary/`);
        return response.data;
      } catch (error) {
        const axiosError = error as AxiosError;
        throw new Error(
          "Sorry: " + (axiosError.response?.data as any)?.message
        );
      }
    },
    refetchOnWindowFocus: false,
  });
};

// ===== PROCESS PAYMENT OPERATION =====

/**
 * Process payroll payment
 */
export const useProcessPayrollPayment = () => {
  const { callApi, isLoading, isSuccess, error, data } = useApiManager<
    ProcessPayrollPaymentResponse,
    Error,
    ProcessPayrollPaymentRequest
  >({
    endpoint: "",
    queryKey: ["pending-payrolls", "payment-disbursements"],
    isAuth: true,
    method: "POST",
  });

  const processPayment = async (
    payrollBatchId: string,
    paymentData: ProcessPayrollPaymentRequest
  ) => {
    try {
      console.log("Processing payroll payment:", payrollBatchId, paymentData);
      await callApi(paymentData, `${BASE_URL}${payrollBatchId}/process_payment/`);
    } catch (err) {
      console.error("Error processing payroll payment:", err);
      throw err;
    }
  };

  return {
    processPayment,
    isLoading,
    isSuccess,
    error,
    data,
  };
};

// ===== HELPER FUNCTIONS =====

/**
 * Format payroll month for display
 */
export const formatPayrollMonth = (month: string): string => {
  // Convert "2026-01" to "January 2026"
  const [year, monthNum] = month.split("-");
  const date = new Date(parseInt(year), parseInt(monthNum) - 1);
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
};

/**
 * Calculate total allocated across projects
 */
export const calculateTotalAllocated = (
  projectBreakdown: { allocated_amount: number }[]
): number => {
  return projectBreakdown.reduce(
    (sum, item) => sum + item.allocated_amount,
    0
  );
};

/**
 * Get payroll status badge color
 */
export const getPayrollStatusColor = (
  status: string
): "default" | "warning" | "success" => {
  switch (status) {
    case "approved":
      return "warning";
    case "paid":
      return "success";
    default:
      return "default";
  }
};

/**
 * Format currency amount
 */
export const formatCurrency = (amount: number): string => {
  return `₦${amount.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
};

/**
 * Get project allocation summary text
 */
export const getProjectAllocationSummary = (
  projectBreakdown: { project_code: string; percentage: number }[]
): string => {
  if (!projectBreakdown || projectBreakdown.length === 0) {
    return "No project allocations";
  }

  if (projectBreakdown.length === 1) {
    return `100% ${projectBreakdown[0].project_code}`;
  }

  return projectBreakdown
    .map((p) => `${p.percentage.toFixed(0)}% ${p.project_code}`)
    .join(", ");
};

/**
 * Validate payment data before submission
 */
export const validatePaymentData = (
  data: ProcessPayrollPaymentRequest
): string[] => {
  const errors: string[] = [];

  if (!data.payment_date) {
    errors.push("Payment date is required");
  }

  if (!data.bank_account_id) {
    errors.push("Bank account is required");
  }

  if (!data.payment_reference || data.payment_reference.trim() === "") {
    errors.push("Payment reference is required");
  }

  // Validate date is not in the future
  // Compare calendar dates in local time: new Date("YYYY-MM-DD") is midnight UTC, which is already
  // 1 am in Lagos, so today's date was refused as "in the future"
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  if (data.payment_date && String(data.payment_date).slice(0, 10) > todayIso) {
    errors.push("Payment date cannot be in the future");
  }

  return errors;
};

// ===== PAYROLL PAYMENT VOUCHERS =====

export interface PayrollVoucherSummary {
  id: string;
  pv_number: string;
  status: string;
  status_display?: string;
  net_amount?: string | number;
  payment_reference?: string;
}

/**
 * Payroll vouchers, keyed by payroll month. The payroll list does not say which voucher a batch has,
 * so they are found by the reference prepare-voucher gives them ("PAYROLL-<month>"). The newest
 * voucher that is not cancelled wins (a cancelled one can be replaced).
 */
export const usePayrollVouchers = () => {
  return useQuery<Record<string, PayrollVoucherSummary>>({
    queryKey: ["payment-vouchers", "payroll"],
    queryFn: async () => {
      const response = await AxiosWithToken.get("finance/payment-vouchers/", {
        params: { search: "PAYROLL-", size: 200, ordering: "-created_datetime" },
      });
      const rows: any[] = response.data?.data?.results || response.data?.results || [];
      const byMonth: Record<string, PayrollVoucherSummary> = {};
      rows.forEach((pv: any) => {
        const ref = String(pv.payment_reference || "");
        if (!ref.startsWith("PAYROLL-")) return;
        const month = ref.slice("PAYROLL-".length);
        const current = byMonth[month];
        if (!current || (current.status === "CANCELLED" && pv.status !== "CANCELLED")) byMonth[month] = pv;
      });
      return byMonth;
    },
    refetchOnWindowFocus: false,
  });
};

export interface PreparePayrollVoucherRequest {
  bank_account_id: string;
  reviewer_id: string;
  authorizer_id: string;
  approver_id: string;
  payment_date?: string;
}

export const preparePayrollVoucher = async (batchId: string, body: PreparePayrollVoucherRequest) => {
  const response = await AxiosWithToken.post(`${BASE_URL}${batchId}/prepare-voucher/`, body);
  return response.data as {
    status: string;
    message: string;
    data: { id: string; pv_number: string; status: string; net_amount: number; payroll_batch_id: string };
  };
};

/** Why the payroll cannot be paid yet, or null when its voucher is approved. */
export const payrollPayBlockedReason = (voucher?: PayrollVoucherSummary | null): string | null => {
  if (!voucher || voucher.status === "CANCELLED") {
    return "Prepare a payment voucher first. It must be reviewed, authorised and approved before the payroll is paid.";
  }
  if (voucher.status !== "APPROVED" && voucher.status !== "ISSUED") {
    return `Voucher ${voucher.pv_number} is ${(voucher.status_display || voucher.status).toLowerCase()}. It must be approved before the payroll is paid.`;
  }
  return null;
};
