"use client";

import { useEffect, useState } from "react";
import EditInterviewPanelDialog from "./EditInterviewPanelDialog";
import { recommendationText } from "@/utils/interviewRecommendation";
import PdfDownloadButton from "@/components/PdfDownloadButton";
import { downloadInterviewerSheet, downloadPanelScoreSheets } from "@/utils/panelScoreSheets";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { LoadingSpinner } from "@/components/Loading";

interface InterviewScore {
  id: string;
  interviewer?: string | { id: string };
  status?: string;
  interviewer_name: string;
  relevant_experience: number;
  project_management: number;
  recent_experience: number;
  comparable_projects: number;
  communication_skills: number;
  technical_skill: number;
  relevant_qualification: number;
  academic_credentials: number;
  timeline_management: number;
  toolset_framework: number;
  total_score: number;
  percentage_score: number;
  submitted_at: string;
  recommendation_choice?: string;
  follow_up_with?: string;
  refer_to_position?: string;
  recommendation?: string;
}

interface Interview {
  id: string;
  applicant: string;
  committee_members: Array<string | { id: string; name?: string }>;
  committee_member_names?: string[];
  interview_type?: string;
  /** HR manager or system admin (server decides) */
  can_edit_panel?: boolean;
  interview_date: string;
  status: string;
}

interface InterviewScoresSectionProps {
  applicantId: string;
}

const CRITERIA_LABELS = [
  { key: "appearance_rating", label: "Appearance", commentKey: "appearance_comments" },
  { key: "communication_rating", label: "Communication", commentKey: "communication_comments" },
  { key: "teamwork_rating", label: "Teamwork", commentKey: "teamwork_comments" },
  { key: "ethics_rating", label: "Ethics", commentKey: "ethics_comments" },
  { key: "analytical_rating", label: "Analytical Skills", commentKey: "analytical_comments" },
  { key: "knowledge_rating", label: "Knowledge", commentKey: "knowledge_comments" },
  { key: "experience_rating", label: "Experience", commentKey: "experience_comments" },
];

