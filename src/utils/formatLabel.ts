/**
 * Turn a code (PENDING_APPROVAL, vehicle-maintenance, sla) into a display label, the same way everywhere:
 * Title Case, acronyms kept in capitals (SLA, HQ, FCO...), small joining words lower case
 * ("Request for Proposal"). Matches the backend's choice labels, which are Title Case.
 */
const ACRONYMS = new Set([
  "SLA", "HMO", "HQ", "FCO", "PR", "PO", "PV", "GRN", "LPO", "RFQ", "RFP", "CBA", "SOW", "TOR", "MOU",
  "USD", "NGN", "VAT", "WHT", "PAYE", "NHF", "NSITF", "ITF", "PFA", "TIN", "BVN", "NIN", "ID", "IT", "ICT",
  "HR", "CV", "M&E", "MEL", "LGA", "OVC", "HIV", "TB", "AGYW", "PLHIV", "KP", "CSO", "NGO", "SOP", "GL",
  "AP", "AR", "JE", "TER", "EA", "FY", "Q1", "Q2", "Q3", "Q4", "PDF", "USAID", "PEPFAR", "CDC", "FHI",
  "AUN", "EYN", "FOMWAN", "ERP", "KPI", "ETA",
]);
const SMALL = new Set(["of", "for", "and", "or", "to", "in", "on", "by", "the", "a", "an", "as", "at", "per", "vs"]);

export function formatLabel(code?: string | null, fallback = "-"): string {
  if (code === null || code === undefined) return fallback;
  const text = String(code).trim();
  if (!text) return fallback;
  return text
    .replace(/[_-]+/g, " ")
    .split(/\s+/)
    .map((word, i) => {
      const upper = word.toUpperCase();
      if (ACRONYMS.has(upper)) return upper;
      const lower = word.toLowerCase();
      if (i > 0 && SMALL.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

export default formatLabel;
