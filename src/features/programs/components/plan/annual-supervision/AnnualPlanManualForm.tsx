"use client";

import { formatLabel } from "@/utils/formatLabel";
import SearchableSelect from "@/components/SearchableSelect";
import { programsHelp, programsFormHelp } from "@/content/fieldHelp/programs";
import { InfoTip } from "@/components/ui/info-tip";
import React, { useState, useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { LoadingSpinner } from "@/components/Loading";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  MapPin,
  Calendar,
  Target,
  Users,
  CheckCircle2,
  AlertCircle,
  Save,
  FileText,
} from "lucide-react";

import { useGetAllFinancialYears } from "@/features/modules/controllers";
import { useCreateAnnualPlanManual, useUpdateAnnualPlan } from "@/features/programs/controllers/annualSupervisionPlanController";
import { useGetAllLocationsManager } from "@/features/modules/controllers/config/locationController";
import { useGetAllFacilitiesManager } from "@/features/modules/controllers/program/facilityController";
import { useGetAllUsers } from "@/features/auth/controllers/userController";
import { useApprovalPeople } from "@/features/auth/controllers/useApprovalPeople";

// Validation Schema
const PlannedVisitSchema = z.object({
  location_id: z.string().min(1, "Location is required"),
  location_name: z.string().min(1, "Location name is required"), // REQUIRED for backend
  location_code: z.string().optional(), // Will be populated automatically
  facility_id: z.string().optional(),
  facility_name: z.string().optional(), // Will be populated automatically
  visit_type: z.enum(["SUPPORTIVE_SUPERVISION", "INTEGRATED_SUPPORTIVE_SUPERVISION", "EMERGENCY_SUPPORTIVE_SUPERVISION"], {
    required_error: "Visit type is required",
  }),
  requires_evaluation: z.enum(["YES", "NO"], {
    required_error: "Evaluation requirement is required",
  }),
  preferred_quarter: z.enum(["Q1", "Q2", "Q3", "Q4"]).optional(),
  duration_days: z.number().min(1).max(30).optional(),
});

const ManualAnnualPlanSchema = z.object({
  financial_year_id: z.string().min(1, "Financial year is required"),
  title: z.string().min(1, "Plan title is required"),
  description: z.string().optional(),
  reviewer_id: z.string().optional(),
  authorizer_id: z.string().optional(),
  approver_id: z.string().optional(),
  planned_visits: z.array(PlannedVisitSchema).min(1, "At least one planned visit is required"),
});

type ManualAnnualPlanFormData = z.infer<typeof ManualAnnualPlanSchema>;

interface AnnualPlanManualFormProps {
  onSuccess?: (result: any) => void;
  onCancel?: () => void;
  editMode?: boolean;
  existingPlan?: any; // Will be properly typed later
}

