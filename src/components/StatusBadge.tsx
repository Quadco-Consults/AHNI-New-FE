import { cn } from "@/lib/utils";
import { formatLabel } from "@/utils/formatLabel";

/**
 * One look for every workflow status across the system.
 *   grey  = not started (draft, planned)      amber = waiting on someone
 *   blue  = under way                          green = done / approved / active
 *   red   = rejected, cancelled, overdue
 * Codes are shown as words ("UNDER_REVIEW" -> "Under Review").
 */
const TONES: Record<string, string> = {
  grey: "bg-gray-100 text-gray-700 border-gray-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  blue: "bg-blue-50 text-blue-800 border-blue-200",
  green: "bg-green-50 text-green-800 border-green-200",
  red: "bg-red-50 text-red-700 border-red-200",
};

const GROUPS: [string, RegExp][] = [
  ["red", /REJECT|CANCEL|DECLIN|OVERDUE|FAIL|RETURNED|OVERSPENT/],
  ["green", /APPROVED|ACTIVE|COMPLETED|DONE|PAID|CLOSED|AUTHORIZED$|EA_GENERATED|REVIEWED$|DISBURSED/],
  ["blue", /IN_PROGRESS|ONGOING|SCHEDULED|STARTED/],
  ["amber", /PENDING|SUBMITTED|UNDER_|AWAITING|WAITING|FOR_REVIEW|POSTPONED/],
  ["grey", /DRAFT|PLANNED|NEW|NOT_STARTED|CREATED/],
];

export const statusTone = (status?: string | null): keyof typeof TONES => {
  const code = String(status || "").toUpperCase().replace(/[^A-Z]+/g, "_");
  for (const [tone, re] of GROUPS) if (re.test(code)) return tone as keyof typeof TONES;
  return "grey";
};

export default function StatusBadge({ status, label, className }: { status?: string | null; label?: string; className?: string }) {
  if (!status && !label) return null;
  return (
    <span className={cn("inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
      TONES[statusTone(status)], className)}>
      {label || formatLabel(String(status))}
    </span>
  );
}
