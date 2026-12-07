import { redirect } from "next/navigation";

// Folded into the one Vendor evaluation page (the same evaluations were shown on three pages).
export default function Page() {
  redirect("/dashboard/procurement/vendor-performance");
}
