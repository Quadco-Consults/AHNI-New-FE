"use client";

import React from "react";
import logoPng from "assets/imgs/logo.png";

/**
 * AHNi's "PAYMENT REQUEST FORM", laid out as AHNi's own sheet (Finance Templates for QUADCO >
 * Payment Request Template.xlsx, sheet "Payment Request Template (3)", Sept 2025): the logo top left;
 * PAYMENT REQUEST FORM with FCO on the right; Date with Budget Line on the right; the boxed
 * Pay To, Amount in Figure (₦ #,##0.00), Amount in Words, Reason for Payment and Tax Identification
 * Number; Bank Details as two boxes (Bank / Acct No); and the four signature blocks A-D
 * (Requested, Reviewed, Authorized by: Director - Finance, Approved by: Managing Director), each with
 * Name, Sign and Date. Calibri, black on white, thin black borders, as on the sheet.
 */

const FONT = "Calibri, Carlito, Arial, Helvetica, sans-serif";
const BORDER = "1px solid #000";

// column widths of the sheet, columns B..J (Excel width -> px)
const COLS = [72, 212, 107, 64, 64, 64, 102, 64, 64];

export const prDate = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d.length === 10 ? `${d}T12:00:00` : d);
  return isNaN(t.getTime()) ? "" : t.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
};

export type PaymentRequestSigner = {
  letter: string;
  label: string;
  /** title printed after the label, e.g. "Director - Finance" */
  title?: string;
  name?: string;
  date?: string | null;
  done?: boolean;
};

export default function AhniPaymentRequestForm({
  fco, budgetLine, date, payTo, amount, amountInWords, reason, tin, bank, accountNo, signers,
}: {
  fco?: string; budgetLine?: string; date?: string | null; payTo?: string; amount: number;
  amountInWords?: string; reason?: string; tin?: string; bank?: string; accountNo?: string;
  signers: PaymentRequestSigner[];
}) {
  const fs: React.CSSProperties = { fontSize: 15, padding: "2px 6px", verticalAlign: "middle" };
  const label: React.CSSProperties = { ...fs, fontWeight: 700, whiteSpace: "nowrap" };
  const box: React.CSSProperties = { ...fs, fontWeight: 700, border: BORDER };
  const gap = (h: number) => <tr><td colSpan={9} style={{ height: h, padding: 0 }} /></tr>;
  const figure = `₦ ${(Number(amount) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  return (
    <div style={{ fontFamily: FONT, color: "#000", background: "#fff", maxWidth: 880, margin: "0 auto", padding: "20px 24px" }}>
      <table style={{ width: "100%", maxWidth: COLS.reduce((a, b) => a + b, 0), borderCollapse: "collapse", tableLayout: "fixed" }}>
        <colgroup>{COLS.map((w, i) => <col key={i} style={{ width: `${(w / 813) * 100}%` }} />)}</colgroup>
        <tbody>
          {/* rows 1-4: logo top left */}
          <tr>
            <td colSpan={9} style={{ height: 96, padding: "8px 0 0 2px", verticalAlign: "top" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={(logoPng as any).src || (logoPng as any)} alt="AHNi" style={{ height: 80, display: "block" }} />
            </td>
          </tr>

          {/* row 5: PAYMENT REQUEST FORM / FCO */}
          <tr style={{ height: 25 }}>
            <td colSpan={5} style={label}>PAYMENT REQUEST FORM</td>
            <td style={label}>FCO:</td>
            <td colSpan={3} style={fs}>{fco || ""}</td>
          </tr>
          {gap(22)}
          {/* row 7: Date / Budget Line */}
          <tr style={{ height: 25 }}>
            <td style={label}>Date:</td>
            <td colSpan={4} style={fs}>{prDate(date)}</td>
            <td colSpan={4} style={{ ...label, whiteSpace: "normal" }}>
              Budget Line: <span style={{ fontWeight: 400 }}>{budgetLine || ""}</span>
            </td>
          </tr>
          {gap(22)}

          {/* Pay To */}
          <tr style={{ height: 38 }}>
            <td colSpan={2} style={label}>Pay To:</td>
            <td colSpan={7} style={box}>{payTo || ""}</td>
          </tr>
          {gap(14)}
          {/* Amount in Figure */}
          <tr style={{ height: 34 }}>
            <td colSpan={2} style={label}>Amount in Figure:</td>
            <td colSpan={7} style={box}>{figure}</td>
          </tr>
          {gap(18)}
          {/* Amount in Words */}
          <tr style={{ height: 66 }}>
            <td colSpan={2} style={label}>Amount in Words:</td>
            <td colSpan={7} style={box}>{amountInWords || ""}</td>
          </tr>
          {gap(16)}
          {/* Reason for Payment */}
          <tr style={{ height: 66 }}>
            <td colSpan={2} style={label}>Reason for Payment:</td>
            <td colSpan={7} style={{ ...box, whiteSpace: "pre-wrap" }}>{reason || ""}</td>
          </tr>
          {gap(22)}
          {/* Tax Identification Number */}
          <tr style={{ height: 36 }}>
            <td colSpan={2} style={label}>Tax Identification Number:</td>
            <td colSpan={7} style={box}>{tin || ""}</td>
          </tr>
          {gap(60)}
          {/* Bank Details */}
          <tr style={{ height: 36 }}>
            <td colSpan={2} style={label}>Bank Details:</td>
            <td colSpan={3} style={box}>Bank: {bank || ""}</td>
            <td />
            <td colSpan={3} style={box}>Acct No: {accountNo || ""}</td>
          </tr>
          {gap(18)}

          {/* signature blocks A-D */}
          {signers.map((s) => {
            const edge: React.CSSProperties = { borderRight: BORDER };
            return (
              <React.Fragment key={s.letter}>
                <tr style={{ height: 44 }}>
                  <td rowSpan={4} style={{ ...fs, fontWeight: 700, verticalAlign: "top", border: BORDER, paddingTop: 6 }}>{s.letter}.</td>
                  <td colSpan={8} style={{ ...fs, ...edge, fontWeight: 700, fontStyle: "italic", borderTop: BORDER }}>
                    {s.label}: {s.title || ""}
                  </td>
                </tr>
                <tr style={{ height: 38 }}>
                  <td colSpan={3} style={{ ...fs, borderBottom: BORDER }}>Name: {s.name || ""}</td>
                  <td colSpan={2} />
                  <td colSpan={3} style={{ ...fs, ...edge, whiteSpace: "nowrap" }}>
                    Sign:{s.done ? <span style={{ fontStyle: "italic" }}> Approved in AHNi ERP</span> : "………………………….."}
                  </td>
                </tr>
                <tr style={{ height: 50 }}>
                  <td colSpan={8} style={{ ...fs, ...edge }}>Date: {s.done ? prDate(s.date) : ""}</td>
                </tr>
                <tr style={{ height: 12 }}>
                  <td colSpan={8} style={{ ...edge, padding: 0, borderBottom: BORDER }} />
                </tr>
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
