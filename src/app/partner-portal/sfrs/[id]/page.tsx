"use client";

import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle, FileText, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  SFR_TONE,
  sfrPaymentLabel,
  errorMessage,
  fmtDate,
  fmtMoney,
  usePartnerSFR,
  useSaveSFR,
  useSubmitSFR,
  type SFRDetail,
} from "@/features/partner-portal/api";
import { Loaded, PageHeader, Panel, Pill } from "@/features/partner-portal/components/ui";

const cur = (s: SFRDetail) => (s.currency === "USD" ? "USD" : "NGN") as "USD" | "NGN";

function FileField({ label, hint, current, file, onFile, disabled }: { label: string; hint: string; current: string | null; file: File | null; onFile: (f: File | null) => void; disabled: boolean }) {
  return (
    <div className="space-y-1.5">
      <Label>
        {label}
        <span className="text-red-600"> *</span>
      </Label>
      <p className="text-xs text-gray-500">{hint}</p>
      {current && (
        <a href={current} target="_blank" rel="noreferrer" className="flex items-center gap-2 text-sm text-primary hover:underline">
          <FileText className="h-4 w-4" /> Current file
        </a>
      )}
      {!disabled && (
        <label className="flex cursor-pointer items-center gap-2 truncate rounded-md border border-dashed px-3 py-2 text-sm text-gray-600 hover:border-primary">
          <Upload className="h-4 w-4 shrink-0" />
          <span className="truncate">{file ? file.name : current ? "Replace file" : "Choose file"}</span>
          <input type="file" className="sr-only" accept=".pdf,.png,.jpg,.jpeg" onChange={(e) => onFile(e.target.files?.[0] || null)} />
        </label>
      )}
    </div>
  );
}

