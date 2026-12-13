import { redirect } from "next/navigation";

// An older copy of this page, on no menu (the menu's Leave Management and Time Management pages replace it;
// some of these showed made-up timesheets): it opens the page in use.
export default function Page() {
  redirect("/dashboard/time-management/approvals");
}
