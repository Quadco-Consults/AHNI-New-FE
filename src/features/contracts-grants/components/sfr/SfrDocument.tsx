"use client";

/**
 * The Subawardee Financial Report, laid out as AHNi's own form (Finance Templates for QUADCO >
 * SFR Template-ViiV.xlsx, sheet "RAWYOD SFR"; SFR Template-PLANE.xlsx, sheet "SFR" is the same form):
 * logo and "Subawardee Financial Report"; the submission note; Submit report to / ID-FCO No. / Reporting
 * Period / Reporting Cycle / Subaward Start and End Date / Today's Date / Currency / Subawardee Name /
 * Subaward Title; "I. Budget Analysis" (Current Obligation | Total Expenses Previously Reported | Expended
 * This Reporting Period | Total Expended to Date | Obligated Funds Remaining, the dark Modification # band
 * and TOTAL); the supporting-documents note; "II. Summary of Funds"; and "III. Certification and Approvals"
 * with the certification text and the Typed name, Title / Signature / Date lines for the subawardee and
 * AHNi. Candara for the report, CG Omega for the certification, yellow (#FFFF00) where the sheet marks
 * the figures, one 7-column grid with the sheet's column widths.
 */
import React from "react";
import { useParams, useRouter } from "next/navigation";
import logoPng from "assets/imgs/logo.png";
import { DocumentToolbar } from "@/components/documents/DocumentShell";
import { Signer, monthLabel, sfrs, useSubAwardTracker } from "@/features/contracts-grants/controllers/sfrController";

const FONT = "Candara, Calibri, Carlito, Arial, Helvetica, sans-serif";
const CERT_FONT = '"CG Omega", Optima, Candara, Calibri, Arial, sans-serif';
const BORDER = "1px solid #000";
const YELLOW = "#ffff00";
const DARK = "#3f3f3f";
// column widths of A..G on the sheet
const WIDTHS = [17.7, 18.5, 19.8, 16.7, 18.8, 15.5, 18.2];

const num = (v: any) => (v === null || v === undefined || v === "" ? null : Number(v));
const money = (v: any) => {
  const n = num(v);
  if (n === null || isNaN(n)) return "";
  const s = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return n < 0 ? `(${s})` : s;
};
const longDate = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(`${d.slice(0, 10)}T12:00:00`);
  return isNaN(t.getTime()) ? "" : t.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
};
const currencyName = (c?: string) => (!c ? "" : c === "NGN" ? "Naira" : c === "USD" ? "US Dollar" : c);

/** "Award: <sub-grant title> → <organisation> (<location>)" (SubGrantAward.__str__) split into title and name. */
const splitAward = (label?: string) => {
  const text = (label || "").replace(/^Award:\s*/, "");
  const at = text.indexOf(" → ");
  return at < 0 ? { title: text, name: "" } : { title: text.slice(0, at), name: text.slice(at + 3) };
};

