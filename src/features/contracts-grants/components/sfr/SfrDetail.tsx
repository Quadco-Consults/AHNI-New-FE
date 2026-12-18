"use client";

/** One SFR: figures, cash position, the review workflow (received, Programs / C&G, Finance checklist,
 * Director of Finance, sub-award monitor) and the query action. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { CG_ROUTES } from "@/constants/RouterConstants";
import { problemsOf, useMe } from "@/lib/apiResource";
import {
  KV,
  NoteDialog,
  OkNote,
  PageHeader,
  ReasonButton,
  SectionCard,
  ServerProblems,
  StatusPill,
  Timeline,
  fmtDate,
  money,
} from "@/components/workflow/RecordUi";
import SfrPaymentPanel from "./SfrPaymentPanel";
import { EDITABLE, RECIPIENT_TYPES, SFR_TONES, Sfr, monthLabel, sfrs, useSubAwardTracker } from "@/features/contracts-grants/controllers/sfrController";

const ORDER = ["DRAFT", "RECEIVED", "PROGRAMS_REVIEWED", "FINANCE_REVIEWED", "DOF_APPROVED", "SIGNED"];
const reached = (s: Sfr, step: string) => s.status !== "QUERIED" && ORDER.indexOf(s.status) >= ORDER.indexOf(step);

export default function SfrDetail() {
  const { id } = useParams() as { id: string };
  const { data: s, isLoading, error } = sfrs.useOne(id);
  const { data: tracker = [] } = useSubAwardTracker();
  const act = sfrs.useAction();
  const qc = useQueryClient();
  const me = useMe();
  const [problems, setProblems] = useState<string[]>([]);
  const [queryOpen, setQueryOpen] = useState(false);
  const [checks, setChecks] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (s) setChecks(Object.fromEntries(s.finance_checks.map((c) => [c.field, c.done])));
  }, [s]);

  const run = async (action: string, payload?: Record<string, any>) => {
    setProblems([]);
    try {
      const res = await act.mutateAsync({ id, action, payload });
      toast.success(res.message || "Done.");
      // receiving an SFR can lift a payment hold
      qc.invalidateQueries({ queryKey: ["contract-grants/sub-award-tracker/"] });
      qc.invalidateQueries({ queryKey: ["contract-grants/sfrs/outstanding/"] });
      return true;
    } catch (e) {
      setProblems(problemsOf(e));
      window.scrollTo({ top: 0, behavior: "smooth" });
      return false;
    }
  };

  if (isLoading) return <p className="p-6 text-sm text-gray-500">Loading...</p>;
  if (error || !s) return <p className="p-6 text-sm text-red-700">{(error as Error)?.message || "This SFR could not be loaded."}</p>;

  const busy = act.isPending ? "Working..." : null;
  const allChecked = s.finance_checks.every((c) => checks[c.field]);
  const held = tracker.find((t) => t.award === s.award);
  const reasons = {
    receive:
      s.status !== "DRAFT" && s.status !== "QUERIED"
        ? "Only a prepared or queried SFR is logged as received."
        : s.lines.length === 0
        ? "Enter the SFR's budget lines and spending first."
        : busy,
    programs: s.status !== "RECEIVED" ? "Programs / C&G review a received SFR." : !s.narrative_report ? "Attach the programme narrative report first (Edit)." : busy,
    finance:
      s.status !== "PROGRAMS_REVIEWED"
        ? "Finance reviews the SFR after Programs / C&G."
        : !allChecked
        ? "Confirm every check. If one can't be confirmed, query the SFR."
        : busy,
    dof:
      s.status !== "FINANCE_REVIEWED"
        ? "The Director of Finance approves after the Finance review."
        : me.is(s.signers.finance.by)
        ? "You did the Finance review, so someone else must approve."
        : busy,
    sign:
      s.status !== "DOF_APPROVED"
        ? "The sub-award monitor signs after the Director of Finance."
        : me.is(s.signers.dof.by)
        ? "You approved it as Director of Finance; the monitor must be someone else."
        : busy,
    query: ["RECEIVED", "PROGRAMS_REVIEWED", "FINANCE_REVIEWED", "DOF_APPROVED"].includes(s.status) ? busy : "Only an SFR under review can be queried.",
  };
  const opening = Number(s.opening_cash || 0);
  const funds = Number(s.funds_received_this_period || 0);

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={`${CG_ROUTES.SFRS}?award=${s.award}`}
        backLabel="SFRs for this sub-award"
        title={`SFR ${s.sfr_number}`}
        status={<StatusPill status={s.status} label={s.status_display} tones={SFR_TONES} />}
        subtitle={`${s.award_label}. ${monthLabel(s.period_end)} (${fmtDate(s.period_start)} to ${fmtDate(s.period_end)}).`}
        actions={
          <>
            {EDITABLE.includes(s.status) && (
              <Link href={CG_ROUTES.SFR_EDIT.replace(":id", s.id)}>
                <Button variant="outline">Edit</Button>
              </Link>
            )}
            <Link href={CG_ROUTES.SFR_DOCUMENT.replace(":id", s.id)}>
              <Button variant="outline">SFR document</Button>
            </Link>
          </>
        }
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />
      {s.status === "QUERIED" && <ServerProblems title="Sent back to the sub-recipient for correction" problems={[s.query_note]} />}
      {held?.payments_held && (
        <ServerProblems
          title="Payments to this sub-recipient are held"
          problems={[`${held.sfrs_overdue} SFR(s) are overdue for this sub-award. Payments are held until they are received.`]}
        />
      )}
      {s.status === "SIGNED" && <OkNote>Fully signed. The SFR goes to C&G, and Finance can process the payment.</OkNote>}

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <SectionCard title="Report">
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-3">
              <KV k="Recipient type" v={RECIPIENT_TYPES.find((t) => t.value === s.recipient_type)?.label} />
              <KV k="Currency" v={s.currency} />
              <KV k="Due date" v={fmtDate(s.due_date)} />
              <KV
                k="Received"
                v={s.received_date ? `${fmtDate(s.received_date)}${s.submitted_by_partner_at ? " (sent on the partner portal)" : ""}` : fmtDate(s.received_date)}
              />
              <KV
                k="Narrative report"
                v={
                  s.narrative_report ? (
                    <a className="text-blue-700 hover:underline" href={s.narrative_report} target="_blank" rel="noreferrer">
                      Open
                    </a>
                  ) : (
                    <span className="text-amber-700">Not attached</span>
                  )
                }
              />
              <KV
                k="Supporting documents"
                v={
                  s.supporting_documents ? (
                    <a className="text-blue-700 hover:underline" href={s.supporting_documents} target="_blank" rel="noreferrer">
                      Open
                    </a>
                  ) : (
                    "Not attached"
                  )
                }
              />
              {s.notes && (
                <div className="sm:col-span-3">
                  <KV k="Notes" v={s.notes} />
                </div>
              )}
            </dl>
          </SectionCard>

          <SectionCard title="Budget lines">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="text-left text-xs uppercase text-gray-500">
                  <tr>
                    <th className="py-2 pr-2">Line</th>
                    <th className="py-2 pr-2">Description</th>
                    <th className="py-2 pr-2 text-right">Budget</th>
                    <th className="py-2 pr-2 text-right">Previously reported</th>
                    <th className="py-2 pr-2 text-right">This period</th>
                    <th className="py-2 pr-2 text-right">Cumulative</th>
                    <th className="py-2 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {s.lines.map((l) => (
                    <tr key={l.id} className="border-t border-gray-100">
                      <td className="py-2 pr-2">{l.line_code}</td>
                      <td className="py-2 pr-2">{l.description}</td>
                      <td className="py-2 pr-2 text-right tabular-nums">{money(l.budget)}</td>
                      <td className="py-2 pr-2 text-right tabular-nums">{money(l.previously_reported)}</td>
                      <td className="py-2 pr-2 text-right tabular-nums">{money(l.this_period)}</td>
                      <td className="py-2 pr-2 text-right tabular-nums">{money(l.cumulative)}</td>
                      <td className={`py-2 text-right tabular-nums ${Number(l.balance) < 0 ? "font-semibold text-red-700" : ""}`}>{money(l.balance)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-gray-300 font-semibold">
                    <td className="py-2 pr-2" colSpan={2}>
                      Total
                    </td>
                    <td className="py-2 pr-2 text-right tabular-nums">{money(s.totals.budget)}</td>
                    <td className="py-2 pr-2 text-right tabular-nums">{money(Number(s.totals.cumulative) - Number(s.totals.expended_this_period))}</td>
                    <td className="py-2 pr-2 text-right tabular-nums">{money(s.totals.expended_this_period)}</td>
                    <td className="py-2 pr-2 text-right tabular-nums">{money(s.totals.cumulative)}</td>
                    <td className="py-2 text-right tabular-nums">{money(Number(s.totals.budget) - Number(s.totals.cumulative))}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </SectionCard>

          <SectionCard title="Cash position">
            <dl className="grid max-w-md grid-cols-2 gap-y-2 text-sm">
              <dt className="text-gray-500">Opening cash</dt>
              <dd className="text-right tabular-nums">{money(opening)}</dd>
              <dt className="text-gray-500">Funds received this period</dt>
              <dd className="text-right tabular-nums">{money(funds)}</dd>
              <dt className="text-gray-500">Expended this period</dt>
              <dd className="text-right tabular-nums">{money(s.totals.expended_this_period)}</dd>
              <dt className="border-t border-gray-200 pt-2 font-semibold">Closing cash</dt>
              <dd className="border-t border-gray-200 pt-2 text-right font-semibold tabular-nums">{money(s.totals.closing_cash)}</dd>
            </dl>
          </SectionCard>

          <SfrPaymentPanel sfr={s} />
        </div>

        <div className="space-y-5">
          <SectionCard title="Review">
            <Timeline
              steps={[
                {
                  label: "Received and date-stamped",
                  by: s.signers.received.by,
                  on: s.signers.received.on,
                  done: reached(s, "RECEIVED"),
                  current: s.status === "DRAFT" || s.status === "QUERIED",
                  detail: (s.status === "DRAFT" || s.status === "QUERIED") && (
                    <div className="mt-2">
                      <ReasonButton size="sm" disabledReason={reasons.receive} onClick={() => run("receive")}>
                        Log as received today
                      </ReasonButton>
                    </div>
                  ),
                },
                {
                  label: "Programs / C&G review (work plan, budget, narrative)",
                  by: s.signers.programs.by,
                  on: s.signers.programs.on,
                  done: reached(s, "PROGRAMS_REVIEWED"),
                  current: s.status === "RECEIVED",
                  detail: s.status === "RECEIVED" && (
                    <div className="mt-2">
                      <ReasonButton size="sm" disabledReason={reasons.programs} onClick={() => run("programs-review")}>
                        Reviewed, send to Finance
                      </ReasonButton>
                    </div>
                  ),
                },
                {
                  label: "Finance review",
                  by: s.signers.finance.by,
                  on: s.signers.finance.on,
                  done: reached(s, "FINANCE_REVIEWED"),
                  current: s.status === "PROGRAMS_REVIEWED",
                  detail: (
                    <div className="mt-2 space-y-1.5">
                      {s.finance_checks.map((c) => (
                        <label key={c.field} className="flex items-start gap-2 text-xs text-gray-700">
                          <input
                            type="checkbox"
                            className="mt-0.5"
                            checked={!!checks[c.field]}
                            disabled={s.status !== "PROGRAMS_REVIEWED"}
                            onChange={(e) => setChecks((x) => ({ ...x, [c.field]: e.target.checked }))}
                          />
                          {c.label}
                        </label>
                      ))}
                      {s.status === "PROGRAMS_REVIEWED" && (
                        <div className="pt-1">
                          <ReasonButton size="sm" disabledReason={reasons.finance} onClick={() => run("finance-review", checks)}>
                            Confirm Finance review
                          </ReasonButton>
                        </div>
                      )}
                    </div>
                  ),
                },
                {
                  label: "Approved by the Director of Finance",
                  by: s.signers.dof.by,
                  on: s.signers.dof.on,
                  done: reached(s, "DOF_APPROVED"),
                  current: s.status === "FINANCE_REVIEWED",
                  detail: s.status === "FINANCE_REVIEWED" && (
                    <div className="mt-2">
                      <ReasonButton size="sm" disabledReason={reasons.dof} onClick={() => run("dof-approve")}>
                        Approve
                      </ReasonButton>
                    </div>
                  ),
                },
                {
                  label: "Signed by the sub-award monitor",
                  by: s.signers.monitor.by,
                  on: s.signers.monitor.on,
                  done: s.status === "SIGNED",
                  current: s.status === "DOF_APPROVED",
                  detail: s.status === "DOF_APPROVED" && (
                    <div className="mt-2">
                      <ReasonButton size="sm" disabledReason={reasons.sign} onClick={() => run("sign")}>
                        Sign as monitor
                      </ReasonButton>
                    </div>
                  ),
                },
              ]}
            />
          </SectionCard>
          <SectionCard title="Query" subtitle="Any check that fails sends the SFR back to the sub-recipient for correction.">
            <ReasonButton variant="outline" disabledReason={reasons.query} onClick={() => setQueryOpen(true)}>
              Query the SFR
            </ReasonButton>
          </SectionCard>
        </div>
      </div>

      <NoteDialog
        open={queryOpen}
        onOpenChange={setQueryOpen}
        title="Query the SFR"
        description="It goes back to the sub-recipient. Say what must be corrected."
        label="What must be corrected"
        required
        confirmLabel="Send back"
        busy={act.isPending}
        onConfirm={async (note) => {
          await run("query", { note });
          setQueryOpen(false);
        }}
      />
    </div>
  );
}
