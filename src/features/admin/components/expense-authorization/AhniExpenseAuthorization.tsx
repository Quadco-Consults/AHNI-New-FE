"use client";

import React from "react";
import logoPng from "assets/imgs/logo.png";

/**
 * AHNi's "DOMESTIC AND INTERNATIONAL EXPENSE AUTHORIZATION", laid out as AHNi's own EA sheet
 * (Finance Templates for QUADCO > Expense Authorization (EA) Template.xlsx, latest sheet
 * "AHNI EA 4 JIC to yola Uyo", and Finance Templates for ERP Dev > EA Template.xlsx): the whole form in
 * one ruled box; logo, title and the TA No. box across the top; the traveller box (name, address,
 * phone, e-mail, Organization #) and the Employee / Consultant / Other ticks on the left, request
 * date, originating city, departure / return dates, initiating BU, person preparing the TA, airfare
 * limit and "Managing Director Notified?" on the right; one block per destination (City/Country,
 * Arrv./Dep. dates, Project number(s), Project/Budget Monitor signature, Justification) with its
 * TRAVEL OFFICE USE column (Lodging, Meals, Total, # of nights, Total); Special Requests with Yes / No /
 * % ticks and Special Instructions, beside the trip totals and the advance; and the signature lines
 * (Traveler, Supervisor; MD/Director/SPM/STL, Project/Budget Monitor, Travel). Arial throughout,
 * black on white, yellow on the project-number line as on the sheet.
 */

const FONT = "Arial, Helvetica, sans-serif";
const THIN = "1px solid #000";
const MEDIUM = "2px solid #000";
const YELLOW = "#ffff00";

export const eaMoney = (v: number | null | undefined) =>
  v === null || v === undefined ? "" : (Number(v) || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const eaDay = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d);
  return isNaN(t.getTime()) ? "" : t.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export type EASigner = { name?: string; date?: string | null; done?: boolean; text?: string };

export type EADestinationBlock = {
  place?: string;
  arrival?: string | null;
  departure?: string | null;
  projectNumbers?: string;
  justification?: string;
  lodging?: number | null;
  meals?: number | null;
  nights?: number | null;
  /** (lodging + meals) per night */
  perNight?: number | null;
  /** per night x nights */
  total?: number | null;
};

export type EASheet = {
  taNumber?: string;
  requestDate?: string | null;
  travellers: { name?: string; address?: string; phone?: string; email?: string }[];
  employeeId?: string;
  isEmployee?: boolean;
  originatingCity?: string;
  departureDate?: string | null;
  returnDate?: string | null;
  initiatingBU?: string;
  preparedBy?: string;
  mdNotified?: boolean;
  destinations: EADestinationBlock[];
  requests: { label: string; note?: string; yes?: boolean; percent?: string }[];
  specialInstructions?: string[];
  currency?: string;
  /** lodging and meals over all destinations */
  subsistenceTotal?: number | null;
  airportTaxi?: number | null;
  interstate?: number | null;
  carHire?: number | null;
  grandTotal?: number | null;
  advancePercent?: string;
  advanceTotal?: number | null;
  signers: {
    traveler?: EASigner;
    supervisor?: EASigner;
    md?: EASigner;
    budgetMonitor?: EASigner;
    travel?: EASigner;
  };
};

const ORDINAL = ["1st", "2nd", "3rd"];
const ordinal = (i: number) => ORDINAL[i] || `${i + 1}th`;

const base: React.CSSProperties = { fontFamily: FONT, color: "#000", fontSize: 12 };
const label: React.CSSProperties = { fontWeight: 700, whiteSpace: "nowrap" };
const line: React.CSSProperties = { borderBottom: THIN, minHeight: 18, padding: "1px 4px" };

function Tick({ on }: { on?: boolean }) {
  return (
    <span
      style={{
        display: "inline-block", width: 16, height: 16, border: MEDIUM, textAlign: "center",
        lineHeight: "13px", fontSize: 12, fontWeight: 700, verticalAlign: "middle", flex: "none",
      }}
    >
      {on ? "X" : ""}
    </span>
  );
}

function SmallBox({ on }: { on?: boolean }) {
  return (
    <span style={{ display: "inline-block", width: 18, height: 15, border: THIN, textAlign: "center", lineHeight: "14px", fontSize: 12 }}>
      {on ? "x" : ""}
    </span>
  );
}

/** a TRAVEL OFFICE USE line: caption on the left, the figure in an underlined, right-ruled cell */
function OfficeRow({ caption, value, bold }: { caption: string; value?: string; bold?: boolean }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 6, marginBottom: 6 }}>
      <div style={{ flex: 1, fontSize: 12, fontWeight: bold ? 700 : 400, whiteSpace: "nowrap" }}>{caption}</div>
      <div style={{ width: 110, borderBottom: THIN, borderRight: MEDIUM, textAlign: "center", fontSize: 12, minHeight: 17, fontWeight: bold ? 700 : 400 }}>
        {value || ""}
      </div>
    </div>
  );
}

