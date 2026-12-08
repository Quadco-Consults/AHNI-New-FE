"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import FormButton from "@/components/FormButton";
import FormInput from "@/components/FormInput";
import FormSelect from "@/components/FormSelect";
import FormTextArea from "@/components/FormTextArea";
import Card from "@/components/Card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Label } from "@/components/ui/label";
import MultiSelectFormField from "@/components/ui/multiselect";
import { useFieldArray, useForm } from "react-hook-form";
import { useRouter, useSearchParams } from "next/navigation";
import React, { useEffect, useState } from "react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import AddSquareIcon from "@/components/icons/AddSquareIcon";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { MinusCircle } from "lucide-react";

// Import controllers
import { useGetAllUsers, useGetUserProfile } from "@/features/auth/controllers/userController";
import { useGetAllActivityPlans } from "@/features/programs/controllers/activityPlanController";
import { useGetAllItems } from "@/features/modules/controllers/config/itemController";
import { useCreateActivityMemo, useUpdateActivityMemo, ActivityMemo } from "@/features/procurement/controllers/activityMemoController";
import { SampleMemoSchema } from "@/features/procurement/types/procurement-validator";
import ExpensesForm from "@/features/procurement/components/purchase-request/activity-memo/form/ExpensesForm";
import CostSheetPanel, { CostSheetLine } from "./CostSheetPanel";
import { useGetAllModules } from "@/features/modules/controllers/project/moduleController";

// Import master config API hooks (unrestricted)
import {
  useGetFCONumbersDropdown,
  useGetBudgetLinesDropdown,
  useGetCostCategoriesDropdown,
  useGetCostGroupingsDropdown,
  useGetCostInputsDropdown,
  useGetFundingSourcesDropdown,
  useGetInterventionAreasDropdown
} from "@/features/modules/controllers/config/allConfigController";
import { FieldLabel } from '@/components/ui/info-tip';
import { procurementFormHelp } from '@/content/fieldHelp/procurement';
import { useApprovalPeople, withSavedApprovalOptions } from "@/features/auth/controllers/useApprovalPeople";

interface CreateActivityMemoFormProps {
  editMode?: boolean;
  existingData?: ActivityMemo;
  memoId?: string;
}

