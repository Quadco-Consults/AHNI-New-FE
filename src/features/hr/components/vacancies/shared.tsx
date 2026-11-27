/** Shared bits for the staff Internal Vacancies pages. */

import { format, parseISO } from "date-fns";
import { Badge } from "@/components/ui/badge";
import type { JobAdvertisement } from "@/hooks/useJobAdvertisements";

export const vacancyTitle = (ad: JobAdvertisement) =>
  ad.display_title || ad.title || ad.position?.name || "Vacancy";

export function DeadlineText({ ad }: { ad: JobAdvertisement }) {
  if (!ad.application_deadline) return <>Rolling — open until filled</>;
  const d = format(parseISO(ad.application_deadline), "d MMM yyyy");
  if (!ad.is_active) return <>Closed {d}</>;
  const left = ad.days_until_deadline;
  return (
    <>
      Closes {d}
      {typeof left === "number" && <span className="text-gray-500"> · {left === 0 ? "today" : `${left} day${left === 1 ? "" : "s"} left`}</span>}
    </>
  );
}

export function AudienceBadge({ ad }: { ad: JobAdvertisement }) {
  return ad.job_type === "Internal" ? (
    <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100">Internal only</Badge>
  ) : (
    <Badge variant="outline" className="text-gray-600">Internal &amp; public</Badge>
  );
}
