"use client";

/**
 * Asking AHNi for money outside the normal report-and-replenish cycle: the first advance (if the
 * sub-agreement allows one) or more than the award. AHNi's Contracts & Grants team answers each request.
 */
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  FUND_REQUEST_TONE,
  errorMessage,
  fieldErrors,
  fmtDate,
  fmtMoney,
  useCreateFundRequest,
  type AwardDetail,
} from "../api";
import { Panel, Pill } from "./ui";

function RequestForm({ award, onDone }: { award: AwardDetail; onDone: () => void }) {
  const create = useCreateFundRequest(award.id);
  const [kind, setKind] = useState<"ADVANCE" | "ADDITIONAL">("ADVANCE");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [forecast, setForecast] = useState<File | null>(null);
  const errs = create.error ? fieldErrors(create.error) : {};

  return (
    <form
      className="space-y-4 rounded-lg border bg-gray-50 p-4"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData();
        f.append("kind", kind);
        f.append("amount_ngn", amount);
        f.append("reason", reason.trim());
        if (forecast) f.append("cash_forecast", forecast);
        create.mutate(f, {
          onSuccess: () => {
            toast.success("Request sent to AHNi.");
            onDone();
          },
        });
      }}
    >
      <div className="space-y-2">
        <Label>What are you asking for?</Label>
        <RadioGroup value={kind} onValueChange={(v) => setKind(v as any)} className="grid gap-2 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3 rounded-md border bg-white p-3 text-sm">
            <RadioGroupItem value="ADVANCE" className="mt-0.5" />
            <span>
              <span className="font-medium">An advance</span>
              <span className="block text-xs text-gray-500">Money up front, within your award (if your sub-agreement allows one).</span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-md border bg-white p-3 text-sm">
            <RadioGroupItem value="ADDITIONAL" className="mt-0.5" />
            <span>
              <span className="font-medium">More than the award</span>
              <span className="block text-xs text-gray-500">AHNi would have to modify your sub-award.</span>
            </span>
          </label>
        </RadioGroup>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="amt">Amount (₦)</Label>
          <Input id="amt" type="number" min="1" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          <p className="text-xs text-gray-500">Left on your award: {fmtMoney(award.remaining_ngn)}</p>
          {errs.amount_ngn && <p className="text-xs text-red-600">{errs.amount_ngn}</p>}
        </div>
        <div className="space-y-1.5">
          <Label>Cash forecast (optional)</Label>
          <label className="flex cursor-pointer items-center gap-2 truncate rounded-md border border-dashed bg-white px-3 py-2 text-sm text-gray-600 hover:border-primary">
            <Upload className="h-4 w-4 shrink-0" />
            <span className="truncate">{forecast ? forecast.name : "Choose file (PDF, Word or Excel)"}</span>
            <input type="file" className="sr-only" accept=".pdf,.doc,.docx,.xls,.xlsx" onChange={(e) => setForecast(e.target.files?.[0] || null)} />
          </label>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="why">What is the money for?</Label>
        <Textarea id="why" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="The activities, the period they cover, and why you need the money now." required />
        {errs.reason && <p className="text-xs text-red-600">{errs.reason}</p>}
      </div>
      {create.isError && !errs.amount_ngn && !errs.reason && <p className="text-sm text-red-600">{errorMessage(create.error)}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={create.isPending || !amount || reason.trim().length < 20}>
          {create.isPending ? "Sending…" : "Send request"}
        </Button>
      </div>
    </form>
  );
}

export default function FundRequests({ award }: { award: AwardDetail }) {
  const [open, setOpen] = useState(false);
  const pending = award.fund_requests.some((r) => r.status === "SUBMITTED");
  return (
    <Panel
      title="Requests for funds"
      actions={
        award.can_request_funds && !open && !pending ? (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            <Plus className="mr-1 h-4 w-4" /> Request funds
          </Button>
        ) : undefined
      }
    >
      <p className="mb-4 text-sm text-gray-600">
        You don&apos;t need to request regular payments: when AHNi approves a financial report, it pays you back what you spent.
        Use a request only for an advance or for more than your award.
      </p>
      {open && <RequestForm award={award} onDone={() => setOpen(false)} />}
      {pending && !open && <p className="mb-3 text-xs text-gray-500">You have a request with AHNi. You can make another once it is answered.</p>}
      {award.fund_requests.length === 0 ? (
        !open && <p className="text-sm text-gray-500">No requests.</p>
      ) : (
        <ul className="mt-2 divide-y">
          {award.fund_requests.map((r) => (
            <li key={r.id} className="py-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-medium text-gray-900">
                  {r.kind_display}: {fmtMoney(r.amount_ngn)}
                </p>
                <Pill tone={FUND_REQUEST_TONE[r.status]}>
                  {r.status === "PAYMENT_RAISED" && r.payment_status === "paid" ? `Paid ${fmtDate(r.paid_on)}` : r.status_display}
                </Pill>
              </div>
              <p className="mt-1 text-gray-600">{r.reason}</p>
              <p className="mt-1 text-xs text-gray-500">
                Sent {fmtDate(r.requested_on)}
                {r.cash_forecast && (
                  <>
                    {" · "}
                    <a href={r.cash_forecast} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                      cash forecast
                    </a>
                  </>
                )}
              </p>
              {r.response_note && <p className="mt-2 rounded bg-gray-50 p-2 text-xs text-gray-700">AHNi: {r.response_note}</p>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
