"use client";

/**
 * Travel requests from the consultant / ad hoc portal arrive with only the requester's supervisor as
 * reviewer; an admin assigns the authorizer and approver here. Shown only while some approval steps
 * have nobody assigned.
 */
import { useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Card from "@/components/Card";
import { Button } from "@/components/ui/button";
import FormSelect from "@/components/FormSelect";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useGetAllUsersQuery } from "@/features/auth/controllers/userController";
import { filterAhniStaffOnly } from "@/utils/userFilters";
import { getApproverOptions, getAuthorizerOptions, getReviewerOptions } from "@/utils/approvalFilters";

const STEP_FIELD: Record<string, { name: "reviewer" | "authorizer" | "approver"; label: string }> = {
  REVIEW: { name: "reviewer", label: "Reviewer" },
  AUTHORIZATION: { name: "authorizer", label: "Authorizer" },
  APPROVAL: { name: "approver", label: "Approver" },
};

export default function AssignTravelApproversCard({ siteVisit }: { siteVisit: any }) {
  const qc = useQueryClient();
  // in workflow order (the API lists them alphabetically: Approval before Authorization)
  const openSteps: string[] = ["REVIEW", "AUTHORIZATION", "APPROVAL"].filter((t) =>
    (siteVisit?.approvals ?? []).some((a: any) => a.approval_type === t && !a.approver)
  );
  const form = useForm<Record<string, string>>({ defaultValues: { reviewer: "", authorizer: "", approver: "" } });
  const [saving, setSaving] = useState(false);

  const { data: users } = useGetAllUsersQuery({ page: 1, size: 2000000, search: "" });
  const staff = useMemo(() => filterAhniStaffOnly((users as any)?.data?.results || []), [users]);
  const options = useMemo(
    () => ({
      reviewer: getReviewerOptions(staff as any),
      authorizer: getAuthorizerOptions(staff as any),
      approver: getApproverOptions(staff as any),
    }),
    [staff]
  );

  if (!openSteps.length) return null;

  const submit = form.handleSubmit(async (v) => {
    const missing = openSteps.filter((t) => !v[STEP_FIELD[t].name]);
    if (missing.length) {
      toast.error(`Choose: ${missing.map((t) => STEP_FIELD[t].label.toLowerCase()).join(", ")}.`);
      return;
    }
    setSaving(true);
    try {
      const body: Record<string, string> = {};
      openSteps.forEach((t) => (body[STEP_FIELD[t].name] = v[STEP_FIELD[t].name]));
      await AxiosWithToken.post(`programs/site-visits/${siteVisit.id}/assign-approvers/`, body);
      toast.success("Approvers assigned.");
      await qc.invalidateQueries({ queryKey: ["site-visit", siteVisit.id] });
    } catch (e: any) {
      const d = e?.response?.data;
      toast.error(d?.message || "The approvers could not be assigned.");
    } finally {
      setSaving(false);
    }
  });

  return (
    <Card className="border-l-4 border-l-amber-500 p-6">
      <h3 className="text-lg font-semibold text-gray-900">Choose the approvers</h3>
      <p className="mt-1 text-sm text-gray-600">
        This travel request came from the consultant / ad hoc portal. The requester&apos;s supervisor reviews it
        and, before reviewing, chooses who authorizes and approves it (an admin can also do this).
      </p>
      <FormProvider {...form}>
        <form onSubmit={submit} className="mt-5 space-y-5">
          <div className="grid gap-5 md:grid-cols-3">
            {openSteps.map((t) => (
              <FormSelect
                key={t}
                label={STEP_FIELD[t].label}
                name={STEP_FIELD[t].name}
                placeholder={`Select ${STEP_FIELD[t].label.toLowerCase()}`}
                required
                options={options[STEP_FIELD[t].name]}
              />
            ))}
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={saving}>
              {saving ? "Assigning…" : "Assign approvers"}
            </Button>
          </div>
        </form>
      </FormProvider>
    </Card>
  );
}
