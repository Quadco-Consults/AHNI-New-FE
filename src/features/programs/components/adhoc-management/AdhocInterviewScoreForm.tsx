"use client";

/**
 * Ad hoc interview score sheet (one per committee member).
 * The ad hoc score record has seven criteria rated 1-5 (total /35); this page used to reuse the
 * consultant metric (11 different criteria), whose answers were silently dropped and saved as 0/35.
 */
import { useMemo, useState } from "react";
import RecommendationChecklist from "@/components/RecommendationChecklist";
import { EMPTY_RECOMMENDATION, recommendationProblem, type RecommendationValue } from "@/utils/interviewRecommendation";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import BackNavigation from "@/components/BackNavigation";
import { Button } from "@/components/ui/button";
import { useGetSingleAdhocApplicant } from "@/features/programs/controllers/adhocApplicantController";
import { useGetUserProfile } from "@/features/auth/controllers/userController";

const CRITERIA = [
  { key: "appearance", label: "Appearance and composure" },
  { key: "communication", label: "Communication skills" },
  { key: "teamwork", label: "Teamwork" },
  { key: "ethics", label: "Work ethics and values" },
  { key: "analytical", label: "Analytical ability" },
  { key: "knowledge", label: "Knowledge of the role" },
  { key: "experience", label: "Relevant experience" },
] as const;

const SCALE = [
  { v: 1, label: "Unacceptable" },
  { v: 2, label: "Poor" },
  { v: 3, label: "Marginal" },
  { v: 4, label: "Acceptable" },
  { v: 5, label: "Excellent" },
];

const unwrap = (x: any) => {
  let d = x;
  while (d && !Array.isArray(d) && !d.results && d.data !== undefined) d = d.data;
  return Array.isArray(d) ? d : d?.results ?? [];
};

