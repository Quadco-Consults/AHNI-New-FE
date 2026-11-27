import { redirect } from "next/navigation";

// The old memo form didn't inherit FCO/budget line from the activity; everything uses the new form.
export default function ActivityMemoPage() {
  redirect("/dashboard/procurement/activity-memo/create?with_pr=1");
}
