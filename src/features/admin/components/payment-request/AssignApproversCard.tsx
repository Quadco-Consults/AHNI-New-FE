"use client";

/**
 * Requests raised from the consultant / ad hoc portal arrive without a reviewer, authorizer or
 * approver ("an admin will assign approvers"). Until now no screen could assign them, so those
 * requests could never be reviewed. Shown on a pending request that has no approval steps yet.
 */
import { useMemo, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import FormSelect from "@/components/FormSelect";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useGetAllUsersQuery } from "@/features/auth/controllers/userController";
import { filterAhniStaffOnly } from "@/utils/userFilters";
import { getApproverOptions, getAuthorizerOptions, getReviewerOptions } from "@/utils/approvalFilters";

type Values = { reviewer: string; authorizer: string; approver: string };

const LEVEL_FIELD: Record<string, keyof Values> = { REVIEW: "reviewer", AUTHORIZE: "authorizer", APPROVE: "approver" };

export default function AssignApproversCard({
  paymentRequestId,
  openLevels = ["REVIEW", "AUTHORIZE", "APPROVE"],
  asReviewer = false,
}: {
  paymentRequestId: string;
  openLevels?: string[];
  asReviewer?: boolean;
}) {
  const fields = openLevels.map((l) => LEVEL_FIELD[l]).filter(Boolean);
  const qc = useQueryClient();
  const form = useForm<Values>({ defaultValues: { reviewer: "", authorizer: "", approver: "" } });
  const [saving, setSaving] = useState(false);

  const { data: users } = useGetAllUsersQuery({ page: 1, size: 2000000, search: "" });
  const staff = useMemo(() => filterAhniStaffOnly((users as any)?.data?.results || []), [users]);
  const reviewerOptions = useMemo(() => getReviewerOptions(staff as any), [staff]);
  const authorizerOptions = useMemo(() => getAuthorizerOptions(staff as any), [staff]);
  const approverOptions = useMemo(() => getApproverOptions(staff as any), [staff]);

  const submit = form.handleSubmit(async (v) => {
    const missing = fields.filter((f) => !v[f]);
    if (missing.length) {
      toast.error(`Choose the ${missing.join(", ")}.`);
      return;
    }
    setSaving(true);
    try {
      const body: Partial<Values> = {};
      fields.forEach((f) => (body[f] = v[f]));
      await AxiosWithToken.post(`/admins/payments/requests/${paymentRequestId}/assign-approvers/`, body);
      toast.success(asReviewer ? "Approvers chosen. You can now review this request." : "Approvers assigned.");
      await qc.invalidateQueries({ queryKey: ["paymentRequest", paymentRequestId] });
      qc.invalidateQueries({ queryKey: ["paymentRequests"] });
    } catch (e: any) {
      const d = e?.response?.data;
      toast.error(d?.message || d?.errors?.approvers || "The approvers could not be assigned.");
    } finally {
      setSaving(false);
    }
  });

  return (
    <Card className="border-l-4 border-l-amber-500">
      <CardHeader className="bg-amber-50">
        <h3 className="text-xl font-semibold text-gray-900">{asReviewer ? "Choose the approvers" : "Assign approvers"}</h3>
        <p className="mt-1 text-sm text-gray-600">
          {asReviewer
            ? "You review this request for your team member. Before reviewing, choose who authorizes and approves it."
            : "This request was submitted from the consultant / ad hoc portal. Choose who handles the open approval steps."}
        </p>
      </CardHeader>
      <Separator />
      <CardContent className="pt-6">
        <FormProvider {...form}>
          <form onSubmit={submit} className="space-y-5">
            <div className="grid gap-5 md:grid-cols-3">
              {fields.includes("reviewer") && (
                <FormSelect label="Reviewer" name="reviewer" placeholder="Select reviewer" required options={reviewerOptions} />
              )}
              {fields.includes("authorizer") && (
                <FormSelect label="Authorizer" name="authorizer" placeholder="Select authorizer" required options={authorizerOptions} />
              )}
              {fields.includes("approver") && (
                <FormSelect label="Approver" name="approver" placeholder="Select approver" required options={approverOptions} />
              )}
            </div>
            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? "Saving…" : asReviewer ? "Save approvers" : "Assign approvers"}
              </Button>
            </div>
          </form>
        </FormProvider>
      </CardContent>
    </Card>
  );
}
