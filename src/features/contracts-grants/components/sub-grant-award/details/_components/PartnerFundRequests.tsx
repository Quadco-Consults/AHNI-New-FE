"use client";

/**
 * Requests sub-recipients make on the partner portal for an advance or for more than the award.
 * C&G raises a payment (the ordinary disbursement / payment request), handles it as a modification,
 * or declines with a reason. The sub-recipient is e-mailed the answer.
 */
import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { SectionCard, fmtDate, money } from "@/components/workflow/RecordUi";
import { apiResource, problemsOf } from "@/lib/apiResource";
import SubGrantPaymentForm from "../../../modals/SubGrantPaymentForm";

export type PartnerFundRequest = {
  id: string;
  award: string;
  sub_grant: string;
  partner: string;
  kind: "ADVANCE" | "ADDITIONAL";
  kind_display: string;
  amount_ngn: string;
  reason: string;
  cash_forecast: string | null;
  status: "SUBMITTED" | "PAYMENT_RAISED" | "MODIFICATION" | "DECLINED";
  status_display: string;
  response_note: string;
  created_datetime: string;
  handled_at: string | null;
  handled_by_name: string | null;
  payment_status: string | null;
  remaining_ngn: string | null;
  prefill: { amount_usd: string | null; amount_ngn: string; exchange_rate: string | null } | null;
};

export const partnerFundRequests = apiResource<PartnerFundRequest>("contract-grants/partner-fund-requests/");

const TONE: Record<string, string> = {
  SUBMITTED: "bg-blue-50 text-blue-700 border-blue-200",
  PAYMENT_RAISED: "bg-green-50 text-green-700 border-green-200",
  MODIFICATION: "bg-amber-50 text-amber-700 border-amber-200",
  DECLINED: "bg-gray-100 text-gray-600 border-gray-200",
};

function Row({ r }: { r: PartnerFundRequest }) {
  const act = partnerFundRequests.useAction();
  const qc = useQueryClient();
  const [pay, setPay] = useState(false);
  const [noteFor, setNoteFor] = useState<"decline" | "modification" | null>(null);
  const [note, setNote] = useState("");

  const close = () =>
    act.mutate(
      { id: r.id, action: noteFor!, payload: { note } },
      {
        onSuccess: (res) => {
          toast.success(res.message || "Done.");
          setNoteFor(null);
          setNote("");
        },
        onError: (e) => toast.error(problemsOf(e).join(" ") || "Could not update the request."),
      }
    );

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-medium text-gray-900">
            {r.partner}: {r.kind_display}, {money(r.amount_ngn)}
          </p>
          <p className="text-xs text-gray-500">
            Sent {fmtDate(r.created_datetime)}
            {r.kind === "ADVANCE" && r.remaining_ngn ? ` · ${money(r.remaining_ngn)} left on the award` : ""}
            {r.cash_forecast && (
              <>
                {" · "}
                <a href={r.cash_forecast} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                  cash forecast
                </a>
              </>
            )}
          </p>
        </div>
        <span className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE[r.status]}`}>
          {r.status === "PAYMENT_RAISED" && r.payment_status === "paid" ? "Paid" : r.status_display}
        </span>
      </div>
      <p className="mt-2 text-sm text-gray-700">{r.reason}</p>
      {r.response_note && <p className="mt-2 text-xs text-gray-600">Response: {r.response_note}</p>}
      {r.handled_by_name && (
        <p className="mt-1 text-xs text-gray-400">
          Handled by {r.handled_by_name} on {fmtDate(r.handled_at)}
        </p>
      )}

      {r.status === "SUBMITTED" && (
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={() => setPay(true)}>
            Raise payment
          </Button>
          <Button size="sm" variant="outline" onClick={() => setNoteFor("modification")}>
            Handle as a modification
          </Button>
          <Button size="sm" variant="outline" onClick={() => setNoteFor("decline")}>
            Decline
          </Button>
        </div>
      )}
      {r.kind === "ADDITIONAL" && r.status === "SUBMITTED" && (
        <p className="mt-2 text-xs text-amber-700">More than the award: approve a modification first (Modifications tab), then raise the payment.</p>
      )}

      {noteFor && (
        <div className="mt-3 space-y-2 rounded-md border bg-gray-50 p-3">
          <Textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={noteFor === "decline" ? "Why (the sub-recipient sees this)" : "Note for the sub-recipient (optional)"}
          />
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="outline" onClick={() => setNoteFor(null)}>
              Cancel
            </Button>
            <Button size="sm" onClick={close} disabled={act.isPending || (noteFor === "decline" && !note.trim())}>
              {noteFor === "decline" ? "Decline request" : "Mark as modification"}
            </Button>
          </div>
        </div>
      )}

      <Dialog open={pay} onOpenChange={setPay}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Pay {r.partner}: {r.kind_display.toLowerCase()}</DialogTitle>
          </DialogHeader>
          <SubGrantPaymentForm
            subGrantId={r.sub_grant}
            payeeName={r.partner}
            awardId={r.award}
            prefill={{ ...(r.prefill || {}), description: `${r.kind_display} requested on the partner portal` }}
            link={{ fund_request: r.id }}
            onDone={() => {
              setPay(false);
              qc.invalidateQueries({ queryKey: [partnerFundRequests.key] });
              qc.invalidateQueries({ queryKey: ["subGrantDisbursements", r.sub_grant] });
            }}
          />
        </DialogContent>
      </Dialog>
    </li>
  );
}

export default function PartnerFundRequests({ subGrantId }: { subGrantId: string }) {
  const { data = [], isLoading } = partnerFundRequests.useList({ sub_grant: subGrantId }, !!subGrantId);
  return (
    <SectionCard
      title="Partner fund requests"
      subtitle="Advances and requests for more than the award, made by sub-recipients on the partner portal. Regular payments follow approved SFRs."
    >
      {isLoading ? (
        <p className="text-sm text-gray-500">Loading...</p>
      ) : data.length === 0 ? (
        <p className="text-sm text-gray-500">No requests from sub-recipients.</p>
      ) : (
        <ul className="divide-y">
          {data.map((r) => (
            <Row key={r.id} r={r} />
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
