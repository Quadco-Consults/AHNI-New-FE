"use client";

import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { toast } from "sonner";
import React, { useState } from "react";
import { useRouter } from "next/navigation";
import BreadcrumbCard from "@/components/Breadcrumb";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Plus, FileDown, BarChart, Filter, ClipboardList, Target, TrendingUp } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import SupervisionEvaluationForm from "@/features/programs/components/evaluation/SupervisionEvaluationForm";
import DataTable from "@/components/Table/DataTable";
import { createSiteVisitEvaluationColumns } from "@/features/programs/components/table-columns/evaluation/site-visits-evaluation";
import { createSupervisionEvaluationColumns } from "@/features/programs/components/table-columns/evaluation/supervision-evaluation";

// Import hooks
import { useGetAllSiteVisits } from "@/features/programs/controllers/siteVisitController";
import { useGetAllSupervisionEvaluations } from "@/features/programs/controllers/supervisionEvaluationController";

// Import types
import { ISiteVisitListParams, SiteVisitType } from "@/features/programs/types/site-visit";
import { SupervisionEvaluationStatus } from "@/features/programs/types/supervision-evaluation";

const SupervisionEvaluationPage = () => {
  const router = useRouter();
  const [evaluationDialogOpen, setEvaluationDialogOpen] = useState(false);
  const [selectedSiteVisitId, setSelectedSiteVisitId] = useState<string>("");
  const [activeTab, setActiveTab] = useState("site-visits");

  // Travel requests query parameters
  const [siteVisitParams, setSiteVisitParams] = useState<ISiteVisitListParams>({
    page: 1,
    page_size: 20,
    search: "",
    status: "", // Show all approved statuses
    visit_type: "",
    location: "",
  });

  // Evaluations query parameters
  const [evaluationParams, setEvaluationParams] = useState({
    page: 1,
    page_size: 100, // Increased to get all evaluations
    search: "",
    status: "", // Empty status to get all statuses
  });

  const breadcrumbs = [
    { name: "Programs", icon: true },
    { name: "Plans", icon: true },
    { name: "Supervision Evaluation", icon: false },
  ];

  // Fetch data
  const { data: siteVisitsData, isLoading: isLoadingSiteVisits, refetch: refetchSiteVisits } = useGetAllSiteVisits(siteVisitParams);
  const { data: evaluationsData, isLoading: isLoadingEvaluations, refetch: refetchEvaluations, error: evaluationsError } = useGetAllSupervisionEvaluations(evaluationParams);

  // Debug: Log the evaluations API response
  React.useEffect(() => {
    console.log("Evaluations API Debug:", {
      isLoading: isLoadingEvaluations,
      hasError: !!evaluationsError,
      error: evaluationsError,
      rawData: evaluationsData,
      dataType: typeof evaluationsData,
      hasResults: evaluationsData?.results,
      resultsLength: evaluationsData?.results?.length,
      dataKeys: evaluationsData ? Object.keys(evaluationsData) : [],
      hasDataField: evaluationsData?.data,
      dataFieldKeys: evaluationsData?.data ? Object.keys(evaluationsData.data) : []
    });

    // Log first few evaluations if they exist
    if (evaluationsData?.results?.length > 0) {
      console.log("First evaluation sample:", evaluationsData.results[0]);
      const firstEval = evaluationsData.results[0];
      console.log("Follow-up data in first evaluation:", {
        follow_up_required: firstEval?.follow_up_required,
        follow_up_date: firstEval?.follow_up_date,
        follow_up_notes: firstEval?.follow_up_notes,
        action_items: firstEval?.action_items,
        recommendations: firstEval?.recommendations,
        availableFields: firstEval ? Object.keys(firstEval) : []
      });
    } else if ((evaluationsData as any)?.data?.results?.length > 0) {
      const firstEval = (evaluationsData as any).data.results[0];
      console.log("First evaluation sample (from data field):", firstEval);
      console.log("Follow-up data in first evaluation:", {
        follow_up_required: firstEval?.follow_up_required,
        follow_up_date: firstEval?.follow_up_date,
        follow_up_notes: firstEval?.follow_up_notes,
        action_items: firstEval?.action_items,
        recommendations: firstEval?.recommendations,
        availableFields: firstEval ? Object.keys(firstEval) : []
      });
    } else {
      console.log("No evaluations found in response structure:", evaluationsData);
    }
  }, [evaluationsData, isLoadingEvaluations, evaluationsError]);

  // Process travel requests for evaluation table
  const siteVisitsForEvaluation = React.useMemo(() => {
    const actualResults = (siteVisitsData as any)?.data?.results || siteVisitsData?.results || [];

    if (!Array.isArray(actualResults)) return [];

    // Filter for supervision visits that are approved
    const supervisionTypes = [
      "Supportive Supervision",
      "Integrated Supportive Supervision",
      "Emergency Supportive Supervision",
    ];

    const approvedStatuses = [
      "Authorized",
      "EA Generated",
    ];

    // Handle different response structures - try both direct results and nested data.results
    const evaluationsResults = evaluationsData?.data?.results || evaluationsData?.results || [];

    const existingEvaluationSiteVisitIds = new Set(
      evaluationsResults?.map((evaluation: any) => evaluation.site_visit_id || evaluation.site_visit) || []
    );

    console.log("Processing travel requests for evaluation table:", {
      totalEvaluations: evaluationsResults?.length || 0,
      siteVisitIds: Array.from(existingEvaluationSiteVisitIds),
      rawEvaluations: evaluationsResults,
      filteredSiteVisitsCount: actualResults?.length || 0
    });

    // Debug: Log each evaluation's travel request mapping
    evaluationsResults?.forEach((evaluation: any) => {
      console.log(`Evaluation ${evaluation.id}:`, {
        title: evaluation.title,
        site_visit_field: evaluation.site_visit,
        site_visit_id_field: evaluation.site_visit_id,
        status: evaluation.status
      });
    });

    return actualResults
      .filter((siteVisit: any) => {
        const hasApprovedStatus = approvedStatuses.includes(siteVisit.status_display);
        const isSupervisionType = supervisionTypes.includes(siteVisit.visit_type_display);
        return hasApprovedStatus && isSupervisionType;
      })
      .map((siteVisit: any) => {
        const hasEvaluation = existingEvaluationSiteVisitIds.has(siteVisit.id);
        const evaluation = evaluationsResults?.find((evaluation: any) =>
          (evaluation.site_visit_id && evaluation.site_visit_id === siteVisit.id) ||
          (evaluation.site_visit && evaluation.site_visit === siteVisit.id)
        );

        const result = {
          ...siteVisit,
          hasEvaluation,
          evaluationStatus: evaluation?.status || 'PENDING',
          evaluationId: evaluation?.id || null,
        };

        console.log(`Processing travel request ${siteVisit.location_name} (${siteVisit.id}):`, {
          hasEvaluation,
          evaluationId: evaluation?.id,
          status: evaluation?.status,
          evaluationTitle: evaluation?.title
        });

        if (hasEvaluation) {
          console.log(`Travel request ${siteVisit.id} has evaluation:`, {
            evaluationId: evaluation?.id,
            status: evaluation?.status,
            hasEvaluation
          });
        } else {
          console.log(`No evaluation found for travel request ${siteVisit.location_name} (${siteVisit.id})`);
        }

        return result;
      });
  }, [siteVisitsData, evaluationsData]);

  // Get evaluations data - use the correct nested structure
  const evaluations = evaluationsData?.data?.results || evaluationsData?.results || [];

  // Calculate statistics
  const stats = React.useMemo(() => {
    const totalSiteVisits = siteVisitsForEvaluation.length;
    const pendingEvaluations = siteVisitsForEvaluation.filter((sv: any) => !sv.hasEvaluation).length;
    const inProgressEvaluations = evaluations.filter((e: any) => e.status === SupervisionEvaluationStatus.IN_PROGRESS).length;
    const completedEvaluations = evaluations.filter((e: any) => e.status === SupervisionEvaluationStatus.COMPLETED).length;

    return {
      totalSiteVisits,
      pendingEvaluations,
      inProgressEvaluations,
      completedEvaluations,
      totalEvaluations: evaluations.length
    };
  }, [siteVisitsForEvaluation, evaluations]);

  // Handlers
  const handleCreateEvaluation = (siteVisitId?: string) => {
    if (siteVisitId) {
      setSelectedSiteVisitId(siteVisitId);
    }
    setEvaluationDialogOpen(true);
  };

  const handleViewEvaluation = (siteVisitId: string) => {
    // Use the correct evaluations array that handles nested structure
    const evaluationsArray = evaluationsData?.data?.results || evaluationsData?.results || [];
    const evaluation = evaluationsArray.find((evaluation: any) =>
      (evaluation.site_visit_id && evaluation.site_visit_id === siteVisitId) ||
      (evaluation.site_visit && evaluation.site_visit === siteVisitId)
    );
    if (evaluation) {
      console.log("Navigating to evaluation:", evaluation.id, "for travel request:", siteVisitId);
      router.push(`/dashboard/programs/plan/supervision-evaluation/${evaluation.id}`);
    } else {
      console.warn("No evaluation found for travel request:", siteVisitId);
      console.log("Available evaluations:", evaluationsArray?.map((e: any) => ({
        id: e.id,
        site_visit_id: e.site_visit_id,
        site_visit: e.site_visit,
        title: e.title
      })));
    }
  };

  const handleViewSiteVisit = (siteVisitId: string) => {
    router.push(`/dashboard/programs/plan/site-visit/${siteVisitId}`);
  };

  const handleViewEvaluationDetails = (evaluationId: string) => {
    router.push(`/dashboard/programs/plan/supervision-evaluation/${evaluationId}`);
  };

  const handleEditEvaluation = (evaluationId: string) => {
    // Navigate to edit evaluation
    // answers are edited on the details page (there is no separate edit page)
    router.push(`/dashboard/programs/plan/supervision-evaluation/${evaluationId}`);
  };

  const handleViewReport = (evaluationId: string) => {
    router.push(`/dashboard/programs/plan/supervision-evaluation/${evaluationId}/report`);
  };

  const handleDeleteEvaluation = (evaluationId: string) => {
    // TODO: Implement delete evaluation logic
    console.log("Delete evaluation:", evaluationId);
  };

  const handleDownloadReport = (evaluationId: string) => {
    // TODO: Implement download report logic
    console.log("Download evaluation report:", evaluationId);
  };

  const handleEvaluationSuccess = (evaluationId: string) => {
    setEvaluationDialogOpen(false);
    setSelectedSiteVisitId("");

    console.log("Evaluation created successfully, refreshing data...");

    // Refetch both evaluations and travel requests to update the table
    // Use a small delay to ensure backend data is consistent
    setTimeout(() => {
      refetchEvaluations();
      refetchSiteVisits();
      console.log("Data refetch triggered for evaluations and travel requests");
    }, 500);

    // Navigate to conduct evaluation if successful
    if (!evaluationId.startsWith('site-visit-')) {
      setTimeout(() => {
        console.log("Navigating to evaluation:", evaluationId);
        router.push(`/dashboard/programs/plan/supervision-evaluation/${evaluationId}`);
      }, 1500); // Increased delay to allow data refresh
    }
  };

  // CSV that opens in Excel (BOM so Excel reads the naira sign and accents correctly)
  const downloadCsv = (name: string, rows: (string | number | null | undefined)[][]) => {
    const esc = (v: any) => {
      const t = v === null || v === undefined ? "" : String(v);
      return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
    };
    const csv = "\ufeff" + rows.map((r) => r.map(esc).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url; a.download = name; a.click();
    URL.revokeObjectURL(url);
  };
  const today = new Date().toISOString().slice(0, 10);

  // Scores report: every evaluation with section scores, then the average per section (weakest first)
  const handleGenerateReport = async () => {
    try {
      const res = await AxiosWithToken.get("programs/supervision-evaluations/scores-report/", { params: { page_size: 5000 } });
      const { rows = [], sections_summary = [] } = res.data?.data ?? res.data ?? {};
      if (!rows.length) { toast.info("There are no evaluations to report yet."); return; }
      const sectionNames: string[] = Array.from(new Set(rows.flatMap((r: any) => Object.keys(r.sections || {})))).sort() as string[];
      const table = [
        ["Evaluation", "Trip", "Location", "Facility", "Date", "Evaluator", "Status", "Score %", "Rating", "Yes", "No", "N/A",
          ...sectionNames.map((n) => `${n} %`)],
        ...rows.map((r: any) => [r.evaluation, r.trip, r.location, r.facility, r.date, r.evaluator, r.status, r.score,
          r.rating, r.yes, r.no, r.na, ...sectionNames.map((n) => r.sections?.[n] ?? "")]),
        [],
        ["Average by section (weakest first)"],
        ["Section", "Evaluations", "Average score %"],
        ...sections_summary.map((s: any) => [s.section, s.evaluations, s.average_score]),
      ];
      downloadCsv(`supervision-scores-${today}.csv`, table);
    } catch {
      toast.error("Could not build the report");
    }
  };

  // Data export: one row per evaluation as listed
  const handleExportData = async () => {
    try {
      const res = await AxiosWithToken.get("programs/supervision-evaluations/", { params: { page_size: 5000, size: 5000 } });
      const body = res.data?.data ?? res.data;
      const list: any[] = body?.results || body || [];
      if (!list.length) { toast.info("There are no evaluations to export yet."); return; }
      downloadCsv(`supervision-evaluations-${today}.csv`, [
        ["Evaluation", "Trip", "Location", "Date", "Evaluator", "Status", "Score %", "Rating"],
        ...list.map((e) => [e.title, e.site_visit_title, e.site_visit_location, e.evaluation_date, e.evaluator_name,
          e.status, e.overall_score, e.overall_rating]),
      ]);
    } catch {
      toast.error("Could not export the evaluations");
    }
  };

  // Add manual refresh function for testing
  const handleManualRefresh = async () => {
    console.log("Manual refresh triggered...");

    try {
      console.log("Refetching evaluations...");
      const evalResult = await refetchEvaluations();
      console.log("Evaluations refetch result:", evalResult);

      console.log("Refetching travel requests...");
      const siteVisitResult = await refetchSiteVisits();
      console.log("Travel requests refetch result:", siteVisitResult);
    } catch (error) {
      console.error("Refetch error:", error);
    }
  };

  // Table columns
  const siteVisitColumns = createSiteVisitEvaluationColumns({
    onCreateEvaluation: handleCreateEvaluation,
    onViewEvaluation: handleViewEvaluation,
    onViewSiteVisit: handleViewSiteVisit,
    onViewReport: handleViewReport,
  });

  const supervisionEvaluationColumns = createSupervisionEvaluationColumns({
    onViewDetails: handleViewEvaluationDetails,
    onEdit: handleEditEvaluation,
    onDelete: handleDeleteEvaluation,
    onDownloadReport: handleDownloadReport,
  });

  return (
    <div className="p-6">
      <BreadcrumbCard list={breadcrumbs} />

      <div className="mt-6">
        {/* Header */}
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Supervision Evaluation Management</h1>
            <p className="text-gray-600 mt-1">
              Manage evaluations for approved supervision travel requests
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleGenerateReport}
              className="flex items-center gap-2"
            >
              <BarChart size={16} />
              Generate Report
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportData}
              className="flex items-center gap-2"
            >
              <FileDown size={16} />
              Export Data
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleManualRefresh}
              className="flex items-center gap-2"
            >
              Refresh
            </Button>

            <Dialog open={evaluationDialogOpen} onOpenChange={setEvaluationDialogOpen}>
              <DialogTrigger asChild>
                <Button
                  size="sm"
                  className="flex items-center gap-2"
                >
                  <Plus size={16} />
                  New Evaluation
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create Supervision Evaluation</DialogTitle>
                  <DialogDescription>
                    Create a new supervision evaluation to assess performance and provide feedback
                  </DialogDescription>
                </DialogHeader>
                <SupervisionEvaluationForm
                  siteVisitId={selectedSiteVisitId}
                  onSuccess={handleEvaluationSuccess}
                  onCancel={() => setEvaluationDialogOpen(false)}
                />
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Site visits to evaluate</p>
                  <p className="text-2xl font-bold">{stats.totalSiteVisits}</p>
                </div>
                <ClipboardList className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Visits not yet evaluated</p>
                  <p className="text-2xl font-bold text-orange-600">{stats.pendingEvaluations}</p>
                </div>
                <Target className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Evaluations in progress</p>
                  <p className="text-2xl font-bold text-blue-600">{stats.inProgressEvaluations}</p>
                </div>
                <TrendingUp className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Evaluations completed</p>
                  <p className="text-2xl font-bold text-green-600">{stats.completedEvaluations}</p>
                </div>
                <BarChart className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Total Evaluations</p>
                  <p className="text-2xl font-bold">{stats.totalEvaluations}</p>
                </div>
                <Filter className="h-8 w-8 text-gray-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="site-visits" className="flex items-center gap-2">
              <ClipboardList className="h-4 w-4" />
              Site Visits Needing Evaluation
            </TabsTrigger>
            <TabsTrigger value="evaluations" className="flex items-center gap-2">
              <BarChart className="h-4 w-4" />
              All Evaluations
            </TabsTrigger>
          </TabsList>

          <TabsContent value="site-visits" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Site Visits Requiring Evaluation</CardTitle>
                <p className="text-sm text-gray-600">
                  Approved supervision travel requests that need evaluation assessment
                </p>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={siteVisitColumns}
                  data={siteVisitsForEvaluation}
                  isLoading={isLoadingSiteVisits}
                  pagination={{
                    page: siteVisitParams.page || 1,
                    pageSize: siteVisitParams.page_size || 20,
                    total: siteVisitsData?.count || 0,
                    onPageChange: (page) => setSiteVisitParams(prev => ({ ...prev, page })),
                    onPageSizeChange: (pageSize) => setSiteVisitParams(prev => ({ ...prev, page_size: pageSize })),
                  }}
                  onSearch={(search) => setSiteVisitParams(prev => ({ ...prev, search, page: 1 }))}
                />
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="evaluations" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>All Supervision Evaluations</CardTitle>
                <p className="text-sm text-gray-600">
                  Complete list of created supervision evaluations with their status
                </p>
              </CardHeader>
              <CardContent>
                <DataTable
                  columns={supervisionEvaluationColumns}
                  onRowClick={(row: any) => router.push(`/dashboard/programs/plan/supervision-evaluation/${(row.original || row).id}`)}
                  data={evaluations}
                  isLoading={isLoadingEvaluations}
                  pagination={{
                    page: evaluationParams.page || 1,
                    pageSize: evaluationParams.page_size || 20,
                    total: evaluationsData?.count || 0,
                    onPageChange: (page) => setEvaluationParams(prev => ({ ...prev, page })),
                    onPageSizeChange: (pageSize) => setEvaluationParams(prev => ({ ...prev, page_size: pageSize })),
                  }}
                  onSearch={(search) => setEvaluationParams(prev => ({ ...prev, search, page: 1 }))}
                />
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default SupervisionEvaluationPage;