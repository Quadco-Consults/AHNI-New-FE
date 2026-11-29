"use client";

import Card from "@/components/Card";
import { useState, useMemo, useEffect } from "react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import DataTableWithExpansion from "@/components/Table/DataTableWithExpansion";
import BreadcrumbCard, { TBreadcrumbList } from "@/components/Breadcrumb";
import CostSheetTrackersExpanded from "@/features/programs/components/plan/work-plan-tracker/CostSheetTrackersExpanded";
import MonthlyActivityPlansExpanded from "@/features/programs/components/plan/work-plan-tracker/MonthlyActivityPlansExpanded";
import { getActivityPlanDetailsColumns } from "@/features/programs/components/table-columns/plan/activity-plan";
import { useParams, useRouter } from "next/navigation";
import { useGetAllActivityPlans } from "@/features/programs/controllers/activityPlanController";
import { useGetSingleWorkPlan } from "@/features/programs/controllers/workPlanController";
import { skipToken } from "@reduxjs/toolkit/query";
import { LoadingSpinner } from "@/components/Loading";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const breadcrumbs: TBreadcrumbList[] = [
  { name: "Programs", icon: true },
  { name: "Plans", icon: true },
  { name: "Activity Plan", icon: true },
  { name: "Activity Types", icon: true },
  { name: "Planned Activities", icon: false },
];

// AHNi's financial year runs October - September; a plan for "2025/2026" (or "2026", FY26) starts
// 1 October 2025 (modules/programs/monthly_plan.py on the server)
function fyMonths(fyLabel?: string): { value: string; label: string }[] {
  const years = (fyLabel || "").match(/\d{4}/g)?.map(Number) || [];
  if (!years.length) return [];
  const startYear = years.length > 1 ? years[0] : years[0] - 1;
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(startYear, 9 + i, 1);
    const value = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    return { value, label: d.toLocaleString("en-GB", { month: "long", year: "numeric" }) };
  });
}

