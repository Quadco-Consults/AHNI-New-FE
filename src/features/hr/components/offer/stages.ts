/** Display of the post-interview stages. */

// AHNi status badge colours (bg-*-50 text-*-500), used with className "p-1 rounded-lg".
export const STAGE_STYLES: Record<string, string> = {
  ACCEPTED: "bg-blue-50 text-blue-500",
  PRE_BOARDING: "bg-yellow-50 text-yellow-600",
  PREBOARDING_SUBMITTED: "bg-purple-50 text-purple-500",
  OFFER_ACCEPTED: "bg-green-50 text-green-500",
  ONBOARDING: "bg-teal-50 text-teal-500",
  ONBOARDING_SUBMITTED: "bg-teal-50 text-teal-500",
  HIRED: "bg-green-50 text-green-600",
  DECLINED: "bg-red-50 text-red-500",
};

export const NEXT_STEP: Record<string, string> = {
  ACCEPTED: "Send pre-boarding form",
  PRE_BOARDING: "Waiting for candidate",
  PREBOARDING_SUBMITTED: "Due diligence & offer",
  OFFER_ACCEPTED: "Send terms & onboarding form",
  ONBOARDING: "Waiting for terms & onboarding form",
  ONBOARDING_SUBMITTED: "Review & approve onboarding",
  HIRED: "Staff – ERP account by IT",
  DECLINED: "N/A",
};

export const formatDateTime = (value?: string | null) =>
  value
    ? new Date(value).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "";
