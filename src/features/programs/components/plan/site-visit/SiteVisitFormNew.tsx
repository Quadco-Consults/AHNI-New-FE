"use client";

import { localISODate } from "@/utils/localDate";
import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { CalendarIcon, UsersIcon, MapPinIcon, DollarSignIcon, ArrowLeft } from "lucide-react";
import BreadcrumbCard from "@/components/Breadcrumb";
import { RouteEnum } from "@/constants/RouterConstants";

// Types and Schema
import {
  SiteVisitApplicationSchema,
  TSiteVisitApplicationFormValues,
  SiteVisitType,
  SiteVisitTypeLabels,
  TeamMemberRole,
  SiteVisitStatus,
} from "@/features/programs/types/site-visit";

// Controllers
import { useCreateSiteVisit, useUpdateSiteVisit, useGetEligibleTeamMembers } from "@/features/programs/controllers/siteVisitController";
import { useGetAllFacility } from "@/features/modules/controllers/program/facilityController";
import { useGetAllUsers } from "@/features/auth/controllers/userController";
import { useGetAllAnnualPlans } from "@/features/programs/controllers/annualSupervisionPlanController";
import { useGetAllLocations } from "@/features/modules/controllers/config/locationController";
import { useGetAllProjects } from "@/features/projects/controllers/projectController";

// Form Sections
import BasicInfoSection from "./form-sections/BasicInfoSection";
import LocationSection from "./form-sections/LocationSection";
import DatesSection from "./form-sections/DatesSection";
import TeamMembersSection from "./form-sections/TeamMembersSection";
import TravelFeesSection from "./form-sections/TravelFeesSection";
import ApprovalWorkflowSection from "./form-sections/ApprovalWorkflowSection";
import AdditionalInfoSection from "./form-sections/AdditionalInfoSection";
import PlanLinkingSection from "./form-sections/PlanLinkingSection";

// Utils
import { filterAhniStaffOnly } from "@/utils/userFilters";
import { AnnualPlanStatus } from "@/features/programs/types/annual-supervision-plan";

interface SiteVisitFormNewProps {
  mode?: 'create' | 'edit';
  initialData?: Partial<TSiteVisitApplicationFormValues>;
  siteVisitId?: string;
  onSuccess?: (data: any) => void;
  onCancel?: () => void;
}

