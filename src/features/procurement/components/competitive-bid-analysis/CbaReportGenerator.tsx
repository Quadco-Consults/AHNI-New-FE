"use client";

import React from "react";
import CbaEvaluationDownloads from "@/features/procurement/components/competitive-bid-analysis/CbaEvaluationDownloads";
import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/Loading";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import logoPng from "assets/imgs/logo.png";

/**
 * The competitive bid analysis report, built from what the server holds: the CBA (solicitation,
 * committee, analysis sheet, selection, recommendation, minutes, the review / authorise / approve
 * signatures), the bids and, for an RFP, the committee's technical scores combined with the prices by
 * the RFP's weights (Manual 4.9.2, 4.10.6). It called report, score and ranking endpoints that do not
 * exist and printed raw records, which crashed the page.
 */

const money = (v: any) =>
  `NGN ${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d);
  return isNaN(t.getTime()) ? "" : t.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const unwrap = (r: any) => r?.data?.data ?? r?.data;
const rows = (r: any) => r?.data?.data?.results || r?.data?.results || (Array.isArray(r?.data?.data) ? r.data.data : []) || [];
// codes such as CLOSED_SOURCE or 1st-most-responsive as words; ranges (90-100) and amounts keep their dash
const label = (v: any) => {
  if (v == null || v === "") return "";
  const t = String(v);
  if (/^\d+\s*-\s*\d+$/.test(t)) return t.replace(/\s*-\s*/, "–");
  return t.replace(/_/g, " ").replace(/(\w)-(?=[a-z])/gi, "$1 ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
};

const SHEET_COLUMNS: [string, string][] = [
  ["technical_eligibility", "Technically eligible"],
  ["experience_evaluation", "Experience"],
  ["bank_account_evaluation", "Bank account"],
  ["quality_score", "Quality score"],
  ["price_responsiveness", "Price responsiveness"],
];

const CbaReportGenerator: React.FC<{ cbaId: string }> = ({ cbaId }) => {
  const { data, isLoading, error } = useQuery({
    queryKey: ["cba-report", cbaId],
    enabled: !!cbaId,
    queryFn: async () => {
      const cba = unwrap(await AxiosWithToken.get(`procurements/cba/${cbaId}/`));
      const solId = cba?.solicitation?.id ?? cba?.solicitation;
      const [sol, bids, evals] = await Promise.all([
        solId ? AxiosWithToken.get(`procurements/solicitations/${solId}/`).then(unwrap).catch(() => null) : null,
        solId ? AxiosWithToken.get("procurements/vendor-bid-submissions/", { params: { solicitation: solId, size: 200 } }).then(rows).catch(() => []) : [],
        AxiosWithToken.get(`procurements/cba/${cbaId}/member-evaluations/`, { params: { size: 200 } }).then(rows).catch(() => []),
      ]);
      return { cba, sol, bids: bids as any[], evals: evals as any[] };
    },
  });

  if (isLoading) return <LoadingSpinner />;
  if (error || !data?.cba) return <p className="text-sm text-red-700">The bid analysis could not be loaded.</p>;

  const { cba, sol, bids, evals } = data;
  const isRfp = (cba.request_type || sol?.request_type) === "REQUEST FOR PROPOSAL";
  const selectedId = String(cba.selected_bid_submission?.id ?? cba.selected_bid_submission ?? "");
  const sheet: any[] = Array.isArray(cba.analysis_sheet) ? cba.analysis_sheet : [];
  const sheetFor = (b: any) => sheet.find((s) => String(s.vendor_id) === String(b.id) || s.vendor_name === b.vendor?.company_name);
  const sheetCols = SHEET_COLUMNS.filter(([k]) => sheet.some((s) => s[k] != null && s[k] !== ""));

  // RFP: committee-average technical score, financial score = lowest price / price x 100, combined by the RFP's weights
  const submitted = evals.filter((e) => String(e.status).toUpperCase() === "SUBMITTED");
  const tw = Number(sol?.technical_weight ?? 0), fw = Number(sol?.financial_weight ?? 0);
  const minTech = sol?.minimum_technical_score != null ? Number(sol.minimum_technical_score) : null;
  const prices = bids.map((b) => Number(b.total_amount) || 0).filter((p) => p > 0);
  const lowest = prices.length ? Math.min(...prices) : 0;
  const rfpRow = (b: any) => {
    const scores = submitted.flatMap((e) => (Array.isArray(e.evaluation_criteria_data) ? e.evaluation_criteria_data : []))
      .filter((r: any) => String(r?.bid_submission_id) === String(b.id) && r?.technical_score != null && r?.technical_score !== "")
      .map((r: any) => Number(r.technical_score));
    const tech = scores.length ? scores.reduce((a, c) => a + c, 0) / scores.length : null;
    const fin = lowest && Number(b.total_amount) ? (lowest / Number(b.total_amount)) * 100 : 0;
    return { tech, fin, combined: tech != null ? tech * tw / 100 + fin * fw / 100 : null,
             acceptable: tech != null && (minTech == null || tech >= minTech) };
  };
  const ordered = [...bids].sort((a, b) => {
    if (isRfp) {
      const ra = rfpRow(a), rb = rfpRow(b);
      return Number(!ra.acceptable) - Number(!rb.acceptable) || (rb.combined ?? -1) - (ra.combined ?? -1);
    }
    return (Number(a.total_amount) || 0) - (Number(b.total_amount) || 0);
  });
  const selected = bids.find((b) => String(b.id) === selectedId);

  const cell = "border border-gray-400 px-2 py-1 text-sm";
  const signers = [
    { role: "Reviewed by", who: cba.reviewed_by, date: cba.reviewed_date, note: cba.review_comments },
    { role: "Authorised by", who: cba.authorised_by, date: cba.authorised_date, note: cba.authorisation_comments },
    { role: "Approved by", who: cba.approved_by_user, date: cba.approved_date, note: cba.approval_comments },
  ];

  return (
    <div className="space-y-4">
      <div className="flex gap-3 print:hidden">
        <Button variant="outline" onClick={() => window.print()}><Printer size={16} /> Print / save as PDF</Button>
        <CbaEvaluationDownloads cbaId={cbaId} compact />
      </div>

      <div className="bg-white p-8 text-black print:p-0" style={{ fontFamily: "Calibri, Carlito, Arial, Helvetica, sans-serif" }}>
        <div className="text-center mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={(logoPng as any).src || (logoPng as any)} alt="AHNi" style={{ height: 64, margin: "0 auto 6px", display: "block" }} />
          <div className="font-bold">Achieving Health Nigeria Initiative (AHNi)</div>
          <div className="text-sm">30 Anthony Enahoro Street, Utako, Abuja, Nigeria.</div>
          <div className="font-black mt-3">COMPETITIVE BID ANALYSIS (CBA)</div>
        </div>

        <table className="w-full border-collapse mb-5">
          <tbody>
            <tr><td className={`${cell} font-semibold w-1/4`}>{isRfp ? "RFP number" : "RFQ number"}</td><td className={cell}>{sol?.rfq_id || cba.solicitation?.rfq_id || ""}</td>
                <td className={`${cell} font-semibold w-1/6`}>Date</td><td className={cell}>{day(cba.cba_date)}</td></tr>
            <tr><td className={`${cell} font-semibold`}>Subject</td><td className={cell} colSpan={3}>{sol?.title || cba.solicitation?.title || ""}</td></tr>
            <tr><td className={`${cell} font-semibold`}>Method</td><td className={cell}>{[label(sol?.tender_type), sol?.procurement_band?.label].filter(Boolean).join("; ")}</td>
                <td className={`${cell} font-semibold`}>Status</td><td className={cell}>{label(cba.status)}</td></tr>
            {isRfp && (
              <tr><td className={`${cell} font-semibold`}>Scoring</td>
                <td className={cell} colSpan={3}>Technical {tw}%, financial {fw}%{minTech != null ? `; minimum technical score ${minTech}` : ""}</td></tr>
            )}
          </tbody>
        </table>

        <div className="font-bold mb-2">{isRfp ? "Proposals received and ranking" : "Bids received"}</div>
        <table className="w-full border-collapse mb-5">
          <thead>
            <tr className="bg-gray-100">
              <th className={`${cell} text-left`}>S/N</th>
              <th className={`${cell} text-left`}>Supplier</th>
              <th className={`${cell} text-right`}>{isRfp ? "Proposal price" : "Total quoted"}</th>
              {isRfp ? (<>
                <th className={`${cell} text-right`}>Technical (average)</th>
                <th className={`${cell} text-right`}>Financial</th>
                <th className={`${cell} text-right`}>Combined</th>
                <th className={cell}>Technically acceptable</th>
              </>) : sheetCols.map(([, h]) => <th key={h} className={cell}>{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {ordered.map((b, i) => {
              const r = isRfp ? rfpRow(b) : null;
              const s = isRfp ? null : sheetFor(b);
              return (
                <tr key={b.id} className={String(b.id) === selectedId ? "bg-green-50 font-semibold" : ""}>
                  <td className={cell}>{i + 1}</td>
                  <td className={cell}>{b.vendor?.company_name || b.vendor_name || ""}</td>
                  <td className={`${cell} text-right`}>{money(b.total_amount)}</td>
                  {isRfp && r ? (<>
                    <td className={`${cell} text-right`}>{r.tech != null ? r.tech.toFixed(2) : ""}</td>
                    <td className={`${cell} text-right`}>{r.fin.toFixed(2)}</td>
                    <td className={`${cell} text-right`}>{r.combined != null ? r.combined.toFixed(2) : ""}</td>
                    <td className={cell}>{r.tech == null ? "" : r.acceptable ? "Yes" : "No"}</td>
                  </>) : sheetCols.map(([k]) => <td key={k} className={cell}>{label(s?.[k])}</td>)}
                </tr>
              );
            })}
            {ordered.length === 0 && <tr><td className={cell} colSpan={7}>No bids recorded.</td></tr>}
          </tbody>
        </table>

        <div className="font-bold mb-2">Recommendation</div>
        <table className="w-full border-collapse mb-5">
          <tbody>
            <tr><td className={`${cell} font-semibold w-1/4`}>Recommended supplier</td><td className={cell}>{selected?.vendor?.company_name || ""}</td></tr>
            <tr><td className={`${cell} font-semibold`}>Amount</td><td className={cell}>{cba.selected_total ? money(cba.selected_total) : selected ? money(selected.total_amount) : ""}</td></tr>
            <tr><td className={`${cell} font-semibold`}>Basis</td>
              <td className={cell}>{isRfp
                ? "Highest combined score among technically acceptable proposals, unanimous committee decision."
                : "Lowest-priced technically acceptable bid."}{cba.recommendation_note ? ` ${cba.recommendation_note}` : ""}</td></tr>
          </tbody>
        </table>

        {(cba.committee_members || []).length > 0 && (<>
          <div className="font-bold mb-2">Procurement committee</div>
          <table className="w-full border-collapse mb-5">
            <thead><tr className="bg-gray-100"><th className={`${cell} text-left`}>Member</th><th className={`${cell} text-left`}>Recommended</th><th className={`${cell} text-left`}>Submitted</th></tr></thead>
            <tbody>
              {cba.committee_members.map((m: any) => {
                const e = submitted.find((x) => String(x.member) === String(m.id));
                const pick = e ? bids.find((b) => String(b.id) === String(e.selected_bid_submission)) : null;
                return (
                  <tr key={m.id}>
                    <td className={cell}>{m.name || `${m.first_name || ""} ${m.last_name || ""}`.trim()}</td>
                    <td className={cell}>{pick?.vendor?.company_name || e?.selected_vendor_name || ""}</td>
                    <td className={cell}>{e ? day(e.submitted_at) : ""}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {cba.minutes_document && (
            <p className="text-sm mb-5">Signed committee minutes: <a className="underline" href={cba.minutes_document} target="_blank" rel="noreferrer">{cba.minutes_document}</a></p>
          )}
        </>)}

        <div className="grid grid-cols-3 gap-6 mt-8 text-sm">
          {signers.map((s) => (
            <div key={s.role} className="space-y-1">
              <div className="font-bold">{s.role}</div>
              <div>Name: {s.who?.name || ""}</div>
              <div>Date: {day(s.date)}</div>
              {s.note && <div className="text-gray-700">Comment: {s.note}</div>}
              <div>Signed: {s.who ? <i>Approved in AHNi ERP</i> : ""}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default CbaReportGenerator;
