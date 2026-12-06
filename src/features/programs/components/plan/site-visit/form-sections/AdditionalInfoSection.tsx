"use client";

import React from "react";
import { useFormContext } from "react-hook-form";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { FileTextIcon, DollarSignIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import SearchableSelect from "@/components/SearchableSelect";
import { formatLabel } from "@/utils/formatLabel";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

import { TSiteVisitApplicationFormValues } from "@/features/programs/types/site-visit";

interface AdditionalInfoSectionProps {
  projects: any[];
  isProjectsLoading?: boolean;
}

const AdditionalInfoSection: React.FC<AdditionalInfoSectionProps> = ({
  projects,
  isProjectsLoading = false,
}) => {
  const { control, watch, setValue } = useFormContext<TSiteVisitApplicationFormValues>();
  const selectedProject = watch("project");
  const workplanActivity = watch("workplan_activity");
  const unplannedActivity = watch("unplanned_activity");
  const hasProject = !!selectedProject && selectedProject !== "none";
  const openProjects = React.useMemo(
    () => projects.filter((p: any) => !["CLOSED", "COMPLETED", "CANCELLED"].includes(String(p.status || "").toUpperCase())),
    [projects],
  );

  // Work plan activities of the project with what is left of each budget (same figures the fund request uses)
  const { data: wpActivities = [], isLoading: wpLoading } = useQuery({
    queryKey: ["trip-wp-activities", selectedProject],
    queryFn: async () => {
      const res = await AxiosWithToken.get("programs/fund-requests/work-plan-balance/", { params: { project: selectedProject } });
      const body = res.data?.data ?? res.data;
      return (body?.activities || []) as any[];
    },
    enabled: hasProject,
    refetchOnWindowFocus: false,
  });
  // Approved unplanned activities of the project
  const { data: unplannedActivities = [] } = useQuery({
    queryKey: ["trip-unplanned-activities", selectedProject],
    queryFn: async () => {
      const res = await AxiosWithToken.get("programs/plans/activity/", {
        params: { project: selectedProject, is_unplanned: true, approval_status: "APPROVED", page_size: 500, size: 500 },
      });
      const body = res.data?.data ?? res.data;
      return (body?.results || body || []) as any[];
    },
    enabled: hasProject,
    refetchOnWindowFocus: false,
  });
  const money = (v: any) => `₦${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
  const estimatedBudget = watch("estimated_budget");

  // Get project details
  const projectData = React.useMemo(() => {
    if (selectedProject && selectedProject !== "none") {
      return projects.find(project => project.id === selectedProject);
    }
    return null;
  }, [projects, selectedProject]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileTextIcon className="h-5 w-5 text-yellow-600" />
          Additional Information
        </CardTitle>
        <p className="text-sm text-gray-600">
          Optional details to provide context and additional requirements for your travel request.
        </p>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Project Association */}
        <FormField
          control={control}
          name="project"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Project *</FormLabel>
              <SearchableSelect
                  value={field.value === "none" ? "" : field.value}
                  onChange={(v) => { field.onChange(v); setValue("workplan_activity", ""); setValue("unplanned_activity", ""); }}
                  loading={isProjectsLoading}
                  placeholder="Select the project this trip belongs to"
                  searchPlaceholder="Search by project name or code..."
                  options={openProjects.map((project: any) => ({
                    value: project.id,
                    label: project.title,
                    hint: `${project.project_id || project.project_code || "No code"}${project.status ? ` • ${formatLabel(project.status)}` : ""}`,
                  }))}
                />
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Project Details Display */}
        {projectData && (
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="p-4">
              <h4 className="font-medium text-blue-900 mb-2">Selected Project Details</h4>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-600">Title:</span>
                  <div className="font-medium">{projectData.title}</div>
                </div>
                <div>
                  <span className="text-gray-600">Code:</span>
                  <div className="font-medium">{projectData.project_id || projectData.project_code || 'N/A'}</div>
                </div>
                {projectData.status && (
                  <div>
                    <span className="text-gray-600">Status:</span>
                    <div>
                      <Badge variant="outline" className="text-xs">
                        {projectData.status}
                      </Badge>
                    </div>
                  </div>
                )}
                {projectData.description && (
                  <div className="col-span-2">
                    <span className="text-gray-600">Description:</span>
                    <div className="font-medium text-sm mt-1">{projectData.description}</div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* What the trip is charged to: required, so the trip is tied to its budget */}
        <div className="space-y-3 rounded-md border border-gray-200 p-4">
          <div>
            <p className="text-sm font-medium">Charged to *</p>
            <p className="text-xs text-gray-600">
              {hasProject ? "Choose the work plan activity this trip is paid from, or an approved unplanned activity."
                          : "Choose the project first."}
            </p>
          </div>
          <FormField
            control={control}
            name="workplan_activity"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Work plan activity</FormLabel>
                <SearchableSelect
                    disabled={!hasProject}
                    value={field.value || ""}
                    onChange={(v) => { field.onChange(v); setValue("unplanned_activity", ""); }}
                    loading={wpLoading}
                    placeholder="Select a work plan activity"
                    searchPlaceholder="Search by activity number or description..."
                    emptyText="No work plan activities match"
                    options={wpActivities.map((a: any) => ({
                      value: a.work_plan_activity_id,
                      label: `${a.activity_number}${a.activity ? ` — ${String(a.activity).slice(0, 90)}` : ""}`,
                      hint: `Remaining ${money(a.remaining_ngn)} of ${money(a.budget_ngn)}`,
                    }))}
                  />
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="text-center text-xs font-medium text-gray-500">OR</div>
          <FormField
            control={control}
            name="unplanned_activity"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Approved unplanned activity</FormLabel>
                <Select disabled={!hasProject} value={field.value || ""}
                        onValueChange={(v) => { field.onChange(v); setValue("workplan_activity", ""); }}>
                  <FormControl>
                    <SelectTrigger><SelectValue placeholder="Select an approved unplanned activity" /></SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {unplannedActivities.length === 0 ? (
                      <SelectItem value="none-un" disabled>No approved unplanned activities for this project</SelectItem>
                    ) : unplannedActivities.map((a: any) => (
                      <SelectItem key={a.id} value={a.id}>
                        {a.activity_code} {a.activity_description ? `— ${String(a.activity_description).slice(0, 90)}` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />
          {(workplanActivity || unplannedActivity) && (
            <p className="text-xs text-green-700">The budget line and activity code are filled in from this activity when you submit.</p>
          )}
        </div>

        {/* Estimated Budget */}
        <FormField
          control={control}
          name="estimated_budget"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="flex items-center gap-2">
                <DollarSignIcon className="h-4 w-4 text-yellow-600" />
                Estimated Budget (filled in from the travel allowance when left at 0)
              </FormLabel>
              <FormControl>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-500 text-sm">
                    ₦
                  </span>
                  <Input
                    type="number"
                    placeholder="0"
                    className="pl-8"
                    {...field}
                    onChange={(e) => field.onChange(e.target.value ? Number(e.target.value) : 0)}
                  />
                </div>
              </FormControl>
              <FormMessage />
              {estimatedBudget > 0 && (
                <p className="text-sm text-gray-600">
                  Estimated budget: ₦{estimatedBudget.toLocaleString()}
                </p>
              )}
            </FormItem>
          )}
        />

        {/* Special Requirements */}
        <FormField
          control={control}
          name="special_requirements"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Special Requirements (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Any special arrangements, equipment, permits, or other requirements for this visit"
                  className="min-h-[100px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Additional Comments */}
        <FormField
          control={control}
          name="comments"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Additional Comments (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  placeholder="Any other information, context, or notes about this travel request"
                  className="min-h-[100px]"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Information Notes */}
        <div className="bg-gray-50 p-3 rounded-lg border">
          <h4 className="font-medium text-gray-900 mb-2">Additional Information Guidelines</h4>
          <ul className="text-sm text-gray-700 space-y-1 list-disc ml-4">
            <li>
              <strong>Project Association:</strong> Link this visit to a specific project for tracking and reporting
            </li>
            <li>
              <strong>Estimated Budget:</strong> Provide your best estimate for comparison with calculated travel costs
            </li>
            <li>
              <strong>Special Requirements:</strong> Include any unique needs like equipment, permits, or special arrangements
            </li>
            <li>
              <strong>Comments:</strong> Share any context that might be helpful for reviewers and approvers
            </li>
          </ul>
        </div>

        {/* Budget Comparison */}
        {estimatedBudget > 0 && (
          <div className="bg-yellow-50 p-3 rounded-lg border border-yellow-200">
            <h4 className="font-medium text-yellow-900 mb-2">Budget Note</h4>
            <p className="text-sm text-yellow-800">
              Your estimated budget of ₦{estimatedBudget.toLocaleString()} will be compared with the calculated
              travel fees. Significant differences may require additional explanation during the review process.
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default AdditionalInfoSection;