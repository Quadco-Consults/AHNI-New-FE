"use client";

import { InfoTip } from "@/components/ui/info-tip";
import { financeFormHelp } from "@/content/fieldHelp/finance";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { StatusPill } from "@/components/ui/status-pill";
import { ALLOWABILITY, useCostAllowabilityRules } from "../../controllers/costAllowabilityController";
import { apiMessage, naira } from "../../utils/financeApi";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  useCreateBudgetLine,
  useGetCostInputs,
} from "../../controllers/classificationsController";
import {
  BudgetLine,
  BudgetLineFormData,
} from "../../types/classification.types";

const budgetLineSchema = z.object({
  name: z.string().min(1, "Name is required"),
  code: z.string().min(1, "Code is required"),
  description: z.string().optional(),
  cost_input: z.string().min(1, "Cost Input is required"),
  account_code: z.string().optional(),
  gl_account: z.string().optional(),
  is_active: z.boolean().default(true),
  allowability_rule: z.string().nullable().optional(),
});

interface BudgetLineFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  budgetLine?: BudgetLine;
  mode: "create" | "edit";
}

export default function BudgetLineForm({
  open,
  onOpenChange,
  budgetLine,
  mode,
}: BudgetLineFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { createBudgetLine, isLoading: isCreating } = useCreateBudgetLine();
  const queryClient = useQueryClient();
  const { data: rules = [] } = useCostAllowabilityRules();

  // Fetch Cost Inputs for the dropdown
  const { data: costInputsData } = useGetCostInputs({
    page: 1,
    page_size: 1000,
    is_active: true,
  });

  const costInputs = costInputsData?.data?.results || [];

  const form = useForm<BudgetLineFormData>({
    resolver: zodResolver(budgetLineSchema),
    defaultValues: {
      name: budgetLine?.name || "",
      code: budgetLine?.code || "",
      description: budgetLine?.description || "",
      cost_input:
        typeof budgetLine?.cost_input === "string"
          ? budgetLine.cost_input
          : budgetLine?.cost_input?.id || "",
      account_code: budgetLine?.account_code || "",
      gl_account: budgetLine?.gl_account || "",
      is_active: budgetLine?.is_active ?? true,
      allowability_rule: budgetLine?.allowability_rule ?? null,
    },
  });

  // Load the line being edited each time the form opens
  useEffect(() => {
    if (!open) return;
    form.reset({
      name: budgetLine?.name || "",
      code: budgetLine?.code || "",
      description: budgetLine?.description || "",
      cost_input: typeof budgetLine?.cost_input === "string" ? budgetLine.cost_input : budgetLine?.cost_input?.id || "",
      account_code: budgetLine?.account_code || "",
      gl_account: budgetLine?.gl_account || "",
      is_active: budgetLine?.is_active ?? true,
      allowability_rule: budgetLine?.allowability_rule ?? null,
    });
  }, [open, budgetLine]); // eslint-disable-line react-hooks/exhaustive-deps
  const chosenRule = rules.find((r) => r.id === form.watch("allowability_rule"));

  const onSubmit = async (data: BudgetLineFormData) => {
    setIsSubmitting(true);
    try {
      if (mode === "create") {
        await createBudgetLine({ ...data, allowability_rule: data.allowability_rule || null });
        toast.success("Budget Line created successfully");
      } else if (budgetLine?.id) {
        try {
          await AxiosWithToken.patch(`finance/budget-lines/${budgetLine.id}/`, {
            ...data,
            allowability_rule: data.allowability_rule || null,
          });
        } catch (e) {
          throw new Error(apiMessage(e, "The budget line could not be updated."));
        }
        queryClient.invalidateQueries({ queryKey: ["budget-lines"] });
        toast.success("Budget Line updated successfully");
      }
      form.reset();
      onOpenChange(false);
    } catch (error: any) {
      // Handle specific 404 error for missing backend endpoint
      if (error?.message?.includes('HTTP 404') || error?.message?.includes('Not Found')) {
        toast.error("Budget line operation is temporarily unavailable. The backend service is being deployed. Please try again in a few minutes.");
      } else {
        toast.error(error?.message || "Something went wrong");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const isLoading = isSubmitting || isCreating;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Create Budget Line" : "Edit Budget Line"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Add a new budget line under a cost input."
              : "Update the budget line details."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="cost_input"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center gap-1">
                    <FormLabel info={false}>Cost Input *</FormLabel>
                    <InfoTip label="Cost Input" content={financeFormHelp.budgetLineParent} />
                  </div>
                  <Select
                    onValueChange={field.onChange}
                    defaultValue={field.value}
                    disabled={isLoading}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Select Cost Input" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {costInputs.map((input) => (
                        <SelectItem key={input.id} value={input.id}>
                          {input.code} - {input.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Name *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter budget line name"
                      {...field}
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="code"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Code *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Enter budget line code"
                      {...field}
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="account_code"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center gap-1">
                    <FormLabel info={false}>Account Code</FormLabel>
                    <InfoTip label="Account Code" content={financeFormHelp.budgetLineAccountCode} />
                  </div>
                  <FormControl>
                    <Input
                      placeholder="Enter account code"
                      {...field}
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="gl_account"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center gap-1">
                    <FormLabel info={false}>GL Account</FormLabel>
                    <InfoTip label="GL Account" content={financeFormHelp.budgetLineGlAccount} />
                  </div>
                  <FormControl>
                    <Input
                      placeholder="Enter GL account"
                      {...field}
                      disabled={isLoading}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Description</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Enter description (optional)"
                      {...field}
                      disabled={isLoading}
                      rows={3}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="allowability_rule"
              render={({ field }) => (
                <FormItem>
                  <FormLabel info={false}>Allowability rule</FormLabel>
                  <Select
                    onValueChange={(v) => field.onChange(v === "none" ? null : v)}
                    value={field.value || "none"}
                    disabled={isLoading}
                  >
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Choose the cost rule" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="none">Not tagged</SelectItem>
                      {rules.map((r) => (
                        <SelectItem key={r.id} value={r.id}>
                          {r.name} ({ALLOWABILITY[r.status]?.label || r.status})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {chosenRule ? (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <StatusPill label={ALLOWABILITY[chosenRule.status]?.label || chosenRule.status} tone={ALLOWABILITY[chosenRule.status]?.tone || "gray"} />
                      {chosenRule.status === "PRIOR_APPROVAL" && (
                        <span>
                          Needs prior approval{chosenRule.prior_approval_from ? ` from ${naira(chosenRule.prior_approval_from)}` : ""} by {chosenRule.approver || "AHNi Management"}.
                        </span>
                      )}
                      {chosenRule.status === "UNALLOWABLE" && <span>Costs on this line can't be charged to a grant.</span>}
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      Which <Link href="/dashboard/finance/cost-rules" className="underline">cost rule</Link> applies to spending on this line.
                    </p>
                  )}
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="is_active"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm">
                  <div className="space-y-0.5">
                    <FormLabel>Active Status</FormLabel>
                    <div className="text-sm text-gray-600">
                      Enable or disable this budget line
                    </div>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isLoading}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            <div className="flex justify-end space-x-2 pt-4">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isLoading}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={isLoading}>
                {isLoading ? "Saving..." : mode === "create" ? "Create" : "Update"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}