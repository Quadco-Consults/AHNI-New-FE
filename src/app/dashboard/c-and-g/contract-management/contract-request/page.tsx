import { redirect } from "next/navigation";

// An older copy on no menu and linked from nowhere (same list): it opens the page in use.
export default function Page() {
  redirect("/dashboard/c-and-g/contract-request");
}
