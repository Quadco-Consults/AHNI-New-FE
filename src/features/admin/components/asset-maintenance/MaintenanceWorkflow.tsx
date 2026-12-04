"use client";

import { useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { useGetVendors } from "@/features/procurement/controllers/vendorsController";
import { useGetAllAssetConditions } from "@/features/modules/controllers/admin/assetConditionController";
import { serverMessage } from "@/features/admin/utils/serverMessage";

const BASE = "/admins/assets/maintenance/";

type Actions = Partial<Record<"review" | "authorize" | "approve" | "reject" | "complete", string | null>>;

export type Repair = {
  vendor_id?: string | null;
  vendor?: string | null;
  actual_cost?: string | null;
  completed_date?: string | null;
  work_done?: string | null;
  invoice_reference?: string | null;
  condition_after?: string | null;
  recorded_by?: string | null;
} | null;

const naira = (v?: string | number | null) =>
  v == null || v === "" ? "-" : new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(Number(v));

function Reason({ text }: { text?: string | null }) {
  if (!text) return null;
  return <p className='text-xs text-gray-600 mt-1'>{text}</p>;
}

// Review / authorise / approve / reject at the current step, and recording the repair once approved.
// What the viewer may do (and why not) comes from the server's `actions`.
export default function MaintenanceWorkflow({ id, statusCode, actions, repair }: {
  id: string;
  statusCode: string;
  actions?: Actions;
  repair?: Repair;
}) {
  const qc = useQueryClient();
  const [step, setStep] = useState<"review" | "authorize" | "approve" | "reject" | null>(null);
  const [comments, setComments] = useState("");
  const [busy, setBusy] = useState(false);
  const a = actions || {};

  const refresh = () => qc.invalidateQueries({ queryKey: ["asset-maintenance"] });

  const submitStep = async () => {
    if (!step) return;
    if (!comments.trim()) {
      toast.error(step === "reject" ? "Give the reason for rejecting it." : "Enter your comments.");
      return;
    }
    setBusy(true);
    try {
      await AxiosWithToken.post(`${BASE}${id}/${step}/`, { comments: comments.trim() });
      toast.success(step === "reject" ? "Maintenance rejected." : `Maintenance ${step === "review" ? "reviewed" : step === "authorize" ? "authorised" : "approved"}.`);
      setStep(null);
      setComments("");
      refresh();
    } catch (e) {
      toast.error(serverMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const current = ({ PENDING: "review", REVIEWED: "authorize", AUTHORIZED: "approve" } as const)[statusCode as "PENDING"];
  const label = { review: "Review", authorize: "Authorise", approve: "Approve" } as const;

  return (
    <div className='space-y-6'>
      {current && (
        <Card className='border-l-4 border-l-amber-500'>
          <CardHeader>
            <h3 className='text-xl font-semibold text-gray-900'>Approval</h3>
            <p className='text-sm text-gray-600'>Each step is taken by the person named on the request: review, then authorise, then approve.</p>
          </CardHeader>
          <Separator />
          <CardContent className='pt-6 flex flex-wrap gap-6'>
            <div>
              <Button disabled={!!a[current]} onClick={() => { setStep(current); setComments(""); }}
                      title={a[current] || undefined}>
                {label[current]}
              </Button>
              <Reason text={a[current]} />
            </div>
            <div>
              <Button variant='outline' className='border-red-300 text-red-700' disabled={!!a.reject}
                      onClick={() => { setStep("reject"); setComments(""); }} title={a.reject || undefined}>
                Reject
              </Button>
              <Reason text={a.reject} />
            </div>
          </CardContent>
        </Card>
      )}

      {step && (
        <div className='fixed inset-0 bg-black/50 flex items-center justify-center z-50'>
          <Card className='p-6 w-[28rem] max-w-full'>
            <h3 className='text-lg font-semibold mb-4'>
              {step === "reject" ? "Reject this maintenance" : `${label[step]} this maintenance`}
            </h3>
            <label className='block text-sm font-medium text-gray-700 mb-2'>
              {step === "reject" ? "Reason (required)" : "Comments (required)"}
            </label>
            <Textarea value={comments} onChange={(e) => setComments(e.target.value)} rows={4} />
            <div className='flex gap-3 justify-end mt-4'>
              <Button variant='outline' onClick={() => setStep(null)} disabled={busy}>Cancel</Button>
              <Button onClick={submitStep} disabled={busy || !comments.trim()}
                      className={step === "reject" ? "bg-red-600 hover:bg-red-700" : ""}>
                {busy ? "Saving..." : step === "reject" ? "Reject" : label[step]}
              </Button>
            </div>
          </Card>
        </div>
      )}

      {statusCode === "APPROVED" && <RecordRepair id={id} reason={a.complete} onDone={refresh} />}

      {repair && (
        <Card className='border-l-4 border-l-green-600'>
          <CardHeader>
            <h3 className='text-xl font-semibold text-gray-900'>The repair</h3>
            <p className='text-sm text-gray-600'>Recorded on the asset&apos;s history.</p>
          </CardHeader>
          <Separator />
          <CardContent className='pt-6 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm'>
            <Field label='Repaired by' value={repair.vendor} />
            <Field label='Actual cost' value={naira(repair.actual_cost)} />
            <Field label='Date repaired' value={repair.completed_date} />
            <Field label='Invoice / job card' value={repair.invoice_reference} />
            <Field label='Condition after the repair' value={repair.condition_after} />
            <Field label='Recorded by' value={repair.recorded_by} />
            <div className='md:col-span-3'><Field label='Work done' value={repair.work_done} /></div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className='text-xs text-gray-600'>{label}</p>
      <p className='font-medium text-gray-900 whitespace-pre-line'>{value || "-"}</p>
    </div>
  );
}

function RecordRepair({ id, reason, onDone }: { id: string; reason?: string | null; onDone: () => void }) {
  const [vendorSearch, setVendorSearch] = useState("");
  const [vendor, setVendor] = useState("");
  const [vendorName, setVendorName] = useState("");
  const [cost, setCost] = useState("");
  const [date, setDate] = useState("");
  const [work, setWork] = useState("");
  const [invoice, setInvoice] = useState("");
  const [condition, setCondition] = useState("");
  const [busy, setBusy] = useState(false);
  const { data: vendors } = useGetVendors({ page: 1, size: 20, search: vendorSearch });
  const { data: conditions } = useGetAllAssetConditions({ page: 1, size: 50 });
  const vendorRows: any[] = (vendors as any)?.data?.results || (vendors as any)?.results || [];
  const conditionRows: any[] = (conditions as any)?.data?.results || (conditions as any)?.results || [];

  const missing = !vendor && !vendorName.trim() ? "Choose the vendor or type the repairer's name."
    : cost === "" ? "Enter what the repair cost (0 if it was free)."
    : !work.trim() ? "Describe the work done." : null;

  const save = async () => {
    setBusy(true);
    try {
      await AxiosWithToken.post(`${BASE}${id}/complete/`, {
        vendor: vendor || undefined, vendor_name: vendor ? undefined : vendorName.trim(), actual_cost: cost,
        completed_date: date || undefined, work_done: work.trim(), invoice_reference: invoice.trim() || undefined,
        condition_after: condition || undefined,
      });
      toast.success("Repair recorded; it is on the asset's history.");
      onDone();
    } catch (e) {
      toast.error(serverMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className='border-l-4 border-l-blue-600'>
      <CardHeader>
        <h3 className='text-xl font-semibold text-gray-900'>Record the repair</h3>
        <p className='text-sm text-gray-600'>
          Once the work is done: who did it, what it cost and what was done. It completes this maintenance and goes on the asset&apos;s history.
        </p>
      </CardHeader>
      <Separator />
      <CardContent className='pt-6 space-y-4'>
        {reason && <p className='text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded p-3'>{reason}</p>}
        <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
          <div className='space-y-2'>
            <label className='text-sm font-medium'>Vendor (registered supplier)</label>
            <Input placeholder='Search vendors by name' value={vendorSearch} onChange={(e) => setVendorSearch(e.target.value)} />
            <select className='h-10 w-full rounded-md border border-input bg-background px-3 text-sm' value={vendor}
                    onChange={(e) => setVendor(e.target.value)} aria-label='Vendor'>
              <option value=''>Not a registered vendor</option>
              {vendorRows.map((v) => <option key={v.id} value={v.id}>{v.company_name || v.name}</option>)}
            </select>
            {vendorRows.length === 0 && <p className='text-xs text-gray-600'>No vendor matches; type the repairer&apos;s name instead.</p>}
          </div>
          <div className='space-y-2'>
            <label className='text-sm font-medium'>Repairer&apos;s name (if not a registered vendor)</label>
            <Input value={vendorName} disabled={!!vendor} onChange={(e) => setVendorName(e.target.value)}
                   placeholder={vendor ? "A registered vendor is chosen" : "e.g. Hi-Tech Computers, Maiduguri"} />
          </div>
          <div className='space-y-2'>
            <label className='text-sm font-medium'>Actual cost (NGN) *</label>
            <Input type='number' min='0' step='0.01' value={cost} onChange={(e) => setCost(e.target.value)} />
          </div>
          <div className='space-y-2'>
            <label className='text-sm font-medium'>Date repaired</label>
            <Input type='date' value={date} onChange={(e) => setDate(e.target.value)} />
            <p className='text-xs text-gray-600'>Left blank: today.</p>
          </div>
          <div className='space-y-2'>
            <label className='text-sm font-medium'>Invoice / job card number</label>
            <Input value={invoice} onChange={(e) => setInvoice(e.target.value)} />
          </div>
          <div className='space-y-2'>
            <label className='text-sm font-medium'>Condition after the repair</label>
            <select className='h-10 w-full rounded-md border border-input bg-background px-3 text-sm' value={condition}
                    onChange={(e) => setCondition(e.target.value)} aria-label='Condition after the repair'>
              <option value=''>Leave the condition as it is</option>
              {conditionRows.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
        </div>
        <div className='space-y-2'>
          <label className='text-sm font-medium'>Work done *</label>
          <Textarea rows={3} value={work} onChange={(e) => setWork(e.target.value)} />
        </div>
        <div>
          <Button onClick={save} disabled={busy || !!reason || !!missing} title={reason || missing || undefined}>
            {busy ? "Saving..." : "Record the repair"}
          </Button>
          <Reason text={reason || missing} />
        </div>
      </CardContent>
    </Card>
  );
}
