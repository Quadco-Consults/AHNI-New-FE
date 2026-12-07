"use client";

import React from "react";
import logoPng from "assets/imgs/logo.png";

/**
 * AHNi's store requisition, laid out as AHNi's own STORE CONSUMABLES CHECK (Policies and Procedures
 * Manual p.180): logo, "Date:"; "Requested by: / Sign. / Dept:"; the STORE CONSUMABLES CHECK title;
 * the tan "Kindly tick appropriately..." bar over a two-sided item table (S/N | DESCRIPTION OF
 * ITEMS | UNIT | Request | Issue | Remark, then S/N | DESCRIPTION OF ITEMS | UNIT | QTY Requested |
 * QTY Issue | Remark); "Approved by / Signature & date" and "Treated by / Signature & date".
 * The paper form pre-prints AHNi's whole consumables list; the ERP prints the items this
 * requisition asked for, filling the left side first and then the right.
 */

const FONT = 'Calibri, Carlito, "Gill Sans", Arial, Helvetica, sans-serif';
const TAN = "#ddd9c4";
const B = "1px solid #000";
const MIN_ROWS_PER_SIDE = 10;

const ddmmyyyy = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d);
  if (isNaN(t.getTime())) return "";
  return `${String(t.getDate()).padStart(2, "0")}/${String(t.getMonth() + 1).padStart(2, "0")}/${t.getFullYear()}`;
};
const qty = (v: any) => (v === null || v === undefined || v === "" ? "" : (Number(v) || 0).toLocaleString("en-US"));

export type StoreRequisitionLine = { description: string; unit?: string; requested: any; issued?: any; remark?: string };
type Signed = { name?: string; date?: string | null; done?: boolean; text: string };

export default function AhniStoreRequisition({
  id, date, reference, store, requestedBy, dept, lines, approved, treated, statusNote,
}: {
  id?: string; date?: string | null; reference?: string; store?: string; requestedBy: Signed; dept?: string;
  lines: StoreRequisitionLine[]; approved: Signed; treated: Signed; statusNote?: string;
}) {
  const td: React.CSSProperties = { border: B, padding: "1px 4px", fontSize: 11, height: 18, verticalAlign: "middle" };
  const th: React.CSSProperties = { ...td, fontWeight: 700, fontSize: 10.5, textAlign: "left", verticalAlign: "bottom" };
  const rows = Math.max(MIN_ROWS_PER_SIDE, Math.ceil(lines.length / 2));
  const dots = (w: number): React.CSSProperties => ({ display: "inline-block", minWidth: w, borderBottom: "1px dotted #000", padding: "0 4px" });
  const line = (w: number): React.CSSProperties => ({ display: "inline-block", minWidth: w, borderBottom: "1px solid #000", padding: "0 4px", verticalAlign: "bottom" });
  const signedText = (s: Signed) => (s.done ? `${s.text}, ${ddmmyyyy(s.date)}` : "");

  const side = (offset: number) => {
    const cells: React.ReactNode[] = [];
    for (let i = 0; i < rows; i++) {
      const l = lines[offset + i];
      cells.push(
        <React.Fragment key={offset + i}>
          <td style={{ ...td, textAlign: "right", width: 26 }}>{offset + i + 1}</td>
          <td style={td}>{l ? l.description.toUpperCase() : ""}</td>
          <td style={{ ...td, width: 40 }}>{l?.unit || ""}</td>
          <td style={{ ...td, textAlign: "center", width: 50 }}>{l ? qty(l.requested) : ""}</td>
          <td style={{ ...td, textAlign: "center", width: 44 }}>{l ? qty(l.issued) : ""}</td>
          <td style={{ ...td, width: 52, fontSize: 10 }}>{l?.remark || ""}</td>
        </React.Fragment>,
      );
    }
    return cells;
  };
  const left = side(0);
  const right = side(rows);

  return (
    <div id={id} style={{ fontFamily: FONT, color: "#000", background: "#fff", maxWidth: 900, margin: "0 auto", padding: "22px 26px" }}>
      {/* logo | Date */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={(logoPng as any).src || (logoPng as any)} alt="AHNi" style={{ height: 46 }} />
        <div style={{ fontSize: 13, fontWeight: 700, marginRight: 120 }}>
          Date:<span style={dots(130)}>{ddmmyyyy(date)}</span>
        </div>
      </div>

      {/* Requested by | Sign. | Dept */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", marginTop: 10, fontSize: 13, fontWeight: 700 }}>
        <div>Requested by:<span style={dots(170)}>{requestedBy.name || ""}</span></div>
        <div>
          Sign.<span style={{ ...dots(170), fontWeight: 400, fontStyle: "italic", fontSize: 11 }}>{signedText(requestedBy)}</span>
        </div>
        <div style={{ marginRight: 60 }}>Dept:<span style={dots(130)}>{dept || ""}</span></div>
      </div>

      <div style={{ textAlign: "center", fontWeight: 700, fontSize: 15, marginTop: 2 }}>STORE CONSUMABLES CHECK</div>
      {(reference || store) && (
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10, marginBottom: 2 }}>
          <span>{reference ? `Requisition no.: ${reference}` : ""}</span>
          <span>{store ? `Store: ${store}` : ""}</span>
        </div>
      )}

      <table style={{ width: "100%", borderCollapse: "collapse" }}>
        <thead>
          <tr>
            <td colSpan={12} style={{ ...td, background: TAN, textAlign: "center", fontStyle: "italic", fontSize: 10 }}>
              Kindly tick appropriately/state requirement on blank space before submitting this form to the store
            </td>
          </tr>
          <tr>
            <th style={{ ...th, textAlign: "right" }}>S/N</th>
            <th style={th}>DESCRIPTION OF ITEMS</th>
            <th style={th}>UNIT</th>
            <th style={th}>Request</th>
            <th style={th}>Issue</th>
            <th style={th}>Remark</th>
            <th style={{ ...th, textAlign: "right" }}>S/N</th>
            <th style={th}>DESCRIPTION OF ITEMS</th>
            <th style={th}>UNIT</th>
            <th style={th}>QTY Requested</th>
            <th style={th}>QTY Issue</th>
            <th style={th}>Remark</th>
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }).map((_, i) => (
            <tr key={i} style={{ breakInside: "avoid" }}>
              {left[i]}
              {right[i]}
            </tr>
          ))}
        </tbody>
      </table>

      {/* Approved by / Treated by */}
      <div style={{ fontSize: 14, marginTop: 10, marginLeft: 28, lineHeight: 1.9 }}>
        <div>Approved by: <span style={line(230)}>{approved.done ? approved.name || "" : ""}</span></div>
        <div>Signature &amp; date: <span style={{ ...line(260), fontStyle: "italic", fontSize: 12 }}>{signedText(approved)}</span></div>
        <div style={{ marginTop: 14 }}>Treated by: <span style={line(270)}>{treated.done ? treated.name || "" : ""}</span></div>
        <div>Signature &amp; date: <span style={{ ...line(260), fontStyle: "italic", fontSize: 12 }}>{signedText(treated)}</span></div>
      </div>

      {statusNote && <div style={{ marginTop: 14, fontSize: 12, fontWeight: 700, textAlign: "center" }}>{statusNote}</div>}
    </div>
  );
}
