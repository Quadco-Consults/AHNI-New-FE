"use client";

import React, { useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import { useGetSingleSiteVisit } from "../../../controllers/siteVisitController";
import { LoadingSpinner } from "@/components/Loading";
import SiteVisitFormNew from "./SiteVisitFormNew";

interface SiteVisitEditProps {
  siteVisitId?: string;
}

const idOf = (v: any) => (v && typeof v === "object" ? v.id : v) || "";
const stepPerson = (sv: any, kind: string) =>
  idOf((sv?.approvals || []).find((a: any) => a.approval_type === kind)?.approver);

/** Edit a draft or submitted travel request (this page said "coming soon"). It opens the request in
 *  the same form used to raise it; the server refuses once anyone has acted on it. */
export default function SiteVisitEdit({ siteVisitId }: SiteVisitEditProps) {
  const router = useRouter();
  const params = useParams();
  const id = siteVisitId || (params?.id as string);
  const { data: siteVisit, isLoading, error } = useGetSingleSiteVisit(id);
  const sv: any = siteVisit?.data;

  const initialData = useMemo(() => {
    if (!sv) return undefined;
    return {
      title: sv.title || "",
      visit_type: sv.visit_type,
      other_visit_type: sv.other_visit_type || "",
      purpose: sv.purpose || "",
      location: idOf(sv.location),
      // the form sends its "state" as the location; the server accepts the office's name
      state: sv.location_name || sv.location_details?.name || "",
      facility: sv.facility || "no-facility",
      specific_address: sv.specific_address || "",
      start_date: sv.start_date || "",
      end_date: sv.end_date || "",
      project: idOf(sv.project) || "none",
      estimated_budget: Number(sv.estimated_budget || 0),
      advance_requested: !!sv.advance_requested,
      advance_percentage: Number(sv.advance_percentage ?? 80),
      special_requirements: sv.special_requirements || "",
      expected_outcomes: sv.expected_outcomes || "",
      comments: sv.comments || "",
      workplan_activity: sv.workplan_activity || undefined,
      unplanned_activity: sv.unplanned_activity || undefined,
      team_members: (sv.team_members || []).map((m: any) => ({
        user: idOf(m.user) || m.user_id || m.user_details?.id || "",
        role: m.role,
        comments: m.comments || "",
      })).filter((m: any) => m.user),
      // the named people live on the approval steps (the request's own reviewer fields come back empty)
      reviewer: stepPerson(sv, "REVIEW") || sv.reviewer_id || idOf(sv.reviewer) || "",
      authorizer: stepPerson(sv, "AUTHORIZATION") || sv.authorizer_id || idOf(sv.authorizer) || "",
      approver: stepPerson(sv, "APPROVAL") || sv.approver_id || idOf(sv.approver) || "",
    } as any;
  }, [sv]);

  if (isLoading) {
    return (
      <div className="flex justify-center items-center py-8">
        <LoadingSpinner />
      </div>
    );
  }

  if (error || !sv) {
    return (
      <div className="text-center py-8 text-red-600">
        <p>Error loading travel request</p>
        <p className="text-sm mt-1">Please try again later</p>
      </div>
    );
  }

  const editable = ["DRAFT", "SUBMITTED"].includes(sv.status) &&
    !(sv.approvals || []).some((a: any) => a.status && a.status !== "PENDING");

  return (
    <div className="p-6 space-y-4">
      <p className="text-sm text-gray-600">
        Editing {sv.full_visit_number ? <strong>{sv.full_visit_number}</strong> : "travel request"}: {sv.title}
      </p>

      {editable ? (
        <SiteVisitFormNew
          mode="edit"
          siteVisitId={id}
          initialData={initialData}
          onSuccess={() => router.push(`/dashboard/programs/plan/site-visit/${id}`)}
          onCancel={() => router.back()}
        />
      ) : (
        <div className="rounded-lg border bg-amber-50 border-amber-200 p-4 text-sm text-amber-900">
          This travel request is {sv.status_display || sv.status} and can no longer be edited. A request can be
          changed only while it is a draft or submitted, before anyone has reviewed it.
        </div>
      )}
    </div>
  );
}
