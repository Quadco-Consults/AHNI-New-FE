import { z } from "zod";

// the amount inputs are number fields: accept what they give (a number, or "" when empty) as text
const amountText = (v: unknown) =>
  v === undefined || v === null || (typeof v === "number" && Number.isNaN(v)) ? "" : String(v);

// Mirrors ApprovalThreshold.TRANSACTION_TYPES / APPROVAL_LEVELS (ahni-be modules/approvals/models.py)
export const APPROVAL_TRANSACTION_TYPES = [
  { label: "Purchase Request", value: "PURCHASE_REQUEST" },
  { label: "Payment Request", value: "PAYMENT_REQUEST" },
  { label: "Purchase Order", value: "PURCHASE_ORDER" },
  { label: "Expense Authorization", value: "EXPENSE_AUTHORIZATION" },
  { label: "Travel Expense Report", value: "TRAVEL_EXPENSE" },
  { label: "Payment Voucher (cheque / transfer)", value: "PAYMENT_VOUCHER" },
  { label: "Agreement / contract / sub-agreement", value: "AGREEMENT" },
  { label: "Fund Request", value: "FUND_REQUEST" },
  { label: "Petty Cash", value: "PETTY_CASH" },
];

// Delegation of Authority tiers, lowest first. Each level approves any amount up to its ceiling.
export const APPROVAL_LEVELS = [
  { label: "State Team Lead / Senior Program Manager / Operations Director", value: "STATE_HEAD" },
  { label: "Chief of Party / Project Director / Principal Investigator", value: "DIRECTOR" },
  { label: "Managing Director", value: "MD" },
  { label: "Board (concurrence)", value: "BOARD" },
];

export const ApprovalThresholdSchema = z.object({
  transaction_type: z.string().min(1, "Transaction type is required"),
  approval_level: z.string().min(1, "Approval level is required"),
  position: z.string().min(1, "Position is required"),
  min_amount: z.preprocess(amountText, z.string().min(1, "Enter the starting amount (normally 0)")),
  max_amount: z.preprocess(amountText, z.string().optional()),
  location: z.string().optional(),
  priority: z.coerce.number().optional(),
  is_active: z.boolean().default(true),
}).refine((data) => {
  // Validate that max_amount is greater than min_amount if both are provided
  if (data.max_amount && data.min_amount) {
    const minAmt = parseFloat(data.min_amount);
    const maxAmt = parseFloat(data.max_amount);
    return maxAmt >= minAmt;
  }
  return true;
}, {
  message: "The ceiling can't be below the starting amount",
  path: ["max_amount"],
});

export type TApprovalThresholdFormValues = z.infer<typeof ApprovalThresholdSchema>;
