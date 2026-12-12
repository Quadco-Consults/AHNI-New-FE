"use client";

import { DeclarationGate } from "@/features/procurement/components/compliance/cba/CbaDeclaration";
import { extractProblems } from "@/features/procurement/controllers/complianceController";
import { useState, useEffect, useMemo } from "react";
import { useParams, useSearchParams, useRouter } from "next/navigation";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LoadingSpinner } from "@/components/Loading";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

/**
 * A committee member's evaluation of an RFP's proposals (Manual 4.9.2, 4.10.6, 4.10.11).
 *
 * The member scores each proposal's TECHNICAL merit out of 100. The financial score is not typed:
 * it is worked out from the prices (lowest price / this price x 100), and the two are combined with
 * the weights the RFP announced. Proposals below the RFP's minimum technical score are not
 * technically acceptable. The member then submits, recommending the proposal ranked first; the
 * committee's consensus (on the CBA) needs every member to recommend the same one.
 *
 * Scores are kept in the member's one evaluation for this CBA, as
 * evaluation_criteria_data = [{bid_submission_id, technical_score, technical_comments}], which is
 * what the server's ranking reads. (This page used a fixed 40/20/30/10 sheet that ignored the RFP's
 * weights, and saved one evaluation per supplier, which the server refused.)
 */

type Doc = { id: string; kind: string; name: string; url: string };
type Bid = { id: string; vendor?: { id: string; company_name: string }; total_amount?: string | number; documents?: Doc[] };
type Entry = { bid_submission_id: string; technical_score: number | ""; technical_comments: string };

