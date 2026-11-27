"use client";

import { useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import EyeIcon from "@/components/icons/EyeIcon";
import { useParams } from "next/navigation";
import DataTable from "@/components/Table/DataTable";
import SearchIcon from "@/components/icons/SearchIcon";
import FilterIcon from "@/components/icons/FilterIcon";
import { Loading } from "@/components/Loading";
import { useGetInterviews } from "@/features/hr/controllers/hrInterviewController";
import { usePatchJobApplicationAccepted, useGetJobApplications } from "@/features/hr/controllers/hrJobApplicationsController";
import { useGetFinalScores } from "@/features/hr/controllers/finalScoreController";
import { CheckCheckIcon } from "lucide-react";
import { toast } from "sonner";
import InterviewAnalysisDetailModal from "@/features/hr/components/advertisement/id/InterviewAnalysisDetailModal";
import { useQueryClient } from "@tanstack/react-query";

interface InterviewWithAnalysis {
  id: string;
  applicant_name: string;
  application: any;
  appearance_rating: number;
  communication_rating: number;
  teamwork_rating: number;
  ethics_rating: number;
  analytical_rating: number;
  technical_rating: number;
  knowledge_rating: number;
  experience_rating: number;
  average_score: number;
  percentage_score: number;
  total_interviewers: number;
  completed_evaluations: number;
  scores?: any[];
  // Final score fields
  test_average?: number;
  overall_score?: number;
  recommendation?: string;
}

// Helper function to get cell background color based on score (AHNI Design)
const getScoreColor = (score: number | null | undefined): string => {
  if (score === null || score === undefined) return "#F3F4F6"; // Gray for no score

  if (score >= 4.5) return "#86EFAC"; // Green-300 for excellent (5)
  if (score >= 3.5) return "#BEF264"; // Lime-300 for very good (4)
  if (score >= 2.5) return "#FDE047"; // Yellow-300 for average (3)
  if (score >= 1.5) return "#FCA5A5"; // Red-300 for below average (2)
  return "#FCA5A5"; // Red-300 for poor (1)
};

// Helper function to get recommendation badge color
const getRecommendationColor = (recommendation: string | undefined): string => {
  switch (recommendation) {
    case "RECOMMEND_HIRE":
      return "bg-green-500 text-white";
    case "KIV":
      return "bg-blue-500 text-white";
    case "REJECT":
      return "bg-red-500 text-white";
    case "HOLD":
      return "bg-yellow-500 text-white";
    default:
      return "bg-gray-500 text-white";
  }
};

// Helper function to format recommendation text
const formatRecommendation = (recommendation: string | undefined): string => {
  switch (recommendation) {
    case "RECOMMEND_HIRE":
      return "Recommended for hire";
    case "KIV":
      return "KIV";
    case "REJECT":
      return "Reject";
    case "HOLD":
      return "Hold";
    case "REFER_TO_POSITION":
      return "Refer";
    case "SCHEDULE_FOLLOW_UP":
      return "Follow-up";
    default:
      return "-";
  }
};

const InterviewTable = () => {
  const params = useParams();
  const paramsID = params?.id as string;
  const { data, isLoading } = useGetInterviews({ id: paramsID });

  // Fetch applications to get application IDs
  const { data: applicationsData, isLoading: applicationsLoading } = useGetJobApplications({
    id: paramsID,
    size: 1000,
  });

  // Fetch final scores for this advertisement
  const { data: finalScoresData, isLoading: finalScoresLoading } = useGetFinalScores(
    { advertisement: paramsID },
    !!paramsID
  );

  const [selectedInterview, setSelectedInterview] = useState<InterviewWithAnalysis | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [page, setPage] = useState(1);

  if (isLoading || applicationsLoading || finalScoresLoading) {
    return <Loading />;
  }

  const allInterviews = (data?.data as any)?.results || [];
  const allApplications = (applicationsData?.data as any)?.results || [];

  // Get final scores results (list endpoint returns paginated response)
  const finalScores = Array.isArray(finalScoresData?.results)
    ? finalScoresData.results
    : Array.isArray(finalScoresData?.data?.results)
    ? finalScoresData.data.results
    : Array.isArray(finalScoresData?.data)
    ? finalScoresData.data
    : [];

  // Create a map of application ID -> final score for quick lookup
  const applicationToFinalScore = new Map();
  finalScores.forEach((score: any) => {
    if (score.application) {
      applicationToFinalScore.set(score.application, score);
    }
  });

  // Debug logging (can be removed in production)
  // console.log("🔍 InterviewTable Debug:");
  // console.log("📋 All interviews:", allInterviews);
  // console.log("📋 All applications:", allApplications);
  // console.log("📊 Total interviews count:", allInterviews.length);

  // Create a map of email -> applicationId for quick lookup
  const emailToApplicationId = new Map();
  allApplications.forEach((app: any) => {
    if (app.applicant_email) {
      emailToApplicationId.set(app.applicant_email, app.id);
    }
  });

  // Filter to only show completed interviews (with actual evaluations) and merge with final scores
  const conductedInterviews = allInterviews
    .filter((interview: any) => {
      // Check for multi-scorer interviews
      const hasScores = (interview.scores && interview.scores.length > 0) ||
                       (interview.interviewer_scores && interview.interviewer_scores.length > 0) ||
                       (interview.completed_evaluations && interview.total_interviewers &&
                        interview.completed_evaluations >= interview.total_interviewers);

      // Check for legacy single-scorer interviews
      const hasComments = interview.appearance_comments ||
                         interview.communication_comments ||
                         interview.teamwork_comments ||
                         interview.ethics_comments ||
                         interview.analytical_comments ||
                         interview.knowledge_comments ||
                         interview.experience_comments;

      const hasRecommendation = interview.recommendation && interview.recommendation.trim().length > 0;

      return hasScores || hasComments || hasRecommendation;
    })
    .map((interview: any) => {
      // Get application ID from interview
      const applicationId =
        typeof interview.application === "string"
          ? interview.application
          : interview.application?.id;

      // Merge with final score data if available
      const finalScore = applicationId
        ? applicationToFinalScore.get(applicationId)
        : null;

      return {
        ...interview,
        test_average: finalScore?.aptitude_test_score || null,
        overall_score: finalScore?.final_score || null,
        recommendation: finalScore?.recommendation || null,
      };
    });

  const scheduledInterviews = allInterviews.filter((interview: any) => {
    const hasScores = (interview.scores && interview.scores.length > 0) ||
                     (interview.interviewer_scores && interview.interviewer_scores.length > 0) ||
                     (interview.completed_evaluations && interview.total_interviewers &&
                      interview.completed_evaluations >= interview.total_interviewers);

    const hasComments = interview.appearance_comments ||
                       interview.communication_comments ||
                       interview.teamwork_comments ||
                       interview.ethics_comments ||
                       interview.analytical_comments ||
                       interview.knowledge_comments ||
                       interview.experience_comments;

    const hasRecommendation = interview.recommendation && interview.recommendation.trim().length > 0;

    return !(hasScores || hasComments || hasRecommendation);
  });

  const columns: ColumnDef<InterviewWithAnalysis>[] = [
    {
      header: "Applicant Name",
      accessorKey: "applicant_name",
      size: 200,
      cell: ({ row }) => (
        <p className="font-medium text-sm">{row.original.applicant_name || "N/A"}</p>
      ),
    },
    {
      header: "Appearance",
      accessorKey: "appearance_rating",
      size: 90,
      cell: ({ row }) => {
        const score = Number(row.original.appearance_rating || 0);
        return (
          <div
            className="w-full h-full flex items-center justify-center font-medium text-sm"
            style={{ backgroundColor: getScoreColor(score) }}
          >
            {score.toFixed(1)}
          </div>
        );
      },
    },
    {
      header: "Communication",
      accessorKey: "communication_rating",
      size: 110,
      cell: ({ row }) => {
        const score = Number(row.original.communication_rating || 0);
        return (
          <div
            className="w-full h-full flex items-center justify-center font-medium text-sm"
            style={{ backgroundColor: getScoreColor(score) }}
          >
            {score.toFixed(1)}
          </div>
        );
      },
    },
    {
      header: "Teamwork",
      accessorKey: "teamwork_rating",
      size: 90,
      cell: ({ row }) => {
        const score = Number(row.original.teamwork_rating || 0);
        return (
          <div
            className="w-full h-full flex items-center justify-center font-medium text-sm"
            style={{ backgroundColor: getScoreColor(score) }}
          >
            {score.toFixed(1)}
          </div>
        );
      },
    },
    {
      header: "Ethics",
      accessorKey: "ethics_rating",
      size: 90,
      cell: ({ row }) => {
        const score = Number(row.original.ethics_rating || 0);
        return (
          <div
            className="w-full h-full flex items-center justify-center font-medium text-sm"
            style={{ backgroundColor: getScoreColor(score) }}
          >
            {score.toFixed(1)}
          </div>
        );
      },
    },
    {
      header: "Analytical",
      accessorKey: "analytical_rating",
      size: 90,
      cell: ({ row }) => {
        const score = Number(row.original.analytical_rating || 0);
        return (
          <div
            className="w-full h-full flex items-center justify-center font-medium text-sm"
            style={{ backgroundColor: getScoreColor(score) }}
          >
            {score.toFixed(1)}
          </div>
        );
      },
    },
    {
      header: "Technical",
      accessorKey: "technical_rating",
      size: 90,
      cell: ({ row }) => {
        const score = Number(row.original.technical_rating || 0);
        return (
          <div
            className="w-full h-full flex items-center justify-center font-medium text-sm"
            style={{ backgroundColor: getScoreColor(score) }}
          >
            {score.toFixed(1)}
          </div>
        );
      },
    },
    {
      header: "Knowledge",
      accessorKey: "knowledge_rating",
      size: 90,
      cell: ({ row }) => {
        const score = Number(row.original.knowledge_rating || 0);
        return (
          <div
            className="w-full h-full flex items-center justify-center font-medium text-sm"
            style={{ backgroundColor: getScoreColor(score) }}
          >
            {score.toFixed(1)}
          </div>
        );
      },
    },
    {
      header: "Experience",
      accessorKey: "experience_rating",
      size: 90,
      cell: ({ row }) => {
        const score = Number(row.original.experience_rating || 0);
        return (
          <div
            className="w-full h-full flex items-center justify-center font-medium text-sm"
            style={{ backgroundColor: getScoreColor(score) }}
          >
            {score.toFixed(1)}
          </div>
        );
      },
    },
    {
      header: "Interview Avg",
      accessorKey: "percentage_score",
      size: 100,
      cell: ({ row }) => {
        const percentage = Number(row.original.percentage_score) || 0;
        return (
          <div className="w-full h-full flex items-center justify-center">
            <Badge
              className={`text-white w-16 justify-center ${
                percentage >= 80
                  ? "bg-green-600"
                  : percentage >= 60
                  ? "bg-blue-600"
                  : percentage >= 40
                  ? "bg-yellow-600"
                  : "bg-red-600"
              }`}
            >
              {percentage.toFixed(0)}
            </Badge>
          </div>
        );
      },
    },
    {
      header: "Test Average",
      accessorKey: "test_average",
      size: 100,
      cell: ({ row }) => {
        const testScore = row.original.test_average;
        if (!testScore) {
          return (
            <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
              -
            </div>
          );
        }
        const score = Number(testScore);
        return (
          <div className="w-full h-full flex items-center justify-center">
            <Badge
              className={`text-white w-16 justify-center ${
                score >= 80
                  ? "bg-green-600"
                  : score >= 60
                  ? "bg-blue-600"
                  : score >= 40
                  ? "bg-yellow-600"
                  : "bg-red-600"
              }`}
            >
              {score.toFixed(0)}
            </Badge>
          </div>
        );
      },
    },
    {
      header: "Overall",
      accessorKey: "overall_score",
      size: 100,
      cell: ({ row }) => {
        const overallScore = row.original.overall_score;
        if (!overallScore) {
          return (
            <div className="w-full h-full flex items-center justify-center text-gray-400 text-sm">
              -
            </div>
          );
        }
        const score = Number(overallScore);
        return (
          <div className="w-full h-full flex items-center justify-center">
            <Badge
              className={`text-white w-16 justify-center font-bold ${
                score >= 80
                  ? "bg-green-700"
                  : score >= 60
                  ? "bg-blue-700"
                  : score >= 40
                  ? "bg-yellow-700"
                  : "bg-red-700"
              }`}
            >
              {score.toFixed(0)}
            </Badge>
          </div>
        );
      },
    },
    {
      header: "Recommendation",
      accessorKey: "recommendation",
      size: 150,
      cell: ({ row }) => {
        const recommendation = row.original.recommendation;
        if (!recommendation) {
          return (
            <div className="w-full h-full flex items-center justify-center text-gray-400 text-xs">
              -
            </div>
          );
        }
        return (
          <div className="w-full h-full flex items-center justify-center">
            <Badge className={`${getRecommendationColor(recommendation)} text-xs px-2`}>
              {formatRecommendation(recommendation)}
            </Badge>
          </div>
        );
      },
    },
    {
      header: "Actions",
      id: "actions",
      size: 100,
      cell: ({ row }) => (
        <ActionList
          data={row.original}
          emailToApplicationId={emailToApplicationId}
          onViewDetails={() => {
            setSelectedInterview(row.original);
            setIsModalOpen(true);
          }}
        />
      ),
    },
  ];

  const PAGE_SIZE = 10;
  const currentPage = Math.min(page, Math.max(1, Math.ceil(conductedInterviews.length / PAGE_SIZE)));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-start gap-2">
        <span className="flex items-center w-1/3 px-2 py-2 border rounded-lg">
          <SearchIcon />
          <input
            placeholder="Search"
            type="text"
            className="ml-2 h-6 w-full border-none bg-none focus:outline-none outline-none"
          />
        </span>
        <Button className="shadow-sm" variant="ghost">
          <FilterIcon />
        </Button>
      </div>
      <div className="flex justify-between items-center">
        <h4 className="text-lg font-medium">COMPLETED INTERVIEWS - SCORE ANALYSIS</h4>
        <div className="text-sm text-gray-600">
          <span className="mr-4">📅 Scheduled: {scheduledInterviews.length}</span>
          <span>✅ Completed: {conductedInterviews.length}</span>
        </div>
      </div>
      {conductedInterviews.length > 0 ? (
        <DataTable
          // @ts-ignore
          data={conductedInterviews.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE)}
          columns={columns}
          isLoading={false}
          pagination={{
            total: conductedInterviews.length,
            pageSize: PAGE_SIZE,
            page: currentPage,
            onChange: (p: number) => setPage(p),
          }}
        />
      ) : (
        <div className="space-y-6">
          <div className="text-center py-8 border rounded-md">
            <p className="text-gray-500 mb-2">No completed interview evaluations yet</p>
            <p className="text-sm text-gray-400">
              Interviews will appear here after they have been conducted and scored
            </p>
          </div>

          {/* Show scheduled interviews if any exist */}
          {scheduledInterviews.length > 0 && (
            <div className="space-y-4">
              <h4 className="text-lg font-medium">SCHEDULED INTERVIEWS - PENDING EVALUATION</h4>
              <div className="border rounded-md">
                {scheduledInterviews.map((interview: any, index: number) => (
                  <div key={interview.id || index} className="p-4 border-b last:border-b-0 bg-yellow-50">
                    <div className="flex justify-between items-center">
                      <div>
                        <p className="font-medium">{interview.applicant_name || "Applicant"}</p>
                        <p className="text-sm text-gray-600">
                          Interview scheduled - Awaiting evaluation
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="bg-yellow-100 text-yellow-800">
                          Pending Evaluation
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {selectedInterview && (
        <InterviewAnalysisDetailModal
          interview={selectedInterview}
          isOpen={isModalOpen}
          onClose={() => {
            setIsModalOpen(false);
            setSelectedInterview(null);
          }}
        />
      )}
    </div>
  );
};

const ActionList = ({
  data,
  emailToApplicationId,
  onViewDetails,
}: {
  data: InterviewWithAnalysis;
  emailToApplicationId: Map<string, string>;
  onViewDetails: () => void;
}) => {
  const queryClient = useQueryClient();

  // Try to get application ID from multiple sources:
  // 1. Direct ID from application object
  // 2. Email lookup from the map
  let applicationId: string | undefined;

  if (typeof data.application === 'string') {
    applicationId = data.application;
  } else if (data.application?.id) {
    applicationId = data.application.id;
  } else if (data.application?.applicant_email) {
    // Look up application ID by email
    applicationId = emailToApplicationId.get(data.application.applicant_email);
  }

  const { patchJobApplicationAccepted } = usePatchJobApplicationAccepted(applicationId || "");

  const handleSelectApplicant = async () => {
    if (!applicationId) {
      toast.error("Application ID is missing. Cannot select applicant.");
      return;
    }

    try {
      await patchJobApplicationAccepted({ status: "ACCEPTED" });
      toast.success("Applicant selected successfully! They have been moved to the accepted list.");

      // Invalidate queries to refresh the data
      await queryClient.invalidateQueries({ queryKey: ["job-applications"] });
      await queryClient.invalidateQueries({ queryKey: ["interviews"] });
      await queryClient.invalidateQueries({ queryKey: ["combined-application-status"] });
    } catch (error: any) {
      console.error("Error selecting applicant:", error);
      const errorMessage = error?.message || "Failed to select applicant";
      toast.error(`Failed to select applicant: ${errorMessage}`);
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="ghost" className="flex gap-2 py-6">
            <MoreOptionsHorizontalIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-fit">
          <div className="flex flex-col items-start justify-between gap-1">
            <Button
              className="w-full flex items-center justify-start gap-2"
              variant="ghost"
              onClick={onViewDetails}
            >
              <EyeIcon />
              View Details
            </Button>

            <Button
              className="w-full flex items-center justify-start gap-2"
              variant="ghost"
              onClick={handleSelectApplicant}
            >
              <CheckCheckIcon />
              Select Applicant
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};

export default InterviewTable;
