"use client";

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import Card from "@/components/Card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import StatusBadge from "@/components/StatusBadge";
import { formatLabel } from "@/utils/formatLabel";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

const scoreText = (v: number) => (v >= 80 ? "text-green-700" : v >= 50 ? "text-amber-700" : "text-red-700");
const scoreBar = (v: number | null) => (v == null ? "bg-gray-300" : v >= 80 ? "bg-green-600" : v >= 50 ? "bg-amber-500" : "bg-red-600");
// rating -> badge colour: Excellent/Good green, Satisfactory/Needs improvement amber, Poor red
const ratingTone = (v: number) => (v >= 80 ? "APPROVED" : v >= 50 ? "PENDING" : "REJECTED");

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "";

const errorText = (e: any, fallback: string) => {
  const d = e?.response?.data;
  return d?.detail || d?.message || d?.comments || fallback;
};

/**
 * What the evaluator concluded, and the supervisor's review: return to the evaluator, mark reviewed,
 * or approve. The server decides who may review (evaluation.can_review) and records who did.
 */
export default function EvaluationReviewPanel({ evaluation }: { evaluation: any }) {
  const queryClient = useQueryClient();
  const [comments, setComments] = useState("");
  const status: string = evaluation?.status || "";
  const id: string = evaluation?.id;

  const act = useMutation({
    mutationFn: async (kind: "return" | "review" | "approve") => {
      if (kind === "return") {
        return (await AxiosWithToken.post(`programs/supervision-evaluations/${id}/return/`, { comments })).data;
      }
      return (await AxiosWithToken.post(`programs/supervision-evaluations/${id}/review/`, {
        comments, approve: kind === "approve",
      })).data;
    },
    onSuccess: (_d, kind) => {
      toast.success(kind === "return" ? "Returned to the evaluator" : kind === "approve" ? "Evaluation approved" : "Marked as reviewed");
      setComments("");
      queryClient.invalidateQueries({ queryKey: ["supervision-evaluation", id] });
      queryClient.invalidateQueries({ queryKey: ["supervision-evaluations"] });
      setTimeout(() => window.location.reload(), 400);
    },
    onError: (e: any) => toast.error(errorText(e, "Could not save the review")),
  });

  if (!["COMPLETED", "REVIEWED", "APPROVED"].includes(status)) return null;

  const reviewer = evaluation?.reviewed_by;
  const reviewerName = reviewer ? `${reviewer.first_name || ""} ${reviewer.last_name || ""}`.trim() || reviewer.email : null;
  const actionPoints: string[] = String(evaluation?.action_points || "").split("\n").filter(Boolean);

  return (
    <div className="space-y-4">
      {evaluation?.score_breakdown?.overall != null && (
        <Card className="p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-lg font-semibold">Score</h3>
              <p className="text-xs text-gray-600">
                Yes ÷ (Yes + No) across {evaluation.score_breakdown.answered} answered questions; N/A does not count against the facility.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className={`text-3xl font-bold ${scoreText(evaluation.score_breakdown.overall)}`}>
                {evaluation.score_breakdown.overall}%
              </span>
              <StatusBadge status={ratingTone(evaluation.score_breakdown.overall)} label={formatLabel(evaluation.score_breakdown.rating)} />
            </div>
          </div>
          <div className="space-y-3">
            {(evaluation.score_breakdown.sections || []).map((sec: any) => (
              <div key={sec.section}>
                <div className="flex justify-between text-sm mb-1">
                  <span>{formatLabel(sec.section)}</span>
                  <span className="text-gray-600">
                    {sec.score == null ? "N/A" : `${sec.score}%`} · {sec.yes} yes, {sec.no} no{sec.na ? `, ${sec.na} N/A` : ""}
                  </span>
                </div>
                <div className="h-2 rounded bg-gray-100">
                  <div className={`h-2 rounded ${scoreBar(sec.score)}`} style={{ width: `${sec.score ?? 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Findings and agreed actions</h3>
          <StatusBadge status={status} />
        </div>
        <div className="grid gap-4 md:grid-cols-2 text-sm">
          <div>
            <p className="text-gray-600 mb-1">Key findings</p>
            <p className="whitespace-pre-line">{evaluation?.key_findings || "—"}</p>
          </div>
          <div>
            <p className="text-gray-600 mb-1">Recommendations</p>
            <p className="whitespace-pre-line">{evaluation?.recommendations || "—"}</p>
          </div>
          <div>
            <p className="text-gray-600 mb-1">Action points</p>
            {actionPoints.length ? (
              <ul className="list-disc pl-5 space-y-1">{actionPoints.map((a) => <li key={a}>{a.replace(/^\d+\.\s*/, "")}</li>)}</ul>
            ) : <p>—</p>}
          </div>
          <div>
            <p className="text-gray-600 mb-1">Follow-up visit</p>
            <p>{fmtDate(evaluation?.revisit_date) || "Not required"}</p>
          </div>
        </div>
      </Card>

      <Card className="p-6 space-y-4">
        <h3 className="text-lg font-semibold">Review</h3>
        {reviewerName ? (
          <p className="text-sm text-gray-700">
            {status === "APPROVED" ? "Approved" : "Reviewed"} by <b>{reviewerName}</b>
            {evaluation?.reviewed_at ? ` on ${fmtDate(evaluation.reviewed_at)}` : ""}.
          </p>
        ) : (
          <p className="text-sm text-gray-700">Waiting for the evaluator&apos;s supervisor (or the trip&apos;s reviewer or approver) to review.</p>
        )}
        {evaluation?.comments && <p className="text-sm text-gray-600 whitespace-pre-line">{evaluation.comments}</p>}

        {evaluation?.can_review && status !== "APPROVED" && (
          <div className="space-y-3 border-t pt-4">
            <Textarea rows={3} value={comments} onChange={(e) => setComments(e.target.value)}
                      placeholder="Your comments (required when returning it to the evaluator)" />
            <div className="flex flex-wrap justify-end gap-2">
              <Button variant="outline" disabled={act.isPending || !comments.trim()} onClick={() => act.mutate("return")}>
                Return to evaluator
              </Button>
              {status === "COMPLETED" && (
                <Button variant="outline" disabled={act.isPending} onClick={() => act.mutate("review")}>
                  Mark reviewed
                </Button>
              )}
              <Button disabled={act.isPending} onClick={() => act.mutate("approve")}>
                {act.isPending ? "Saving..." : "Approve"}
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
