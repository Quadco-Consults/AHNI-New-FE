"use client";

import React from "react";
import logoPng from "assets/imgs/logo.png";

/**
 * AHNi's "Travel Expense Report", laid out as AHNi's own TER sheet (Finance Templates for QUADCO >
 * Travel Expense Report (TER) Template.xlsx, "Yobe Report (2)", and Finance Templates for ERP Dev >
 * TER Template.xlsx): one landscape page per Sunday-Saturday week, each with the logo and
 * "Travel Expense Report", "Page x of y" and the year; Name | Staff ID No | Date Submitted | Travel
 * Dates; Purpose of Travel; the week grid (Sunday ... Saturday, the dates, points and times of
 * departure and arrival, assignment location, then the cost lines down to TOTAL COST and Total c/f)
 * with Costs Claimed / Costs Allowed and the "Received in Finance by" box; the three signatures; the
 * receipts note in red; the finance box (Reviewed in Finance by | FCO No | % per FCO | Amount
 * Expended | Amount Advanced & Check # | Amount Due Traveller | Amount Due AHNI | Exchange Rate);
 * and the Per Diem Guide. Light turquoise (#CCFFFF) labels and light yellow (#FFFF99) totals as on
 * the sheet. Times New Roman throughout.
 */

const FONT = '"Times New Roman", Times, serif';
const TURQ = "#ccffff";
const YELLOW = "#ffff99";
const CREAM = "#ffffcc";
const GREY = "#e7e6e6";
const RED = "#ff0000";
const B = "1px solid #000";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MON = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** d-mmm-yy, as the sheet formats its dates (12-Apr-26) */
export const terDate = (d?: string | null) => {
  if (!d) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d);
  if (m) return `${Number(m[3])}-${MON[Number(m[2]) - 1]}-${m[1].slice(2)}`;
  const t = new Date(d);
  return isNaN(t.getTime()) ? "" : `${t.getDate()}-${MON[t.getMonth()]}-${String(t.getFullYear()).slice(2)}`;
};
/** #,##0 as on the sheet; blank for nothing */
const amt = (v: number | null | undefined) =>
  v === null || v === undefined || v === 0 ? "" : Math.round(v).toLocaleString("en-US");