export default function AdhocInterviewScoreForm() {
  const params = useParams<{ id: string; applicantId: string }>();
  const applicantId = params?.applicantId ?? "";
  const router = useRouter();
  const qc = useQueryClient();
  const { data: applicantRes } = useGetSingleAdhocApplicant(applicantId, !!applicantId);
  const applicant: any = applicantRes?.data;

  const { data: profile } = useGetUserProfile();
  const me = profile?.data as { id?: string } | undefined;

  const { data: interviews = [], isLoading } = useQuery({
    queryKey: ["adhoc-interviews-for", applicantId],
    enabled: !!applicantId,
    queryFn: async () => {
      const r = await AxiosWithToken.get("programs/adhoc/interviews/", { params: { size: 200 } });
      return unwrap(r.data).filter((i: any) => (i.applicant?.id ?? i.applicant) === applicantId);
    },
  });
  const interview: any = interviews[interviews.length - 1];

  const { data: myScore } = useQuery({
    queryKey: ["adhoc-my-score", interview?.id],
    enabled: !!interview?.id,
    queryFn: async () => {
      try {
        const r = await AxiosWithToken.get(`programs/adhoc/interview-scores/my-score/${interview.id}/`);
        let d: any = r.data;
        while (d && !d.id && d.data) d = d.data;
        // a PENDING record is created when the interviewer is assigned; only a SUBMITTED one counts
        return d?.id && d.status === "SUBMITTED" ? d : null;
      } catch {
        return null;
      }
    },
  });

  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [preferred, setPreferred] = useState(false);
  const [recommendation, setRecommendation] = useState("");
  const [checklist, setChecklist] = useState<RecommendationValue>(EMPTY_RECOMMENDATION);
  const [saving, setSaving] = useState(false);
  const [loadedFrom, setLoadedFrom] = useState<string | null>(null);

  // pre-fill with the member's previous score sheet (if any)
  if (myScore && loadedFrom !== myScore.id) {
    const r: Record<string, number> = {};
    const c: Record<string, string> = {};
    CRITERIA.forEach(({ key }) => {
      if (myScore[`${key}_rating`]) r[key] = myScore[`${key}_rating`];
      if (myScore[`${key}_comments`]) c[key] = myScore[`${key}_comments`];
    });
    setRatings(r);
    setComments(c);
    setPreferred(!!myScore.preferred_candidate);
    setRecommendation(myScore.recommendation ?? "");
    setChecklist({
      recommendation_choice: myScore.recommendation_choice || "",
      follow_up_with: myScore.follow_up_with || "",
      refer_to_position: myScore.refer_to_position || "",
    });
    setLoadedFrom(myScore.id);
  }

  const total = useMemo(() => Object.values(ratings).reduce((a, b) => a + b, 0), [ratings]);
  const done = CRITERIA.every((c) => ratings[c.key]);
  const committee: string[] = (interview?.committee_members ?? []).map((m: any) => m?.id ?? m);
  const canScore = !!interview && (!!me?.id && (committee.includes(me.id) || (interview?.interviewer?.id ?? interview?.interviewer) === me.id));

  const submit = async () => {
    if (!done) {
      toast.error("Rate every criterion before submitting.");
      return;
    }
    const problem = recommendationProblem(checklist);
    if (problem) {
      toast.error(problem);
      return;
    }
    setSaving(true);
    try {
      const payload: Record<string, unknown> = { interview: interview.id, preferred_candidate: preferred, recommendation, ...checklist };
      CRITERIA.forEach(({ key }) => {
        payload[`${key}_rating`] = ratings[key];
        payload[`${key}_comments`] = comments[key] ?? "";
      });
      await AxiosWithToken.post("programs/adhoc/interview-scores/", payload);
      toast.success("Interview score submitted.");
      qc.invalidateQueries({ queryKey: ["adhocApplicant", applicantId] });
      qc.invalidateQueries({ queryKey: ["adhocApplicantsByAd"] });
      router.push(window.location.pathname.replace(/adhoc-interview\/?$/, "details"));
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "The score could not be submitted.");
      setSaving(false);
    }
  };

  return (
    <section className="space-y-6">
      <BackNavigation />
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-gray-900">Ad hoc interview score sheet</h1>
        <p className="mt-1 text-gray-700">
          Candidate: <b>{applicant ? `${applicant.sur_name ?? applicant.surname ?? ""} ${applicant.other_names ?? ""}` : "…"}</b>
          {applicant?.application_number && <span className="text-gray-500"> · {applicant.application_number}</span>}
        </p>
        <p className="text-sm text-gray-600">
          Position: {applicant?.advertisement_details?.position_title ?? "—"}
          {interview?.interview_date && ` · Interview: ${new Date(interview.interview_date).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`}
        </p>
        <p className="mt-3 text-sm text-gray-600">
          Rate each criterion from 1 to 5: {SCALE.map((s) => `${s.v} ${s.label}`).join(" · ")}.
        </p>
      </div>

      {isLoading ? null : !interview ? (
        <div className="rounded-xl border bg-white p-6 text-gray-700">
          No interview has been scheduled for this candidate. Schedule one from the advert (Create Interview) first.
        </div>
      ) : !canScore ? (
        <div className="rounded-xl border bg-white p-6 text-gray-700">
          Only the interview panel can score this candidate. You are not on the panel for this interview.
        </div>
      ) : (
        <div className="rounded-xl border bg-white p-6 shadow-sm">
          {myScore && (
            <p className="mb-4 rounded-md bg-amber-50 p-3 text-sm text-amber-800">
              You already submitted a score sheet. Submitting again replaces it.
            </p>
          )}
          <div className="divide-y">
            {CRITERIA.map(({ key, label }) => (
              <div key={key} className="grid gap-3 py-4 md:grid-cols-[1fr_auto]">
                <div>
                  <p className="font-medium text-gray-900">{label}</p>
                  <input
                    className="mt-2 w-full rounded-md border px-3 py-2 text-sm"
                    placeholder="Comment (optional)"
                    value={comments[key] ?? ""}
                    onChange={(e) => setComments((c) => ({ ...c, [key]: e.target.value }))}
                  />
                </div>
                <div className="flex items-start gap-1" role="radiogroup" aria-label={label}>
                  {SCALE.map((s) => (
                    <button
                      key={s.v}
                      type="button"
                      role="radio"
                      aria-checked={ratings[key] === s.v}
                      title={s.label}
                      onClick={() => setRatings((r) => ({ ...r, [key]: s.v }))}
                      className={`h-10 w-10 rounded-md border text-sm font-semibold ${
                        ratings[key] === s.v ? "border-primary bg-primary text-white" : "bg-white text-gray-700 hover:border-primary"
                      }`}
                    >
                      {s.v}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 space-y-3 border-t pt-4">
            <RecommendationChecklist value={checklist} onChange={setChecklist} />
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={preferred} onChange={(e) => setPreferred(e.target.checked)} />
              Preferred candidate
            </label>
            <textarea
              className="w-full rounded-md border px-3 py-2 text-sm"
              rows={3}
              placeholder="Comments on your recommendation (optional)"
              value={recommendation}
              onChange={(e) => setRecommendation(e.target.value)}
            />
          </div>

          <div className="mt-6 flex items-center justify-between border-t pt-4">
            <p className="font-semibold">
              Total: {total}/35 <span className="font-normal text-gray-500">({Math.round((total / 35) * 100)}%)</span>
            </p>
            <Button onClick={submit} disabled={saving || !done}>
              {saving ? "Submitting…" : "Submit score"}
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