const SiteVisitFormNew: React.FC<SiteVisitFormNewProps> = ({
  mode = 'create',
  initialData,
  siteVisitId,
  onSuccess,
  onCancel,
}) => {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("basic");
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [selectedPlannedVisit, setSelectedPlannedVisit] = useState<string>("");

  // API Calls
  const createSiteVisit = useCreateSiteVisit();
  const updateSiteVisit = useUpdateSiteVisit(siteVisitId || "");
  const isEdit = mode === 'edit' && !!siteVisitId;

  // Data fetching hooks - all stable without dependencies that cause re-renders
  const { data: facilitiesData } = useGetAllFacility({ page: 1, size: 1000 });
  const { data: annualPlansData } = useGetAllAnnualPlans({ page: 1, size: 1000 });
  const { data: locationsData } = useGetAllLocations({ page: 1, size: 1000 });
  const { data: projectsData } = useGetAllProjects({ page: 1, size: 1000 });
  const { data: usersData } = useGetAllUsers({ page: 1, size: 1000 });
  const {
    data: eligibleTeamMembersData,
    isLoading: isLoadingTeamMembers,
    error: teamMembersError
  } = useGetEligibleTeamMembers();

  // Form initialization
  const form = useForm<TSiteVisitApplicationFormValues>({
    resolver: zodResolver(SiteVisitApplicationSchema),
    defaultValues: {
      title: initialData?.title || "",
      visit_type: initialData?.visit_type || SiteVisitType.SUPPORTIVE_SUPERVISION,
      other_visit_type: initialData?.other_visit_type || "",
      purpose: initialData?.purpose || "",
      location: initialData?.location || "",
      facility: initialData?.facility || "no-facility",
      state: initialData?.state || "",
      lga: initialData?.lga || "",
      specific_address: initialData?.specific_address || "",
      start_date: initialData?.start_date || "",
      end_date: initialData?.end_date || "",
      project: initialData?.project || "none",
      estimated_budget: initialData?.estimated_budget || 0,
      advance_requested: (initialData as any)?.advance_requested ?? false,
      advance_percentage: Number((initialData as any)?.advance_percentage ?? 80),
      special_requirements: initialData?.special_requirements || "",
      expected_outcomes: initialData?.expected_outcomes || "",
      comments: initialData?.comments || "",
      team_members: initialData?.team_members || [],
      travel_fees: initialData?.travel_fees || {
        lodging_per_night: 0,
        meal_allowance_per_day: 0,
        interstate_cost: 0,
        airport_taxi: 0,
        car_hire: 0,
        total_per_person: 0,
        team_size: 1,
        number_of_nights: 1,
        total_cost: 0,
        location: "",
      },
      reviewer: initialData?.reviewer || "",
      authorizer: initialData?.authorizer || "",
      approver: initialData?.approver || "",
    },
    mode: 'onBlur',
    reValidateMode: 'onBlur',
  });

  // Watch visit type changes to clear facility when switching from supervision to non-supervision
  const visitType = form.watch("visit_type");

  useEffect(() => {
    const isSupportiveSupervision = visitType === SiteVisitType.SUPPORTIVE_SUPERVISION ||
                                   visitType === SiteVisitType.INTEGRATED_SUPPORTIVE_SUPERVISION ||
                                   visitType === SiteVisitType.EMERGENCY_SUPPORTIVE_SUPERVISION;

    // If switching to non-supportive supervision, clear facility field
    if (!isSupportiveSupervision) {
      form.setValue("facility", "no-facility");
      // Also clear state and LGA if they were auto-populated from facility
      const currentFacility = form.getValues("facility");
      if (currentFacility && currentFacility !== "no-facility") {
        form.setValue("state", "");
        form.setValue("lga", "");
      }
    }
  }, [visitType]); // Removed form from dependencies to prevent infinite loop

  // Processed data - memoized to prevent re-renders
  const facilities = React.useMemo(
    () => facilitiesData?.data?.results || [],
    [facilitiesData]
  );

  const locations = React.useMemo(
    () => locationsData?.data?.results || [],
    [locationsData]
  );

  const projects = React.useMemo(
    () => projectsData?.data?.results || [],
    [projectsData]
  );

  const approvedPlans = React.useMemo(
    () => (annualPlansData?.data?.results || []).filter((plan: any) => {
      // the same statuses the server accepts for a linked visit
      if (!["APPROVED", "ACTIVE", "IN_PROGRESS"].includes(plan.status)) return false;
      // and only plans whose financial year (Oct-Sep) has not ended: "2025/2026" ends 30 Sep 2026
      const endYear = Number(String(plan.financial_year_display || plan.financial_year_name || "").split("/")[1]);
      if (!endYear) return true;
      const fyEnd = new Date(endYear, 8, 30, 23, 59, 59);
      return fyEnd >= new Date();
    }),
    [annualPlansData]
  );

  // Merge all eligible staff types (AHNi + Consultants + Facilitators + Adhoc Staff)
  // Travel request backend expects user UUIDs from the users table
  const allStaff = React.useMemo(() => {
    console.log('ELIGIBLE TEAM MEMBERS DEBUG:', {
      hasData: !!eligibleTeamMembersData,
      dataStructure: eligibleTeamMembersData,
      isLoading: isLoadingTeamMembers,
      error: teamMembersError
    });

    if (!eligibleTeamMembersData?.data) {
      console.warn('No eligible team members data available');
      return [];
    }

    // Handle double-wrapped response from APIResponseViewSetMixin
    // Response can be either:
    // 1. Direct: { data: { ahni_staff: {...}, consultants: {...} } }
    // 2. Wrapped: { data: { data: { ahni_staff: {...}, consultants: {...} } } }
    let staffData = eligibleTeamMembersData.data;

    // If data is double-wrapped (has nested 'data' property), unwrap it
    if (staffData.data && typeof staffData.data === 'object' && 'ahni_staff' in staffData.data) {
      console.log('Detected double-wrapped response, unwrapping...');
      staffData = staffData.data;
    }

    const { ahni_staff, consultants, facilitators, adhoc_staff } = staffData;

    console.log('STAFF BREAKDOWN:', {
      ahniCount: ahni_staff?.count || 0,
      consultantsCount: consultants?.count || 0,
      facilitatorsCount: facilitators?.count || 0,
      adhocCount: adhoc_staff?.count || 0
    });

    // Merge all staff types into a single array
    const mergedStaff = [
      ...(ahni_staff?.members || []),
      ...(consultants?.members || []),
      ...(facilitators?.members || []),
      ...(adhoc_staff?.members || []),
    ];

    console.log('MERGED STAFF TOTAL:', mergedStaff.length);

    return mergedStaff;
  }, [eligibleTeamMembersData, isLoadingTeamMembers, teamMembersError]);

  // Get selected plan details
  const selectedPlanData = React.useMemo(
    () => approvedPlans.find((plan: any) => plan.id === selectedPlan),
    [approvedPlans, selectedPlan]
  );

  const plannedVisits = React.useMemo(
    () => selectedPlanData?.planned_visits || [],
    [selectedPlanData]
  );

  // Plan linking handlers
  const handlePlanSelect = (planId: string) => {
    setSelectedPlan(planId);
    setSelectedPlannedVisit(""); // Reset planned visit when plan changes
  };

  const handlePlannedVisitSelect = (visitId: string) => {
    setSelectedPlannedVisit(visitId);

    if (visitId) {
      const plannedVisit = plannedVisits.find((visit: any) => visit.id === visitId);
      if (plannedVisit) {
        // Auto-populate form fields from the plan, so they are not typed again
        const typeLabel = String(plannedVisit.visit_type || "").replace(/_/g, " ").toLowerCase()
          .replace(/\b\w/g, (c: string) => c.toUpperCase());
        const place = plannedVisit.facility_name || plannedVisit.location_name;
        form.setValue("location", plannedVisit.location_name || "");
        form.setValue("title", `${typeLabel} - ${place}`);
        // an emergency trip keeps its own type; it may carry out a regular supportive supervision visit
        if (form.getValues("visit_type") !== SiteVisitType.EMERGENCY_SUPPORTIVE_SUPERVISION) {
          form.setValue("visit_type", plannedVisit.visit_type as SiteVisitType);
        }
        form.setValue("purpose", `Planned ${typeLabel} visit to ${place} as per Annual Supervision Plan: ${selectedPlanData?.title}`);
        if (plannedVisit.special_focus_areas && !form.getValues("expected_outcomes")) {
          form.setValue("expected_outcomes", `Focus areas: ${plannedVisit.special_focus_areas}`);
        }

        // the plan's visit carries the facility id as `facility` (facility_id was never sent)
        const facilityId = plannedVisit.facility_id || plannedVisit.facility;
        if (facilityId) {
          form.setValue("facility", typeof facilityId === "object" ? facilityId.id : facilityId);
        }
      }
    }
  };

  // Form submission
  const onSubmit = async (data: TSiteVisitApplicationFormValues) => {
    try {
      // Format dates
      const formatDate = (date: any) => {
        if (!date) return "";
        const d = new Date(date);
        if (isNaN(d.getTime())) return "";
        return localISODate(d);
      };

      // Auto-add current user as team member if no team members added
      let teamMembers = data.team_members || [];
      if (teamMembers.length === 0) {
        try {
          const userString = localStorage.getItem('user');
          if (userString) {
            const currentUser = JSON.parse(userString);
            teamMembers = [{
              user: currentUser.id,
              role: TeamMemberRole.TEAM_LEAD,
              per_day_allowance: 0,
              transport_cost: 0,
              accommodation_cost: 0,
              comments: "Auto-added as requester"
            }];
            console.log('Auto-added current user as team member:', currentUser.email);
          }
        } catch (error) {
          console.warn('Could not auto-add current user as team member:', error);
        }
      }

      const submissionData = {
        ...data,
        team_members: teamMembers,
        start_date: formatDate(data.start_date),
        end_date: formatDate(data.end_date),
        project: data.project === "none" ? null : data.project,
        facility: data.facility === "no-facility" ? null : data.facility,
        workplan_activity: data.workplan_activity || null,
        unplanned_activity: data.unplanned_activity || null,
        // Use state as location since backend expects location field but we're using state names
        location: data.state,
        // editing keeps the request's status; a new request starts as a draft
        ...(isEdit ? {} : { status: SiteVisitStatus.DRAFT }),
        annual_supervision_plan_id: selectedPlan || null,
        planned_visit_id: selectedPlannedVisit || null,
      };

      const result = isEdit
        ? await updateSiteVisit.mutateAsync(submissionData as any)
        : await createSiteVisit.mutateAsync(submissionData as any);

      toast.success(isEdit ? "Travel request updated" : "Site Visit application submitted successfully!");

      if (onSuccess) {
        onSuccess(result);
      } else {
        router.push(RouteEnum.PROGRAM_TRAVEL_REQUEST || "/dashboard/programs/plan/site-visit");
      }

    } catch (error: any) {
      toast.error(
        error.response?.data?.message ||
        error.message ||
        "Failed to submit travel request application"
      );
    }
  };

  // Tab validation
  // Without this, a failed check on another tab made "Submit Application" silently do nothing.
  const FIELD_TAB: Record<string, string> = {
    title: "basic", visit_type: "basic", purpose: "basic", expected_outcomes: "basic",
    location: "location", facility: "location", venue_name: "location", state: "location", lga: "location",
    start_date: "dates", end_date: "dates",
    team_members: "team", travel_fees: "travel",
    reviewer: "approval", authorizer: "approval", approver: "approval",
  };
  const onInvalid = (errors: Record<string, any>) => {
    const first = Object.keys(errors)[0];
    if (!first) return;
    const err: any = errors[first];
    const msg = err?.message || (err && typeof err === "object" && (Object.values(err)[0] as any)?.message) || "is not valid";
    const label = first.replace(/_/g, " ");
    setActiveTab(FIELD_TAB[first] || "additional");
    toast.error(`Please check ${label}: ${msg}`);
    console.warn("Travel request form errors:", errors);
  };

  const isTabComplete = (tabId: string): boolean => {
    const formState = form.formState;
    const values = form.getValues();

    switch (tabId) {
      case 'basic':
        return !!(values.title && values.visit_type && values.purpose);
      case 'location':
        return !!(values.location);
      case 'dates':
        return !!(values.start_date && values.end_date);
      case 'team':
        return true; // Team members are optional - requester is auto-added
      case 'travel':
        return values.travel_fees.total_per_person > 0;
      case 'approval':
        // The server requires all three for staff travel requests
        return !!(values.reviewer && values.authorizer && values.approver);
      case 'additional':
        // the project and the activity the trip is charged to
        return !!(values.project && values.project !== "none" && (values.workplan_activity || values.unplanned_activity));
      default:
        return false;
    }
  };

  const isSupervisionVisit = () => {
    const visitType = form.watch("visit_type");
    return [
      SiteVisitType.SUPPORTIVE_SUPERVISION,
      SiteVisitType.INTEGRATED_SUPPORTIVE_SUPERVISION,
      SiteVisitType.EMERGENCY_SUPPORTIVE_SUPERVISION
    ].includes(visitType);
  };

  const breadcrumbs = [
    { name: "Programs", icon: true },
    { name: "Plans", icon: true },
    { name: "Travel Request", icon: false },
    { name: mode === 'create' ? "Create" : "Edit", icon: false },
  ];

  const handleBack = () => {
    if (onCancel) {
      onCancel();
    } else {
      router.push(RouteEnum.PROGRAM_TRAVEL_REQUEST || "/dashboard/programs/plan/site-visit");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-6">
      <div className="px-4 sm:px-6 lg:px-8">
        <BreadcrumbCard list={breadcrumbs} />

        {/* Back Button */}
        <div className="mt-4">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleBack}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
        </div>

        <div className="mt-6">
          <Card className="shadow-lg">
            <CardHeader className="bg-gradient-to-r from-yellow-50 to-orange-50 border-b">
              <CardTitle className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                <CalendarIcon className="h-6 w-6 text-yellow-600" />
                {mode === 'create' ? 'Create Travel Request Application' : 'Edit Travel Request Application'}
              </CardTitle>
              <p className="text-gray-600 mt-2">
                Request approval for staff travel. Travellers can be AHNi staff, consultants or ad hoc staff. Complete all required sections to submit your application.
              </p>
            </CardHeader>

            <CardContent className="p-0">
              <FormProvider {...form}>
                <form onSubmit={form.handleSubmit(onSubmit, onInvalid)} className="space-y-0">
                  <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                    {/* Tab Navigation */}
                    <div className="border-b bg-white px-6 pt-6">
                      <TabsList className="grid w-full grid-cols-7 gap-1">
                        <TabsTrigger
                          value="basic"
                          className="flex items-center gap-2 text-sm"
                          data-complete={isTabComplete('basic')}
                        >
                          <div className={`w-2 h-2 rounded-full ${isTabComplete('basic') ? 'bg-green-500' : 'bg-gray-300'}`} />
                          Basic Info
                        </TabsTrigger>

                        <TabsTrigger
                          value="location"
                          className="flex items-center gap-2 text-sm"
                          data-complete={isTabComplete('location')}
                        >
                          <div className={`w-2 h-2 rounded-full ${isTabComplete('location') ? 'bg-green-500' : 'bg-gray-300'}`} />
                          Location
                        </TabsTrigger>

                        <TabsTrigger
                          value="dates"
                          className="flex items-center gap-2 text-sm"
                          data-complete={isTabComplete('dates')}
                        >
                          <div className={`w-2 h-2 rounded-full ${isTabComplete('dates') ? 'bg-green-500' : 'bg-gray-300'}`} />
                          Dates
                        </TabsTrigger>

                        <TabsTrigger
                          value="team"
                          className="flex items-center gap-2 text-sm"
                          data-complete={isTabComplete('team')}
                        >
                          <div className={`w-2 h-2 rounded-full ${isTabComplete('team') ? 'bg-green-500' : 'bg-gray-300'}`} />
                          Team
                        </TabsTrigger>

                        <TabsTrigger
                          value="travel"
                          className="flex items-center gap-2 text-sm"
                          data-complete={isTabComplete('travel')}
                        >
                          <div className={`w-2 h-2 rounded-full ${isTabComplete('travel') ? 'bg-green-500' : 'bg-gray-300'}`} />
                          Travel Fees
                        </TabsTrigger>

                        <TabsTrigger
                          value="approval"
                          className="flex items-center gap-2 text-sm"
                          data-complete={isTabComplete('approval')}
                        >
                          <div className={`w-2 h-2 rounded-full ${isTabComplete('approval') ? 'bg-green-500' : 'bg-gray-300'}`} />
                          Approval
                        </TabsTrigger>

                        <TabsTrigger
                          value="additional"
                          className="flex items-center gap-2 text-sm"
                          data-complete={isTabComplete('additional')}
                        >
                          <div className={`w-2 h-2 rounded-full ${isTabComplete('additional') ? 'bg-green-500' : 'bg-gray-300'}`} />
                          Additional
                        </TabsTrigger>
                      </TabsList>
                    </div>

                    {/* Tab Content */}
                    <div className="p-6">
                      {/* Basic Information Tab */}
                      <TabsContent value="basic" className="space-y-6 mt-0">
                        <BasicInfoSection />

                        {/* Plan Linking for Supervision Visits */}
                        {isSupervisionVisit() && (
                          <PlanLinkingSection
                            approvedPlans={approvedPlans}
                            selectedPlan={selectedPlan}
                            selectedPlannedVisit={selectedPlannedVisit}
                            plannedVisits={plannedVisits}
                            selectedPlanData={selectedPlanData}
                            onPlanSelect={handlePlanSelect}
                            onPlannedVisitSelect={handlePlannedVisitSelect}
                            visitType={form.watch("visit_type")}
                          />
                        )}
                      </TabsContent>

                      {/* Location Tab */}
                      <TabsContent value="location" className="space-y-6 mt-0">
                        <LocationSection
                          facilities={facilities}
                          locations={locations}
                        />
                      </TabsContent>

                      {/* Dates Tab */}
                      <TabsContent value="dates" className="space-y-6 mt-0">
                        <DatesSection />
                      </TabsContent>

                      {/* Team Members Tab */}
                      <TabsContent value="team" className="space-y-6 mt-0">
                        <TeamMembersSection
                          allStaff={allStaff}
                          isLoading={isLoadingTeamMembers}
                          error={teamMembersError?.message}
                        />
                      </TabsContent>

                      {/* Travel Fees Tab */}
                      <TabsContent value="travel" className="space-y-6 mt-0">
                        <TravelFeesSection />
                      </TabsContent>

                      {/* Approval Workflow Tab */}
                      <TabsContent value="approval" className="space-y-6 mt-0">
                        <ApprovalWorkflowSection
                          allStaff={allStaff}
                        />
                      </TabsContent>

                      {/* Additional Information Tab */}
                      <TabsContent value="additional" className="space-y-6 mt-0">
                        <AdditionalInfoSection
                          projects={projects}
                        />
                      </TabsContent>
                    </div>

                    {/* Navigation and Submit */}
                    <div className="border-t bg-gray-50 px-6 py-4">
                      <div className="flex justify-between items-center">
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => onCancel ? onCancel() : router.back()}
                          className="flex items-center gap-2"
                        >
                          Cancel
                        </Button>

                        <div className="flex items-center gap-3">
                          {/* Progress Indicator */}
                          <div className="flex items-center gap-2 text-sm text-gray-600">
                            <div className="flex gap-1">
                              {['basic', 'location', 'dates', 'team', 'travel', 'approval', 'additional'].map((tab) => (
                                <div
                                  key={tab}
                                  className={`w-2 h-2 rounded-full ${
                                    isTabComplete(tab) ? 'bg-green-500' : 'bg-gray-300'
                                  }`}
                                />
                              ))}
                            </div>
                            <span>
                              {['basic', 'location', 'dates', 'team', 'travel', 'approval', 'additional'].filter(isTabComplete).length} of 7 required sections complete
                            </span>
                          </div>

                          {/* Step Navigation */}
                          {(() => {
                            const tabs = ['basic', 'location', 'dates', 'team', 'travel', 'approval', 'additional'];
                            const currentIndex = tabs.indexOf(activeTab);
                            const isLastStep = currentIndex === tabs.length - 1;
                            const isFirstStep = currentIndex === 0;

                            return (
                              <div className="flex items-center gap-2">
                                {/* Previous Button */}
                                {!isFirstStep && (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    onClick={() => setActiveTab(tabs[currentIndex - 1])}
                                    className="px-4"
                                  >
                                    Previous
                                  </Button>
                                )}

                                {/* Next Button or Submit Button */}
                                {!isLastStep ? (
                                  <Button
                                    type="button"
                                    onClick={() => setActiveTab(tabs[currentIndex + 1])}
                                    disabled={!isTabComplete(activeTab)}
                                    className="px-6"
                                  >
                                    Next
                                  </Button>
                                ) : (
                                  <Button
                                    type="submit"
                                    disabled={
                                      createSiteVisit.isPending || updateSiteVisit.isPending ||
                                      ['basic', 'location', 'dates', 'team', 'travel', 'approval', 'additional'].some(tab => !isTabComplete(tab))
                                    }
                                    className="px-8"
                                  >
                                    {(createSiteVisit.isPending || updateSiteVisit.isPending) ? (
                                      <div className="flex items-center gap-2">
                                        <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                        {isEdit ? 'Saving...' : 'Submitting...'}
                                      </div>
                                    ) : (
                                      isEdit ? 'Save changes' : 'Submit Application'
                                    )}
                                  </Button>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      </div>
                    </div>
                  </Tabs>
                </form>
              </FormProvider>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default SiteVisitFormNew;