export default function PlannedActivities() {
  const router = useRouter();
  const [page, setPage] = useState(1);
  const { id } = useParams();

  // Fetch work plan with activities
  const { data: workPlan, isLoading: workPlanLoading } = useGetSingleWorkPlan(id ?? skipToken);

  // the Monthly Activity Plan is per month: pick the month (defaults to this month when it is in the
  // plan's financial year)
  const months = useMemo(() => fyMonths(workPlan?.data?.financial_year?.year), [workPlan]);
  const [month, setMonth] = useState<string>("");
  useEffect(() => {
    if (!months.length || month) return;
    const now = new Date();
    const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    setMonth(months.some((m) => m.value === thisMonth) ? thisMonth : months[0].value);
  }, [months, month]);

  // this month's planned rows (one per activity scheduled in it)
  const { data: activityPlans, isFetching } = useGetAllActivityPlans({
    page,
    size: 200,
    search: "",
    work_plan: id as string,
    is_unplanned: false,
    month,
    enabled: !!month,
  } as any);

  // tasks from earlier months still Not Done (the template's carried-over section)
  const [carried, setCarried] = useState<any[]>([]);
  useEffect(() => {
    if (!month || !id) return;
    AxiosWithToken.get("/programs/plans/activity/carried-over/", { params: { work_plan: id, month } })
      .then((r: any) => setCarried(r?.data?.data?.results || r?.data?.results || []))
      .catch(() => setCarried([]));
  }, [month, id, activityPlans]);

  const activityById = useMemo(() => {
    const m = new Map<string, any>();
    (workPlan?.data?.activities || []).forEach((a: any) => m.set(a.id, a));
    return m;
  }, [workPlan]);

  const toRow = (plan: any, carriedOver = false) => {
    const activity = activityById.get(plan.work_plan_activity) || {};
    return {
      id: plan.id,
      work_plan_activity_id: plan.work_plan_activity,
      objectives_sub_objectives: activity.objectives_sub_objectives || plan.objectives_sub_objectives,
      work_plan_activity_identifier: activity.activity_number || plan.work_plan_activity_identifier,
      activity_code: activity.activity_number || plan.activity_code,
      budget_line: activity.budget_line?.name || activity.budget_line || plan.budget_line,
      activity_description: activity.activity || plan.activity_description || plan.activity_name,
      month: plan.month || "",
      responsible_person: activity.lead_person || plan.responsible_person,
      expected_results: plan.expected_results || activity.expected_result,
      start_date: plan.start_date || null,
      end_date: plan.end_date || null,
      resources_required: plan.resources_required || null,
      memo_approved: plan.memo_approved || false,
      linked_memo: plan.linked_memo || null,
      ea_required: plan.ea_required || false,
      status: plan.status || "NOT_DONE",
      achieved_results: plan.achieved_results || null,
      follow_up_actions: plan.follow_up_actions || null,
      comments: plan.comments || null,
      driver_vehicle: plan.driver_vehicle || null,
      work_plan: id as string,
      work_plan_activity: plan.work_plan_activity,
      has_plan: true,
      activity_type: carriedOver ? "CARRIED_OVER" : "PLANNED",
    };
  };

  const plannedData = useMemo(
    () => ((activityPlans as any)?.data?.results || []).filter((p: any) => p.work_plan_activity).map((p: any) => toRow(p)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activityPlans, activityById]
  );
  const carriedData = useMemo(
    () => carried.map((p: any) => toRow(p, true)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [carried, activityById]
  );

  if (workPlanLoading) return <LoadingSpinner />;

  return (
    <div className='space-y-5'>
      <BreadcrumbCard list={breadcrumbs} />

      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push(`/dashboard/programs/plan/activity/${id}`)}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
      </div>

      {/* Work Plan Context Info */}
      {workPlan?.data && (
        <Card className="p-4">
          <div className="space-y-1">
            <h3 className="font-semibold">Planned Activities for:</h3>
            <div className="flex gap-6 text-sm text-gray-600">
              <span><strong>Project:</strong> {workPlan.data.project?.title}</span>
              <span><strong>Financial Year:</strong> {workPlan.data.financial_year?.year}</span>
            </div>
          </div>
        </Card>
      )}


      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm font-medium">Month</label>
          <select className="rounded-md border px-3 py-2 text-sm" value={month} onChange={(e) => { setPage(1); setMonth(e.target.value); }}>
            {months.map((m) => (
              <option key={m.value} value={m.value}>{m.label}</option>
            ))}
          </select>
          <span className="text-xs text-gray-500">
            Activities scheduled for this month in the work plan&apos;s Gantt chart. Update each one&apos;s status and results for the month.
          </span>
        </div>
      </Card>

      <Card>
        <DataTableWithExpansion
          data={plannedData}
          columns={getActivityPlanDetailsColumns(id as string)}
          isLoading={isFetching || workPlanLoading}
          pagination={{
            onChange: (page: number) => setPage(page),
          }}
          renderExpandedRow={(row: any) => (
            <MonthlyActivityPlansExpanded
              activityId={row.work_plan_activity}
              activityNumber={row.activity_code || "N/A"}
              workPlanId={id as string}
            />
          )}
          canExpand={(row: any) => {
            // Show expand button for activities with work_plan_activity ID
            return !!row.work_plan_activity;
          }}
        />
      </Card>

      <Card className="space-y-2 p-4">
        <h3 className="font-semibold">Carried over: not done in earlier months ({carriedData.length})</h3>
        <p className="text-xs text-gray-500">
          Tasks from earlier months of this plan still marked Not Done. Mark them done (or no longer applicable) in their own month.
        </p>
        <DataTableWithExpansion
          data={carriedData as any}
          columns={getActivityPlanDetailsColumns(id as string) as any}
          isLoading={false}
          renderExpandedRow={() => null}
          canExpand={() => false}
        />
      </Card>
    </div>
  );
}

// Helper function to calculate month range from start and end dates
function calculateMonthFromDates(startDate: string | null, endDate: string | null): string {
  if (!startDate && !endDate) return "";

  const months: string[] = [];
  const monthNames = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  if (startDate) {
    const start = new Date(startDate);
    months.push(monthNames[start.getMonth()]);
  }

  if (endDate && endDate !== startDate) {
    const end = new Date(endDate);
    const endMonth = monthNames[end.getMonth()];
    if (!months.includes(endMonth)) {
      months.push(endMonth);
    }
  }

  return months.join(" - ");
}