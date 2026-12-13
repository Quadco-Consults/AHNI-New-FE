import { redirect } from "next/navigation";

// The older appraisal pages, on no menu and with no records: they open Performance Management, All Appraisals.
export default function Page() {
  redirect("/dashboard/performance/reviews");
}
