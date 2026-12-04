"use client";

/**
 * Payment method picker for vouchers. AHNi pays anything above N10,000 by cheque or bank transfer
 * only (finance manual md 549): cash and mobile money stay listed but are disabled, with the reason,
 * when the amount is above the limit.
 */
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CASH_PAYMENT_MAX, naira } from "@/features/finance/utils/financeApi";

export const PAYMENT_METHODS: { value: string; label: string; cashLike: boolean }[] = [
  { value: "BANK_TRANSFER", label: "Bank transfer", cashLike: false },
  { value: "CHEQUE", label: "Cheque", cashLike: false },
  { value: "CASH", label: "Cash", cashLike: true },
  { value: "MOBILE_MONEY", label: "Mobile money", cashLike: true },
];

/** Why a method cannot be used for this amount, or null. */
export const paymentMethodProblem = (method: string | undefined, amount: number): string | null => {
  const m = PAYMENT_METHODS.find((p) => p.value === method);
  if (m?.cashLike && amount > CASH_PAYMENT_MAX) {
    return `Payments above ${naira(CASH_PAYMENT_MAX)} must be made by cheque or bank transfer.`;
  }
  return null;
};

export default function PaymentMethodSelect({
  value,
  onChange,
  amount,
  disabled,
}: {
  value: string;
  onChange: (v: string) => void;
  amount: number;
  disabled?: boolean;
}) {
  const overLimit = amount > CASH_PAYMENT_MAX;
  return (
    <div className="space-y-1">
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger>
          <SelectValue placeholder="Choose how it is paid" />
        </SelectTrigger>
        <SelectContent>
          {PAYMENT_METHODS.map((m) => (
            <SelectItem key={m.value} value={m.value} disabled={m.cashLike && overLimit}>
              {m.label}
              {m.cashLike && overLimit ? ` (not allowed above ${naira(CASH_PAYMENT_MAX)})` : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <p className="text-xs text-muted-foreground">
        {overLimit
          ? `This payment is ${naira(amount)}, above the ${naira(CASH_PAYMENT_MAX)} cash limit, so it must go by cheque or bank transfer.`
          : `Cash and mobile money are allowed only up to ${naira(CASH_PAYMENT_MAX)}.`}
      </p>
    </div>
  );
}
