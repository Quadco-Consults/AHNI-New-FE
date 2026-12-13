import { redirect } from "next/navigation";

// This page showed made-up sample data and is on no menu; budget reporting is done on the page below.
export default function Page() {
  redirect("/dashboard/finance/reports/budget-variance");
}
