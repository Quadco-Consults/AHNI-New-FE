"use client";

import { useState } from "react";
import { toast } from "sonner";
import Card from "@/components/Card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LoadingSpinner } from "@/components/Loading";
import {
  apiErrorMessage,
  useAllBankAccounts,
  useDisburseFundRequest,
  useFundRequestDisbursements,
  useOfficeBalance,
} from "@/features/programs/controllers/officeFundsController";

const money = (v: string | number | null | undefined, currency: string) =>
  `${currency === "USD" ? "$" : "₦"}${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

interface Props {
  fundRequestId: string;
  locationId?: string;
  locationName?: string;
  projectId?: string;
  currency: string;
  status?: string;
}

/** Cash at hand for the requesting office, plus the transfers that paid this request. */
export function OfficeCashAtHand({ locationId, locationName, projectId, currency }: Omit<Props, "fundRequestId" | "status">) {
  const { data, isLoading, isError } = useOfficeBalance(locationId, projectId, currency);
  if (!locationId || !projectId) return null;
  const balance = Number(data?.balance || 0);
  const tiles = [
    { label: "Received", value: data?.received, hint: data?.opening_as_of ? `incl. opening balance at ${fmtDate(data.opening_as_of)}` : "transfers from HQ" },
    { label: "Spent", value: data?.spent, hint: data?.last_payment_date ? `last payment ${fmtDate(data.last_payment_date)}` : "payments from the office's accounts" },
    { label: "Cash at hand", value: data?.balance, hint: balance < 0 ? "overspent" : "available to the office", emphasis: true },
  ];
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold">Office funds</h3>
          <p className="text-sm text-gray-600">{locationName || "This office"}, this project ({currency})</p>
        </div>
        {balance < 0 && <Badge className="bg-red-100 text-red-800">Overspent</Badge>}
      </div>
      {isLoading ? (
        <LoadingSpinner size="sm" />
      ) : isError || !data ? (
        <p className="text-sm text-red-700">Couldn&apos;t load the office&apos;s balance. Refresh to try again.</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {tiles.map((t) => (
            <div key={t.label} className={`rounded-lg border p-4 ${t.emphasis ? "border-[#0C2957]/30 bg-[#0C2957]/5" : "border-gray-200"}`}>
              <p className="text-sm text-gray-600">{t.label}</p>
              <p className={`text-xl font-semibold ${t.emphasis && balance < 0 ? "text-red-700" : "text-gray-900"}`}>
                {money(t.value, currency)}
              </p>
              <p className="text-xs text-gray-500 mt-1">{t.hint}</p>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

export default function OfficeFundsPanel({ fundRequestId, locationId, locationName, projectId, currency, status }: Props) {
  const { data: summary, isLoading, isError } = useFundRequestDisbursements(fundRequestId);
  const { data: accounts = [] } = useAllBankAccounts(currency);
  const disburse = useDisburseFundRequest(fundRequestId);

  const [fromAccount, setFromAccount] = useState("");
  const [toAccount, setToAccount] = useState("");
  const [amount, setAmount] = useState("");
  const [transferDate, setTransferDate] = useState(new Date().toISOString().slice(0, 10));
  const [reference, setReference] = useState("");
  const [notes, setNotes] = useState("");

  const approved = status === "HQ_APPROVED";
  const remaining = Number(summary?.remaining || 0);
  const officeAccounts = summary?.office_accounts || [];
  // the project's own bank accounts (not the office's, not a petty cash float): every naira account of
  // every project was offered
  const fromOptions = accounts.filter((a: any) => !officeAccounts.some((o) => o.id === a.id)
    && a.account_type !== "other" && (!projectId || !a.project || String(a.project) === String(projectId)));

  const submit = async () => {
    if (!fromAccount) return toast.error("Choose the account the money is sent from.");
    try {
      await disburse.mutateAsync({
        from_account: fromAccount,
        to_account: toAccount || undefined,
        amount: amount || undefined,
        transfer_date: transferDate || undefined,
        reference: reference || undefined,
        notes: notes || undefined,
      });
      toast.success("Funds disbursed to the office");
      setAmount("");
      setReference("");
      setNotes("");
    } catch (e: any) {
      toast.error(apiErrorMessage(e, "Could not disburse the funds"));
    }
  };

  return (
    <div id="office-funds" className="space-y-6 scroll-mt-24">
      <OfficeCashAtHand locationId={locationId} locationName={locationName} projectId={projectId} currency={currency} />

      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold">Disbursements for this request</h3>
          {summary && (
            <div className="flex gap-4 text-sm">
              <span>Requested: <b>{money(summary.total_requested, currency)}</b></span>
              <span>Sent: <b>{money(summary.disbursed, currency)}</b></span>
              <span>Left to send: <b>{money(summary.remaining, currency)}</b></span>
            </div>
          )}
        </div>

        {isLoading ? (
          <LoadingSpinner size="sm" />
        ) : isError ? (
          <p className="text-sm text-red-700">Couldn&apos;t load the disbursements. Refresh to try again.</p>
        ) : summary && summary.disbursements.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 text-left text-gray-600">
                <tr>
                  <th className="p-3 font-medium">Date</th>
                  <th className="p-3 font-medium">From</th>
                  <th className="p-3 font-medium">To (office)</th>
                  <th className="p-3 font-medium text-right">Amount</th>
                  <th className="p-3 font-medium">Reference</th>
                  <th className="p-3 font-medium">By</th>
                </tr>
              </thead>
              <tbody>
                {summary.disbursements.map((d) => (
                  <tr key={d.id} className="border-t">
                    <td className="p-3">{fmtDate(d.transfer_date)}</td>
                    <td className="p-3">{d.from_account}</td>
                    <td className="p-3">{d.to_account}</td>
                    <td className="p-3 text-right font-medium">{money(d.amount, d.currency)}</td>
                    <td className="p-3">{d.reference}{d.journal_entry ? ` · ${d.journal_entry}` : ""}</td>
                    <td className="p-3">{d.by || "—"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-gray-500">No money has been sent to the office for this request yet.</p>
        )}
      </Card>

      {approved && remaining > 0 && (
        <Card className="p-6">
          <h3 className="text-lg font-semibold mb-1">Disburse to the office</h3>
          <p className="text-sm text-gray-600 mb-4">
            Finance only. Moves the money from the project&apos;s main account to {locationName || "the office"}&apos;s account and records
            it against this request.
          </p>
          {officeAccounts.length === 0 && (
            <p className="mb-4 rounded-md border border-yellow-200 bg-yellow-50 p-3 text-sm text-yellow-800">
              {locationName || "This office"} has no {currency} bank account set up for this project. Ask Finance to set the
              office and project on the account first.
            </p>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>From account *</Label>
              <Select value={fromAccount} onValueChange={setFromAccount}>
                <SelectTrigger><SelectValue placeholder="Project main account" /></SelectTrigger>
                <SelectContent>
                  {fromOptions.map((a) => (
                    <SelectItem key={a.id} value={a.id}>{a.account_name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>To (office account)</Label>
              <Select value={toAccount || (officeAccounts.length === 1 ? officeAccounts[0].id : "")} onValueChange={setToAccount}
                      disabled={officeAccounts.length === 0}>
                <SelectTrigger><SelectValue placeholder="Office account" /></SelectTrigger>
                <SelectContent>
                  {officeAccounts.map((a) => (
                    <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Amount ({currency})</Label>
              <Input type="number" min="0" step="0.01" value={amount} onChange={(e) => setAmount(e.target.value)}
                     placeholder={`${remaining.toFixed(2)} (all that is left)`} />
            </div>
            <div className="space-y-2">
              <Label>Transfer date</Label>
              <Input type="date" value={transferDate} onChange={(e) => setTransferDate(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>Bank reference</Label>
              <Input value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Optional" />
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Input value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional" />
            </div>
          </div>
          <div className="mt-4 flex justify-end">
            <Button onClick={submit} disabled={disburse.isPending || officeAccounts.length === 0}>
              {disburse.isPending ? "Disbursing..." : "Disburse"}
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
