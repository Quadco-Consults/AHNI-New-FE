/**
 * CBA committee member evaluations (AHNi-branded PDF, landscape): what each committee member scored and
 * recommended, one page per member, after a committee summary. Reads the same endpoints as the CBA report
 * (procurements/cba/<id>/member-evaluations/), so a member's draft stays private to them, as on screen.
 *
 * A member's sheet is kept in evaluation_criteria_data in one of three shapes:
 *  - RFQ: [{vendor_name, grand_total, technical_eligibility, quality_score, price_responsiveness, ...}]
 *  - RFP: [{bid_submission_id, technical_score, technical_comments}]
 *  - older RFP consensus: {vendor_scores: {<bid id>: {technical_score, financial_score, commercial_score, documents_score}}}
 *  - committee scoring: {vendor_evaluations: [{vendor_name, technical_score, price_score, overall_score, recommended,
 *    technical_comments, price_comments}]}
 */
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { AhniPdf, fileSafe } from "@/utils/ahniPdf";

const unwrap = (r: any) => r?.data?.data ?? r?.data;
const rows = (r: any) => r?.data?.data?.results || r?.data?.results || (Array.isArray(r?.data?.data) ? r.data.data : []) || [];
const fmt = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";
const naira = (v: any) =>
  v == null || v === "" ? "—" : `NGN ${Number(v).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
// codes such as CLOSED_SOURCE or 1st-most-responsive as words; ranges keep their dash
const word = (v: any) => {
  if (v == null || v === "") return "—";
  const t = String(v);
  if (/^\d+\s*-\s*\d+$/.test(t)) return t.replace(/\s*-\s*/, "–");
  return t.replace(/_/g, " ").replace(/(\w)-(?=[a-z])/gi, "$1 ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
};

const RFQ_COLUMNS: [string, string][] = [
  ["technical_eligibility", "Technically eligible"],
  ["experience_evaluation", "Experience"],
  ["bank_account_evaluation", "Bank account"],
  ["quality_score", "Quality score"],
  ["price_responsiveness", "Price responsiveness"],
  ["delivery_time", "Delivery"],
  ["warranty", "Warranty"],
  ["payment_terms", "Payment terms"],
];

type Ctx = { cba: any; sol: any; bidName: Map<string, string>; evals: any[] };

async function load(cbaId: string): Promise<Ctx> {
  const cba = unwrap(await AxiosWithToken.get(`procurements/cba/${cbaId}/`));
  const solId = cba?.solicitation?.id ?? cba?.solicitation;
  const [sol, bids, evals] = await Promise.all([
    solId ? AxiosWithToken.get(`procurements/solicitations/${solId}/`).then(unwrap).catch(() => null) : null,
    solId
      ? AxiosWithToken.get("procurements/vendor-bid-submissions/", { params: { solicitation: solId, size: 200 } }).then(rows).catch(() => [])
      : [],
    AxiosWithToken.get(`procurements/cba/${cbaId}/member-evaluations/`, { params: { size: 200 } }).then(rows),
  ]);
  const bidName = new Map<string, string>((bids as any[]).map((b) => [String(b.id), b.vendor?.company_name || b.vendor_name || ""]));
  return { cba, sol, bidName, evals: evals as any[] };
}

const isSubmitted = (e: any) => ["SUBMITTED", "APPROVED"].includes(String(e?.status || "").toUpperCase());
const ref = (ctx: Ctx) => `CBA/${String(ctx.cba?.id || "").slice(0, 8).toUpperCase()}`;
const memberName = (e: any) => e?.member_name || "Committee member";

function header(pdf: AhniPdf, ctx: Ctx) {
  pdf.heading("Bid analysis");
  pdf.details(
    [
      ["Solicitation", ctx.sol?.title || ""],
      ["Reference", ctx.sol?.rfq_id || ""],
      ["Type", ctx.cba?.request_type || ctx.sol?.request_type || ""],
      ["CBA date", fmt(ctx.cba?.cba_date)],
    ],
    2
  );
}

function memberPage(pdf: AhniPdf, ctx: Ctx, e: any, withHeader = true) {
  if (withHeader) header(pdf, ctx);
  pdf.heading("Committee member");
  pdf.details(
    [
      ["Member", memberName(e)],
      ["Designation", e.member_designation || "—"],
      ["Status", word(e.status)],
      ["Submitted", fmt(e.submitted_at) || "Not submitted"],
    ],
    4
  );

  const data = e.evaluation_criteria_data;
  pdf.heading("Evaluation");
  if (Array.isArray(data) && data.length && data[0]?.vendor_name !== undefined) {
    // RFQ: the member's analysis sheet, one row per supplier
    const cols = RFQ_COLUMNS.filter(([k]) => data.some((r: any) => r[k] != null && r[k] !== ""));
    pdf.table(
      ["Supplier", "Total", ...cols.map(([, l]) => l)],
      data.map((r: any) => [r.vendor_name || "—", naira(r.grand_total), ...cols.map(([k]) => word(r[k]))]),
      { 0: { cellWidth: 48, fontStyle: "bold" } },
      8
    );
  } else if (Array.isArray(data) && data.length) {
    // RFP: technical score and comments per proposal
    pdf.table(
      ["Proposal", "Technical score", "Comments"],
      data.map((r: any) => [
        r.vendor_name || ctx.bidName.get(String(r.bid_submission_id)) || "Proposal",
        r.technical_score === "" || r.technical_score == null ? "—" : String(r.technical_score),
        r.technical_comments || "—",
      ]),
      { 0: { cellWidth: 60, fontStyle: "bold" }, 1: { cellWidth: 32 } }
    );
  } else if (data && typeof data === "object" && Array.isArray(data.vendor_evaluations) && data.vendor_evaluations.length) {
    const list: any[] = data.vendor_evaluations;
    const n = (v: any) => (v == null || v === "" ? "—" : String(v));
    pdf.table(
      ["Supplier", "Technical", "Price", "Overall", "Recommended", "Comments"],
      list.map((r) => [
        r.vendor_name || ctx.bidName.get(String(r.vendor_id)) || "Supplier",
        n(r.technical_score),
        n(r.price_score),
        n(r.overall_score),
        r.recommended ? "Yes" : "No",
        [r.technical_comments && `Technical: ${r.technical_comments}`, r.price_comments && `Price: ${r.price_comments}`]
          .filter(Boolean)
          .join("\n") || "—",
      ]),
      { 0: { cellWidth: 55, fontStyle: "bold" }, 1: { cellWidth: 22 }, 2: { cellWidth: 18 }, 3: { cellWidth: 20 }, 4: { cellWidth: 28 } }
    );
  } else if (data && typeof data === "object" && data.vendor_scores) {
    const entries = Object.entries<any>(data.vendor_scores);
    pdf.table(
      ["Proposal", "Technical", "Financial", "Commercial", "Documents", "Total"],
      entries.map(([id, sc]) => {
        const v = ["technical_score", "financial_score", "commercial_score", "documents_score"].map((k) => Number(sc?.[k]) || 0);
        return [ctx.bidName.get(id) || "Proposal", ...v.map(String), String(v.reduce((a, b) => a + b, 0))];
      }),
      { 0: { cellWidth: 60, fontStyle: "bold" } }
    );
  } else {
    pdf.note("Evaluation", "This member has not recorded scores.");
  }
  pdf.heading("Recommendation");
  pdf.details(
    [
      ["Supplier", e.selected_vendor_name || ctx.bidName.get(String(e.selected_bid_submission || e.selected_rfp_submission)) || "—"],
      ["Total", naira(e.selected_total)],
      ["Technical score", e.technical_score ?? "—"],
      ["Commercial score", e.commercial_score ?? "—"],
    ],
    4
  );
  if (e.overall_recommendation) pdf.details([["Justification", e.overall_recommendation]], 1);
  pdf.signatures(["Committee member"]);
}

function summary(pdf: AhniPdf, ctx: Ctx) {
  header(pdf, ctx);
  pdf.heading("Committee evaluations");
  const members: any[] = ctx.cba?.committee_members || [];
  const byMember = new Map(ctx.evals.map((e) => [String(e.member), e]));
  const list = members.length
    ? members.map((m) => ({ name: m.name || `${m.first_name || ""} ${m.last_name || ""}`.trim(), e: byMember.get(String(m.id)) }))
    : ctx.evals.map((e) => ({ name: memberName(e), e }));
  pdf.table(
    ["Member", "Status", "Submitted", "Recommended supplier", "Recommended total"],
    list.map(({ name, e }) => [
      name || "Committee member",
      e ? word(e.status) : "Not started",
      e && isSubmitted(e) ? fmt(e.submitted_at) : "—",
      e && isSubmitted(e) ? e.selected_vendor_name || ctx.bidName.get(String(e.selected_bid_submission || e.selected_rfp_submission)) || "—" : "—",
      e && isSubmitted(e) ? naira(e.selected_total) : "—",
    ]),
    { 0: { cellWidth: 55, fontStyle: "bold" } }
  );
  const picks = new Set(ctx.evals.filter(isSubmitted).map((e) => e.selected_vendor_name || String(e.selected_bid_submission || "")));
  pdf.note(
    "Agreement",
    picks.size === 1 && ctx.evals.filter(isSubmitted).length === list.length
      ? "Every member recommended the same supplier."
      : "Members' recommendations differ, or not every member has submitted."
  );
}

/** One committee member's evaluation. */
export async function downloadMemberEvaluation(cbaId: string, evaluationId: string) {
  const ctx = await load(cbaId);
  const e = ctx.evals.find((x) => String(x.id) === String(evaluationId));
  if (!e) throw new Error("That evaluation is not available to you.");
  const pdf = await AhniPdf.create({ title: "CBA Member Evaluation", ref: ref(ctx), orientation: "landscape" });
  memberPage(pdf, ctx, e);
  pdf.save(`CBA_Member_Evaluation_${fileSafe(ctx.sol?.title || "CBA")}_${fileSafe(memberName(e))}.pdf`);
}

/** Every submitted member evaluation, one per page, after the committee summary. */
export async function downloadAllMemberEvaluations(cbaId: string) {
  const ctx = await load(cbaId);
  const done = ctx.evals.filter(isSubmitted);
  if (!done.length) throw new Error("No committee member has submitted an evaluation yet.");
  const pdf = await AhniPdf.create({ title: "CBA Committee Evaluations", ref: ref(ctx), orientation: "landscape" });
  summary(pdf, ctx);
  done.forEach((e) => {
    pdf.newPage();
    memberPage(pdf, ctx, e, false); // the summary page already shows the bid analysis
  });
  pdf.save(`CBA_Committee_Evaluations_${fileSafe(ctx.sol?.title || "CBA")}.pdf`);
}

/** The evaluations a page can offer for download (submitted ones). */
export async function listMemberEvaluations(cbaId: string) {
  const res = await AxiosWithToken.get(`procurements/cba/${cbaId}/member-evaluations/`, { params: { size: 200 } });
  return (rows(res) as any[]).filter(isSubmitted).map((e) => ({ id: String(e.id), name: memberName(e) }));
}
