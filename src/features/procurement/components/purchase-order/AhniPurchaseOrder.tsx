"use client";

import React from "react";
import logoPng from "assets/imgs/logo.png";

/**
 * AHNi's PURCHASE ORDER, laid out as AHNi's own order form (e.g. AHNI-010-002-ABJ-2023, Hybridge
 * Technical Solution): logo with the address box; the grey PURCHASE ORDER block with the date and
 * the PO number on yellow; VENDOR box; "Please show purchase order number..." and Requesting
 * Unit/Dept; Delivery leadtime | Ship to address | FCO and Payment terms; the lines (FCO/BL | QTY |
 * UOM | Description | Unit price | Total price); Grand total and the amount in words; AHNi's
 * General Conditions/Instructions; Authorised by / Approved by; Agreed and accepted by (vendor).
 */

const FONT = "Arial, Helvetica, sans-serif";
const GREY = "#bfbfbf";
const YELLOW = "#ffff00";
const B = "1px solid #000";
const ADDRESS = "No. 30 Anthony Enahoro Street, Utako District, Abuja, Nigeria";

// AHNi's General Conditions/Instructions, as printed on its purchase orders; the last one is the
// liquidated damages clause of the procurement manual (4.21).
export const AHNI_PO_CONDITIONS = [
  "The Vendor hereby undertakes not to advertise or otherwise make public the fact that such vendor is a supplier to AHNi;",
  "The Vendor shall in no other manner whatsoever use the name, emblem, logo or official seal/stamp of AHNi in connection with its business or service;",
  "A Check/Bank transfer for the Grand Total less withholding tax for Goods, Works or Services render shall be made payable to the Vendor upon confirmation and acceptance by AHNi;",
  "Payment shall be made within 10 working days after acceptance by AHNi and submission of payment INVOICE by the Vendor;",
  "This Purchase Order once issued is valid only for a period of 60days unless it is otherwise extended in writing by AHNi;",
  "All Items listed in the Purchase Order are subject to Final Inspection and Acceptance by AHNi before payment is made to the Vendor;",
  "Withholding Tax (WHT) will be deducted from the Grand Total in compliance with relevant Tax Laws;",
  "The Vendor will carry out duties and functions as described in this Purchase Order and/or Scope of Work/Annex. The Scope of Work /Annex can be amended during the validity period of the Purchase Order with the Vendor's agreement. Such amended must be done in writing with signatures of both parties;",
  "It is AHNi's policy to comply with the laws and regulations of Nigeria, United State Government, European Union and the United Nations concerning the ineligibility of vendors, contractors, and service providers for reasons of FRAUD, CORRUPTION, TERRORISM, CHILD ABUSE and HUMAN TRAFFICKING. AHNi is prohibited from doing business with or providing support to any persons or entities that have been found to be engaged in or provide support for any such activities.",
  "Late delivery attracts liquidated damages of 1% of the contract sum for each 5 working days of delay, deducted from the payment.",
];

const money = (v: any) => (Number(v) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const qty = (v: any) => (Number(v) || 0).toLocaleString("en-US");
const ddmmyyyy = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d);
  if (isNaN(t.getTime())) return "";
  return `${String(t.getDate()).padStart(2, "0")}-${String(t.getMonth() + 1).padStart(2, "0")}-${t.getFullYear()}`;
};

type Line = { fco?: string; qty: any; uom?: string; description: React.ReactNode; unitPrice: any; total: any };
type Signer = { name?: string; position?: string; date?: string | null; done?: boolean };

