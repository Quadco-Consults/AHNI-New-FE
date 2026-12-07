"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/features/procurement/controllers/committeeEvaluationController";

/**
 * Milestones of a contract awarded through an RFP (fixed price based on milestone / delivery).
 * Set while the contract is a draft; once it is approved, each deliverable's Job Completion Report is
 * submitted, the user department's technical monitor signs it off (Manual 4.17.10), and the accepted
 * milestone is raised as a payment request for its amount.
 */

type Milestone = {
  id: string; sequence: number; title: string; description: string; due_date: string | null; amount: string;
  status: string; status_display: string; completion_report_url: string | null; completion_report_link: string;
  completion_notes: string; submitted_by_name: string | null; submitted_at: string | null;
  reviewed_by_name: string | null; reviewed_at: string | null; review_comment: string;
  payment_request: string | null; payment_request_number: string | null; payment_request_status: string | null;
};

const naira = (v: any) =>
  `NGN ${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const problem = (e: any) => {
  const d = e?.response?.data;
  if (!d) return e?.message || "";
  if (typeof d === "string") return d;
  return d.message || d.detail || Object.values(d).flat().join(" ");
};

export default function AgreementMilestones({ agreement }: { agreement: any }) {
  const base = `/contract-grants/agreements/${agreement.id}/milestones/`;
  const me = useCurrentUser();
  const [rows, setRows] = useState<Milestone[]>([]);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState({ title: "", due_date: "", amount: "" });
  const [fcos, setFcos] = useState<any[]>([]);
  const [open, setOpen] = useState<Record<string, any>>({});

  const status = String(agreement.status || "");
  const editable = status === "DRAFT";
  const live = status === "APPROVED" || status === "ACTIVE";
  const monitorId = typeof agreement.technical_monitor === "object" ? agreement.technical_monitor?.id : agreement.technical_monitor;
  const total = rows.reduce((s, m) => s + Number(m.amount || 0), 0);
  const value = Number(agreement.contract_value || 0);

  const load = async () => {
    const r = await AxiosWithToken.get(base).catch(() => null);
    const d = r?.data?.data ?? r?.data;
    setRows(Array.isArray(d) ? d : d?.results || []);
  };
  useEffect(() => { load(); }, [agreement.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!live) return;
    AxiosWithToken.get("/finance/fco-numbers/", { params: { size: 200 } })
      .then((r) => setFcos(r.data?.data?.results || r.data?.results || []))
      .catch(() => setFcos([]));
  }, [live]);

  const act = async (fn: () => Promise<any>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      await load();
    } catch (e: any) {
      toast.error("Not done", { description: problem(e), duration: 15000 });
    } finally {
      setBusy(false);
    }
  };

  const add = () =>
    act(async () => {
      await AxiosWithToken.post(base, { title: draft.title, due_date: draft.due_date || null, amount: draft.amount });
      setDraft({ title: "", due_date: "", amount: "" });
    }, "Milestone added");

  return (
    <Card className="border-gray-200 shadow-sm">
      <CardHeader className="border-b">
        <CardTitle className="text-lg">Milestones and payments</CardTitle>
        <p className="text-xs text-gray-600">
          Paid by milestone: each deliverable&apos;s job completion report is signed off by the technical monitor
          {agreement.technical_monitor_name ? ` (${agreement.technical_monitor_name})` : ""} before it is raised for payment (Manual 4.17.10).
          {value ? ` Contract value ${naira(value)}; milestones total ${naira(total)}.` : ""}
        </p>
      </CardHeader>
      <CardContent className="pt-4 space-y-4">
        {rows.length === 0 && <p className="text-sm text-gray-500">No milestones yet.</p>}
        {rows.map((m) => {
          const o = open[m.id] || {};
          const set = (patch: any) => setOpen((x) => ({ ...x, [m.id]: { ...o, ...patch } }));
          const canReview = live && m.status === "SUBMITTED" && (!monitorId || monitorId === me.id);
          return (
            <div key={m.id} className="rounded-lg border p-4 space-y-2">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">{m.sequence}. {m.title}</div>
                  <div className="text-sm text-gray-600">
                    {naira(m.amount)}{m.due_date ? ` - due ${new Date(m.due_date).toLocaleDateString("en-GB")}` : ""}
                  </div>
                </div>
                <span className="text-xs rounded-full bg-gray-100 px-3 py-1">{m.status_display}</span>
              </div>
              {(m.completion_report_url || m.completion_report_link) && (
                <div className="text-sm">
                  Job completion report:{" "}
                  <a className="text-blue-700 underline" href={m.completion_report_url || m.completion_report_link} target="_blank" rel="noreferrer">open</a>
                  {m.submitted_by_name ? ` - submitted by ${m.submitted_by_name}` : ""}
                  {m.completion_notes ? ` - ${m.completion_notes}` : ""}
                </div>
              )}
              {m.reviewed_by_name && (
                <div className="text-sm text-gray-700">
                  {m.status === "REJECTED" ? "Returned" : "Signed off"} by {m.reviewed_by_name}
                  {m.review_comment ? `: ${m.review_comment}` : ""}
                </div>
              )}
              {m.payment_request && (
                <div className="text-sm">
                  Payment request{" "}
                  <a className="text-blue-700 underline" href={`/dashboard/admin/payment-request/${m.payment_request}`}>
                    {m.payment_request_number || "open"}
                  </a>{m.payment_request_status ? ` (${m.payment_request_status.toLowerCase()})` : ""}
                </div>
              )}

              {editable && (
                <Button variant="outline" size="sm" disabled={busy}
                  onClick={() => act(() => AxiosWithToken.delete(`${base}${m.id}/`), "Milestone removed")}>
                  Remove
                </Button>
              )}

              {live && (m.status === "PLANNED" || m.status === "REJECTED") && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                  <input type="file" className="text-sm" onChange={(e) => set({ file: e.target.files?.[0] })} />
                  <input className="border rounded-md p-2 text-sm" placeholder="or a link to the report (https://...)"
                    value={o.link || ""} onChange={(e) => set({ link: e.target.value })} />
                  <Button size="sm" disabled={busy || (!o.file && !o.link)}
                    onClick={() => act(async () => {
                      const fd = new FormData();
                      if (o.file) fd.append("completion_report", o.file);
                      if (o.link) fd.append("completion_report_link", o.link);
                      await AxiosWithToken.post(`${base}${m.id}/submit-completion/`, fd, { headers: { "Content-Type": "multipart/form-data" } });
                    }, "Job completion report submitted to the technical monitor")}>
                    Submit job completion report
                  </Button>
                </div>
              )}

              {canReview && (
                <div className="flex flex-wrap gap-2 items-center">
                  <input className="border rounded-md p-2 text-sm flex-1 min-w-[200px]" placeholder="Comment (needed to return it)"
                    value={o.comment || ""} onChange={(e) => set({ comment: e.target.value })} />
                  <Button size="sm" className="bg-green-600 hover:bg-green-700" disabled={busy}
                    onClick={() => act(() => AxiosWithToken.post(`${base}${m.id}/review/`, { decision: "ACCEPT", comment: o.comment || "" }), "Milestone accepted")}>
                    Accept
                  </Button>
                  <Button size="sm" variant="destructive" disabled={busy}
                    onClick={() => act(() => AxiosWithToken.post(`${base}${m.id}/review/`, { decision: "RETURN", comment: o.comment || "" }), "Returned to the supplier")}>
                    Return
                  </Button>
                </div>
              )}

              {live && m.status === "ACCEPTED" && !m.payment_request && (
                <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                  <input className="border rounded-md p-2 text-sm" placeholder="Supplier's invoice number"
                    value={o.invoice || ""} onChange={(e) => set({ invoice: e.target.value })} />
                  <input type="date" className="border rounded-md p-2 text-sm" value={o.invoiceDate || ""}
                    onChange={(e) => set({ invoiceDate: e.target.value })} />
                  <select className="border rounded-md p-2 text-sm" value={o.fco || ""} onChange={(e) => set({ fco: e.target.value })}>
                    <option value="">FCO to charge...</option>
                    {fcos.map((f: any) => <option key={f.id} value={f.id}>{f.number || f.name || f.code || f.id}</option>)}
                  </select>
                  <Button size="sm" disabled={busy || !o.invoice || !o.invoiceDate || !o.fco}
                    onClick={() => act(() => AxiosWithToken.post(`${base}${m.id}/raise-payment/`,
                      { invoice_number: o.invoice, invoice_date: o.invoiceDate, fco_id: o.fco }), "Payment request raised")}>
                    Raise payment request
                  </Button>
                </div>
              )}
            </div>
          );
        })}

        {editable && (
          <div className="rounded-lg border border-dashed p-4 space-y-2">
            <div className="font-medium text-sm">Add a milestone</div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
              <input className="border rounded-md p-2 text-sm md:col-span-2" placeholder="Deliverable, e.g. Inception report"
                value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              <input type="date" className="border rounded-md p-2 text-sm" value={draft.due_date}
                onChange={(e) => setDraft({ ...draft, due_date: e.target.value })} />
              <input type="number" className="border rounded-md p-2 text-sm" placeholder="Amount (NGN)" value={draft.amount}
                onChange={(e) => setDraft({ ...draft, amount: e.target.value })} />
            </div>
            <Button size="sm" disabled={busy || !draft.title || !draft.amount} onClick={add}>Add milestone</Button>
          </div>
        )}
        {!editable && !live && rows.length > 0 && (
          <p className="text-xs text-gray-500">The milestones are delivered and paid once the contract is approved.</p>
        )}
      </CardContent>
    </Card>
  );
}