const CreateActivityMemoForm = ({ editMode = false, existingData, memoId }: CreateActivityMemoFormProps = {}) => {
  const router = useRouter();
  // Started from "Create with Activity Memo": the memo comes with a purchase request for its
  // procurement items, filled straight after the memo is saved.
  const withPurchaseRequest = useSearchParams()?.get("with_pr") === "1" && !editMode;
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [costSheetLines, setCostSheetLines] = useState<CostSheetLine[]>([]);

  // Fetch all required data
  const { data: users } = useGetAllUsers({ page: 1, size: 2000000 });
  const { data: profile } = useGetUserProfile();
  const { data: activites } = useGetAllActivityPlans({ page: 1, size: 2000000 });
  const { data: items } = useGetAllItems({ page: 1, size: 2000000 });

  // Fetch modules
  const modulesQuery = useGetAllModules({
    page: 1,
    size: 2000000,
    search: "",
    enabled: true,
  });
  const modulesData = modulesQuery?.data;
  const modulesLoading = modulesQuery?.isLoading ?? false;
  const modulesError = modulesQuery?.error;
  const isModulesError = modulesQuery?.isError ?? false;

  // Use master config API for dropdown data (bypasses permission filtering)
  const { data: fco, isLoading: isFcoLoading, error: fcoError } = useGetFCONumbersDropdown();
  const { data: budgetLines, isLoading: isBudgetLinesLoading, error: budgetLinesError } = useGetBudgetLinesDropdown();
  const { data: costCategories, isLoading: isCostCategoriesLoading, error: costCategoriesError } = useGetCostCategoriesDropdown();
  const { data: costGroupings, isLoading: isCostGroupingsLoading, error: costGroupingsError } = useGetCostGroupingsDropdown();
  const { data: costInput, isLoading: isCostInputLoading, error: costInputError } = useGetCostInputsDropdown();
  const { data: fundingSource, isLoading: isFundingSourceLoading, error: fundingSourceError } = useGetFundingSourcesDropdown();
  const { data: interventions, isLoading: isInterventionsLoading, error: interventionsError } = useGetInterventionAreasDropdown();

  const { createActivityMemo, isLoading: isCreating } = useCreateActivityMemo();
  const { updateActivityMemo, isLoading: isUpdating } = useUpdateActivityMemo(memoId || '');

  // Format options
  const usersOptions = React.useMemo(() =>
    (users as any)?.data?.results?.map(({ first_name, last_name, id }: any) => ({
      name: `${first_name || ''} ${last_name || ''}`.trim() || 'Unnamed User',
      id,
    })) || [], [users]);

  const usersOptionsFn = React.useMemo(() =>
    (users as any)?.data?.results?.map(({ first_name, last_name, id }: any) => ({
      label: `${first_name || ''} ${last_name || ''}`.trim() || 'Unnamed User',
      value: id,
    })) || [], [users]);

  const activitiesOptions = React.useMemo(() => {
    const rawResults = (activites as any)?.data?.results || [];
    const sortedActivities = rawResults.sort((a: any, b: any) => {
      if (a.is_memo_required && !b.is_memo_required) return -1;
      if (!a.is_memo_required && b.is_memo_required) return 1;
      return (a.activity_code || '').localeCompare(b.activity_code || '');
    });

    // "BL 290.1 · Drop In Clinics operational cost · GC-7 NTHRIP – 2025/2026": the same activity number
    // exists in several work plans, so the project and year are part of the label (and searchable).
    // Several activity plan entries can point at the same work plan activity (one per monthly/activity
    // plan upload), so the label ends with what tells them apart: the entry's own name and its date.
    const day = (d?: string) => {
      const t = d ? new Date(d) : null;
      return t && !isNaN(t.getTime())
        ? t.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
        : "";
    };
    return sortedActivities.map((a: any) => {
      const wording = a.work_plan_activity_name || a.activity_name || a.activity_description;
      const ownName = a.activity_name && a.activity_name !== wording ? a.activity_name : "";
      const when = a.start_date ? `from ${day(a.start_date)}` : a.created_datetime ? `added ${day(a.created_datetime)}` : "";
      const tail = [ownName, when].filter(Boolean).join(", ");
      const parts = [
        a.work_plan_activity_identifier || a.activity_code,
        wording,
        a.work_plan_title,
      ].filter(Boolean);
      return {
        label: `${parts.join(' · ')}${tail ? ` (${tail})` : ''}${a.is_memo_required ? ' ✓' : ''}`,
        value: a.id,
      };
    });
  }, [activites]);

  // Format master config API data
  const fcoOptions = React.useMemo(() => {
    if (!fco || fco.length === 0) {
      console.log('FCO Numbers: Empty or loading...', { hasData: !!fco, count: fco?.length || 0 });
      return [];
    }
    return fco.map((item: any) => ({
      id: item.id,
      name: item.display || item.name || item.fco_number || item.code || 'Unnamed FCO'
    }));
  }, [fco]);

  const budgetLinesOptions = React.useMemo(() => {
    if (!budgetLines || budgetLines.length === 0) {
      console.log('Budget Lines: Empty or loading...', { hasData: !!budgetLines, count: budgetLines?.length || 0 });
      return [];
    }
    return budgetLines.map((item: any) => ({
      id: item.id,
      name: item.name || item.budget_line_name || 'Unnamed Budget Line'
    }));
  }, [budgetLines]);

  const costCategoriesOptions = React.useMemo(() => {
    if (!costCategories || costCategories.length === 0) {
      console.log('Cost Categories: Empty or loading...', { hasData: !!costCategories, count: costCategories?.length || 0 });
      return [];
    }
    return costCategories.map((item: any) => ({
      id: item.id,
      name: item.name || item.code || 'Unnamed Cost Category'
    }));
  }, [costCategories]);

  const costGroupingsOptions = React.useMemo(() => {
    if (!costGroupings || costGroupings.length === 0) {
      console.log('Cost Groupings: Empty or loading...', { hasData: !!costGroupings, count: costGroupings?.length || 0 });
      return [];
    }
    return costGroupings.map((item: any) => ({
      id: item.id,
      name: item.name || item.code || 'Unnamed Cost Grouping'
    }));
  }, [costGroupings]);

  const costInputOptions = React.useMemo(() => {
    if (!costInput || costInput.length === 0) {
      console.log('Cost Inputs: Empty or loading...', { hasData: !!costInput, count: costInput?.length || 0 });
      return [];
    }
    return costInput.map((item: any) => ({
      id: item.id,
      name: item.name || item.cost_input_name || 'Unnamed Cost Input'
    }));
  }, [costInput]);

  const fundingSourceOptions = React.useMemo(() => {
    if (!fundingSource || fundingSource.length === 0) {
      console.log('Funding Sources: Empty or loading...', { hasData: !!fundingSource, count: fundingSource?.length || 0 });
      return [];
    }
    return fundingSource.map((item: any) => ({
      id: item.id,
      name: item.name || item.funding_source_name || 'Unnamed Funding Source'
    }));
  }, [fundingSource]);

  const interventionsOptions = React.useMemo(() => {
    if (!interventions || interventions.length === 0) {
      console.log('Intervention Areas: Empty or loading...', { hasData: !!interventions, count: interventions?.length || 0 });
      return [];
    }
    return interventions.map((item: any) => ({
      id: item.id,
      name: item.code || item.name || 'Unnamed Intervention Area'
    }));
  }, [interventions]);

  // Module options - show ALL modules
  const modulesOptions = React.useMemo(() => {
    const rawResults = (modulesData as any)?.results || (modulesData as any)?.data?.results || [];

    // Show all modules regardless of budget line selection
    const allOptions = rawResults.map(({ name, id }: any) => ({
      id,
      name,
    }));

    return allOptions;
  }, [modulesData]);

  // Debug modules data (only log once when data changes)
  React.useEffect(() => {
    if (!modulesLoading && modulesData) {
      const rawResults = (modulesData as any)?.results || (modulesData as any)?.data?.results || [];
      console.log('MODULES: Loaded', rawResults.length, 'modules:', rawResults.map((m: any) => m.name).join(", "));
    }
  }, [modulesData, modulesLoading]);

  const itemsOptions = React.useMemo(() =>
    (items as any)?.data?.results?.map(({ name, id, uom }: any) => ({
      label: name,
      value: id,
      uom: uom,
    })) || [], [items]);

  const itemsLookup = React.useMemo(() =>
    (items as any)?.data?.results?.reduce((acc: any, item: any) => {
      acc[item.id] = item;
      return acc;
    }, {}) || {}, [items]);

  // Form persistence
  const FORM_STORAGE_KEY = 'standalone_activity_memo_form';

  const loadSavedFormData = () => {
    // Check if we're on the client side
    if (typeof window === 'undefined') return null;

    try {
      const savedData = localStorage.getItem(FORM_STORAGE_KEY);
      if (savedData) {
        const parsedData = JSON.parse(savedData);
        if (parsedData && typeof parsedData === 'object') {
          return {
            ...parsedData,
            fconumber: Array.isArray(parsedData.fconumber) ? parsedData.fconumber : [],
            modules: Array.isArray(parsedData.modules) ? parsedData.modules : (Array.isArray(parsedData.module) ? parsedData.module : []),
            intervention_areas: Array.isArray(parsedData.intervention_areas) ? parsedData.intervention_areas : [],
            budget_line: Array.isArray(parsedData.budget_line) ? parsedData.budget_line : [],
            cost_categories: Array.isArray(parsedData.cost_categories) ? parsedData.cost_categories : [],
            cost_input: Array.isArray(parsedData.cost_input) ? parsedData.cost_input : [],
            funding_source: Array.isArray(parsedData.funding_source) ? parsedData.funding_source : [],
            copy: Array.isArray(parsedData.copy) ? parsedData.copy : [],
            through: Array.isArray(parsedData.through) ? parsedData.through : [],
            expenses: Array.isArray(parsedData.expenses) ? parsedData.expenses : [],
          };
        }
      }
    } catch (error) {
      console.error('Error loading saved form data:', error);
      if (typeof window !== 'undefined') {
        localStorage.removeItem(FORM_STORAGE_KEY);
      }
    }
    return null;
  };

  // A draft left from an earlier visit is only restored when the user asks for it.
  const [pendingDraft, setPendingDraft] = useState<any>(() => (editMode ? null : loadSavedFormData()));
  // Set once the memo is saved, so a pending auto-save can't bring the draft back.
  const savedRef = React.useRef(false);

  const form = useForm<z.infer<typeof SampleMemoSchema>>({
    resolver: zodResolver(SampleMemoSchema),
    defaultValues: editMode && existingData ? {
      activity: existingData.activity || "",
      subject: existingData.subject || "",
      requested_date: existingData.requested_date || "",
      fconumber: existingData.fconumber || [],
      modules: (existingData as any).modules || (existingData as any).module || [],
      intervention_areas: existingData.intervention_areas || [],
      budget_line: existingData.budget_line || [],
      cost_categories: existingData.cost_categories || [],
      cost_grouping: (existingData as any).cost_grouping || [],
      cost_input: existingData.cost_input || [],
      funding_source: existingData.funding_source || [],
      comment: existingData.comment || "",
      // Extract user IDs from *_details if copy/through are empty
      copy: (existingData as any).copy?.length > 0
        ? (existingData as any).copy
        : (existingData as any).reviewed_by_details?.map((r: any) => r.user_id) || [],
      approved_by: (existingData as any).approved_by || (existingData as any).approved_by_details?.user_id || "",
      created_by: (existingData as any).created_by || (existingData as any).created_by_details?.user_id || "",
      through: (existingData as any).through?.length > 0
        ? (existingData as any).through
        : (existingData as any).authorised_by_details?.map((a: any) => a.user_id) || [],
      expenses: existingData.expenses?.map((exp: any) => ({
        item: exp.item_detail?.id || exp.item || "",
        description: exp.description || "",
        cost_sheet_line: exp.cost_sheet_line || "",
        is_procurement: exp.is_procurement !== false,
        expense_type: exp.is_service ? "SERVICE" : "GOODS",
        is_service: exp.is_service || false,
        quantity: exp.quantity || "",
        unit_cost: exp.unit_cost || "",
        duration: exp.duration || 1,
        duration_unit: exp.duration_unit || "month",
        num_of_facility: exp.num_of_facility || 1,
        frequency: exp.frequency || 1,
        uom: exp.uom || exp.item_detail?.uom || "",
        total_cost: exp.total_cost || 0,
      })) || [],
    } : {
      activity: "",
      subject: "",
      requested_date: "",
      fconumber: [],
      modules: [],
      intervention_areas: [],
      budget_line: [],
      cost_categories: [],
      cost_grouping: [],
      cost_input: [],
      funding_source: [],
      comment: "",
      copy: [], // CC = Reviewers
      approved_by: "", // TO = Approver
      created_by: "",
      through: [], // Through = Authorizers
      expenses: [],
    },
  });

  const { control, handleSubmit, watch, setValue } = form;

  // Approval pickers: only users holding the matching approval authority
  // (backend users/reviewers|authorizers|approvers/).
  // Through = authoriser(s), CC = reviewer(s), TO / approved_by = approver.
  // Saved values are kept in the lists so edit screens still show them.
  const approvalPeople = useApprovalPeople();
  const toNameIdOptions = (opts: { label: string; value: string }[]) =>
    opts.map((o) => ({ name: o.label, id: o.value }));
  const throughOptions = toNameIdOptions(
    withSavedApprovalOptions(approvalPeople.authorizerOptions, (watch("through") as any) || [], usersOptionsFn)
  );
  const copyOptions = toNameIdOptions(
    withSavedApprovalOptions(approvalPeople.reviewerOptions, (watch("copy") as any) || [], usersOptionsFn)
  );
  const approvedByOptions = withSavedApprovalOptions(
    approvalPeople.approverOptions,
    [watch("approved_by") as any],
    usersOptionsFn
  );
  const watchedValues = watch();

  // Config hierarchy: the budget line is the parent of its modules and intervention areas, and the
  // cost grouping of its cost inputs. Once a parent is chosen, only its children are offered (when it
  // has links configured); anything already selected stays visible.
  const ids = (xs: any[] | undefined) => (xs || []).map((x: any) => String(x?.id ?? x));
  const selectedBudgetLines: string[] = watch("budget_line") || [];
  const selectedGroupings: string[] = (watch("cost_grouping") as string[]) || [];
  const linkedTo = (parents: any[] | undefined, selected: string[], rel: string): Set<string> | null => {
    if (!selected.length) return null;
    const chosen = (parents || []).filter((p: any) => selected.includes(String(p.id)));
    const linked = new Set(chosen.flatMap((p: any) => ids(p[rel])));
    return linked.size ? linked : null;
  };
  const narrow = (options: any[], allowed: Set<string> | null, selected: string[]) =>
    allowed ? options.filter((o: any) => allowed.has(String(o.id)) || selected.includes(String(o.id))) : options;

  const blKey = selectedBudgetLines.join(",");
  const groupingKey = selectedGroupings.join(",");
  const moduleScope = React.useMemo(() => linkedTo(budgetLines, selectedBudgetLines, "modules"), [budgetLines, blKey]);
  const areaScope = React.useMemo(() => linkedTo(budgetLines, selectedBudgetLines, "intervention_areas"), [budgetLines, blKey]);
  const inputScope = React.useMemo(() => {
    if (!selectedGroupings.length) return null;
    const linked = new Set<string>((costInput || []).filter((ci: any) => selectedGroupings.includes(String(ci.cost_grouping))).map((ci: any) => String(ci.id)));
    return linked.size ? linked : null;
  }, [costInput, groupingKey]);
  const visibleModules = narrow(modulesOptions, moduleScope, watch("modules") || []);

  // A budget line with a single linked module decides the module.
  useEffect(() => {
    if (moduleScope && moduleScope.size === 1 && !(form.getValues("modules") || []).length) {
      setValue("modules", Array.from(moduleScope));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moduleScope]);
  const visibleAreas = narrow(interventionsOptions, areaScope, watch("intervention_areas") || []);
  const visibleCostInputs = narrow(costInputOptions, inputScope, watch("cost_input") || []);

  // Clean up invalid cost_categories on mount
  useEffect(() => {
    const currentCostCategories = watchedValues.cost_categories || [];
    if (currentCostCategories.length > 0 && costCategoriesOptions.length > 0) {
      const validIds = currentCostCategories.filter((id: string) =>
        costCategoriesOptions.some((option: any) => option.id === id)
      );

      if (validIds.length !== currentCostCategories.length) {
        const invalidIds = currentCostCategories.filter((id: string) => !validIds.includes(id));
        console.warn(`Cleaning up ${invalidIds.length} invalid cost_category IDs:`, invalidIds);
        setValue('cost_categories', validIds);
      }
    }
  }, [costCategoriesOptions]); // Run when cost categories are loaded

  // Auto-save (disabled in edit mode, and while an older draft is waiting for restore/discard)
  useEffect(() => {
    if (editMode || pendingDraft || savedRef.current) return;

    const timeoutId = setTimeout(() => {
      // Only run on client side
      if (typeof window === 'undefined' || savedRef.current) return;

      try {
        const { created_by, ...userEntered } = watchedValues as any;
        const hasContent = Object.values(userEntered).some(value => {
          if (Array.isArray(value)) return value.length > 0;
          if (typeof value === 'string') return value.trim().length > 0;
          return false;
        });

        if (hasContent) {
          localStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(watchedValues));
        }
      } catch (error) {
        console.error('Error saving form data:', error);
      }
    }, 1000);

    return () => clearTimeout(timeoutId);
  }, [watchedValues, editMode, pendingDraft]);

  const restoreDraft = () => {
    prevActivityIdRef.current = pendingDraft?.activity || null;
    form.reset({ ...form.getValues(), ...pendingDraft, created_by: form.getValues("created_by") });
    setPendingDraft(null);
  };

  const discardDraft = () => {
    if (typeof window !== 'undefined') localStorage.removeItem(FORM_STORAGE_KEY);
    setPendingDraft(null);
  };

  const { fields, append, remove, replace } = useFieldArray({
    control,
    name: "expenses",
  });

  // fill the expenses from the activity's cost sheet (units x days x frequency x rate)
  const applyCostSheet = (lines: CostSheetLine[]) => {
    replace(
      lines.map((l) => ({
        item: "",
        description: l.description,
        cost_sheet_line: l.id,
        is_service: true,
        expense_type: "SERVICE",
        quantity: Number(l.units) || 1,
        duration: Number(l.days) || 1,
        duration_unit: "day",
        num_of_facility: 1,
        frequency: Number(l.frequency) || 1,
        unit_cost: Number(l.rate_ngn) || 0,
        uom: "",
        total_cost: Number(l.remaining_ngn) > 0 ? Math.min(Number(l.total_cost_ngn), Number(l.remaining_ngn)) : Number(l.total_cost_ngn),
      })) as any
    );
  };

  // Watch expenses for calculation
  const watchedExpenses = watch('expenses') || [];

  // Note: Individual expense calculations are handled by ExpensesForm component

  const calculateGrandTotal = () => {
    return watchedExpenses.reduce((sum: number, expense: any) => {
      const isService = expense?.is_service || false;
      let totalCost = 0;

      if (isService) {
        // For services: Total = Quantity × Days × # of Facilities × Frequency × Unit Cost
        const quantity = parseFloat(expense?.quantity || 0);
        const duration = parseFloat(expense?.duration || 1);
        const numOfFacility = parseFloat(expense?.num_of_facility || 1);
        const frequency = parseFloat(expense?.frequency || 1);
        const unitCost = parseFloat(expense?.unit_cost || 0);
        totalCost = quantity * duration * numOfFacility * frequency * unitCost;
      } else {
        // For regular items: Total = Quantity × Unit Cost
        const quantity = parseFloat(expense?.quantity || 0);
        const unitCost = parseFloat(expense?.unit_cost || 0);
        totalCost = quantity * unitCost;
      }

      return sum + totalCost;
    }, 0);
  };

  // Auto-set created_by to current user
  useEffect(() => {
    if (profile?.data?.id) {
      setValue('created_by', profile.data.id);
    }
  }, [profile, setValue]);

  const selectedActivityId = watch('activity');
  // In edit mode the saved values stand until the user picks a different activity.
  const prevActivityIdRef = React.useRef<string | null>(editMode ? (existingData?.activity || null) : null);

  // Everything the chosen activity implies, by link (not by name): its project's FCO, budget line,
  // cost category / grouping / input, intervention area, module and funding sources.
  useEffect(() => {
    if (!selectedActivityId || selectedActivityId === prevActivityIdRef.current) return;
    let cancelled = false;
    AxiosWithToken.get(`programs/plans/activity/${selectedActivityId}/context/`)
      .then((res) => {
        if (cancelled) return;
        const c = res.data?.data ?? res.data;
        if (!c) return;
        prevActivityIdRef.current = selectedActivityId;
        // Fill what the activity defines; a field it leaves empty keeps what the user picked.
        const fill = (field: any, ids: string[]) => ids.length && setValue(field, ids);
        const one = (x: any) => (x?.id ? [String(x.id)] : []);
        fill("fconumber", one(c.fco));
        fill("budget_line", one(c.budget_line));
        fill("modules", one(c.module));
        fill("intervention_areas", one(c.intervention_area));
        fill("cost_categories", one(c.cost_category));
        fill("cost_grouping", one(c.cost_grouping));
        fill("cost_input", one(c.cost_input));
        fill("funding_source", (c.funding_sources || []).map((f: any) => String(f.id)));
        // Subject as AHNi writes it: activity number and name (the user can still change it).
        if (!form.getValues("subject") && (c.activity_number || c.activity)) {
          setValue("subject", [c.activity_number, c.activity].filter(Boolean).join(" "));
        }
        toast.success("Filled from the activity", {
          description: `${c.project?.title ? c.project.title + ": " : ""}FCO, budget line and cost details. Check them before submitting.`,
          duration: 4000,
        });
      })
      .catch(() => {
        if (!cancelled) toast.error("Couldn't load this activity's details. Fill the financial fields manually.");
      });
    return () => {
      cancelled = true;
    };
  }, [selectedActivityId, setValue]);

  const onSubmit = async (data: z.infer<typeof SampleMemoSchema>) => {
    if (costSheetLines.length) {
      const problems = (data.expenses || []).flatMap((e: any, i: number) => {
        if (!e.cost_sheet_line) return [`Line ${i + 1}: pick it from the activity's cost sheet.`];
        if (e.is_procurement !== false && !e.item) return [`Line ${i + 1}: choose the item to buy, or mark it as an activity item.`];
        return [];
      });
      if (problems.length) {
        toast.error("Check the expense lines", { description: problems.join(" "), duration: 8000 });
        return;
      }
    }
    try {
      setIsSubmitting(true);

      // Filter out invalid cost_categories that no longer exist
      const validCostCategories = (data.cost_categories || []).filter((id: string) => {
        // Check if this ID exists in the current costCategoriesOptions
        const exists = costCategoriesOptions.some((option: any) => option.id === id);
        if (!exists) {
          console.warn(`Filtering out invalid cost_category ID: ${id}`);
        }
        return exists;
      });

      const activityMemoData = {
        // the memo's link to its activity (and through it the project, work plan and cost sheet)
        ...(data.activity ? { activity: data.activity } : {}),
        subject: data.subject,
        requested_date: data.requested_date,
        comment: data.comment,
        approved_by: data.approved_by, // TO = Final Approver
        created_by: data.created_by,
        reviewed_by: data.copy, // CC = Reviewers
        authorised_by: data.through, // Through = Authorizers
        fconumber: data.fconumber,
        modules: data.modules, // Use plural to match backend model
        intervention_areas: data.intervention_areas,
        budget_line: data.budget_line,
        cost_categories: validCostCategories, // Use filtered cost categories
        cost_grouping: data.cost_grouping || [],
        cost_input: data.cost_input,
        funding_source: data.funding_source,
        through: data.through, // Keep original field for backend compatibility
        copy: data.copy, // Keep original field for backend compatibility
        expenses: data.expenses,
      };

      if (editMode && memoId) {
        await updateActivityMemo(activityMemoData);
        toast.success("Activity Memo updated successfully!");
        router.push(`/dashboard/procurement/activity-memo/${memoId}`);
      } else {
        const created: any = await createActivityMemo(activityMemoData);
        savedRef.current = true;
        const newMemoId = created?.data?.id ?? created?.id;
        const toBuy = (data.expenses || []).filter((e: any) => e?.is_procurement !== false).length;
        if (typeof window !== 'undefined') {
          localStorage.removeItem(FORM_STORAGE_KEY);
        }
        if (withPurchaseRequest && newMemoId && toBuy > 0) {
          toast.success("Activity Memo saved. Now the purchase request for its procurement items.");
          router.push(`/dashboard/procurement/purchase-request/create?request=${newMemoId}`);
        } else {
          toast.success(withPurchaseRequest && !toBuy
            ? "Activity Memo saved. It has no procurement items, so no purchase request is needed."
            : "Activity Memo created successfully!");
          router.push("/dashboard/procurement/activity-memo");
        }
      }
    } catch (error) {
      console.error(`Error ${editMode ? 'updating' : 'creating'} activity memo:`, error);
      const body = (error as any)?.response?.data;
      const lineErrors = body?.expenses ?? body?.errors?.expenses ?? body?.data?.expenses;
      toast.error(`Failed to ${editMode ? 'update' : 'create'} activity memo`, {
        description: Array.isArray(lineErrors) ? lineErrors.join(" ") : (error as any)?.message || undefined,
        duration: 8000,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card>
      <div className="p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">
          {editMode ? 'Edit Activity Memo' : 'Create Activity Memo'}
        </h2>
        {editMode && existingData && (
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4">
            <p className="text-sm text-blue-700">
              <strong>Editing:</strong> {existingData.subject} (Ref: {existingData.ref_number || 'N/A'})
            </p>
          </div>
        )}

        {withPurchaseRequest && (
          <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3 text-sm text-blue-800">
            This activity memo comes with a purchase request. After you save it, the purchase request form
            opens for its procurement items (activity items stay on the memo).
          </div>
        )}

        {pendingDraft && (
          <div className="mb-4 flex items-center justify-between gap-4 rounded-lg border border-amber-200 bg-amber-50 p-3">
            <p className="text-sm text-amber-800">
              You have an unsent memo draft from an earlier visit
              {pendingDraft.subject ? <>: <strong>{pendingDraft.subject}</strong></> : null}.
            </p>
            <div className="flex shrink-0 gap-2">
              <Button type="button" size="sm" variant="outline" onClick={discardDraft}>Discard</Button>
              <Button type="button" size="sm" onClick={restoreDraft}>Restore draft</Button>
            </div>
          </div>
        )}

        <Form {...form}>
          <form
            onSubmit={handleSubmit(onSubmit, (errs) => {
              const names: Record<string, string> = {
                copy: "CC (Reviewer)", through: "Through (Authorizer)", approved_by: "TO (Approver)",
                subject: "Subject", requested_date: "Requested Date", comment: "Comment",
                fconumber: "FCO Number", budget_line: "Budget Line", cost_categories: "Cost Category",
                cost_input: "Cost Input", funding_source: "Funding Source", intervention_areas: "Intervention Area",
                expenses: "Expense lines",
              };
              toast.error("Some required fields are missing", {
                description: Object.keys(errs).map((k) => names[k] || k).join(", "),
                duration: 8000,
              });
            })}
            className="flex flex-col gap-6"
          >

            {/* TO, Through, and CC */}
            <div className="grid grid-cols-3 gap-5">
              <div>
                <Label className="font-semibold">Through (Authorizer) <span className="text-red-500">*</span></Label>
                <FormField
                  control={control}
                  name="through"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <MultiSelectFormField
                          options={throughOptions}
                          defaultValue={field.value}
                          onValueChange={field.onChange}
                          placeholder="Select Through"
                          variant="inverted"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div>
                <Label className="font-semibold">CC (Reviewer) <span className="text-red-500">*</span></Label>
                <FormField
                  control={control}
                  name="copy"
                  render={({ field }) => (
                    <FormItem>
                      <FormControl>
                        <MultiSelectFormField
                          options={copyOptions}
                          defaultValue={field.value}
                          onValueChange={field.onChange}
                          placeholder="Select CC"
                          variant="inverted"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div>
                <FormSelect
                  label="TO"
                  name="approved_by"
                  info={procurementFormHelp.memoApprover}
                  required
                  placeholder="Select TO"
                  options={approvedByOptions}
                />
              </div>
            </div>

            {/* Activity and Subject */}
            <div className="grid grid-cols-2 gap-5">
              <FormSelect
                label="Activity"
                name="activity"
                placeholder="Select Activity"
                options={activitiesOptions}
              />
              <FormInput
                label="Subject"
                name="subject"
                required
                placeholder="Enter subject"
              />
            </div>

            {/* Requested Date */}
            <div className="grid grid-cols-2 gap-5">
              <FormInput
                label="Requested Date"
                name="requested_date"
                type="date"
                required
              />
            </div>

            {/* Financial Information */}
            <div className="bg-gray-50 p-4 rounded-lg space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">Financial Information</h3>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <FieldLabel className="font-semibold" info={procurementFormHelp.fco}>FCO Number</FieldLabel>
                  <FormField
                    control={control}
                    name="fconumber"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <MultiSelectFormField
                            options={fcoOptions}
                            defaultValue={field.value}
                            onValueChange={field.onChange}
                            placeholder="Select FCO Number"
                            variant="inverted"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <div>
                  <FieldLabel className="font-semibold" info={procurementFormHelp.budgetLine}>Budget Line <span className="text-red-500">*</span></FieldLabel>
                  <FormField
                    control={control}
                    name="budget_line"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <MultiSelectFormField
                            options={budgetLinesOptions}
                            defaultValue={field.value}
                            onValueChange={field.onChange}
                            placeholder="Select Budget Line"
                            variant="inverted"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div>
                  <FieldLabel className="font-semibold" info={procurementFormHelp.module}>Module</FieldLabel>
                  {modulesLoading ? (
                    <div className="p-4 text-center text-gray-500">Loading modules...</div>
                  ) : isModulesError ? (
                    <div className="p-4 text-center">
                      <p className="text-red-500 text-sm">Failed to load modules</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {modulesError?.message || 'API error - modules endpoint may not be available'}
                      </p>
                    </div>
                  ) : (
                    <FormField
                      control={control}
                      name="modules"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <MultiSelectFormField
                              options={visibleModules}
                              defaultValue={field.value}
                              onValueChange={field.onChange}
                              placeholder={modulesOptions.length === 0 ? 'No modules available' : 'Select Module'}
                              variant="inverted"
                            />
                          </FormControl>
                        </FormItem>
                      )}
                    />
                  )}
                  {!isModulesError && modulesOptions.length === 0 && !modulesLoading && (
                    <p className="text-amber-600 text-xs mt-1">
                      No modules found. Create modules in Dashboard → Programs → Modules.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-3 gap-5">
                <div>
                  <FieldLabel className="font-semibold" info={procurementFormHelp.costCategory}>Cost Category</FieldLabel>
                  <FormField
                    control={control}
                    name="cost_categories"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <MultiSelectFormField
                            options={costCategoriesOptions}
                            defaultValue={field.value}
                            onValueChange={field.onChange}
                            placeholder="Select Cost Category"
                            variant="inverted"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <div>
                  <FieldLabel className="font-semibold">Cost Grouping</FieldLabel>
                  <FormField
                    control={control}
                    name="cost_grouping"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <MultiSelectFormField
                            options={costGroupingsOptions}
                            defaultValue={field.value}
                            onValueChange={field.onChange}
                            placeholder="Select Cost Grouping"
                            variant="inverted"
                          />
                        </FormControl>
                      </FormItem>
                    )}
                  />
                </div>

                <div>
                  <FieldLabel className="font-semibold" info={procurementFormHelp.costInput}>Cost Input <span className="text-red-500">*</span></FieldLabel>
                  <FormField
                    control={control}
                    name="cost_input"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <MultiSelectFormField
                            options={visibleCostInputs}
                            defaultValue={field.value}
                            onValueChange={field.onChange}
                            placeholder="Select Cost Input"
                            variant="inverted"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-5">
                <div>
                  <FieldLabel className="font-semibold" info={procurementFormHelp.fundingSource}>Funding Source <span className="text-red-500">*</span></FieldLabel>
                  <FormField
                    control={control}
                    name="funding_source"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <MultiSelectFormField
                            options={fundingSourceOptions}
                            defaultValue={field.value}
                            onValueChange={field.onChange}
                            placeholder="Select Funding Source"
                            variant="inverted"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>

                <div>
                  <FieldLabel className="font-semibold" info={procurementFormHelp.interventionArea}>Intervention Area <span className="text-red-500">*</span></FieldLabel>
                  <FormField
                    control={control}
                    name="intervention_areas"
                    render={({ field }) => (
                      <FormItem>
                        <FormControl>
                          <MultiSelectFormField
                            options={visibleAreas}
                            defaultValue={field.value}
                            onValueChange={field.onChange}
                            placeholder="Select Intervention Area"
                            variant="inverted"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </div>
            </div>

            {/* Expenses Table */}
            <div>
              <h3 className="text-lg font-semibold text-gray-800 mb-4">Expenses Breakdown</h3>

              <div className="mb-4">
                <CostSheetPanel
                  activityId={watch("activity") as any}
                  memoId={memoId}
                  expenses={(watch("expenses") as any[]) || []}
                  onUse={applyCostSheet}
                  onLoaded={setCostSheetLines}
                />
              </div>

              <ExpensesForm
                fields={fields}
                watch={watch}
                remove={remove}
                setValue={setValue}
                costSheetLines={costSheetLines}
              />

              <div className="flex justify-between items-center mt-4">
                <Button
                  type="button"
                  className="text-primary bg-brand-light flex gap-2"
                  onClick={() =>
                    append({
                      item: "",
                      is_service: false,
                      quantity: 1,
                      unit_cost: 0,
                      duration: 1,
                      duration_unit: "month",
                      num_of_facility: 1,
                      uom: "",
                      total_cost: 0,
                    })
                  }
                >
                  <AddSquareIcon />
                  Add Expense
                </Button>

                <div className="text-right">
                  <p className="text-sm text-gray-600">Grand Total</p>
                  <p className="text-2xl font-bold text-primary">
                    ₦{calculateGrandTotal().toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            {/* Comment */}
            <FormTextArea
              label="Comment"
              name="comment"
              placeholder="Enter any additional comments"
              rows={4}
            />

            {/* Action Buttons */}
            <div className="flex justify-end gap-4 pt-6 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => router.back()}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
              <FormButton loading={isSubmitting || isCreating || isUpdating}>
                {editMode ? 'Update Activity Memo' : withPurchaseRequest ? 'Save Memo & Continue to Purchase Request' : 'Create Activity Memo'}
              </FormButton>
            </div>
          </form>
        </Form>
      </div>
    </Card>
  );
};

export default CreateActivityMemoForm;