export default function SfrDocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data: s, isLoading, error } = sfrs.useOne(id);
  const { data: tracker = [] } = useSubAwardTracker();

  return (
    <div className="bg-gray-50 p-4 print:bg-white print:p-0">
      <style>{`@media print { @page { size: A4 portrait; margin: 10mm; } body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }`}</style>
      <DocumentToolbar onBack={() => router.back()} onPrint={() => window.print()} printLabel="Print or save as PDF" />
      {isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading...</p>
      ) : error || !s ? (
        <p className="text-center text-sm text-gray-600">This SFR could not be loaded.</p>
      ) : (
        (() => {
          const award = tracker.find((r) => r.award === s.award);
          const { title, name } = splitAward(s.award_label);

          // II. Summary of Funds from the ERP's cash figures: the balance on hand is what the sub-recipient
          // has received less what it has spent to date, so total received = closing cash + spent to date.
          const spentToDate = Number(s.totals.cumulative) || 0;
          const balance = Number(s.totals.closing_cash) || 0;
          const receivedNow = Number(s.funds_received_this_period) || 0;
          const totalReceived = balance + spentToDate;
          const receivedBefore = totalReceived - receivedNow;

          // the sheet has nine cost lines under the Modification # band; keep at least that many rows
          const blanks = Math.max(0, 9 - s.lines.length);

          const td: React.CSSProperties = { padding: "2px 5px", fontSize: 11, verticalAlign: "middle" };
          const label: React.CSSProperties = { ...td, fontSize: 11 };
          const field: React.CSSProperties = { ...td, fontSize: 11, borderBottom: BORDER };
          const fig: React.CSSProperties = { ...td, fontSize: 13, border: BORDER, textAlign: "right", whiteSpace: "nowrap" };
          const head: React.CSSProperties = { ...td, fontSize: 13, fontWeight: 700, border: BORDER, textAlign: "center" };
          const section: React.CSSProperties = { ...td, fontSize: 15, fontWeight: 700, paddingTop: 6, paddingBottom: 6 };
          const gap = (h = 10) => (
            <tr>
              <td colSpan={7} style={{ height: h }} />
            </tr>
          );

          const signLine = (who: string, sg?: Signer | null, bold = true, last = false) => {
            const done = !!(sg && sg.by && sg.on);
            const typed = sg?.by ? [sg.by, sg.position].filter(Boolean).join(", ") : "";
            return (
              <>
                <tr>
                  <td colSpan={2} style={{ ...td, fontSize: 13, fontWeight: bold ? 700 : 400, paddingTop: 14 }}>{who}</td>
                  <td colSpan={2} style={{ ...td, fontSize: 13, borderBottom: BORDER, paddingTop: 14 }}>{typed}</td>
                  <td colSpan={2} style={{ ...td, fontSize: 13, borderBottom: BORDER, paddingTop: 14, textAlign: "center", fontStyle: "italic" }}>
                    {done ? "Signed in AHNi ERP" : ""}
                  </td>
                  <td style={{ ...td, fontSize: 13, borderBottom: BORDER, paddingTop: 14 }}>{done ? longDate(sg?.on) : ""}</td>
                </tr>
                <tr style={last ? { borderBottom: BORDER } : undefined}>
                  <td colSpan={2} />
                  <td colSpan={2} style={{ ...td, fontSize: 13 }}>Typed name, Title</td>
                  <td colSpan={2} style={{ ...td, fontSize: 13, textAlign: "center" }}>Signature</td>
                  <td style={{ ...td, fontSize: 13, paddingBottom: last ? 10 : 2 }}>Date</td>
                </tr>
              </>
            );
          };

          return (
            <div style={{ fontFamily: FONT, color: "#000", background: "#fff", maxWidth: 900, margin: "0 auto", padding: "20px 22px" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", border: BORDER }}>
                <colgroup>
                  {WIDTHS.map((w, i) => (
                    <col key={i} style={{ width: `${(w / WIDTHS.reduce((a, b) => a + b, 0)) * 100}%` }} />
                  ))}
                </colgroup>
                <tbody>
                  {/* logo, title and the SFR number where the sheet carries the donor logo */}
                  <tr>
                    <td colSpan={2} style={{ ...td, paddingTop: 8 }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={(logoPng as any).src || (logoPng as any)} alt="AHNi" style={{ height: 58, display: "block" }} />
                    </td>
                    <td colSpan={3} style={{ ...td, fontSize: 20, fontWeight: 700, textAlign: "center" }}>Subawardee Financial Report</td>
                    <td colSpan={2} style={{ ...td, fontSize: 11, textAlign: "right", verticalAlign: "top", paddingTop: 8 }}>
                      SFR No.: <b>{s.sfr_number || ""}</b>
                    </td>
                  </tr>
                  <tr>
                    <td />
                    <td colSpan={5} style={{ ...td, fontSize: 10, textAlign: "center", paddingBottom: 8 }}>
                      This report must be submitted to AHNi in accordance with the subaward&apos;s financial reporting requirements and indicated due
                      dates.
                    </td>
                    <td />
                  </tr>
                  <tr>
                    <td style={label}>Submit report to:</td>
                    <td colSpan={3} style={field}>Managing Director, Achieving Health Nigeria Initiative (AHNi)</td>
                    <td colSpan={3} />
                  </tr>
                  {gap(6)}
                  <tr>
                    <td style={label}>ID/FCO No.:</td>
                    <td style={field} />
                    <td style={{ ...label, textAlign: "right" }}>Reporting Period:</td>
                    <td style={field}>{monthLabel(s.period_end)}</td>
                    <td />
                    <td colSpan={2} style={label}>Reporting Cycle - Monthly</td>
                  </tr>
                  <tr>
                    <td style={label}>Subaward Start Date:</td>
                    <td style={field}>{longDate(award?.start)}</td>
                    <td style={{ ...label, textAlign: "right" }}>Today&apos;s Date:</td>
                    <td style={field}>{longDate(s.received_date)}</td>
                    <td colSpan={3} />
                  </tr>
                  <tr>
                    <td style={label}>Subaward End Date:</td>
                    <td style={field}>{longDate(award?.end)}</td>
                    <td style={{ ...label, textAlign: "right" }}>Currency:</td>
                    <td style={field}>{currencyName(s.currency)}</td>
                    <td colSpan={3} />
                  </tr>
                  <tr>
                    <td style={label}>Subawardee Name:</td>
                    <td colSpan={6} style={field}>{name}</td>
                  </tr>
                  <tr>
                    <td style={label}>Subaward Title:</td>
                    <td colSpan={6} style={field}>{title}</td>
                  </tr>
                  {gap(18)}

                  {/* I. Budget Analysis */}
                  <tr style={{ borderTop: BORDER }}>
                    <td colSpan={2} style={section}>I.&nbsp;&nbsp;Budget Analysis</td>
                    <td style={{ ...head, textAlign: "left" }}>Current Obligation</td>
                    <td style={head}>Total Expenses Previously Reported</td>
                    <td style={head}>Expended This Reporting Period</td>
                    <td style={head}>Total Expended to Date</td>
                    <td style={head}>Obligated Funds Remaining</td>
                  </tr>
                  <tr style={{ borderBottom: BORDER }}>
                    <td colSpan={2} style={{ ...td, fontSize: 10 }}>Modification #</td>
                    {[0, 1, 2, 3, 4].map((i) => (
                      <td key={i} style={{ border: BORDER, background: DARK, height: 16 }} />
                    ))}
                  </tr>
                  {s.lines.map((l, i) => (
                    <tr key={l.id || i}>
                      <td colSpan={2} style={label}>
                        {l.description || l.line_code}
                      </td>
                      <td style={fig}>{money(l.budget)}</td>
                      <td style={fig}>{money(l.previously_reported)}</td>
                      <td style={{ ...fig, background: YELLOW }}>{money(l.this_period)}</td>
                      <td style={fig}>{money(l.cumulative)}</td>
                      <td style={fig}>{money(l.balance)}</td>
                    </tr>
                  ))}
                  {Array.from({ length: blanks }).map((_, i) => (
                    <tr key={`b${i}`}>
                      <td colSpan={2} style={{ ...label, height: 22 }} />
                      {[0, 1, 2, 3, 4].map((j) => (
                        <td key={j} style={fig} />
                      ))}
                    </tr>
                  ))}
                  <tr>
                    <td colSpan={2} style={{ ...td, fontSize: 15, fontWeight: 700 }}>TOTAL</td>
                    <td style={{ ...fig, fontSize: 14, fontWeight: 700 }}>{money(s.totals.budget)}</td>
                    <td style={{ ...fig, fontSize: 14, fontWeight: 700 }}>{money(spentToDate - (Number(s.totals.expended_this_period) || 0))}</td>
                    <td style={{ ...fig, fontSize: 14, fontWeight: 700 }}>{money(s.totals.expended_this_period)}</td>
                    <td style={{ ...fig, fontSize: 14, fontWeight: 700 }}>{money(s.totals.cumulative)}</td>
                    <td style={{ ...fig, fontSize: 14, fontWeight: 700 }}>{money((Number(s.totals.budget) || 0) - spentToDate)}</td>
                  </tr>
                  <tr style={{ borderBottom: BORDER }}>
                    <td colSpan={7} style={{ ...td, fontSize: 10, fontWeight: 700, paddingTop: 4, paddingBottom: 4 }}>
                      Please note that all required supporting documentation per the Terms &amp; Conditions of the subaward must be attached to
                      this form.
                    </td>
                  </tr>

                  {/* II. Summary of Funds */}
                  <tr>
                    <td colSpan={7} style={section}>II.&nbsp;&nbsp;Summary of Funds</td>
                  </tr>
                  <tr>
                    <td colSpan={3} />
                    <td style={{ ...head, fontSize: 15, background: YELLOW, borderBottom: "none" }}>Amount</td>
                    <td colSpan={3} rowSpan={7} style={{ ...td, verticalAlign: "top" }} />
                  </tr>
                  <tr>
                    <td colSpan={2} style={label}>Funds Previously Received</td>
                    <td style={{ ...td, fontSize: 10, textAlign: "center" }}>Wire/Check No</td>
                    <td style={{ ...fig, fontWeight: 700, fontSize: 14 }}>{money(receivedBefore)}</td>
                  </tr>
                  <tr>
                    <td colSpan={2} style={label}>Funds Received this Period</td>
                    <td />
                    <td style={{ ...fig, fontSize: 15 }}>{money(receivedNow)}</td>
                  </tr>
                  <tr>
                    <td colSpan={2} style={label}>Total Funds Received from AHNi</td>
                    <td />
                    <td style={{ ...fig, fontSize: 15 }}>{money(totalReceived)}</td>
                  </tr>
                  <tr>
                    <td colSpan={2} style={label}>Total Amount Expended</td>
                    <td />
                    <td style={{ ...fig, fontSize: 15 }}>{money(spentToDate)}</td>
                  </tr>
                  <tr>
                    <td colSpan={2} style={label}>Balance on Hand</td>
                    <td />
                    <td style={{ ...fig, fontSize: 15 }}>{money(balance)}</td>
                  </tr>
                  <tr>
                    <td colSpan={2} style={label}>Total Interest Earned</td>
                    <td />
                    <td style={{ ...fig, fontSize: 15 }} />
                  </tr>
                  <tr>
                    <td colSpan={2} style={{ ...label, fontWeight: 700, border: BORDER }}>Total Cash Bal</td>
                    <td style={{ border: BORDER }} />
                    <td style={{ ...fig, fontSize: 15, background: YELLOW }}>{money(balance)}</td>
                    <td colSpan={3} style={{ border: BORDER }} />
                  </tr>

                  {/* III. Certification and Approvals */}
                  <tr>
                    <td colSpan={7} style={{ ...section, fontFamily: CERT_FONT }}>III.&nbsp;&nbsp;Certification and Approvals</td>
                  </tr>
                  <tr>
                    <td colSpan={7} style={{ ...td, fontFamily: CERT_FONT, fontSize: 10, paddingBottom: 6 }}>
                      I certify that to the best of my knowledge and belief, this Financial Report is a correct, complete and accurate statement, that my
                      organization is properly entitled to payment, and that all amounts requested are for appropriate purposes in strict accordance
                      with the terms and conditions of the subaward.
                    </td>
                  </tr>
                </tbody>
                <tbody style={{ fontFamily: CERT_FONT }}>
                  {signLine("Subawardee Authorized Official:", null, false)}
                  <tr>
                    <td colSpan={7} style={{ ...td, fontSize: 13, fontWeight: 700, paddingTop: 14 }}>AHNi Review and Approval:</td>
                  </tr>
                  {signLine("AHNi Subaward Monitor :", s.signers.monitor)}
                  {signLine("AHNi Finance:", s.signers.finance)}
                  {signLine("AHNi Director of Finance:", s.signers.dof, true, true)}
                </tbody>
              </table>
            </div>
          );
        })()
      )}
    </div>
  );
}