const naira = (v: any) =>
  `NGN ${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function CommitteeMemberEvaluationPageInner() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();
  const cbaId = params?.cbaId as string;
  const solicitationParam = searchParams?.get("solicitation");

  const [notMember, setNotMember] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [solicitation, setSolicitation] = useState<any>(null);
  const [bids, setBids] = useState<Bid[]>([]);
  const [myEvaluation, setMyEvaluation] = useState<any>(null);
  const [entries, setEntries] = useState<Record<string, Entry>>({});
  const [recommendation, setRecommendation] = useState("");

  const isSubmitted = String(myEvaluation?.status || "").toUpperCase() === "SUBMITTED";

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        let solId = solicitationParam;
        const c = await AxiosWithToken.get(`/procurements/cbas/${cbaId}/`);
        const cba = c.data?.data ?? c.data;
        if (!solId) solId = cba?.solicitation?.id ?? cba?.solicitation;
        // only the CBA's committee members score; anyone else reads the proposals
        let me = "";
        try { me = String(JSON.parse(localStorage.getItem("user") || "{}")?.id || ""); } catch { me = ""; }
        const memberIds = (cba?.committee_members || []).map((m: any) => String(m?.id ?? m));
        setNotMember(!!me && !memberIds.includes(me));
        const [solRes, bidRes, evRes] = await Promise.all([
          AxiosWithToken.get(`/procurements/solicitations/${solId}/`),
          AxiosWithToken.get("/procurements/vendor-bid-submissions/", { params: { solicitation: solId, size: 100 } }),
          AxiosWithToken.get(`/procurements/cba/${cbaId}/member-evaluations/my-evaluation/`).catch(() => null),
        ]);
        const sol = solRes.data?.data ?? solRes.data;
        // an RFQ is evaluated on the AHNi CBA sheet, not by proposal scores
        if (sol && !String(sol.request_type || "").toUpperCase().includes("PROPOSAL")) {
          router.replace(`/dashboard/procurement/competitive-bid-analysis/${cbaId}/vendor-analysis?id=${solId}&cba=${cbaId}`);
          return;
        }
        setSolicitation(sol);
        // this list comes unwrapped ({pagination, results}); RFP placeholders without a price are not proposals
        const list: Bid[] = (bidRes.data?.data?.results || bidRes.data?.results || []);
        setBids(list);
        const ev = evRes ? (evRes.data?.data ?? evRes.data) : null;
        setMyEvaluation(ev && ev.id ? ev : null);
        const saved: Record<string, Entry> = {};
        const rows = Array.isArray(ev?.evaluation_criteria_data) ? ev.evaluation_criteria_data : [];
        rows.forEach((r: any) => {
          if (r?.bid_submission_id) saved[String(r.bid_submission_id)] = {
            bid_submission_id: String(r.bid_submission_id),
            technical_score: r.technical_score ?? "",
            technical_comments: r.technical_comments || "",
          };
        });
        list.forEach((b) => {
          if (!saved[b.id]) saved[b.id] = { bid_submission_id: b.id, technical_score: "", technical_comments: "" };
        });
        setEntries(saved);
        setRecommendation(ev?.overall_recommendation || "");
      } catch (error: any) {
        toast.error("The proposals could not be loaded", { description: extractProblems(error).join(" ") });
      } finally {
        setIsLoading(false);
      }
    };
    if (cbaId) load();
  }, [cbaId, solicitationParam]);

  const tw = Number(solicitation?.technical_weight ?? 0);
  const fw = Number(solicitation?.financial_weight ?? 0);
  const minTech = solicitation?.minimum_technical_score != null ? Number(solicitation.minimum_technical_score) : null;

  // the same ranking the server applies (compliance_service.rfp_ranking), with this member's scores
  const ranking = useMemo(() => {
    const prices = bids.map((b) => Number(b.total_amount) || 0).filter((p) => p > 0);
    const lowest = prices.length ? Math.min(...prices) : 0;
    return bids
      .map((b) => {
        const e = entries[b.id];
        const tech = e && e.technical_score !== "" ? Number(e.technical_score) : null;
        const price = Number(b.total_amount) || 0;
        const fin = lowest && price ? (lowest / price) * 100 : 0;
        const acceptable = tech !== null && (minTech === null || tech >= minTech);
        const combined = tech !== null ? Math.round((tech * tw / 100 + fin * fw / 100) * 100) / 100 : null;
        return { bid: b, tech, fin: Math.round(fin * 100) / 100, combined, acceptable };
      })
      .sort((a, b) => Number(!a.acceptable) - Number(!b.acceptable) || (b.combined ?? -1) - (a.combined ?? -1));
  }, [bids, entries, tw, fw, minTech]);

  const allScored = bids.length > 0 && bids.every((b) => entries[b.id]?.technical_score !== "");
  const top = ranking[0];

  const setEntry = (id: string, patch: Partial<Entry>) =>
    setEntries((prev) => ({ ...prev, [id]: { ...prev[id], ...patch } }));

  const payloadRows = () =>
    bids.map((b) => {
      const e = entries[b.id];
      return {
        bid_submission_id: b.id,
        vendor_name: b.vendor?.company_name || "",
        technical_score: e?.technical_score === "" ? null : Number(e?.technical_score),
        technical_comments: e?.technical_comments || "",
      };
    });

  const invalid = () => {
    const bad = bids.find((b) => {
      const v = entries[b.id]?.technical_score;
      return v !== "" && (Number(v) < 0 || Number(v) > 100);
    });
    if (bad) {
      toast.error(`The technical score for ${bad.vendor?.company_name || "a proposal"} must be between 0 and 100.`);
      return true;
    }
    return false;
  };

  const save = async (submit: boolean) => {
    if (invalid()) return;
    if (submit) {
      if (!allScored) return toast.error("Give every proposal a technical score before submitting.");
      if (!top?.acceptable) return toast.error("No proposal reaches the RFP's minimum technical score, so none can be recommended (Manual 4.10.6).");
      if (!recommendation.trim()) return toast.error("Write your recommendation before submitting.");
    }
    setIsSaving(true);
    try {
      const body: any = {
        evaluation_criteria_data: payloadRows(),
        overall_recommendation: recommendation,
        status: submit ? "SUBMITTED" : "PENDING",
      };
      if (submit) {
        body.selected_bid_submission = top.bid.id;
        body.technical_score = Math.round(top.tech ?? 0);
        body.commercial_score = Math.round(top.fin);
      }
      const r = await AxiosWithToken.post(`/procurements/cba/${cbaId}/member-evaluations/`, body);
      setMyEvaluation(r.data?.data ?? r.data);
      toast.success(submit ? "Evaluation submitted. It can no longer be changed." : "Scores saved");
    } catch (error: any) {
      toast.error(submit ? "The evaluation was not submitted" : "The scores were not saved", {
        description: extractProblems(error).join(" "), duration: 15000,
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <LoadingSpinner />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <Button variant="ghost" size="sm" onClick={() => router.back()}>Back</Button>
          <h1 className="text-2xl font-bold text-gray-900">Committee member evaluation</h1>
          <p className="text-gray-600">
            {[solicitation?.rfq_id, solicitation?.title].filter(Boolean).join(" - ")}
          </p>
        </div>
        {isSubmitted && <Badge className="bg-green-600">Submitted</Badge>}
      </div>

      {notMember && (
        <div className="rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          You are not on this evaluation committee, so you can read the proposals but not score them.
        </div>
      )}

      <Card className="p-4 text-sm text-gray-700 space-y-1">
        <div>
          <b>How proposals are scored (announced in the RFP, Manual 4.9.2, 4.10.6):</b> technical {tw}% and financial {fw}%.
          {minTech !== null && <> Proposals scoring below {minTech} on the technical score are not technically acceptable.</>}
        </div>
        <div>
          You give each proposal a technical score out of 100. The financial score is worked out from the prices:
          lowest price / the proposal&apos;s price x 100.
        </div>
      </Card>

      {bids.length === 0 && (
        <Card className="p-8 text-center text-gray-600">No proposals have been received for this RFP.</Card>
      )}

      {bids.map((b) => {
        const e = entries[b.id];
        const docs = b.documents || [];
        return (
          <Card key={b.id} className="p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-gray-900">{b.vendor?.company_name}</h3>
                <p className="text-sm text-gray-600">Proposal price: {naira(b.total_amount)}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {docs.map((d) => (
                  <a key={d.id} href={d.url} target="_blank" rel="noreferrer"
                    className="text-sm text-blue-700 underline">
                    {d.kind === "TECHNICAL_PROPOSAL" ? "Technical proposal" : d.kind === "COMMERCIAL_PROPOSAL" ? "Commercial proposal" : "Document"}: {d.name}
                  </a>
                ))}
                {docs.length === 0 && <span className="text-sm text-gray-500">No documents attached</span>}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Technical score (0-100)</label>
                <Input type="number" min={0} max={100} disabled={isSubmitted || notMember}
                  value={e?.technical_score ?? ""}
                  onChange={(ev) => setEntry(b.id, { technical_score: ev.target.value === "" ? "" : Number(ev.target.value) })} />
              </div>
              <div className="md:col-span-3">
                <label className="text-sm font-medium text-gray-700">Comments on the technical proposal</label>
                <Textarea rows={2} disabled={isSubmitted || notMember}
                  placeholder="Approach, workplan, team, experience with similar assignments"
                  value={e?.technical_comments || ""}
                  onChange={(ev) => setEntry(b.id, { technical_comments: ev.target.value })} />
              </div>
            </div>
          </Card>
        );
      })}

      {bids.length > 0 && (
        <Card className="p-5 space-y-4">
          <h3 className="font-semibold text-gray-900">Your ranking</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="bg-gray-50 text-left">
                  <th className="p-2 border">Rank</th>
                  <th className="p-2 border">Supplier</th>
                  <th className="p-2 border text-right">Price</th>
                  <th className="p-2 border text-right">Technical</th>
                  <th className="p-2 border text-right">Financial</th>
                  <th className="p-2 border text-right">Combined</th>
                  <th className="p-2 border">Technically acceptable</th>
                </tr>
              </thead>
              <tbody>
                {ranking.map((r, i) => (
                  <tr key={r.bid.id} className={i === 0 && r.acceptable ? "bg-green-50" : ""}>
                    <td className="p-2 border">{i + 1}</td>
                    <td className="p-2 border">{r.bid.vendor?.company_name}</td>
                    <td className="p-2 border text-right">{naira(r.bid.total_amount)}</td>
                    <td className="p-2 border text-right">{r.tech ?? ""}</td>
                    <td className="p-2 border text-right">{r.fin.toFixed(2)}</td>
                    <td className="p-2 border text-right">{r.combined !== null ? r.combined.toFixed(2) : ""}</td>
                    <td className="p-2 border">{r.tech === null ? "" : r.acceptable ? "Yes" : "No"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {allScored && top?.acceptable && (
            <p className="text-sm text-gray-700">
              You will recommend <b>{top.bid.vendor?.company_name}</b>, the technically acceptable proposal with the
              highest combined score (Manual 4.10.6).
            </p>
          )}
          <div>
            <label className="text-sm font-medium text-gray-700">Your recommendation *</label>
            <Textarea rows={3} disabled={isSubmitted || notMember} value={recommendation}
              placeholder="Why the recommended proposal should be awarded the contract"
              onChange={(ev) => setRecommendation(ev.target.value)} />
          </div>
          {isSubmitted ? (
            <p className="text-sm text-green-700">Your evaluation is submitted and can no longer be changed.</p>
          ) : (
            <div className="flex flex-wrap gap-3 justify-end">
              <Button variant="outline" disabled={isSaving || notMember} onClick={() => save(false)}>
                {isSaving ? "Saving..." : "Save scores"}
              </Button>
              <Button className="bg-green-600 hover:bg-green-700" disabled={isSaving || !allScored || notMember} onClick={() => save(true)}>
                {allScored ? "Submit my evaluation" : "Score every proposal to submit"}
              </Button>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}

/** Manual 4.5.1 / 4.14 / 4.22: the member signs the non-disclosure and conflict-of-interest
 * declaration (and the committee has the size the band requires) before the evaluation opens. */
export default function CommitteeMemberEvaluationPage() {
  const params = useParams();
  return (
    <DeclarationGateWrapper cbaId={params?.cbaId as string}>
      <CommitteeMemberEvaluationPageInner />
    </DeclarationGateWrapper>
  );
}

function DeclarationGateWrapper({ cbaId, children }: { cbaId: string; children: React.ReactNode }) {
  return (
    <DeclarationGate cbaId={cbaId} className="p-6">
      {children}
    </DeclarationGate>
  );
}
