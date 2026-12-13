import { redirect } from "next/navigation";

// An older copy of this screen, linked from nowhere: it opens the page in use.
export default function Page() {
  redirect("/dashboard/c-and-g/close-out-plan/new-close-out-plan");
}
