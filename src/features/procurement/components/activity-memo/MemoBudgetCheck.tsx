"use client";

import { memoDisplay } from "@/features/procurement/utils/memoDisplay";

// Page 2 of AHNi's internal memo: Program Areas, then the budget check - Budget Line / Cost Grouping
// (Programs, yellow/green) and what Finance records as budgeted, expended and balance (green) - the
// FCO charge code table, and the Programs and Finance representatives' names and signatures.
const money = (v: any) => (Number(v) || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const YELLOW = "#ffff99";
const GREEN = "#ccffcc";

const USAID_AREAS = [
  "A/B and A", "ART Drugs", "ART Services",
  "Blood Safety", "C&T", "Injection Safety",
  "Inst. Cap. Building", "Lab", "CBA 2",
  "Other Prevention", "OVC", "Palliative Care",
  "PMTCT", "RH-HIV", "SI",
  "TB CARE (APA 2)", "TB/HIV", "TB Pure",
];
const SPECIAL_PROJECTS = ["SCHARP Plus", "N-THRIP", "Malaria (CRS)", "NiDAR Plus", "GF NAHI Project"];

const Box = ({ on, label }: { on?: boolean; label: string }) => (
  <span className="inline-flex items-center gap-1.5">
    <span className="inline-block w-4 text-center leading-none">{on ? "☒" : "☐"}</span>
    {label}
  </span>
);

export default function MemoBudgetCheck({ memo }: { memo: any }) {
  const d = memoDisplay(memo);
  const b = memo?.activity_details?.budget_check;
  const fcos: any[] = memo?.fconumber_details || [];
  const project = `${memo?.project_area_detail?.title || memo?.activity_details?.project?.title || ""} ${d.fco}`.toLowerCase();
  const special = (p: string) => project.includes(p.toLowerCase().replace(" project", ""));
  const cell = "border border-black px-1.5 py-0.5 align-top font-normal text-left";
  const figures = b ? [money(b.budgeted), money(b.expended), money(b.balance)] : ["", "", ""];
  const plain = (v: string) => (v && v !== "N/A" ? v : "");

  return (
    <div className="space-y-7 text-[14px]">
      {/* Program Areas */}
      <div className="space-y-4">
        <div>
          <p>Program Areas</p>
          <p>Is the training an integrated training (contains more than one program area)</p>
          <div className="grid grid-cols-2">
            <Box label="Yes" />
            <Box label="No" />
          </div>
        </div>
        <div>
          <p>Please select Program Area(s):</p>
          <p>USAID</p>
          <div className="grid grid-cols-3 gap-y-0.5">
            {USAID_AREAS.map((a) => <Box key={a} label={a} />)}
          </div>
        </div>
        <div>
          <p>SPECIAL PROJECTS</p>
          <div className="grid grid-cols-2 gap-y-0.5">
            {SPECIAL_PROJECTS.map((p) => <Box key={p} label={p} on={special(p)} />)}
          </div>
        </div>
      </div>

      {/* Budget line check */}
      <table className="w-full border-collapse">
        <thead>
          <tr>
            <th className={cell} style={{ background: YELLOW }}>To be completed by Programs</th>
            <th className={cell} style={{ background: GREEN }}>To be completed by Programs</th>
            <th className={cell} style={{ background: GREEN }} colSpan={3}>To be completed by Finance</th>
          </tr>
          <tr>
            <th className={`${cell} align-bottom`}>Budget Line</th>
            <th className={`${cell} align-bottom`}>Cost Grouping</th>
            <th className={`${cell} align-bottom`}>Budgeted for this activity (N)</th>
            <th className={`${cell} align-bottom`}>Expended (N) for this activity</th>
            <th className={`${cell} align-bottom`}>Balance (N)</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td className={cell}>{plain(d.budgetLine)}</td>
            <td className={cell}>{plain(d.costGrouping)}</td>
            {figures.map((v, i) => <td key={i} className={`${cell} text-right`}>{v}</td>)}
          </tr>
          <tr>
            {Array.from({ length: 5 }).map((_, i) => <td key={i} className={`${cell} h-6`} />)}
          </tr>
        </tbody>
      </table>

      {/* FCO charge code */}
      <div>
        <p>FCO Charge Code</p>
        <table className="w-full border-collapse">
          <thead>
            <tr>
              <th className={cell} style={{ background: YELLOW }} colSpan={2}>To be completed by Programs</th>
              <th className={cell} style={{ background: GREEN }} colSpan={3}>To be completed by Finance</th>
            </tr>
            <tr>
              <th className={cell}>FCO Code</th>
              <th className={cell}>% Charged</th>
              <th className={cell}>Budgeted (N)</th>
              <th className={cell}>Expended (N)</th>
              <th className={cell}>Balance (N)</th>
            </tr>
          </thead>
          <tbody>
            {[0, 1].map((i) => {
              const f = fcos[i];
              const single = fcos.length === 1 && i === 0;
              return (
                <tr key={i}>
                  <td className={`${cell} h-7`}>
                    FCO {i + 1}: {f ? f.module_code || f.code || f.module_name || "" : ""}
                  </td>
                  <td className={`${cell} text-center`}>{single ? "100%" : ""}</td>
                  {(single ? figures : ["", "", ""]).map((v, j) => <td key={j} className={`${cell} text-right`}>{v}</td>)}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Representatives */}
      <div className="space-y-7 pt-2">
        {["Programs", "Finance"].map((who) => (
          <div key={who} className="space-y-7">
            <p className="flex items-end gap-1">Name of {who} Representative: <span className="flex-1 border-b border-black" /></p>
            <p className="flex items-end gap-1">Signature of {who} Representative: <span className="flex-1 border-b border-black" /></p>
          </div>
        ))}
      </div>
    </div>
  );
}
