"use client";

import { programsFormHelp } from "@/content/fieldHelp/programs";
import { InfoTip } from "@/components/ui/info-tip";
import { useRouter, usePathname } from "next/navigation";
import FormButton from "@/components/FormButton";
import { Button } from "@/components/ui/button";
import FundRequstLayout from "./Layout";
import React, { useMemo } from "react";
import { SubmitHandler, useFieldArray, useForm } from "react-hook-form";
import { Form } from "@/components/ui/form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  FundRequestActivitySchema,
  TFundRequestActivityFormValues,
} from "@/features/programs/types/program-validator";
import { zodResolver } from "@hookform/resolvers/zod";
import FormInput from "@/components/FormInput";
import FormSelect from "@/components/FormSelect";
import { useGetAllCostCategoriesManager } from "@/features/modules/controllers/finance/costCategoryController";
import { useGetFundRequestWorkPlanBalance } from "@/features/programs/controllers/fundRequestController";
import ActivityBulkImport from "../ActivityBulkImport";
import { Copy, Trash2 } from "lucide-react";

const FundSummary: React.FC = () => {
  const router = useRouter();
  const pathname = usePathname();

  const form = useForm<TFundRequestActivityFormValues>({
    resolver: zodResolver(FundRequestActivitySchema),
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "activities",
  });

  const { data: costCategory, refetch: refetchCategories } = useGetAllCostCategoriesManager({
    page: 1,
    size: 2000000,
  });

  const categoriesData = (costCategory as any)?.data?.results || (costCategory as any)?.results || [];

  const costCategoryOptions = categoriesData.map(
    ({ name, id }: any) => ({
      label: name,
      value: id,
    })
  );

  // Header saved by step 1 (project, financial year, start month, period, currency)
  const header = useMemo(
    () => JSON.parse(typeof window !== "undefined" ? localStorage.getItem("programFundRequest") || "{}" : "{}"),
    []
  );
  const { data: workPlanBalance, isLoading: isBalanceLoading } = useGetFundRequestWorkPlanBalance({
    project: header.project,
    financial_year: header.financial_year,
    month: header.month,
    period_months: header.period_months || "1",
  });
  const workPlanActivities = workPlanBalance?.activities || [];
  const balanceById = useMemo(
    () => new Map(workPlanActivities.map((a) => [a.work_plan_activity_id, a])),
    [workPlanActivities]
  );
  const workPlanOptions = workPlanActivities.map((a) => ({
    label: `${a.activity_number ?? ""} ${a.activity ?? ""}`.trim(),
    value: a.work_plan_activity_id,
  }));
  const naira = (v: string | number) =>
    `₦${Number(v || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

  const onPickWorkPlanActivity = (index: number, id: string) => {
    const a = balanceById.get(id);
    if (!a) return;
    form.setValue(`activities.${index}.activity_description`, `${a.activity_number ?? ""} ${a.activity ?? ""}`.trim());
    if (!header.currency || header.currency === "NGN") {
      form.setValue(`activities.${index}.unit_cost`, Number(a.unit_cost_ngn) || 0);
    }
  };

  const { handleSubmit } = form;

  const onSubmit: SubmitHandler<TFundRequestActivityFormValues> = async ({
    activities,
  }) => {
    const programFundRequest = JSON.parse(
      typeof window !== 'undefined' ? localStorage.getItem("programFundRequest") || "{}" : "{}"
    );

    const payload = {
      ...programFundRequest,
      activities,
    };

    if (typeof window !== 'undefined') {
      localStorage.setItem("programFundRequest", JSON.stringify(payload));
    }

    let path = pathname || "";

    path = path.substring(0, path.lastIndexOf("/"));

    path += "/preview";

    router.push(path);
  };

  return (
    <FundRequstLayout>
      <Form {...form}>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className='mb-4 rounded-lg border bg-gray-50 p-3 text-sm text-gray-700'>
            {isBalanceLoading
              ? "Loading the project's work plan…"
              : workPlanActivities.length > 0
                ? <>Period: <strong>{workPlanBalance?.period_label}</strong>. Pick a work plan activity on each line to draw on its budget; the line cannot exceed what that activity has available for the period (planned for these months, less what is already requested or spent).</>
                : "No work plan found for this project and financial year — lines are entered without a work plan activity."}
          </div>
          <Table className='border rounded-xl'>
            <TableHeader>
              <TableRow>
                {workPlanActivities.length > 0 && (
                  <TableHead className='w-[260px]'>Work Plan Activity</TableHead>
                )}
                <TableHead className='w-[300px]'>
                  Description of Activity
                </TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>
                  <span className='inline-flex items-center gap-1'>
                    Unit Cost
                    <InfoTip label='Unit Cost' content={programsFormHelp.frUnitCost} />
                  </span>
                </TableHead>

                <TableHead>
                  <span className='inline-flex items-center gap-1'>
                    Frequency
                    <InfoTip label='Frequency' content={programsFormHelp.frFrequency} />
                  </span>
                </TableHead>
                <TableHead>
                  <span className='inline-flex items-center gap-1'>
                    Cost Category
                    <InfoTip label='Cost Category' content={programsFormHelp.frCostCategory} />
                  </span>
                </TableHead>
                <TableHead>Comment</TableHead>
                <TableHead className="w-[120px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fields.map((field, index) => (
                <TableRow key={field.id}>
                  {workPlanActivities.length > 0 && (
                    <TableCell>
                      <FormSelect
                        name={`activities.${index}.work_plan_activity`}
                        placeholder='Not from work plan'
                        options={workPlanOptions}
                        onValueChange={(v) => onPickWorkPlanActivity(index, v)}
                      />
                      {(() => {
                        const a = balanceById.get(form.watch(`activities.${index}.work_plan_activity`) || "");
                        if (!a) return null;
                        const row = form.watch(`activities.${index}`);
                        const asked = (Number(row?.unit_cost) || 0) * (Number(row?.quantity) || 0) * (Number(row?.frequency) || 0);
                        const over = (!header.currency || header.currency === "NGN") && asked > Number(a.available_ngn);
                        return (
                          <p className={`mt-1 text-xs ${over ? "text-red-600" : "text-gray-500"}`}>
                            Available {naira(a.available_ngn)} · planned {naira(a.period_budget_ngn)} · requested {naira(a.requested_ngn)} · spent {naira(a.spent_ngn)}
                            {over && " — this line exceeds the available balance"}
                          </p>
                        );
                      })()}
                    </TableCell>
                  )}
                  <TableCell>
                    <FormInput
                      id='activity_description'
                      name={`activities.${index}.activity_description`}
                      placeholder=''
                    />
                  </TableCell>
                  <TableCell>
                    <FormInput
                      id='quantity'
                      name={`activities.${index}.quantity`}
                      placeholder=''
                    />
                  </TableCell>

                  <TableCell>
                    <FormInput
                      id='unit_cost'
                      name={`activities.${index}.unit_cost`}
                      placeholder=''
                    />
                  </TableCell>

                  <TableCell>
                    <FormInput
                      id='frequency'
                      name={`activities.${index}.frequency`}
                      placeholder=''
                    />
                  </TableCell>
                  <TableCell>
                    <FormSelect
                      id='category'
                      name={`activities.${index}.category`}
                      placeholder='Select Cost Category'
                      options={costCategoryOptions}
                    />
                  </TableCell>
                  <TableCell>
                    <FormInput
                      id='comment'
                      name={`activities.${index}.comment`}
                      placeholder=''
                    />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          // Duplicate this activity
                          const currentActivity = form.getValues(`activities.${index}`);
                          append({
                            activity_description: currentActivity.activity_description,
                            quantity: Number(currentActivity.quantity) || 1,
                            unit_cost: Number(currentActivity.unit_cost) || 0,
                            frequency: Number(currentActivity.frequency) || 1,
                            comment: currentActivity.comment,
                            category: currentActivity.category,
                            work_plan_activity: currentActivity.work_plan_activity,
                          });
                        }}
                        title="Duplicate activity"
                      >
                        <Copy size={14} />
                      </Button>
                      {fields.length > 1 && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => remove(index)}
                          title="Remove activity"
                        >
                          <Trash2 size={14} />
                        </Button>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {/* Bulk Import and Quick Actions */}
          <ActivityBulkImport
            onImport={(activities) => {
              // Map category names to category IDs
              const categories = (costCategory as any)?.data?.results || (costCategory as any)?.results || [];
              const categoryMap = new Map(
                categories.map((cat: any) => [
                  cat.name.toLowerCase(),
                  cat.id
                ])
              );

              // Map imported activities to the expected format with category IDs
              const mappedActivities = activities.map(activity => {
                const categoryId = categoryMap.get(activity.category.toLowerCase()) || activity.category || "";

                return {
                  activity_description: activity.activity_description,
                  quantity: Number(activity.quantity) || 1, // Convert to number for form handling
                  unit_cost: Number(activity.unit_cost) || 0, // Convert to number for form handling
                  frequency: Number(activity.frequency) || 1, // Convert to number for form handling
                  comment: activity.comment,
                  category: String(categoryId), // Now using category ID instead of name
                };
              });

              // Append all activities at once
              mappedActivities.forEach(activity => append(activity));
            }}
            categories={((costCategory as any)?.data?.results || (costCategory as any)?.results || []).map((cat: any) => ({
              id: cat.id,
              name: cat.name
            }))}
            onCategoriesCreated={() => {
              // Refetch categories after new ones are created
              refetchCategories();
            }}
            onAddMultiple={(count) => {
              // Add multiple empty rows
              for (let i = 0; i < count; i++) {
                append({
                  activity_description: "",
                  quantity: 1, // Default to 1 for numeric validation
                  unit_cost: 0, // Default to 0 for numeric validation
                  frequency: 1, // Default to 1 for numeric validation
                  comment: "",
                  category: "",
                });
              }
            }}
            existingActivities={fields.map((field, index) => ({
              activity_description: form.watch(`activities.${index}.activity_description`) || "",
              quantity: form.watch(`activities.${index}.quantity`) || "",
              unit_cost: form.watch(`activities.${index}.unit_cost`) || "",
              frequency: form.watch(`activities.${index}.frequency`) || "",
              comment: form.watch(`activities.${index}.comment`) || "",
              category: form.watch(`activities.${index}.category`) || "",
            }))}
          />

          <Button
            type='button'
            variant='outline'
            className='text-yellow-darker w-[250px] mt-5'
            onClick={() =>
              append({
                activity_description: "",
                quantity: 1, // Default to 1 for numeric validation
                unit_cost: 0, // Default to 0 for numeric validation
                frequency: 1, // Default to 1 for numeric validation
                comment: "",
                category: "",
              })
            }
          >
            {fields.length > 0 ? "Click to add another" : "Add summary"}
          </Button>

          <div className='flex justify-end gap-5 pt-24'>
            <FormButton
              onClick={() => router.back()}
              type='button'
              className='bg-brand-light text-primary dark:text-gray-500'
            >
              Back
            </FormButton>

            <FormButton type='submit'>Next</FormButton>
          </div>
        </form>
      </Form>
    </FundRequstLayout>
  );
};

export default FundSummary;