/** a signature line: what the ERP recorded above the rule, the role printed under it */
function SignLine({ s, caption, width }: { s?: EASigner; caption: React.ReactNode; width: string }) {
  return (
    <div style={{ width, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      <div style={{ minHeight: 40, fontSize: 11, textAlign: "center", paddingBottom: 2 }}>
        {s?.done ? (
          <>
            <div style={{ fontWeight: 700 }}>{s.name || ""}</div>
            <div style={{ fontStyle: "italic" }}>{s.text || "Approved in AHNi ERP"}{s.date ? ` ${eaDay(s.date)}` : ""}</div>
          </>
        ) : null}
      </div>
      <div style={{ borderTop: MEDIUM, fontWeight: 700, fontSize: 12, textAlign: "center", paddingTop: 2 }}>{caption}</div>
    </div>
  );
}

export default function AhniExpenseAuthorization({ sheet }: { sheet: EASheet }) {
  // the sheet always carries three destination blocks; more destinations add more blocks
  const blocks: (EADestinationBlock | null)[] = [...sheet.destinations];
  while (blocks.length < 3) blocks.push(null);
  const travellers = sheet.travellers.length ? sheet.travellers : [{}];

  return (
    <div style={{ ...base, background: "#fff", maxWidth: 820, margin: "0 auto", padding: "16px 12px", WebkitPrintColorAdjust: "exact", printColorAdjust: "exact" } as React.CSSProperties}>
      <div style={{ border: MEDIUM }}>
        {/* logo, title, TA No. */}
        <div style={{ display: "flex", alignItems: "stretch", borderBottom: THIN }}>
          <div style={{ width: 150, padding: "6px 8px", display: "flex", alignItems: "center" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={(logoPng as any).src || (logoPng as any)} alt="AHNi" style={{ height: 58, display: "block" }} />
          </div>
          <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", padding: "0 8px" }}>
            <div style={{ fontSize: 15, fontWeight: 700, textAlign: "center", width: "100%", borderBottom: THIN, paddingBottom: 6 }}>
              DOMESTIC AND INTERNATIONAL EXPENSE AUTHORIZATION
            </div>
          </div>
          <div style={{ width: 130, borderLeft: MEDIUM, padding: "4px 6px" }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>TA No.</div>
            <div style={{ fontSize: 12, marginTop: 4, wordBreak: "break-all" }}>{sheet.taNumber || ""}</div>
          </div>
        </div>

        {/* traveller (left) and trip particulars (right) */}
        <div style={{ display: "flex", borderBottom: THIN }}>
          <div style={{ width: "52%", borderRight: THIN, padding: "6px 10px 8px" }}>
            <div style={{ fontSize: 12, marginBottom: 2 }}>Name (as spelled on the Gvt. issued ID you will be traveling on)</div>
            <div style={{ border: MEDIUM }}>
              <div style={{ fontWeight: 700, fontSize: 13, padding: "3px 6px", borderBottom: "1px dotted #000" }}>
                Full name, address, phone, e-mail &amp; Date of Birth for all travelers
              </div>
              <div style={{ padding: "4px 6px", fontSize: 12, lineHeight: 1.6, minHeight: 72 }}>
                {travellers.map((t, i) => (
                  <div key={i} style={{ marginTop: i ? 6 : 0 }}>
                    <div style={{ fontSize: 13 }}>{t.name || ""}</div>
                    {t.address ? <div>{t.address}</div> : null}
                    {t.phone ? <div>{t.phone}</div> : null}
                    {t.email ? <div>{t.email}</div> : null}
                  </div>
                ))}
              </div>
              <div style={{ borderTop: MEDIUM, padding: "2px 6px", fontWeight: 700, fontSize: 13, color: "#ff0000" }}>Organization #: AHNi</div>
            </div>

            <div style={{ marginTop: 10, display: "grid", rowGap: 8, fontSize: 12 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Tick on={sheet.isEmployee} />
                <span style={{ whiteSpace: "nowrap" }}>Employee&nbsp;&nbsp;-</span>
                <span style={{ whiteSpace: "nowrap" }}>If employee ID #</span>
                <span style={{ ...line, flex: 1 }}>{sheet.isEmployee ? sheet.employeeId || "" : ""}</span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Tick />
                <span style={{ whiteSpace: "nowrap" }}>Consultant&nbsp;&nbsp;- If US Citizen/Resident Provide SS#</span>
                <span style={{ ...line, flex: 1 }} />
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Tick />
                <span style={{ whiteSpace: "nowrap" }}>Other - Please specify</span>
                <span style={{ ...line, flex: 1 }} />
              </div>
            </div>
          </div>

          <div style={{ flex: 1, padding: "6px 10px 8px", fontSize: 12 }}>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 6, marginBottom: 8 }}>
              <span style={label}>Request Date:</span>
              <span style={{ ...line, flex: 1, textAlign: "center" }}>{eaDay(sheet.requestDate)}</span>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 6, marginBottom: 8 }}>
              <span style={{ whiteSpace: "nowrap", fontSize: 11 }}>Originating City</span>
              <span style={{ ...line, flex: 1, textAlign: "center" }}>{sheet.originatingCity || ""}</span>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 6, marginBottom: 8 }}>
              <span style={{ whiteSpace: "nowrap", fontSize: 11 }}>Departure Date</span>
              <span style={{ ...line, flex: 1, textAlign: "center" }}>{eaDay(sheet.departureDate)}</span>
              <span style={{ whiteSpace: "nowrap", fontSize: 11 }}>Return Date</span>
              <span style={{ ...line, flex: 1, textAlign: "center" }}>{eaDay(sheet.returnDate)}</span>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 6, marginBottom: 8 }}>
              <span style={{ whiteSpace: "nowrap" }}>Initiating BU:</span>
              <span style={{ ...line, flex: 1 }}>{sheet.initiatingBU || ""}</span>
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 6, marginBottom: 8 }}>
              <span style={{ whiteSpace: "nowrap", fontSize: 11 }}>Person Preparing TA/Contact:</span>
              <span style={{ ...line, flex: 1, textAlign: "center", borderRight: MEDIUM }}>{sheet.preparedBy || ""}</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 10 }}>
              <span style={{ ...label, fontSize: 11 }}>Maximum amount&nbsp; to spend on airfares</span>
              <span style={{ flex: 1 }} />
              <span style={{ width: 90, height: 18, border: THIN }} />
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10 }}>
              <Tick on={sheet.mdNotified} />
              <span>Managing Director Notified?</span>
            </div>
            <div style={{ fontSize: 12 }}>*Staff members traveling together to the same destination/dates, submit TAs together</div>
          </div>
        </div>

        {/* one block per destination, with its TRAVEL OFFICE USE column */}
        {blocks.map((d, i) => (
          <div key={i} style={{ display: "flex", borderBottom: THIN }}>
            <div style={{ width: "74%", padding: "3px 10px 8px" }}>
              <div style={{ fontWeight: 700, fontSize: 9, borderTop: i ? THIN : undefined, display: "inline-block", paddingRight: 30 }}>
                {ordinal(i)} Destination
              </div>
              <div style={{ display: "flex", alignItems: "flex-end", gap: 6, marginTop: 4 }}>
                <span style={label}>City/Country:</span>
                <span style={{ ...line, flex: 1.4, fontSize: 13 }}>{d?.place || ""}</span>
                <span style={label}>Arrv. Date:</span>
                <span style={{ ...line, flex: 1, fontSize: 12 }}>{eaDay(d?.arrival)}</span>
                <span style={label}>Dep. Date:</span>
                <span style={{ ...line, flex: 1, fontSize: 12 }}>{eaDay(d?.departure)}</span>
              </div>
              <div style={{ display: "flex", gap: 12, marginTop: 10 }}>
                <div style={{ width: "36%" }}>
                  <div style={{ fontWeight: 700, fontSize: 11 }}>Project number(s)</div>
                  <div style={{ ...line, background: d?.projectNumbers ? YELLOW : undefined, fontSize: 11, marginTop: 2 }}>{d?.projectNumbers || ""}</div>
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: 11 }}>Project/Budget Monitor Signature</div>
                  <div style={{ ...line, fontSize: 11, marginTop: 2 }}>
                    {d && sheet.signers.budgetMonitor?.done ? (
                      <span>
                        <b>{sheet.signers.budgetMonitor.name || ""}</b>{" "}
                        <i>{sheet.signers.budgetMonitor.text || "Approved in AHNi ERP"}{sheet.signers.budgetMonitor.date ? ` ${eaDay(sheet.signers.budgetMonitor.date)}` : ""}</i>
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
              <div style={{ fontWeight: 700, fontSize: 12, marginTop: 8, borderBottom: MEDIUM, display: "inline-block", paddingRight: 40 }}>
                {i === 0 ? "Justification for each Project code" : "Justification for each FCO/ID/project"}
              </div>
              <div style={{ border: MEDIUM, minHeight: 64, padding: "4px 6px", fontSize: 12, whiteSpace: "pre-wrap" }}>{d?.justification || ""}</div>
            </div>
            <div style={{ flex: 1, borderLeft: THIN, padding: "16px 10px 6px" }}>
              <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 8 }}>TRAVEL OFFICE USE:</div>
              <OfficeRow caption="Lodging" value={d ? eaMoney(d.lodging) : ""} />
              <OfficeRow caption="Meals" value={d ? eaMoney(d.meals) : ""} />
              <OfficeRow caption="Total" value={d ? eaMoney(d.perNight) : ""} />
              <OfficeRow caption="# of nights" value={d && d.nights ? String(d.nights) : ""} />
              <OfficeRow caption="Total" value={d ? eaMoney(d.total) : ""} bold />
            </div>
          </div>
        ))}

        {/* Special Requests, and the trip totals */}
        <div style={{ display: "flex", borderBottom: THIN }}>
          <div style={{ width: "74%", padding: "8px 10px 10px", fontSize: 11 }}>
            <div style={{ display: "flex", gap: 30, alignItems: "baseline" }}>
              <span style={{ ...label, fontSize: 12 }}>Special Requests:</span>
              <span style={{ fontSize: 12 }}>(Use separate sheet if necessary)</span>
            </div>
            <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 4 }}>
              <thead>
                <tr>
                  <th />
                  <th style={{ width: 36, fontWeight: 400, fontSize: 12, textAlign: "center" }}>Yes</th>
                  <th style={{ width: 36, fontWeight: 400, fontSize: 12, textAlign: "center" }}>No</th>
                  <th style={{ width: 50, fontWeight: 400, fontSize: 12, textAlign: "center" }}>%</th>
                </tr>
              </thead>
              <tbody>
                {sheet.requests.map((r, i) => (
                  <React.Fragment key={i}>
                    <tr>
                      <td style={{ padding: "2px 0", borderRight: THIN, paddingRight: 6 }}>{r.label}</td>
                      <td style={{ textAlign: "center" }}><SmallBox on={r.yes === true} /></td>
                      <td style={{ textAlign: "center" }}><SmallBox on={r.yes === false} /></td>
                      <td style={{ textAlign: "center", fontSize: 12 }}>
                        {r.percent !== undefined ? <span style={{ display: "inline-block", minWidth: 40, borderBottom: THIN }}>{r.percent}</span> : null}
                      </td>
                    </tr>
                    {r.note ? (
                      <tr>
                        <td colSpan={4} style={{ padding: "1px 0 4px 14px", fontSize: 10 }}>{r.note}</td>
                      </tr>
                    ) : null}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
            <div style={{ border: THIN, marginTop: 6 }}>
              <div style={{ fontWeight: 700, fontSize: 11, padding: "2px 4px" }}>Special Instructions:</div>
              <div style={{ minHeight: 70, padding: "2px 6px 4px", fontSize: 11, whiteSpace: "pre-wrap" }}>
                {(sheet.specialInstructions || []).map((s, i) => <div key={i}>{s}</div>)}
              </div>
            </div>
          </div>
          <div style={{ flex: 1, borderLeft: THIN, padding: "8px 10px 6px" }}>
            <div style={{ fontWeight: 700, fontSize: 12, marginBottom: 10 }}>TRAVEL OFFICE USE:</div>
            <OfficeRow caption="Currency:" value={sheet.currency} />
            <OfficeRow caption="Total:" value={eaMoney(sheet.subsistenceTotal)} />
            <OfficeRow caption="Airport Taxi" value={eaMoney(sheet.airportTaxi)} />
            <OfficeRow caption="Inter-State" value={eaMoney(sheet.interstate)} />
            <OfficeRow caption="Car Hire" value={eaMoney(sheet.carHire)} />
            <OfficeRow caption="Total:" value={eaMoney(sheet.grandTotal)} />
            <OfficeRow caption="Advance %" value={sheet.advancePercent} />
            <OfficeRow caption="Total Adv:" value={eaMoney(sheet.advanceTotal)} bold />
          </div>
        </div>

        {/* signatures */}
        <div style={{ padding: "6px 10px 10px" }}>
          <div style={{ display: "flex", gap: 24 }}>
            <SignLine s={sheet.signers.traveler} caption="Traveler's Signature" width="34%" />
            <SignLine s={sheet.signers.supervisor} caption="Supervisor's Signature" width="30%" />
          </div>
          <div style={{ display: "flex", gap: 24, marginTop: 8 }}>
            <SignLine s={sheet.signers.md} caption="MD/Director/SPM/STL" width="34%" />
            <SignLine
              s={sheet.signers.budgetMonitor}
              caption={<>Project/Budget Monitor (Workshop<br />Advances only - Attach Budget)</>}
              width="30%"
            />
            <SignLine s={sheet.signers.travel} caption="Travel" width="28%" />
          </div>
        </div>
      </div>

      <div style={{ fontSize: 12, marginTop: 6 }}>
        All copies should be forwarded to the Travel Services Unit. Upon completed authorization, copies will be distributed. If applicable,
        attach required documentation for Funding Source.
      </div>
    </div>
  );
}
