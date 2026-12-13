import { redirect } from "next/navigation";

// A placeholder page on no menu (it showed only the word EmployeeBenefits): it opens the first page of Employee compensation & benefits.
export default function Page() {
  redirect("/dashboard/hr/employee-benefit/pay-group");
}
