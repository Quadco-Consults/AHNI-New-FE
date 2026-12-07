"use client";

import React from "react";
import logoPng from "assets/imgs/logo.png";

/**
 * AHNi's "CHECK PAYMENT VOUCHER", laid out as AHNi's own voucher sheet (Finance Templates for QUADCO >
 * Payment Voucher (PV) Template.xlsx, sheets PV-001 ... PV-023): centred logo; "Achieving Health Nigeria
 * Initiative (AHNI)" and the Utako address; CHECK PAYMENT VOUCHER; Payable to / Voucher Date,
 * Comments / Currency, Check no; the charge table (FCO | Activity Code | Account Code | Description |
 * Amount) with the deductions as negative lines on their own account codes and the total under it;
 * Amount in Words; and the four signatures two by two (Prepared / Reviewed, Authorised / Approved),
 * each with Signed, name, Designation and Date. Green (#CCFFCC) marks the filled-in boxes as on the sheet.
 */

const FONT = "Calibri, Carlito, Arial, Helvetica, sans-serif";
const GREEN = "#ccffcc";
const WORDS_GREEN = "#cefcd0";
const BORDER = "1px solid #000";

const money = (v: any) => {
  const n = Number(v) || 0;
  const s = Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return n < 0 ? `(${s})` : s;
};
const day = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d);
  return isNaN(t.getTime()) ? "" : t.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

type Line = { fco?: string; activity_code?: string; account_code?: string; description?: string; amount: number };
type Signer = { label: string; name?: string; designation?: string; date?: string | null; done?: boolean };

export default function AhniPaymentVoucher({
  payee, voucherDate, comments, currency, checkNo, lines, total, totalInWords, signers,
}: {
  payee?: string; voucherDate?: string | null; comments?: string; currency?: string; checkNo?: string;
  lines: Line[]; total: number; totalInWords: string; signers: Signer[];
}) {
  // the sheet leaves room for about ten charge lines; keep at least a few empty rows like it does
  const blanks = Math.max(0, 4 - lines.length);
  const cell: React.CSSProperties = { padding: "3px 6px", fontSize: 12 };
  const sig = (s?: Signer) => (
    <div style={{ fontSize: 12, lineHeight: 1.7 }}>
      <div><b>Signed:</b> {s?.done ? <span style={{ fontStyle: "italic" }}>Approved in AHNi ERP</span> : null}</div>
      <div><b>{s?.label}: {s?.name || ""}</b></div>
      <div><b>Designation: {s?.designation || ""}</b></div>
      <div><b>Date:</b> {s?.done ? day(s?.date) : ""}</div>
    </div>
  );

  return (
    <div style={{ fontFamily: FONT, color: "#000", background: "#fff", maxWidth: 820, margin: "0 auto", padding: "24px 28px" }}>
      {/* logo and heading, centred as on the sheet */}
      <div style={{ textAlign: "center" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={(logoPng as any).src || (logoPng as any)} alt="AHNi" style={{ height: 70, margin: "0 auto 6px", display: "block" }} />
        <div style={{ fontSize: 14, fontWeight: 700 }}>Achieving Health Nigeria Initiative (AHNI)</div>
        <div style={{ fontSize: 12 }}>30 Anthony Enahoro Street, Utako, Abuja, Nigeria.</div>
        <div style={{ fontFamily: '"Arial Black", Arial, sans-serif', fontSize: 14, fontWeight: 900, margin: "14px 0 12px" }}>
          CHECK PAYMENT VOUCHER
        </div>
      </div>

      {/* Payable to / Voucher Date; Comments / Currency; Check no */}
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
        <tbody>
          <tr>
            <td style={{ ...cell, fontWeight: 700, width: "16%" }}>Payable to</td>
            <td style={{ ...cell, fontWeight: 700, textAlign: "center", background: GREEN, border: BORDER, width: "44%" }}>{payee || ""}</td>
            <td style={{ ...cell, fontWeight: 700, textAlign: "right", width: "18%" }}>Voucher Date</td>
            <td style={{ ...cell, width: "22%" }}>{day(voucherDate)}</td>
          </tr>
          <tr><td colSpan={4} style={{ height: 8 }} /></tr>
          <tr>
            <td style={{ ...cell, fontWeight: 700, verticalAlign: "top" }}>Comments</td>
            <td rowSpan={2} style={{ ...cell, background: GREEN, border: BORDER, verticalAlign: "top", height: 54 }}>{comments || ""}</td>
            <td style={{ ...cell, fontWeight: 700, textAlign: "right" }}>Currency</td>
            <td style={cell}>{currency || "Naira"}</td>
          </tr>
          <tr>
            <td />
            <td style={{ ...cell, fontWeight: 700, textAlign: "right", verticalAlign: "bottom" }}>Check no</td>
            <td style={{ ...cell, verticalAlign: "bottom" }}>{checkNo || ""}</td>
          </tr>
        </tbody>
      </table>

      {/* the charge lines */}
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 22, fontSize: 12 }}>
        <thead>
          <tr>
            <th style={{ ...cell, width: "16%" }} />
            <th style={{ ...cell, width: "14%", textAlign: "center" }}>Activity</th>
            <th rowSpan={2} style={{ ...cell, width: "13%", textAlign: "center", verticalAlign: "bottom", borderBottom: BORDER }}>Account Code</th>
            <th style={cell} />
            <th style={{ ...cell, width: "20%" }} />
          </tr>
          <tr>
            <th style={{ ...cell, textAlign: "center", borderBottom: BORDER }}>FCO</th>
            <th style={{ ...cell, textAlign: "center", borderBottom: BORDER }}>Code</th>
            <th style={{ ...cell, textAlign: "center", borderBottom: BORDER }}>Description</th>
            <th style={{ ...cell, textAlign: "center", borderBottom: BORDER }}>Amount</th>
          </tr>
        </thead>
        <tbody>
          {lines.map((l, i) => (
            <tr key={i}>
              <td style={{ ...cell, textAlign: "center" }}>{l.fco || ""}</td>
              <td style={{ ...cell, textAlign: "center", background: l.activity_code ? GREEN : undefined }}>{l.activity_code || ""}</td>
              <td style={{ ...cell, textAlign: "center", background: GREEN }}>{l.account_code || ""}</td>
              <td style={{ ...cell, background: GREEN }}>{l.description || ""}</td>
              <td style={{ ...cell, textAlign: "right" }}>{money(l.amount)}</td>
            </tr>
          ))}
          {Array.from({ length: blanks }).map((_, i) => (
            <tr key={`b${i}`}><td style={{ ...cell, height: 22 }} colSpan={5} /></tr>
          ))}
          <tr>
            <td colSpan={4} />
            <td style={{ ...cell, textAlign: "right", fontWeight: 700, borderTop: BORDER, borderBottom: BORDER }}>{money(total)}</td>
          </tr>
        </tbody>
      </table>

      {/* Amount in Words */}
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 6 }}>
        <tbody>
          <tr>
            <td style={{ ...cell, fontWeight: 700, width: "30%" }}>Amount in Words:</td>
            <td style={{ ...cell, background: WORDS_GREEN, border: BORDER, fontFamily: '"Monotype Corsiva", "Apple Chancery", cursive', fontSize: 14 }}>
              {totalInWords}
            </td>
          </tr>
        </tbody>
      </table>

      {/* signatures, two by two */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", columnGap: 40, rowGap: 26, marginTop: 30 }}>
        {sig(signers[0])}
        {sig(signers[1])}
        {sig(signers[2])}
        {sig(signers[3])}
      </div>
    </div>
  );
}