const AnnualPlanManualForm = ({ onSuccess, onCancel, editMode = false, existingPlan }: AnnualPlanManualFormProps) => {
  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 3;

  // Fetch financial years
  const { data: financialYearsData, isLoading: isLoadingFinancialYears } = useGetAllFinancialYears({
    page: 1,
    size: 100,
  });

  // Fetch locations
  const { data: locationsData, isLoading: isLoadingLocations } = useGetAllLocationsManager({
    page: 1,
    size: 1000, // Get all locations
  });

  // Fetch facilities
  const { data: facilitiesData, isLoading: isLoadingFacilities } = useGetAllFacilitiesManager({
    page: 1,
    size: 1000, // Get all facilities
  });

  // Fetch users for workflow role assignments
  const { data: usersData, isLoading: isLoadingUsers } = useGetAllUsers({
    page: 1,
    size: 1000, // Get all users
  });

  // Mutations - conditionally use create or update based on edit mode
  const createAnnualPlanMutation = useCreateAnnualPlanManual();
  const updateAnnualPlanMutation = useUpdateAnnualPlan(existingPlan?.id || "");

  // Form setup - use existing plan data in edit mode
  const getDefaultValues = () => {
    if (editMode && existingPlan) {
      return {
        financial_year_id: existingPlan.financial_year || existingPlan.financial_year_id || "",
        title: existingPlan.title || "",
        description: existingPlan.description || "",
        reviewer_id: existingPlan.reviewer_id || "none",
        authorizer_id: existingPlan.authorizer_id || "none",
        approver_id: existingPlan.approver_id || "none",
        planned_visits: existingPlan.planned_visits && existingPlan.planned_visits.length > 0
          ? existingPlan.planned_visits.map((visit: any) => ({
              location_id: visit.location_id || "",
              location_name: visit.location_name || "",
              location_code: visit.location_code || "",
              facility_id: visit.facility_id || "",
              facility_name: visit.facility_name || "",
              visit_type: visit.visit_type || "SUPPORTIVE_SUPERVISION",
              requires_evaluation: visit.requires_evaluation === true ? "YES" : "NO",
              preferred_quarter: visit.planned_quarter || "Q1",
              duration_days: visit.estimated_duration_days || 1,
            }))
          : [{
              location_id: "",
              location_name: "",
              location_code: "",
              facility_id: "",
              facility_name: "",
              visit_type: "SUPPORTIVE_SUPERVISION",
              requires_evaluation: "YES",
              preferred_quarter: "Q1",
              duration_days: 1,
            }]
      };
    }

    return {
      financial_year_id: "",
      title: "",
      description: "",
      reviewer_id: "none",
      authorizer_id: "none",
      approver_id: "none",
      planned_visits: [
        {
          location_id: "",
          location_name: "",
          location_code: "",
          facility_id: "",
          facility_name: "",
          visit_type: "SUPPORTIVE_SUPERVISION",
          requires_evaluation: "YES",
          preferred_quarter: "Q1",
          duration_days: 3,
        },
      ],
    };
  };

  const form = useForm<ManualAnnualPlanFormData>({
    resolver: zodResolver(ManualAnnualPlanSchema),
    defaultValues: getDefaultValues(),
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "planned_visits",
  });

  const financialYears = financialYearsData?.data?.results || [];
  const locations = locationsData?.data?.results || [];
  const facilities = facilitiesData?.data?.results || [];
  const users = usersData?.data?.results || [];

  // Approval pickers: only users holding the matching approval authority
  // (backend users/reviewers|authorizers|approvers/). A saved value (edit mode)
  // is kept in the list so it still displays.
  const approvalPeople = useApprovalPeople();
  const withSavedUser = (list: any[], savedId?: string) => {
    if (!savedId || savedId === "none" || list.some((u: any) => u.id === savedId)) return list;
    const saved = users.find((u: any) => u.id === savedId);
    return saved ? [...list, saved] : list;
  };
  const reviewerUsers = withSavedUser(approvalPeople.reviewers, form.watch("reviewer_id"));
  const authorizerUsers = withSavedUser(approvalPeople.authorizers, form.watch("authorizer_id"));
  const approverUsers = withSavedUser(approvalPeople.approvers, form.watch("approver_id"));

  // Update form values when existing plan changes (edit mode)
  useEffect(() => {
    if (editMode && existingPlan && !isLoadingFinancialYears && !isLoadingLocations) {
      const values = getDefaultValues();
      console.log("Resetting form with values in edit mode:", values);
      console.log("Existing plan data:", existingPlan);
      console.log("Existing plan visits:", existingPlan.planned_visits);
      console.log("⏰ Financial years loading:", isLoadingFinancialYears);
      console.log("⏰ Locations loading:", isLoadingLocations);
      console.log("Financial years available:", financialYears.length);
      console.log("Locations available:", locations.length);

      // Debug location mapping and fix mismatched location IDs
      if (existingPlan.planned_visits && existingPlan.planned_visits.length > 0) {
        const updatedVisits = existingPlan.planned_visits.map((visit: any, index: number) => {
          console.log(`Visit ${index + 1} location data:`, {
            location_id: visit.location_id,
            location_name: visit.location_name,
            location_code: visit.location_code
          });

          // Check if this location_id exists in available locations
          const matchingLocation = locations.find((loc: any) => loc.id === visit.location_id);
          console.log(`Matching location found:`, matchingLocation ? matchingLocation.name : "NO MATCH");

          if (!matchingLocation && visit.location_name) {
            // Try to find by name if ID doesn't match
            const nameMatch = locations.find((loc: any) => loc.name === visit.location_name);
            console.log(`Location name match:`, nameMatch ? nameMatch.name : "NO NAME MATCH");

            if (nameMatch) {
              console.log(`Fixing location ID from ${visit.location_id} to ${nameMatch.id} for location: ${visit.location_name}`);
              return {
                ...visit,
                location_id: nameMatch.id,
                location_code: nameMatch.unique_code || visit.location_code
              };
            }
          }

          return visit;
        });

        // Update the values with corrected location IDs
        const correctedValues = {
          ...values,
          planned_visits: updatedVisits.map((visit: any) => ({
            location_id: visit.location_id || "",
            location_name: visit.location_name || "",
            location_code: visit.location_code || "",
            facility_id: visit.facility_id || "",
            facility_name: visit.facility_name || "",
            visit_type: visit.visit_type || "SUPPORTIVE_SUPERVISION",
            requires_evaluation: visit.requires_evaluation === true ? "YES" : "NO",
            preferred_quarter: visit.planned_quarter || "Q1",
            duration_days: visit.estimated_duration_days || 1,
          }))
        };

        console.log("Corrected form values:", correctedValues);
        form.reset(correctedValues);
        return; // Exit early since we've already reset with corrected values
      }

      console.log("All available locations:", locations.map((loc: any) => ({ id: loc.id, name: loc.name })));
      form.reset(values);
    }
  }, [editMode, existingPlan, isLoadingFinancialYears, isLoadingLocations]);

  // Debug logging (can be removed in production)
  // console.log("Available locations:", locations);
  // console.log("Financial years:", financialYears);

  const handleNext = async () => {
    let fieldsToValidate: string[] = [];

    // Define which fields to validate for each step
    if (currentStep === 1) {
      fieldsToValidate = ["financial_year_id", "title"];
    } else if (currentStep === 2) {
      fieldsToValidate = ["planned_visits"];
      // Also validate that each visit has required fields
      const visits = form.getValues("planned_visits");
      const hasValidVisits = visits.every((visit: any) =>
        visit.location_id &&
        visit.location_name &&
        visit.visit_type
      );
      if (!hasValidVisits) {
        console.log("Some visits are missing required fields (location_id, location_name, visit_type)");
        return;
      }
    }

    console.log(`Validating step ${currentStep} fields:`, fieldsToValidate);

    const isValid = await form.trigger(fieldsToValidate as any);
    console.log(`Step ${currentStep} validation result:`, isValid);

    if (isValid && currentStep < totalSteps) {
      console.log(`Moving from step ${currentStep} to step ${currentStep + 1}`);
      setCurrentStep(currentStep + 1);
    } else {
      console.log(`Validation failed for step ${currentStep}:`, form.formState.errors);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    }
  };

  const addPlannedVisit = () => {
    append({
      location_id: "",
      location_name: "",
      location_code: "",
      facility_id: "",
      facility_name: "",
      visit_type: "SUPPORTIVE_SUPERVISION",
      requires_evaluation: "YES",
      preferred_quarter: "Q1",
      duration_days: 3,
    }, { shouldFocus: false });
    // a visit that was just added must not open with "Location is required" in red
    const newIndex = fields.length;
    setTimeout(() => form.clearErrors(`planned_visits.${newIndex}` as any), 0);
  };

  const handleLocationChange = (locationId: string, visitIndex: number) => {
    const selectedLocation = locations.find((loc: any) => loc.id === locationId);
    if (selectedLocation) {
      form.setValue(`planned_visits.${visitIndex}.location_id`, locationId);
      form.setValue(`planned_visits.${visitIndex}.location_name`, selectedLocation.name);
      form.setValue(`planned_visits.${visitIndex}.location_code`, selectedLocation.unique_code || "");
      // Clear facility when location changes
      form.setValue(`planned_visits.${visitIndex}.facility_id`, "");
      form.setValue(`planned_visits.${visitIndex}.facility_name`, "");
    }
  };

  const handleFacilityChange = (facilityId: string, visitIndex: number) => {
    if (facilityId === "none") {
      form.setValue(`planned_visits.${visitIndex}.facility_id`, "");
      form.setValue(`planned_visits.${visitIndex}.facility_name`, "");
    } else {
      const selectedFacility = facilities.find((fac: any) => fac.id === facilityId);
      if (selectedFacility) {
        form.setValue(`planned_visits.${visitIndex}.facility_id`, facilityId);
        form.setValue(`planned_visits.${visitIndex}.facility_name`, selectedFacility.name);
      } else {
        form.setValue(`planned_visits.${visitIndex}.facility_id`, "");
        form.setValue(`planned_visits.${visitIndex}.facility_name`, "");
      }
    }
  };

  // Filter facilities by selected location
  // Facilities carry a state ("Adamawa State", "FCT Abuja"), not a location id, so match a location to
  // its facilities by state name. (Matching on facility.location left the list empty for every location.)
  const normState = (s?: string | null) =>
    (s || "").toLowerCase().replace(/\bstate\b/g, "").replace(/[^a-z]/g, "");
  const getFacilitiesForLocation = (locationId: string) => {
    if (!locationId) return facilities;
    const loc: any = locations.find((l: any) => l.id === locationId);
    const want = normState(loc?.state_name || loc?.state);
    if (!want) return [];
    return facilities.filter((facility: any) => {
      const fs = normState(facility.state);
      return fs && (fs === want || fs.includes(want) || want.includes(fs));
    });
  };

  const removePlannedVisit = (index: number) => {
    if (fields.length > 1) {
      remove(index);
    } else {
      toast.error("At least one planned visit is required");
    }
  };

  const handleSubmit = async (data: ManualAnnualPlanFormData) => {
    try {
      console.log(`Starting ${editMode ? 'update' : 'create'} form submission...`);
      console.log("Form data:", data);
      console.log("Planned visits details:", data.planned_visits);
      console.log("Edit mode:", editMode);
      console.log("Existing plan ID:", existingPlan?.id);

      let result;

      if (editMode && existingPlan?.id) {
        // UPDATE MODE: Use the update mutation with PUT endpoint
        console.log("Updating existing plan via PUT endpoint...");
        console.log(`Update URL: ${existingPlan.id}/`);

        const updateData = {
          financial_year_id: data.financial_year_id,
          title: data.title,
          description: data.description || "",
          reviewer_id: data.reviewer_id === "none" ? undefined : data.reviewer_id,
          authorizer_id: data.authorizer_id === "none" ? undefined : data.authorizer_id,
          approver_id: data.approver_id === "none" ? undefined : data.approver_id,
          planned_visits: data.planned_visits.map(visit => ({
            location_id: visit.location_id || null,
            location_name: visit.location_name,
            location_code: visit.location_code || "",
            facility_id: visit.facility_id || null,
            facility_name: visit.facility_name || "",
            visit_type: visit.visit_type,
            requires_evaluation: visit.requires_evaluation === "YES",
            preferred_quarter: visit.preferred_quarter || "Q1",
            duration_days: visit.duration_days || 3
          }))
        };

        console.log("Update request data:", JSON.stringify(updateData, null, 2));
        result = await updateAnnualPlanMutation.mutateAsync(updateData);
        console.log("Update success:", result);
        toast.success("Annual supervision plan updated successfully!");

      } else {
        // CREATE MODE: Use the create manual mutation with POST endpoint
        console.log("🆕 Creating new plan via manual endpoint...");
        console.log("Create URL: manual/");

        const createData = {
          financial_year_id: data.financial_year_id,
          title: data.title,
          description: data.description,
          reviewer_id: data.reviewer_id === "none" ? undefined : data.reviewer_id,
          authorizer_id: data.authorizer_id === "none" ? undefined : data.authorizer_id,
          approver_id: data.approver_id === "none" ? undefined : data.approver_id,
          planned_visits: data.planned_visits.map(visit => ({
            location_id: visit.location_id,
            location_name: visit.location_name,
            location_code: visit.location_code || "",
            facility_id: visit.facility_id || "",
            facility_name: visit.facility_name || "",
            visit_type: visit.visit_type,
            requires_evaluation: visit.requires_evaluation === "YES",
            preferred_quarter: visit.preferred_quarter || "Q1",
            duration_days: visit.duration_days || 3
          }))
        };

        console.log("Create request data:", JSON.stringify(createData, null, 2));
        result = await createAnnualPlanMutation.mutateAsync(createData);
        console.log("Create success:", result);
        toast.success("Annual supervision plan created successfully!");
      }

      if (onSuccess) {
        onSuccess(result);
      }

    } catch (error: any) {
      console.error("Submission error:", error);
      console.error("Error details:", {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status,
        statusText: error.response?.statusText,
        headers: error.response?.headers
      });

      let errorMessage = editMode ? "Failed to update annual plan" : "Failed to create annual plan";

      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.response?.data?.error) {
        errorMessage = error.response.data.error;
      } else if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      } else if (error.message) {
        errorMessage = error.message;
      }

      console.error("Final error message:", errorMessage);
      toast.error(errorMessage);
    }
  };

  const getStepStatus = (step: number) => {
    if (step < currentStep) return "completed";
    if (step === currentStep) return "current";
    return "upcoming";
  };

  const STEP_NAMES = ["Plan details", "Planned visits", "Review & submit"];
  const renderStepIndicator = () => (
    <div className="flex items-start justify-between mb-8">
      {[1, 2, 3].map((step) => {
        const status = getStepStatus(step);
        return (
          <div key={step} className={`flex items-start ${step < 3 ? "flex-1" : ""}`}>
            <div className="flex flex-col items-center gap-1">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-medium ${
                  status === "upcoming" ? "bg-gray-200 text-gray-600" : "bg-[#0C2957] text-white"
                }`}
              >
                {status === "completed" ? <CheckCircle2 className="w-5 h-5" /> : step}
              </div>
              <span className={`text-xs whitespace-nowrap ${status === "current" ? "font-semibold text-gray-900" : "text-gray-600"}`}>
                {STEP_NAMES[step - 1]}
              </span>
            </div>
            {step < 3 && (
              <div className={`flex-1 h-1 mx-4 mt-5 rounded ${step < currentStep ? "bg-[#0C2957]" : "bg-gray-200"}`} />
            )}
          </div>
        );
      })}
    </div>
  );

  // Debug: Watch form values (only show on submission)
  // const watchedValues = form.watch();
  // console.log("Current form values:", watchedValues);

  const renderStep1 = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-6 w-6" />
          Plan Information
        </CardTitle>
        <p className="text-gray-600">
          Set up basic information for your annual supervision plan
        </p>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Financial Year Selection */}
          <FormField
            control={form.control}
            name="financial_year_id"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Financial Year *</FormLabel>
                <Select onValueChange={field.onChange} value={field.value}>
                  <FormControl>
                    <SelectTrigger>
                      <SelectValue placeholder="Select financial year" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    {isLoadingFinancialYears ? (
                      <SelectItem value="loading" disabled>
                        Loading financial years...
                      </SelectItem>
                    ) : financialYears.length > 0 ? (
                      financialYears.map((year: any) => (
                        <SelectItem key={year.id} value={year.id}>
                          {year.year} ({year.start_date} - {year.end_date})
                        </SelectItem>
                      ))
                    ) : (
                      <SelectItem value="no-data" disabled>
                        No financial years available
                      </SelectItem>
                    )}
                  </SelectContent>
                </Select>
                <FormMessage />
              </FormItem>
            )}
          />

          {/* Plan Title */}
          <FormField
            control={form.control}
            name="title"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Plan Title *</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    placeholder="e.g., Annual Supervision Plan 2024-2025"
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        {/* Description */}
        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description (Optional)</FormLabel>
              <FormControl>
                <Textarea
                  {...field}
                  placeholder="Brief description of the annual supervision plan objectives and scope..."
                  rows={4}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        {/* Workflow Role Assignments */}
        <div className="space-y-4">
          <div className="border-t pt-6">
            <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center gap-2">
              <Users className="h-5 w-5" />
              Workflow Assignments
            </h3>
            <p className="text-sm text-gray-600 mb-6">
              Who reviews, authorizes and approves this plan. All three are needed before you can submit it for review,
              and they cannot be changed once it is submitted.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Reviewer Selection */}
              <FormField
                control={form.control}
                name="reviewer_id"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center gap-1">
                      <FormLabel info={false}>Reviewer</FormLabel>
                      <InfoTip label="Reviewer" content={programsHelp.reviewer_id} />
                    </div>
                    <SearchableSelect
                      value={field.value}
                      onChange={field.onChange}
                      loading={approvalPeople.isLoadingReviewers}
                      placeholder="Select reviewer"
                      searchPlaceholder="Search by name or position..."
                      options={[
                        { value: "none", label: "No reviewer assigned" },
                        ...reviewerUsers.map((user: any) => ({
                          value: user.id,
                          label: user.full_name || `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email,
                          hint: user.designation || user.email,
                        })),
                      ]}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Authorizer Selection */}
              <FormField
                control={form.control}
                name="authorizer_id"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center gap-1">
                      <FormLabel info={false}>Authorizer</FormLabel>
                      <InfoTip label="Authorizer" content={programsHelp.authorizer_id} />
                    </div>
                    <SearchableSelect
                      value={field.value}
                      onChange={field.onChange}
                      loading={approvalPeople.isLoadingAuthorizers}
                      placeholder="Select authorizer"
                      searchPlaceholder="Search by name or position..."
                      options={[
                        { value: "none", label: "No authorizer assigned" },
                        ...authorizerUsers.map((user: any) => ({
                          value: user.id,
                          label: user.full_name || `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email,
                          hint: user.designation || user.email,
                        })),
                      ]}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />

              {/* Approver Selection */}
              <FormField
                control={form.control}
                name="approver_id"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex items-center gap-1">
                      <FormLabel info={false}>Approver</FormLabel>
                      <InfoTip label="Approver" content={programsHelp.approver_id} />
                    </div>
                    <SearchableSelect
                      value={field.value}
                      onChange={field.onChange}
                      loading={approvalPeople.isLoadingApprovers}
                      placeholder="Select approver"
                      searchPlaceholder="Search by name or position..."
                      options={[
                        { value: "none", label: "No approver assigned" },
                        ...approverUsers.map((user: any) => ({
                          value: user.id,
                          label: user.full_name || `${user.first_name || ""} ${user.last_name || ""}`.trim() || user.email,
                          hint: user.designation || user.email,
                        })),
                      ]}
                    />
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const renderStep2 = () => (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-6 w-6" />
              Planned Visits
            </CardTitle>
            <p className="text-gray-600 mt-1">
              Add supervision visits for different locations
            </p>
          </div>
          <Button onClick={addPlannedVisit} size="sm">
            <Plus className="w-4 h-4 mr-2" />
            Add Visit
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {fields.map((field, index) => (
            <Card key={field.id} className="border border-gray-200">
              <CardHeader className="pb-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Visit {index + 1}</h4>
                  {fields.length > 1 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => removePlannedVisit(index)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name={`planned_visits.${index}.location_id`}
                    render={({ field }) => (
                        <FormItem>
                          <FormLabel>Location *</FormLabel>
                          <SearchableSelect
                            value={field.value}
                            onChange={(value) => { field.onChange(value); handleLocationChange(value, index); }}
                            loading={isLoadingLocations}
                            placeholder="Select location"
                            searchPlaceholder="Search offices and states..."
                            options={locations.map((location: any) => ({
                              value: location.id,
                              label: location.name,
                              hint: location.state || location.unique_code || undefined,
                            }))}
                          />
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name={`planned_visits.${index}.location_code`}
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center gap-1">
                          <FormLabel info={false}>Location Code</FormLabel>
                          <InfoTip label="Location Code" content={programsFormHelp.locationCode} />
                        </div>
                        <FormControl>
                          <Input
                            {...field}
                            placeholder="Auto-populated"
                            readOnly
                            className="bg-gray-50"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name={`planned_visits.${index}.facility_id`}
                    render={({ field }) => {
                      const currentLocationId = form.watch(`planned_visits.${index}.location_id`);
                      const filteredFacilities = getFacilitiesForLocation(currentLocationId);

                      return (
                        <FormItem>
                          <FormLabel>Facility</FormLabel>
                          <SearchableSelect
                            value={field.value || "none"}
                            onChange={(value) => { field.onChange(value); handleFacilityChange(value, index); }}
                            disabled={!currentLocationId}
                            loading={isLoadingFacilities}
                            placeholder={!currentLocationId ? "Select location first" : "Select facility (optional)"}
                            searchPlaceholder="Search facilities..."
                            emptyText="No facilities for this location"
                            options={[
                              { value: "none", label: "No specific facility" },
                              ...filteredFacilities.map((facility: any) => ({ value: facility.id, label: facility.name, hint: facility.lga || facility.state })),
                            ]}
                          />
                          <FormMessage />
                        </FormItem>
                      );
                    }}
                  />

                  <FormField
                    control={form.control}
                    name={`planned_visits.${index}.visit_type`}
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center gap-1">
                          <FormLabel info={false}>Visit Type *</FormLabel>
                          <InfoTip label="Visit Type" content={programsFormHelp.annualVisitType} />
                        </div>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select visit type" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="SUPPORTIVE_SUPERVISION">
                              Supportive Supervision
                            </SelectItem>
                            <SelectItem value="INTEGRATED_SUPPORTIVE_SUPERVISION">
                              Integrated Supportive Supervision
                            </SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name={`planned_visits.${index}.requires_evaluation`}
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center gap-1">
                          <FormLabel info={false}>Requires Evaluation *</FormLabel>
                          <InfoTip label="Requires Evaluation" content={programsFormHelp.requiresEvaluation} />
                        </div>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select evaluation requirement" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="YES">Yes</SelectItem>
                            <SelectItem value="NO">No</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name={`planned_visits.${index}.preferred_quarter`}
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center gap-1">
                          <FormLabel info={false}>Preferred Quarter</FormLabel>
                          <InfoTip label="Preferred Quarter" content={programsFormHelp.preferredQuarter} />
                        </div>
                        <Select onValueChange={field.onChange} value={field.value}>
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select quarter" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="Q1">Q1 (Oct-Dec)</SelectItem>
                            <SelectItem value="Q2">Q2 (Jan-Mar)</SelectItem>
                            <SelectItem value="Q3">Q3 (Apr-Jun)</SelectItem>
                            <SelectItem value="Q4">Q4 (Jul-Sep)</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name={`planned_visits.${index}.duration_days`}
                    render={({ field }) => (
                      <FormItem>
                        <div className="flex items-center gap-1">
                          <FormLabel info={false}>Duration (Days)</FormLabel>
                          <InfoTip label="Duration (Days)" content={programsFormHelp.durationDays} />
                        </div>
                        <FormControl>
                          <Input
                            {...field}
                            type="number"
                            min="1"
                            max="30"
                            onChange={(e) => field.onChange(parseInt(e.target.value) || undefined)}
                            placeholder="e.g., 3"
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </CardContent>
    </Card>
  );

  const renderStep3 = () => {
    const formData = form.getValues();

    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="h-6 w-6" />
            Review & Submit
          </CardTitle>
          <p className="text-gray-600">
            Review your annual supervision plan before submission
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Plan Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <Target className="mx-auto h-8 w-8 text-blue-600 mb-2" />
              <div className="text-2xl font-bold text-blue-600">
                {formData.planned_visits?.length || 0}
              </div>
              <div className="text-sm text-blue-600">Total Visits</div>
            </div>

            <div className="text-center p-4 bg-green-50 rounded-lg">
              <MapPin className="mx-auto h-8 w-8 text-green-600 mb-2" />
              <div className="text-2xl font-bold text-green-600">
                {new Set(formData.planned_visits?.map(v => v.location_name)).size || 0}
              </div>
              <div className="text-sm text-green-600">Unique Locations</div>
            </div>

            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <Users className="mx-auto h-8 w-8 text-purple-600 mb-2" />
              <div className="text-2xl font-bold text-purple-600">
                {formData.planned_visits?.filter(v => v.requires_evaluation === "YES").length || 0}
              </div>
              <div className="text-sm text-purple-600">Require Evaluation</div>
            </div>
          </div>

          {/* Plan Details */}
          <div className="space-y-4">
            <div>
              <h4 className="font-medium">Plan Title</h4>
              <p className="text-gray-600">{formData.title}</p>
            </div>

            {formData.description && (
              <div>
                <h4 className="font-medium">Description</h4>
                <p className="text-gray-600">{formData.description}</p>
              </div>
            )}

            <div>
              <h4 className="font-medium mb-2">Planned Visits</h4>
              <div className="space-y-2 max-h-60 overflow-y-auto">
                {formData.planned_visits?.map((visit, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                    <div>
                      <div className="font-medium">{visit.location_name}{visit.facility_name ? ` — ${visit.facility_name}` : ""}</div>
                      <div className="text-sm text-gray-600">
                        {formatLabel(visit.visit_type)} • {visit.requires_evaluation === "YES" ? "Evaluation required" : "No evaluation"}
                      </div>
                    </div>
                    <Badge variant="outline">
                      {visit.preferred_quarter} • {visit.duration_days}d
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h4 className="font-medium mb-2">Approvals</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
                {([
                  ["Reviewer", formData.reviewer_id, reviewerUsers],
                  ["Authorizer", formData.authorizer_id, authorizerUsers],
                  ["Approver", formData.approver_id, approverUsers],
                ] as [string, string | undefined, any[]][]).map(([role, id, list]) => {
                  const u: any = (list || []).find((x: any) => x.id === id);
                  const name = u ? (u.full_name || `${u.first_name || ""} ${u.last_name || ""}`.trim()) : null;
                  return (
                    <div key={role} className="rounded border p-3">
                      <p className="text-gray-600">{role}</p>
                      <p className={name ? "font-medium" : "font-medium text-red-700"}>{name || "Not assigned"}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      {/* Step Indicator */}
      {renderStepIndicator()}

      {/* Form */}
      <Form {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-6">
          {/* Render Current Step */}
          {currentStep === 1 && renderStep1()}
          {currentStep === 2 && renderStep2()}
          {currentStep === 3 && renderStep3()}

          {/* Navigation */}
          <div className="flex justify-between">
            <div>
              {onCancel && currentStep === 1 && (
                <Button type="button" variant="outline" onClick={onCancel}>
                  Cancel
                </Button>
              )}
              {currentStep > 1 && (
                <Button type="button" variant="outline" onClick={handlePrevious}>
                  Previous
                </Button>
              )}
            </div>

            <div className="flex gap-2">
              {currentStep < totalSteps && (
                <Button type="button" onClick={handleNext}>
                  Next
                </Button>
              )}
              {currentStep === totalSteps && (
                <Button
                  type="submit"
                  disabled={editMode ? updateAnnualPlanMutation.isPending : createAnnualPlanMutation.isPending}
                  className="flex items-center gap-2"
                >
                  {(editMode ? updateAnnualPlanMutation.isPending : createAnnualPlanMutation.isPending) ? (
                    <>
                      <LoadingSpinner />
                      {editMode ? 'Updating Plan...' : 'Creating Plan...'}
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4" />
                      {editMode ? 'Update Plan' : 'Create Plan'}
                    </>
                  )}
                </Button>
              )}
            </div>
          </div>
        </form>
      </Form>
    </div>
  );
};

export default AnnualPlanManualForm;