/** [$NGN] #,##0.00 (the Total c/f line) */
const ngn = (v: number) => (v ? `NGN ${v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : "");

export type TerDay = {
  date: string; // YYYY-MM-DD
  departurePoint?: string;
  departureTime?: string;
  arrivalPoint?: string;
  arrivalTime?: string;
  location?: string;
  costs: Record<string, number>; // keyed by TER_COST_ROWS key
};
export type TerWeek = { dates: string[]; days: (TerDay | null)[]; allowed?: number | null };
export type TerSigner = { name?: string; date?: string | null; done?: boolean; doneText?: string };
export type TerFcoLine = { fco: string; percentage?: string };

/** The cost lines of the sheet, in its order; `key` is the ERP's field on the day (empty = no ERP field). */
export const TER_COST_ROWS: { key: string; label: string }[] = [
  { key: "airport_taxi_fee", label: "Airport Taxi" },
  { key: "mileage_cost", label: "Mileage (#30KM)" },
  { key: "", label: "Airport Tax" },
  { key: "", label: "Car Hire (Airport Taxi)" },
  { key: "visa_fee", label: "Visa Fee" },
  { key: "hotel_accommodation", label: "Hotel Accommodation" },
  { key: "per_diem", label: "Per Diem" },
  { key: "registration_fee", label: "Registration" },
  { key: "communication_costs", label: "Communication" },
  { key: "inter_city_taxi_fee", label: "Taxi: between cities" },
  { key: "within_city_taxi_fee", label: "Taxi:  within the city" },
  { key: "others", label: "Other _________" },
];

export default function AhniTravelExpenseReport({
  name, staffId, dateSubmitted, travelFrom, travelTo, purpose, weeks, traveller, supervisor, financeReviewer,
  director, fcoLines, amountExpended, amountAdvanced, dueTraveller, dueAhni,
}: {
  name?: string; staffId?: string; dateSubmitted?: string | null; travelFrom?: string | null; travelTo?: string | null;
  purpose?: string; weeks: TerWeek[]; traveller?: TerSigner; supervisor?: TerSigner; financeReviewer?: TerSigner;
  director?: TerSigner; fcoLines: TerFcoLine[]; amountExpended?: number | null; amountAdvanced?: number | null;
  dueTraveller?: number | null; dueAhni?: number | null;
}) {
  const td: React.CSSProperties = { border: B, padding: "1px 4px", fontSize: 12, height: 17, verticalAlign: "middle" };
  const lab: React.CSSProperties = { ...td, background: TURQ };
  const num: React.CSSProperties = { ...td, textAlign: "right" };
  const small: React.CSSProperties = { ...td, fontSize: 11 };
  const year = (travelFrom || dateSubmitted || "").slice(0, 4);
  const pages = weeks.length;

  const sum = (vals: (number | undefined)[]) => vals.reduce<number>((t, v) => t + (v || 0), 0);
  const dayTotal = (d: TerDay | null) => (d ? sum(Object.values(d.costs)) : 0);

  const signed = (s?: TerSigner) =>
    s?.done ? (
      <span>
        {s.name ? <b>{s.name}</b> : null} <i>{s.doneText || "Approved in AHNi ERP"}</i>
        {s.date ? ` ${terDate(s.date)}` : ""}
      </span>
    ) : null;
  const sigLine = (label: string, s?: TerSigner) => (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 4, fontSize: 12 }}>
      <span style={{ whiteSpace: "nowrap" }}>{label}</span>
      <span style={{ flex: 1, borderBottom: B, minHeight: 16, fontSize: 11, paddingLeft: 4 }}>{signed(s)}</span>
    </div>
  );

  let carried = 0; // claimed total brought forward from the earlier weeks
  return (
    <div className="ahni-ter" style={{ fontFamily: FONT, color: "#000", background: "#fff", maxWidth: 1120, margin: "0 auto", padding: "16px 20px" }}>
      {weeks.map((w, wi) => {
        const bf = carried;
        const weekClaimed = sum(w.days.map(dayTotal));
        const rowTotal = (k: string) => (k ? sum(w.days.map((d) => d?.costs[k])) : 0);
        const totalCost = bf + weekClaimed;
        carried = totalCost;
        const last = wi === pages - 1;
        const fcoRows = Math.max(2, fcoLines.length);
        return (
          <section key={wi} style={{ pageBreakBefore: wi > 0 ? "always" : undefined, breakBefore: wi > 0 ? "page" : undefined, marginTop: wi > 0 ? 32 : 0 }}>
            {/* logo, title, page and year */}
            <div style={{ display: "flex", alignItems: "center", marginBottom: 8 }}>
              <div style={{ width: "20%" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={(logoPng as any).src || (logoPng as any)} alt="AHNi" style={{ height: 64 }} />
              </div>
              <div style={{ flex: 1, textAlign: "center", fontSize: 26, fontWeight: 700 }}>Travel Expense Report</div>
              <div style={{ width: "20%", display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10, fontSize: 16, fontWeight: 700 }}>
                <span>Page {wi + 1} of {pages}</span>
                <span style={{ background: GREY, padding: "0 6px" }}>{year}</span>
              </div>
            </div>

            <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed" }}>
              <colgroup>
                <col style={{ width: "14%" }} />
                {DAYS.map((d) => <col key={d} style={{ width: "9.6%" }} />)}
                <col style={{ width: "11.5%" }} />
                <col style={{ width: "7.3%" }} />
              </colgroup>
              <tbody>
                {/* Name | Staff ID No | Date Submitted | Travel Dates */}
                <tr>
                  <td colSpan={2} style={{ ...lab, textAlign: "center" }}>Name</td>
                  <td colSpan={2} style={{ ...lab, textAlign: "center" }}>Staff ID No</td>
                  <td colSpan={2} style={{ ...lab, textAlign: "center" }}>Date Submitted</td>
                  <td colSpan={3} style={{ ...lab, textAlign: "center" }}>Travel Dates</td>
                  <td />
                </tr>
                <tr>
                  <td colSpan={2} style={td}>{name || ""}</td>
                  <td colSpan={2} style={{ ...td, textAlign: "center" }}>{staffId || ""}</td>
                  <td colSpan={2} style={{ ...td, textAlign: "center" }}>{terDate(dateSubmitted)}</td>
                  <td style={{ ...td, textAlign: "center" }}>{terDate(travelFrom)}</td>
                  <td style={{ ...td, textAlign: "center", borderLeft: 0, borderRight: 0 }}>TO</td>
                  <td style={{ ...td, textAlign: "center" }}>{terDate(travelTo)}</td>
                  <td />
                </tr>
                <tr><td colSpan={10} style={{ height: 10 }} /></tr>
                {/* Purpose of Travel */}
                <tr>
                  <td style={{ ...lab, height: 30 }}>Purpose of Travel:</td>
                  <td colSpan={9} style={{ ...td, fontFamily: "Arial, Helvetica, sans-serif", fontWeight: 700, textAlign: "center" }}>{purpose || ""}</td>
                </tr>

                {/* the week */}
                <tr>
                  <td style={{ ...td, borderBottom: 0 }} />
                  {DAYS.map((d) => <td key={d} style={{ ...lab, fontWeight: 700, textAlign: "center" }}>{d}</td>)}
                  <td rowSpan={2} style={{ ...lab, fontWeight: 700, textAlign: "center" }}>Costs Claimed</td>
                  <td rowSpan={2} style={{ ...lab, fontWeight: 700, textAlign: "center" }}>Costs Allowed</td>
                </tr>
                <tr>
                  <td style={{ ...td, fontWeight: 700, fontSize: 11 }}>(Enter date) →</td>
                  {w.dates.map((d, di) => <td key={di} style={{ ...td, textAlign: "center" }}>{terDate(d)}</td>)}
                </tr>
                {([
                  ["Point of Departure", "departurePoint"],
                  ["Time of Departure", "departureTime"],
                  ["Point of Arrival", "arrivalPoint"],
                  ["Time of Arrival", "arrivalTime"],
                ] as [string, keyof TerDay][]).map(([label, k], ri) => (
                  <tr key={label}>
                    <td style={lab}>{label}</td>
                    {w.days.map((d, di) => <td key={di} style={{ ...small, textAlign: "center" }}>{(d?.[k] as string) || ""}</td>)}
                    {ri === 0 && (
                      <td colSpan={2} rowSpan={4} style={{ ...td, verticalAlign: "top", lineHeight: 1.6 }}>
                        <div>Received in Finance by:</div>
                        <div>Name:</div>
                        <div>Sign:</div>
                        <div>Date:</div>
                      </td>
                    )}
                  </tr>
                ))}
                <tr>
                  <td style={lab}>Assignment Location</td>
                  {w.days.map((d, di) => <td key={di} style={{ ...small, textAlign: "center" }}>{d?.location || ""}</td>)}
                  <td colSpan={2} style={{ ...lab, fontWeight: 700, textAlign: "center" }}>Currency (Naira/US$)</td>
                </tr>
                {wi > 0 && (
                  <tr>
                    <td style={lab}>Total b/f</td>
                    {DAYS.map((d) => <td key={d} style={td} />)}
                    <td style={{ ...num, background: YELLOW }}>{amt(bf)}</td>
                    <td style={td} />
                  </tr>
                )}
                {TER_COST_ROWS.map((r) => (
                  <tr key={r.label}>
                    <td style={lab}>{r.label}</td>
                    {w.days.map((d, di) => <td key={di} style={num}>{r.key ? amt(d?.costs[r.key]) : ""}</td>)}
                    <td style={{ ...num, background: YELLOW }}>{amt(rowTotal(r.key))}</td>
                    <td style={num} />
                  </tr>
                ))}
                <tr>
                  <td style={lab} />
                  {DAYS.map((d) => <td key={d} style={td} />)}
                  <td style={{ ...num, background: YELLOW }} />
                  <td style={num} />
                </tr>
                <tr>
                  <td style={{ ...lab, fontWeight: 700, height: 22 }}>TOTAL COST</td>
                  {w.days.map((d, di) => <td key={di} style={{ ...num, fontWeight: 700, background: YELLOW }}>{amt(dayTotal(d))}</td>)}
                  <td style={{ ...num, fontWeight: 700, background: YELLOW }}>{amt(totalCost)}</td>
                  <td style={{ ...num, fontWeight: 700 }}>{amt(w.allowed ?? null)}</td>
                </tr>
                <tr>
                  <td style={{ fontSize: 12, padding: "1px 4px" }}>Total c/f</td>
                  {w.days.map((d, di) => <td key={di} style={{ ...td, fontSize: 11, textAlign: "center", background: CREAM }}>{ngn(dayTotal(d))}</td>)}
                  <td style={{ ...td, fontSize: 11, textAlign: "center", background: CREAM }}>{ngn(totalCost)}</td>
                  <td />
                </tr>
              </tbody>
            </table>

            {/* signatures */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", columnGap: 24, margin: "22px 0 14px" }}>
              {sigLine("Traveler's Signature:", traveller)}
              {sigLine("Supervisor's Signature:", supervisor)}
              {sigLine("Director of Finance's Signature:", director)}
            </div>

            <div style={{ border: B, padding: "4px 8px", fontSize: 11, fontWeight: 700, fontStyle: "italic", color: RED, textAlign: "center" }}>
              Please attach the following receipts:  Hotel Accommodation, Communication (e.g. phone, fax, postage, courier &amp; e-mail) costs,
              taxi fare(s), airport tax, and used airticket(s). Enter amounts in Naira for local travels and US dollars for all international
              travels. This report cannot be processed without an FCO Number(s) and the appropriate signatures.
            </div>

            {/* finance box */}
            <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", marginTop: 12 }}>
              <colgroup>
                <col style={{ width: "14%" }} />
                {DAYS.map((d) => <col key={d} style={{ width: "9.6%" }} />)}
                <col style={{ width: "11.5%" }} />
                <col style={{ width: "7.3%" }} />
              </colgroup>
              <tbody>
                <tr>
                  {["Reviewed in Finance by: Name, Signature and Date", "FCO No.", "% per FCO", "Amount Expended"].map((h) => (
                    <td key={h} style={{ ...lab, fontWeight: 700, fontSize: 11, textAlign: "center", height: 30 }}>{h}</td>
                  ))}
                  <td colSpan={2} style={{ ...lab, fontWeight: 700, fontSize: 11, textAlign: "center" }}>Amount Advanced &amp; Check #</td>
                  <td style={{ ...lab, fontWeight: 700, fontSize: 11, textAlign: "center" }}>Amount Due Traveller</td>
                  <td style={{ ...lab, fontWeight: 700, fontSize: 11, textAlign: "center", color: RED }}>Amount Due AHNI</td>
                  <td colSpan={2} style={{ ...lab, fontWeight: 700, fontSize: 11, textAlign: "center" }}>Exchange Rate</td>
                </tr>
                {Array.from({ length: fcoRows }).map((_, i) => {
                  const f = fcoLines[i];
                  return (
                    <tr key={i}>
                      {i === 0 && (
                        <td rowSpan={fcoRows} style={{ ...td, fontSize: 11, textAlign: "center" }}>{last ? signed(financeReviewer) : null}</td>
                      )}
                      <td style={{ ...td, textAlign: "center", fontSize: 11, height: 24 }}>{f?.fco || ""}</td>
                      <td style={{ ...td, textAlign: "center" }}>{f?.percentage || ""}</td>
                      {i === 0 ? (
                        <>
                          <td style={{ ...lab, textAlign: "center" }}>N</td>
                          <td colSpan={2} style={{ ...lab, textAlign: "center" }}>N</td>
                          <td style={{ ...lab, textAlign: "center" }}>N</td>
                          <td style={{ ...lab, textAlign: "center" }}>N</td>
                          <td colSpan={2} style={{ ...lab, fontWeight: 700, fontSize: 8, textAlign: "center" }}>REQUIRED FOR OVERSEAS TRAVEL</td>
                        </>
                      ) : i === 1 ? (
                        <>
                          <td style={{ ...num, fontWeight: 700, background: YELLOW }}>{last ? amt(amountExpended) : ""}</td>
                          <td colSpan={2} style={num}>{last ? amt(amountAdvanced) : ""}</td>
                          <td style={{ ...num, fontWeight: 700, background: YELLOW }}>{last && dueTraveller !== null && dueTraveller !== undefined ? Math.round(dueTraveller).toLocaleString("en-US") : ""}</td>
                          <td style={{ ...num, fontWeight: 700, background: YELLOW }}>{last && dueAhni !== null && dueAhni !== undefined ? Math.round(dueAhni).toLocaleString("en-US") : ""}</td>
                          <td style={{ ...td, textAlign: "center" }}>US$1.00</td>
                          <td style={{ ...td, textAlign: "center" }}>N</td>
                        </>
                      ) : (
                        <td colSpan={7} style={{ borderLeft: B }} />
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {/* Per Diem Guide */}
            <table style={{ width: "100%", borderCollapse: "collapse", tableLayout: "fixed", marginTop: 12 }}>
              <colgroup>
                <col style={{ width: "14%" }} />
                {DAYS.map((d) => <col key={d} style={{ width: "9.6%" }} />)}
                <col style={{ width: "11.5%" }} />
                <col style={{ width: "7.3%" }} />
              </colgroup>
              <tbody>
                <tr>
                  <td rowSpan={2} style={{ ...lab, fontWeight: 700, textAlign: "center" }}>*Per Diem Guide</td>
                  <td colSpan={3} style={{ ...td, background: YELLOW, fontWeight: 700, textAlign: "center", height: 30 }}>Abuja, Lagos, Rivers, Akwa Ibom, Borno, Kano and Adamawa</td>
                  <td colSpan={2} style={{ ...td, background: YELLOW, fontWeight: 700, textAlign: "center" }}>All Other Local Locations</td>
                  <td colSpan={2} style={{ ...td, background: YELLOW, fontWeight: 700, textAlign: "center" }}>All Other Local Locations</td>
                  <td colSpan={2} style={{ ...td, background: YELLOW, fontWeight: 700, textAlign: "center" }}>International Locations</td>
                </tr>
                <tr>
                  <td colSpan={3} style={{ ...td, background: YELLOW, fontSize: 11, textAlign: "center" }}>N40, 000/Full Days; N30, 000 on Travel Days</td>
                  <td colSpan={2} style={{ ...td, background: YELLOW, fontSize: 11, textAlign: "center" }}>N35, 000/Full day; N26, 250/Travel Days</td>
                  <td colSpan={2} style={{ ...td, background: YELLOW }} />
                  <td colSpan={2} style={{ ...td, background: YELLOW, fontSize: 11, textAlign: "center" }}>100%/Full ; 75%/Travel days</td>
                </tr>
              </tbody>
            </table>
          </section>
        );
      })}
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 8mm;
          }
          body {
            background: #fff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          .ahni-ter {
            max-width: 100% !important;
            padding: 0 !important;
          }
          .ahni-ter section {
            margin-top: 0 !important;
          }
          .ahni-ter tr {
            break-inside: avoid;
          }
        }
      `}</style>
    </div>
  );
}
