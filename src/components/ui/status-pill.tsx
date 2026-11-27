/**
 * AHNi status pill (design: "Recruitment page redesign" canvas).
 * Small rounded label in soft colours; words, never raw codes.
 *   green  = done / published / staff       amber = waiting / to do
 *   blue   = in progress / selected          purple = early stage (long-listed, pre-boarding)
 *   gray   = new / draft                     red   = closed / rejected
 */
import { cn } from "@/lib/utils";

export type PillTone = "green" | "amber" | "blue" | "purple" | "gray" | "red" | "orange";

const TONES: Record<PillTone, string> = {
  green: "bg-[#DCFCE7] text-[#166534]",
  amber: "bg-[#FEF3C7] text-[#92400E]",
  blue: "bg-[#DBEAFE] text-[#1E40AF]",
  purple: "bg-[#EDE9FE] text-[#5B21B6]",
  gray: "bg-[#F3F4F6] text-[#374151]",
  red: "bg-[#FEE2E2] text-[#991B1B]",
  orange: "bg-[#FFEDD5] text-[#9A3412]",
};

/** Status code -> [label, tone], shared by recruitment, ad hoc and onboarding screens. */
const KNOWN: Record<string, [string, PillTone]> = {
  DRAFT: ["Draft", "gray"],
  PUBLISHED: ["Published", "green"],
  OPEN: ["Open", "green"],
  CLOSED: ["Closed", "red"],
  CANCELLED: ["Cancelled", "red"],
  FILLED: ["Filled", "blue"],
  APPLIED: ["Applied", "gray"],
  UNDER_REVIEW: ["Under review", "purple"],
  LONGLISTED: ["Long-listed", "purple"],
  SHORTLISTED: ["Shortlisted", "blue"],
  SCHEDULED: ["Scheduled", "amber"],
  INTERVIEW_SCHEDULED: ["Interview scheduled", "amber"],
  INTERVIEWED: ["Interviewed", "blue"],
  COMPLETED: ["Completed", "green"],
  SELECTED: ["Selected", "blue"],
  ACCEPTED: ["Selected", "blue"],
  HIRED: ["Hired – contract to issue", "amber"],
  CONTRACT_ISSUED: ["Contract sent – awaiting acceptance", "amber"],
  APPROVED: ["Contract accepted", "green"],
  REJECTED: ["Not successful", "red"],
  WITHDRAWN: ["Withdrawn", "gray"],
  PENDING: ["Pending", "amber"],
  SUBMITTED: ["Submitted", "green"],
  PRE_BOARDING: ["Pre-boarding sent", "purple"],
  PREBOARDING_SUBMITTED: ["Pre-boarding received", "purple"],
  OFFER_ACCEPTED: ["Offer accepted", "blue"],
  ONBOARDING: ["Onboarding", "amber"],
  ONBOARDING_SUBMITTED: ["Onboarding submitted", "amber"],
  STAFF: ["Staff", "green"],
  // where an applicant came from (ad hoc)
  ONLINE: ["Applied online", "blue"],
  EMAIL: ["E-mail submission", "gray"],
  RECOMMENDED: ["Recommended", "purple"],
  HR_ENTRY: ["Entered by HR", "gray"],
};

export function statusLabel(code?: string | null) {
  if (!code) return "—";
  const k = KNOWN[String(code).toUpperCase()];
  if (k) return k[0];
  const words = String(code).replace(/_/g, " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function StatusPill({
  status,
  label,
  tone,
  className,
}: {
  status?: string | null;
  label?: string;
  tone?: PillTone;
  className?: string;
}) {
  const known = status ? KNOWN[String(status).toUpperCase()] : undefined;
  const t: PillTone = tone ?? known?.[1] ?? "gray";
  return (
    <span
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold leading-5",
        TONES[t],
        className
      )}
    >
      {label ?? statusLabel(status)}
    </span>
  );
}