export default function InterviewScoresSection({ applicantId }: InterviewScoresSectionProps) {
  const [loading, setLoading] = useState(true);
  const [interview, setInterview] = useState<Interview | null>(null);
  const [scores, setScores] = useState<InterviewScore[]>([]);
  const [averageScores, setAverageScores] = useState<any>(null);

  useEffect(() => {
    fetchInterviewScores();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [applicantId]);

  const fetchInterviewScores = async () => {
    try {
      setLoading(true);

      // Fetch all interviews to find the one for this applicant
      const interviewsResponse = await AxiosWithToken.get('/programs/adhoc/interviews/');
      const allInterviews = interviewsResponse.data?.data?.results || interviewsResponse.data?.data || [];

      // Find interview for this applicant
      const applicantInterview = allInterviews.find((int: any) => {
        const intApplicant = int.applicant;
        const appId = typeof intApplicant === 'string' ? intApplicant : intApplicant?.id;
        return appId === applicantId;
      });

      if (!applicantInterview) {
        console.log('No interview found for this applicant');
        setLoading(false);
        return;
      }

      setInterview(applicantInterview);

      // Fetch all scores for this interview
      const scoresResponse = await AxiosWithToken.get('/programs/adhoc/interview-scores/');
      const allScores = scoresResponse.data?.data?.results || scoresResponse.data?.data || [];

      // Filter scores for this interview
      // submitted scores only: a member added to the panel has a pending (empty) score until they submit
      const interviewScores = allScores.filter((score: any) => {
        const scoreIntId = typeof score.interview === 'string' ? score.interview : score.interview?.id;
        return scoreIntId === applicantInterview.id && (!score.status || score.status === 'SUBMITTED');
      });

      // Debug: Check if scores match expected format
      if (interviewScores.length > 0) {
        const firstScore = interviewScores[0];
        const calculatedFromCriteria = CRITERIA_LABELS.reduce((sum, { key }) => sum + (parseInt(firstScore[key]) || 0), 0);
        console.log('Score check:', {
          totalScoreFromAPI: firstScore.total_score,
          calculatedFromCriteria,
          criteria: CRITERIA_LABELS.map(({ key }) => ({ [key]: firstScore[key] }))
        });
      }

      setScores(interviewScores);
      if (!interviewScores.length) setAverageScores(null);

      // Calculate averages
      if (interviewScores.length > 0) {
        const averages: any = {};
        let totalSum = 0;

        CRITERIA_LABELS.forEach(({ key }) => {
          const sum = interviewScores.reduce((acc: number, score: any) => {
            const value = parseInt(score[key]) || 0;
            return acc + value;
          }, 0);
          const avg = sum / interviewScores.length;
          averages[key] = avg;
          totalSum += avg;
        });

        averages.total = totalSum;
        averages.percentage = (totalSum / 35) * 100; // Max score is 35 (7 criteria × 5 points)

        setAverageScores(averages);
      }

      setLoading(false);
    } catch (error) {
      console.error('Error fetching interview scores:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6">
        <LoadingSpinner />
      </div>
    );
  }

  if (!interview) {
    return null; // no interview scheduled for this candidate
  }

  const panel = (interview.committee_members || []).map((m, i) =>
    typeof m === 'string'
      ? { id: m, name: interview.committee_member_names?.[i] || 'Panel member' }
      : { id: m.id, name: m.name || interview.committee_member_names?.[i] || 'Panel member' }
  );
  const submittedIds = scores
    .map((sc) => (typeof sc.interviewer === 'string' ? sc.interviewer : sc.interviewer?.id))
    .filter(Boolean) as string[];
  const isPanel = (interview.interview_type || 'COMMITTEE') === 'COMMITTEE';

  return (
    <div className="space-y-6 p-6 bg-white rounded-lg border">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b pb-4">
        <div>
          <h3 className="font-semibold text-lg">Interview Scores</h3>
          <p className="text-sm text-gray-500 mt-1">
            {scores.length} of {panel.length} committee members have submitted scores
          </p>
          {panel.length > 0 && <p className="text-xs text-gray-500 mt-1">Panel: {panel.map((m) => m.name).join(", ")}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {isPanel && interview.can_edit_panel && (
            <EditInterviewPanelDialog
              interviewId={interview.id}
              members={panel}
              submittedIds={submittedIds}
              onSaved={fetchInterviewScores}
            />
          )}
          {scores.length > 0 && (
            <PdfDownloadButton label="Download all score sheets" make={() => downloadPanelScoreSheets("adhoc", applicantId)} />
          )}
        </div>
      </div>

      {scores.length === 0 && <p className="text-sm text-gray-500">No panel member has submitted a score yet.</p>}

      {/* Average Scores Summary */}
      {averageScores && (
        <div className="bg-blue-50 p-4 rounded-lg">
          <h4 className="font-semibold text-md mb-3">Average Score</h4>
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">
                {averageScores.total.toFixed(1)}
              </div>
              <div className="text-sm text-gray-600">Total Score</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-bold text-blue-600">
                {averageScores.percentage.toFixed(1)}%
              </div>
              <div className="text-sm text-gray-600">Percentage</div>
            </div>
          </div>
        </div>
      )}

      {/* Individual Interviewer Scores */}
      <div className="space-y-4">
        <h4 className="font-semibold text-md">Individual Scores</h4>
        {scores.map((score, index) => {
          // Calculate total from individual criteria if total_score is not available
          const calculatedTotal = CRITERIA_LABELS.reduce((sum, { key }) => {
            return sum + (parseInt((score as any)[key]) || 0);
          }, 0);
          const totalScore = score.total_score || calculatedTotal;
          const percentage = (totalScore / 35 * 100).toFixed(0);

          return (
            <div key={score.id} className="border rounded-lg p-4">
              <div className="flex justify-between items-center mb-3">
                <div className="flex flex-wrap items-center gap-2">
                  <h5 className="font-medium">
                    Interviewer {index + 1}: {score.interviewer_name || 'Anonymous'}
                  </h5>
                  {score.interviewer_name && (
                    <PdfDownloadButton
                      label="Score sheet"
                      variant="ghost"
                      make={() => downloadInterviewerSheet("adhoc", applicantId, score.interviewer_name)}
                    />
                  )}
                </div>
                <div className="text-right">
                  <div className="font-bold text-lg">
                    {totalScore}/35
                  </div>
                  <div className="text-sm text-gray-500">
                    {percentage}%
                  </div>
                </div>
              </div>

              {/* Criteria Breakdown */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
                {CRITERIA_LABELS.map(({ key, label }) => {
                  const value = parseInt((score as any)[key]) || 0;
                  return (
                    <div key={key} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <span className="text-gray-700">{label}</span>
                      <span className="font-medium">{value}/5</span>
                    </div>
                  );
                })}
              </div>
              {(score.recommendation_choice || score.recommendation) && (
                <div className="mt-3 space-y-1 border-t pt-3 text-sm">
                  {score.recommendation_choice && (
                    <p>
                      <span className="text-gray-500">Recommendation: </span>
                      <span className="font-medium">{recommendationText(score as any)}</span>
                    </p>
                  )}
                  {score.recommendation && (
                    <p>
                      <span className="text-gray-500">{score.recommendation_choice ? "Comments: " : "Recommendation: "}</span>
                      {score.recommendation}
                    </p>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Average Criteria Breakdown */}
      {averageScores && scores.length > 1 && (
        <div className="border-t pt-4">
          <h4 className="font-semibold text-md mb-3">Average by Criteria</h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm">
            {CRITERIA_LABELS.map(({ key, label }) => (
              <div key={key} className="flex justify-between items-center p-2 bg-green-50 rounded">
                <span className="text-gray-700">{label}</span>
                <span className="font-medium text-green-700">
                  {averageScores[key].toFixed(1)}/5
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
