import { redirect } from "next/navigation";

// An older page on no menu whose API does not exist: it opens Compensation, where a pay group's standard items are set.
export default function Page() {
  redirect("/dashboard/hr/employee-benefit/compensation");
}
