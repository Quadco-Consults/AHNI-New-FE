/** Shared helper text for the compensation spread forms (Manual 5.3.4, 5.4.2). */
import { Info } from "lucide-react";

export function PayrollCalculatedNote({ tax, pension }: { tax?: number | string | null; pension?: number | string | null }) {
  const legacy = Number(tax || 0) > 0 || Number(pension || 0) > 0;
  return (
    <div className="mt-4 rounded-md border border-blue-200 bg-blue-50 p-3 text-xs text-blue-900 space-y-1">
      <p className="flex items-start gap-2">
        <Info className="h-4 w-4 shrink-0" />
        <span>
          <span className="font-semibold">Tax and pension are calculated by payroll</span>, not entered here: PAYE under the
          Nigeria tax bands (Manual 5.3.4); pension 8% employee / 10% employer of basic + housing + transport (5.4.2).
        </span>
      </p>
      {legacy && (
        <p className="pl-6 text-blue-800">
          This spread still has old rates recorded (tax {Number(tax || 0)}, pension {Number(pension || 0)}). Payroll no longer uses them.
        </p>
      )}
    </div>
  );
}
