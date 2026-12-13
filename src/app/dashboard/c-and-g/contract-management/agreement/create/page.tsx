import { redirect } from "next/navigation";

// An older copy on no menu and linked from nowhere (an old form with debug buttons and a test-contract button): it opens the page in use.
export default function Page() {
  redirect("/dashboard/c-and-g/agreements/create");
}