export default function AhniPurchaseOrder({
  id, poNumber, date, vendor, requestingUnit, deliveryLeadtime, shipTo, fco, paymentTerms, lines, grandTotal,
  grandTotalWords, authorised, approved, vendorAcceptance, extra,
}: {
  id?: string; poNumber?: string; date?: string | null; vendor?: string; requestingUnit?: string;
  deliveryLeadtime?: string; shipTo?: string; fco?: string; paymentTerms?: string; lines: Line[];
  grandTotal: number; grandTotalWords: string; authorised?: Signer; approved?: Signer;
  vendorAcceptance?: { name?: string; date?: string | null }; extra?: React.ReactNode;
}) {
  const td: React.CSSProperties = { border: B, padding: "3px 6px", fontSize: 12 };
  const th: React.CSSProperties = { ...td, background: GREY, fontWeight: 700, textAlign: "center", fontSize: 11 };
  const blanks = Math.max(0, 8 - lines.length);
  const sigBox = (title: string, s: Signer | undefined, role: string) => (
    <table style={{ borderCollapse: "collapse", width: "100%" }}>
      <tbody>
        <tr><td style={{ ...td, fontWeight: 700, textAlign: "center" }}>{title}</td></tr>
        <tr>
          <td style={{ ...td, height: 46, textAlign: "center", verticalAlign: "middle" }}>
            {s?.done ? (
              <>
                <div style={{ fontWeight: 700 }}>{s?.name}</div>
                <div style={{ fontSize: 11, fontStyle: "italic" }}>Approved in AHNi ERP, {ddmmyyyy(s?.date)}</div>
              </>
            ) : null}
          </td>
        </tr>
        <tr><td style={{ ...td, fontWeight: 700, textAlign: "center" }}>{s?.position || role}</td></tr>
      </tbody>
    </table>
  );

  return (
    <div id={id} style={{ fontFamily: FONT, color: "#000", background: "#fff", maxWidth: 860, margin: "0 auto", padding: "22px 26px" }}>
      {/* logo + address box | PURCHASE ORDER block */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "flex-end", gap: 8 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={(logoPng as any).src || (logoPng as any)} alt="AHNi" style={{ height: 70 }} />
          <div style={{ border: B, padding: "4px 6px", fontSize: 10, width: 230, lineHeight: 1.3 }}>{ADDRESS}</div>
        </div>
        <table style={{ borderCollapse: "collapse", width: 270 }}>
          <tbody>
            <tr><td colSpan={2} style={{ ...td, background: GREY, textAlign: "right", fontFamily: '"Arial Black", Arial, sans-serif', fontSize: 19, fontWeight: 900 }}>PURCHASE ORDER</td></tr>
            <tr>
              <td style={{ ...td, background: YELLOW, textAlign: "center", fontSize: 13 }}>{ddmmyyyy(date)}</td>
              <td style={{ ...td, background: YELLOW, textAlign: "center", fontSize: 12 }}>{poNumber || ""}</td>
            </tr>
            <tr><td style={{ ...td, height: 14 }} /><td style={td} /></tr>
          </tbody>
        </table>
      </div>

      {/* VENDOR box | show PO number + requesting unit */}
      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, marginTop: 14 }}>
        <div style={{ display: "flex", gap: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 700, paddingTop: 2 }}>VENDOR</div>
          <div style={{ border: B, padding: "8px 8px", fontSize: 17, width: 220, minHeight: 60, lineHeight: 1.2 }}>{(vendor || "").toUpperCase()}</div>
        </div>
        <div style={{ width: 465 }}>
          <div style={{ background: GREY, border: B, fontSize: 11, fontWeight: 700, padding: "3px 4px" }}>
            PLEASE SHOW PURCHASE ORDER NUMBER ON ALL INVOICES, SHIPPING PAPERS AND CORRESPONDENCE
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 10, marginTop: 4 }}>
            <span style={{ fontSize: 12, fontWeight: 700 }}>REQUESTING UNIT/DEPT:</span>
            <span style={{ border: B, background: YELLOW, fontSize: 10, padding: "2px 6px", minWidth: 140 }}>{requestingUnit || ""}</span>
          </div>
        </div>
      </div>

      {/* delivery / ship to / FCO | payment terms, then the lines */}
      <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 14 }}>
        <thead>
          <tr>
            <th colSpan={3} style={th}>DELIVERY LEADTIME</th>
            <th style={th}>SHIP TO ADDRESS</th>
            <th style={th}>FCO</th>
            <th style={{ width: 12, border: "none" }} />
            <th style={th}>PAYMENT TERMS</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td colSpan={3} style={{ ...td, fontSize: 16, textAlign: "center", height: 40 }}>{deliveryLeadtime || ""}</td>
            <td style={{ ...td, fontSize: 16, textAlign: "center" }}>{shipTo || ""}</td>
            <td style={{ ...td, fontSize: 16, textAlign: "center" }}>{fco || ""}</td>
            <td style={{ border: "none" }} />
            <td style={{ ...td, fontSize: 13, textAlign: "center" }}>{paymentTerms || ""}</td>
          </tr>
          <tr>
            <th style={{ ...th, width: "11%" }}>FCO/BL</th>
            <th style={{ ...th, width: "8%" }}>QTY</th>
            <th style={{ ...th, width: "10%" }}>UOM</th>
            <th style={th}>DESCRIPTION OF GOODS, WORKS OR SERVICES</th>
            <th style={{ ...th, width: "12%" }}>UNIT PRICE</th>
            <th style={{ border: "none" }} />
            <th style={{ ...th, width: "17%" }}>TOTAL PRICE</th>
          </tr>
          {lines.map((l, i) => (
            <tr key={i}>
              <td style={{ ...td, fontSize: 9, textAlign: "center" }}>{l.fco || ""}</td>
              <td style={{ ...td, textAlign: "center" }}>{qty(l.qty)}</td>
              <td style={{ ...td, textAlign: "center" }}>{l.uom || ""}</td>
              <td style={td}>{l.description}</td>
              <td style={{ ...td, textAlign: "center" }}>{qty(l.unitPrice)}</td>
              <td style={{ border: "none" }} />
              <td style={{ ...td, textAlign: "center" }}>{money(l.total)}</td>
            </tr>
          ))}
          {Array.from({ length: blanks }).map((_, i) => (
            <tr key={`b${i}`}>
              {[0, 1, 2, 3, 4].map((k) => <td key={k} style={{ ...td, height: 20 }} />)}
              <td style={{ border: "none" }} />
              <td style={td} />
            </tr>
          ))}
          <tr>
            <td colSpan={4} rowSpan={2} style={{ ...td, verticalAlign: "top", fontSize: 10, lineHeight: 1.35 }}>
              <div style={{ fontSize: 12, fontWeight: 700, textDecoration: "underline", marginBottom: 4 }}>General Conditions/Instructions</div>
              <ol style={{ margin: 0, paddingLeft: 18, listStyleType: "decimal" }}>
                {AHNI_PO_CONDITIONS.map((c) => <li key={c}>{c}</li>)}
              </ol>
            </td>
            <td style={{ ...td, fontWeight: 700, fontSize: 11, verticalAlign: "bottom" }}>GRAND TOTAL</td>
            <td style={{ border: "none" }} />
            <td style={{ ...td, fontSize: 15, verticalAlign: "bottom", whiteSpace: "nowrap" }}>NGN {money(grandTotal)}</td>
          </tr>
          <tr>
            <td colSpan={3} style={{ ...td, fontSize: 14, verticalAlign: "top", borderTop: "none" }}>{grandTotalWords}</td>
          </tr>
        </tbody>
      </table>

      {extra}

      {/* signatures */}
      <div style={{ display: "flex", justifyContent: "space-between", gap: 40, marginTop: 16 }}>
        <div style={{ width: 300 }}>{sigBox("AUTHORISED BY:", authorised, "Director of Finance")}</div>
        <div style={{ width: 340 }}>{sigBox("APPROVED BY:", approved, "Director of Operations")}</div>
      </div>
      <div style={{ width: 370, margin: "14px auto 0" }}>
        <table style={{ borderCollapse: "collapse", width: "100%" }}>
          <tbody>
            <tr><td style={{ ...td, fontWeight: 700, textAlign: "center" }}>AGREED AND ACCEPTED BY:</td></tr>
            <tr>
              <td style={{ ...td, height: 46, textAlign: "center" }}>
                {vendorAcceptance?.date ? (
                  <>
                    <div style={{ fontWeight: 700 }}>{vendorAcceptance?.name || ""}</div>
                    <div style={{ fontSize: 11, fontStyle: "italic" }}>Accepted in the AHNi vendor portal, {ddmmyyyy(vendorAcceptance.date)}</div>
                  </>
                ) : null}
              </td>
            </tr>
            <tr><td style={{ ...td, fontWeight: 700, textAlign: "center" }}>Authorised Vendor&apos;s Signature &amp; Date</td></tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
