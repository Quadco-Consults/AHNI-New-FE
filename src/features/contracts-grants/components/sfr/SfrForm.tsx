"use client";

/**
 * Prepare (create) or edit an SFR: the header, the budget lines (budget, previously reported,
 * this period, cumulative, balance), the cash position, and the narrative / supporting documents.
 * Previously reported, opening cash and funds received come from the server (earlier approved SFRs
 * and AHNi's payments to the sub-recipient) and are read-only.
 */
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { CG_ROUTES } from "@/constants/RouterConstants";
import { problemsOf } from "@/lib/apiResource";
import { Field, InfoNote, PageHeader, ReasonButton, SectionCard, ServerProblems, StatusPill, inputClass, money } from "@/components/workflow/RecordUi";
import {
  EDITABLE,
  RECIPIENT_TYPES,
  SFR_TONES,
  monthLabel,
  sfrs,
  useOverdueSfrs,
  useSubAwardTracker,
} from "@/features/contracts-grants/controllers/sfrController";

type Line = { line_code: string; description: string; budget: string; previously_reported: string; this_period: string };
const blank = (): Line => ({ line_code: "", description: "", budget: "", previously_reported: "0", this_period: "" });
const n = (v: unknown) => Number(v || 0) || 0;

export default function SfrForm() {
  const params = useParams() as { id?: string };
  const id = params?.id || "";
  const search = useSearchParams();
  const router = useRouter();
  const { data: sfr, isLoading } = sfrs.useOne(id, !!id);
  const { data: awards = [] } = useSubAwardTracker();
  const { data: overdue = [] } = useOverdueSfrs();
  const save = sfrs.useSave();

  const [award, setAward] = useState(search?.get("award") || "");
  const [periodStart, setPeriodStart] = useState(search?.get("period_start") || "");
  const [periodEnd, setPeriodEnd] = useState(search?.get("period_end") || "");
  const [recipientType, setRecipientType] = useState("NON_GOVERNMENTAL");
  const [currency, setCurrency] = useState("NGN");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [narrative, setNarrative] = useState<File | null>(null);
  const [support, setSupport] = useState<File | null>(null);
  const [problems, setProblems] = useState<string[]>([]);

  useEffect(() => {
    if (!sfr) return;
    setAward(sfr.award);
    setPeriodStart(sfr.period_start);
    setPeriodEnd(sfr.period_end);
    setRecipientType(sfr.recipient_type);
    setCurrency(sfr.currency);
    setNotes(sfr.notes);
    setLines(
      sfr.lines.map((l) => ({
        line_code: l.line_code,
        description: l.description,
        budget: String(n(l.budget)),
        previously_reported: String(n(l.previously_reported)),
        this_period: String(n(l.this_period)),
      }))
    );
  }, [sfr]);

  const latePeriods = useMemo(() => overdue.filter((o) => o.award === award), [overdue, award]);
  const totals = lines.reduce(
    (t, l) => ({
      budget: t.budget + n(l.budget),
      prev: t.prev + n(l.previously_reported),
      now: t.now + n(l.this_period),
    }),
    { budget: 0, prev: 0, now: 0 }
  );
  const opening = n(sfr?.opening_cash);
  const funds = n(sfr?.funds_received_this_period);
  const closing = opening + funds - totals.now;
  const editable = !id || (sfr ? EDITABLE.includes(sfr.status) : false);

  const codes = lines.map((l) => l.line_code.trim()).filter(Boolean);
  const lineIssue = lines.some((l) => !l.line_code.trim())
    ? "Every line needs its budget line code."
    : new Set(codes).size !== codes.length
    ? "Each budget line code can appear once."
    : null;
  const disabledReason = !editable
    ? "This SFR is under review and can't be edited. Query it to send it back."
    : !award
    ? "Choose the sub-award."
    : !periodStart || !periodEnd
    ? "Enter the reporting period."
    : periodEnd < periodStart
    ? "The period ends before it starts."
    : lineIssue || (save.isPending ? "Saving..." : null);

  const submit = async () => {
    setProblems([]);
    const payload: Record<string, any> = {
      period_start: periodStart,
      period_end: periodEnd,
      recipient_type: recipientType,
      currency,
      notes,
    };
    if (!id) payload.award = award;
    if (id || lines.length) {
      payload.lines = lines.map((l) => ({
        line_code: l.line_code.trim(),
        description: l.description,
        budget: n(l.budget).toFixed(2),
        this_period: n(l.this_period).toFixed(2),
      }));
    }
    try {
      const rec = await save.mutateAsync({ id: id || null, payload });
      if (narrative || support) {
        await save.mutateAsync({
          id: rec.id,
          payload: { ...(narrative ? { narrative_report: narrative } : {}), ...(support ? { supporting_documents: support } : {}) },
        });
      }
      toast.success(id ? "SFR saved." : `SFR ${rec.sfr_number} prepared.`);
      router.push(CG_ROUTES.SFR_DETAIL.replace(":id", rec.id));
    } catch (e) {
      setProblems(problemsOf(e));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const setLine = (i: number, patch: Partial<Line>) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  if (id && isLoading) return <p className="p-6 text-sm text-gray-500">Loading...</p>;

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={id ? CG_ROUTES.SFR_DETAIL.replace(":id", id) : CG_ROUTES.SFRS}
        title={id ? `Edit SFR ${sfr?.sfr_number || ""}` : "Prepare a sub-recipient financial report"}
        status={sfr && <StatusPill status={sfr.status} label={sfr.status_display} tones={SFR_TONES} />}
        subtitle="Finance prepares the SFR from the approved sub-award budget; the sub-recipient reports what it spent in the period. A governmental sub-recipient's SFR is prepared by AHNi from its own books and signed by the sub-recipient."
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />
      {sfr?.status === "QUERIED" && sfr.query_note && (
        <ServerProblems title="Queried: correct this before it is received again" problems={[sfr.query_note]} />
      )}

      <SectionCard title="Report">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Sub-award" required>
            <select className={inputClass} value={award} disabled={!!id} onChange={(e) => setAward(e.target.value)}>
              <option value="">Choose the sub-award</option>
              {awards.map((a) => (
                <option key={a.award} value={a.award}>
                  {a.award_label}
                  {a.payments_held ? " (payments held)" : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Recipient type" required>
            <select className={inputClass} value={recipientType} onChange={(e) => setRecipientType(e.target.value)} disabled={!editable}>
              {RECIPIENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Period start" required>
            <input type="date" className={inputClass} value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} disabled={!editable} />
          </Field>
          <Field label="Period end" required help="The SFR is due 15 days after the period ends.">
            <input type="date" className={inputClass} value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} disabled={!editable} />
          </Field>
          {!id && latePeriods.length > 0 && (
            <div className="md:col-span-2">
              <p className="mb-1 text-xs font-medium text-gray-700">Overdue periods for this sub-award</p>
              <div className="flex flex-wrap gap-2">
                {latePeriods.map((p) => (
                  <Button
                    key={p.period_start}
                    size="sm"
                    variant={periodStart === p.period_start ? "default" : "outline"}
                    onClick={() => {
                      setPeriodStart(p.period_start);
                      setPeriodEnd(p.period_end);
                    }}
                  >
                    {monthLabel(p.period_end)} ({p.days_late} days late)
                  </Button>
                ))}
              </div>
            </div>
          )}
          <Field label="Currency" help="NGN; USD only for a US-based sub-recipient.">
            <select className={inputClass} value={currency} onChange={(e) => setCurrency(e.target.value)} disabled={!editable}>
              <option value="NGN">NGN</option>
              <option value="USD">USD</option>
            </select>
          </Field>
          <Field label="Notes">
            <input className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} disabled={!editable} />
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        title="Budget lines"
        subtitle="Previously reported is the total from earlier approved SFRs. Line variances are allowed only within the total budget."
        actions={
          editable && (
            <Button size="sm" variant="outline" className="gap-1" onClick={() => setLines((l) => [...l, blank()])}>
              <Plus size={14} /> Add line
            </Button>
          )
        }
      >
        {!id && lines.length === 0 ? (
          <InfoNote>
            Leave the lines empty to carry forward the budget lines of the last approved SFR for this sub-award (with what was previously
            reported and the closing cash), or add the lines from the sub-award budget for the first SFR.
          </InfoNote>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-sm">
              <thead className="text-left text-xs uppercase text-gray-500">
                <tr>
                  <th className="py-2 pr-2">Line</th>
                  <th className="py-2 pr-2">Description</th>
                  <th className="py-2 pr-2 text-right">Budget</th>
                  <th className="py-2 pr-2 text-right">Previously reported</th>
                  <th className="py-2 pr-2 text-right">This period</th>
                  <th className="py-2 pr-2 text-right">Cumulative</th>
                  <th className="py-2 pr-2 text-right">Balance</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {lines.map((l, i) => {
                  const cum = n(l.previously_reported) + n(l.this_period);
                  const bal = n(l.budget) - cum;
                  return (
                    <tr key={i} className="border-t border-gray-100">
                      <td className="py-2 pr-2">
                        <input className={`${inputClass} !w-24`} value={l.line_code} disabled={!editable} onChange={(e) => setLine(i, { line_code: e.target.value })} aria-label="Line code" />
                      </td>
                      <td className="py-2 pr-2">
                        <input className={inputClass} value={l.description} disabled={!editable} onChange={(e) => setLine(i, { description: e.target.value })} aria-label="Description" />
                      </td>
                      <td className="py-2 pr-2">
                        <input type="number" className={`${inputClass} !w-36 text-right`} value={l.budget} disabled={!editable} onChange={(e) => setLine(i, { budget: e.target.value })} aria-label="Budget" />
                      </td>
                      <td className="py-2 pr-2 text-right tabular-nums text-gray-600">{money(l.previously_reported)}</td>
                      <td className="py-2 pr-2">
                        <input type="number" className={`${inputClass} !w-36 text-right`} value={l.this_period} disabled={!editable} onChange={(e) => setLine(i, { this_period: e.target.value })} aria-label="This period" />
                      </td>
                      <td className="py-2 pr-2 text-right tabular-nums">{money(cum)}</td>
                      <td className={`py-2 pr-2 text-right tabular-nums ${bal < 0 ? "font-semibold text-red-700" : ""}`}>{money(bal)}</td>
                      <td className="py-2 text-right">
                        {editable && (
                          <Button size="icon" variant="ghost" aria-label="Remove line" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))}>
                            <Trash2 size={14} />
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t border-gray-300 font-semibold">
                  <td className="py-2 pr-2" colSpan={2}>
                    Total
                  </td>
                  <td className="py-2 pr-2 text-right tabular-nums">{money(totals.budget)}</td>
                  <td className="py-2 pr-2 text-right tabular-nums">{money(totals.prev)}</td>
                  <td className="py-2 pr-2 text-right tabular-nums">{money(totals.now)}</td>
                  <td className="py-2 pr-2 text-right tabular-nums">{money(totals.prev + totals.now)}</td>
                  <td className={`py-2 pr-2 text-right tabular-nums ${totals.budget - totals.prev - totals.now < 0 ? "text-red-700" : ""}`}>
                    {money(totals.budget - totals.prev - totals.now)}
                  </td>
                  <td />
                </tr>
              </tfoot>
            </table>
            {totals.prev + totals.now > totals.budget && (
              <ServerProblems title="Over budget" problems={["Spending to date is above the sub-award budget. Finance will not pass it."]} />
            )}
          </div>
        )}
      </SectionCard>

      <div className="grid gap-5 lg:grid-cols-2">
        <SectionCard title="Cash position" subtitle={id ? "Opening cash and funds received are filled by AHNi." : "Filled by AHNi when the SFR is prepared."}>
          <dl className="grid grid-cols-2 gap-y-2 text-sm">
            <dt className="text-gray-500">Opening cash (from the last approved SFR)</dt>
            <dd className="text-right tabular-nums">{id ? money(opening) : "-"}</dd>
            <dt className="text-gray-500">Funds received this period (AHNi payments)</dt>
            <dd className="text-right tabular-nums">{id ? money(funds) : "-"}</dd>
            <dt className="text-gray-500">Expended this period</dt>
            <dd className="text-right tabular-nums">{money(totals.now)}</dd>
            <dt className="border-t border-gray-200 pt-2 font-semibold">Closing cash</dt>
            <dd className={`border-t border-gray-200 pt-2 text-right font-semibold tabular-nums ${closing < 0 ? "text-red-700" : ""}`}>{id ? money(closing) : "-"}</dd>
          </dl>
        </SectionCard>
        <SectionCard title="Documents" subtitle="Programs / C&G review the spending against the narrative report for the period.">
          <div className="space-y-4">
            <Field label="Programme narrative report" help={sfr?.narrative_report ? "Attached. Choose a file to replace it." : "Required before the Programs / C&G review."}>
              {sfr?.narrative_report && (
                <a className="mb-1 block text-sm text-blue-700 hover:underline" href={sfr.narrative_report} target="_blank" rel="noreferrer">
                  Open the attached narrative report
                </a>
              )}
              <input type="file" disabled={!editable} onChange={(e) => setNarrative(e.target.files?.[0] || null)} className="text-sm" />
            </Field>
            <Field label="Supporting documents" help="Receipts and evidence that reconcile to the amount expended this period.">
              {sfr?.supporting_documents && (
                <a className="mb-1 block text-sm text-blue-700 hover:underline" href={sfr.supporting_documents} target="_blank" rel="noreferrer">
                  Open the attached supporting documents
                </a>
              )}
              <input type="file" disabled={!editable} onChange={(e) => setSupport(e.target.files?.[0] || null)} className="text-sm" />
            </Field>
          </div>
        </SectionCard>
      </div>

      <div className="flex justify-end">
        <ReasonButton disabledReason={disabledReason} onClick={submit}>
          {id ? "Save SFR" : lines.length ? "Prepare SFR" : "Prepare SFR and carry lines forward"}
        </ReasonButton>
      </div>
    </div>
  );
}