function SFRForm({ sfr }: { sfr: SFRDetail }) {
  const save = useSaveSFR(sfr.id);
  const submit = useSubmitSFR(sfr.id);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState(sfr.notes || "");
  const [narrative, setNarrative] = useState<File | null>(null);
  const [support, setSupport] = useState<File | null>(null);
  const edit = sfr.can_edit;
  const c = cur(sfr);

  useEffect(() => {
    setAmounts(Object.fromEntries(sfr.lines.map((l) => [l.id, Number(l.this_period) ? l.this_period : ""])));
  }, [sfr.lines]);

  const totals = useMemo(() => {
    const thisPeriod = sfr.lines.reduce((t, l) => t + (Number(amounts[l.id]) || 0), 0);
    const opening = Number(sfr.opening_cash) || 0;
    const received = Number(sfr.funds_received_this_period) || 0;
    return { thisPeriod, closing: opening + received - thisPeriod };
  }, [amounts, sfr]);

  const dirty =
    !!narrative || !!support || notes !== (sfr.notes || "") || sfr.lines.some((l) => (Number(amounts[l.id]) || 0) !== Number(l.this_period));

  const form = () => {
    const f = new FormData();
    f.append("lines", JSON.stringify(sfr.lines.map((l) => ({ id: l.id, this_period: amounts[l.id] || "0" }))));
    f.append("notes", notes);
    if (narrative) f.append("narrative_report", narrative);
    if (support) f.append("supporting_documents", support);
    return f;
  };

  const doSave = (then?: () => void) =>
    save.mutate(form(), {
      onSuccess: () => {
        setNarrative(null);
        setSupport(null);
        if (then) then();
        else toast.success("Saved. You can come back and finish later.");
      },
      onError: (e) => toast.error(errorMessage(e)),
    });

  const doSubmit = () => {
    const send = () =>
      submit.mutate(undefined, {
        onSuccess: () => toast.success("Report sent to AHNi."),
        onError: (e) => toast.error(errorMessage(e)),
      });
    if (dirty) doSave(send);
    else send();
  };

  const overspent = sfr.lines.some((l) => Number(l.previously_reported) + (Number(amounts[l.id]) || 0) > Number(l.budget));

  return (
    <div className="space-y-6">
      {sfr.status === "QUERIED" && sfr.query_note && (
        <div className="flex gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-medium">AHNi returned this report for correction:</p>
            <p className="mt-1 whitespace-pre-line">{sfr.query_note}</p>
          </div>
        </div>
      )}
      {sfr.payment && (
        <div className={`rounded-lg border p-4 text-sm ${sfr.payment.state === "paid" ? "border-green-200 bg-green-50 text-green-800" : "border-blue-200 bg-blue-50 text-blue-900"}`}>
          <p className="font-medium">{sfrPaymentLabel(sfr.payment)}</p>
          {sfr.payment.state !== "paid" && (
            <p className="mt-1">AHNi approved this report and pays you back the approved spending. It will show here as paid.</p>
          )}
        </div>
      )}
      {sfr.governmental && (
        <div className="rounded-lg border bg-blue-50 p-4 text-sm text-blue-900">
          For governmental sub-recipients AHNi prepares this report from its own records; your officials sign it. Contact your
          AHNi sub-award monitor about it.
        </div>
      )}

      <Panel title="Spending this period">
        {sfr.lines.length === 0 ? (
          <p className="text-sm text-gray-500">AHNi has not set up the budget lines for this report yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="py-2 pr-3">Budget line</th>
                  <th className="py-2 pr-3 text-right">Budget</th>
                  <th className="py-2 pr-3 text-right">Reported before</th>
                  <th className="py-2 pr-3 text-right">This period</th>
                  <th className="py-2 text-right">Balance</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {sfr.lines.map((l) => {
                  const now = Number(amounts[l.id]) || 0;
                  const bal = Number(l.budget) - Number(l.previously_reported) - now;
                  return (
                    <tr key={l.id}>
                      <td className="py-2 pr-3">
                        <span className="font-mono text-xs text-gray-500">{l.line_code}</span> {l.description}
                      </td>
                      <td className="py-2 pr-3 text-right">{fmtMoney(l.budget, c)}</td>
                      <td className="py-2 pr-3 text-right">{fmtMoney(l.previously_reported, c)}</td>
                      <td className="py-2 pr-3 text-right">
                        {edit ? (
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            inputMode="decimal"
                            className="ml-auto h-8 w-36 text-right"
                            value={amounts[l.id] ?? ""}
                            onChange={(e) => setAmounts((s) => ({ ...s, [l.id]: e.target.value }))}
                            aria-label={`Spending this period on ${l.line_code}`}
                          />
                        ) : (
                          fmtMoney(l.this_period, c)
                        )}
                      </td>
                      <td className={`py-2 text-right ${bal < 0 ? "font-medium text-red-600" : ""}`}>{fmtMoney(bal, c)}</td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot className="border-t-2 font-medium">
                <tr>
                  <td className="py-2 pr-3">Total</td>
                  <td className="py-2 pr-3 text-right">{fmtMoney(sfr.totals.budget, c)}</td>
                  <td className="py-2 pr-3" />
                  <td className="py-2 pr-3 text-right">{fmtMoney(totals.thisPeriod, c)}</td>
                  <td className="py-2" />
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        {overspent && edit && (
          <p className="mt-3 text-sm text-red-600">One or more lines go over budget. Explain why in the notes, or check the amounts.</p>
        )}
        <dl className="mt-5 grid gap-3 rounded-lg bg-gray-50 p-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-gray-500">Cash at start</dt>
            <dd className="font-medium">{fmtMoney(sfr.opening_cash, c)}</dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Received from AHNi this period</dt>
            <dd className="font-medium">{fmtMoney(sfr.funds_received_this_period, c)}</dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Spent this period</dt>
            <dd className="font-medium">{fmtMoney(totals.thisPeriod, c)}</dd>
          </div>
          <div>
            <dt className="text-xs text-gray-500">Cash at end</dt>
            <dd className={`font-medium ${totals.closing < 0 ? "text-red-600" : ""}`}>{fmtMoney(totals.closing, c)}</dd>
          </div>
        </dl>
      </Panel>

      <Panel title="Narrative and evidence">
        <div className="grid gap-6 md:grid-cols-2">
          <FileField
            label="Programme narrative report"
            hint="What you did in the period, against the work plan (PDF)."
            current={sfr.narrative_report}
            file={narrative}
            onFile={setNarrative}
            disabled={!edit}
          />
          <FileField
            label="Supporting documents"
            hint="Receipts and payment evidence for the spending, scanned into one PDF."
            current={sfr.supporting_documents}
            file={support}
            onFile={setSupport}
            disabled={!edit}
          />
        </div>
        <div className="mt-6 space-y-1.5">
          <Label htmlFor="notes">Notes to AHNi</Label>
          {edit ? (
            <Textarea id="notes" rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
          ) : (
            <p className="whitespace-pre-line text-sm text-gray-800">{sfr.notes || "—"}</p>
          )}
        </div>
      </Panel>

      {edit && (
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="outline" onClick={() => doSave()} disabled={save.isPending || submit.isPending || !dirty}>
            {save.isPending && !submit.isPending ? "Saving…" : "Save draft"}
          </Button>
          <Button
            onClick={doSubmit}
            disabled={
              save.isPending ||
              submit.isPending ||
              sfr.lines.length === 0 ||
              (!sfr.narrative_report && !narrative) ||
              (!sfr.supporting_documents && !support)
            }
          >
            {submit.isPending ? "Sending…" : "Send report to AHNi"}
          </Button>
        </div>
      )}
    </div>
  );
}

export default function PartnerSFRPage() {
  const id = (useParams<{ id: string }>()?.id ?? "") as string;
  const q = usePartnerSFR(id);
  return (
    <Loaded q={q}>
      {(s) => (
        <>
          <PageHeader
            title={`Financial report ${fmtDate(s.period_start)} – ${fmtDate(s.period_end)}`}
            subtitle={
              <>
                {s.sfr_number} · {s.submitted_on ? `sent ${fmtDate(s.submitted_on)}` : `due ${fmtDate(s.due_date)}`}
                {s.overdue && <span className="font-medium text-red-600"> (overdue)</span>}
              </>
            }
            back={{ href: `/partner-portal/awards/${s.award_id}`, label: "Back to the award" }}
            actions={<Pill tone={SFR_TONE[s.status]}>{s.status_display}</Pill>}
          />
          <SFRForm sfr={s} />
        </>
      )}
    </Loaded>
  );
}
