"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { useCurrentUser } from "@/features/procurement/controllers/committeeEvaluationController";

/**
 * Job completion certificates for a service order, or for the service lines of a purchase order
 * (Manual 4.17.10: services are paid on a job completion report signed off by the user department).
 * Record the completion with the supplier's report and name the requesting-department staff member
 * who signs it off; only that person signs it (not the recorder); a signed-off certificate is raised
 * once as a payment request.
 */

const BASE = "/admins/job-completion-certificates/";
const naira = (v: any) =>
  `NGN ${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const problem = (e: any) => {
  const d = e?.response?.data;
  if (!d) return e?.message || "";
  if (typeof d === "string") return d;
  return d.message || d.detail || Object.values(d).flat().join(" ");
};
const idOf = (x: any) => (x && typeof x === "object" ? x.id : x);

export default function JobCompletion({
  serviceOrderId, purchaseOrderId, departmentId, orderValue, fcoId, canRecord = true, officeName, canPay,
}: {
  serviceOrderId?: string; purchaseOrderId?: string; departmentId?: string | null; orderValue?: number | string;
  officeName?: string | null; canPay?: boolean;
  fcoId?: string | null; canRecord?: boolean;
}) {
  const me = useCurrentUser();
  const qc = useQueryClient();
  const key = ["job-completions", serviceOrderId || purchaseOrderId];
  const { data: rows = [], refetch } = useQuery<any[]>({
    queryKey: key,
    enabled: !!(serviceOrderId || purchaseOrderId),
    queryFn: async () => {
      const r = await AxiosWithToken.get(BASE, { params: serviceOrderId ? { service_order: serviceOrderId } : { purchase_order: purchaseOrderId } });
      const d = r.data?.data ?? r.data;
      return Array.isArray(d) ? d : d?.results || [];
    },
  });
  const [staff, setStaff] = useState<any[]>([]);
  const [fcos, setFcos] = useState<any[]>([]);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState<any>({ completion: "", start: "", quality: "4", remarks: "", signer: "", amount: "", file: null });
  const [pay, setPay] = useState<Record<string, any>>({});
  const [review, setReview] = useState<Record<string, string>>({});

  const value = Number(orderValue || 0);
  const live = rows.filter((r) => r.status !== "REJECTED");
  const certifiedTotal = live.reduce((s, r) => s + Number(r.amount || 0), 0);
  const left = Math.max(value - certifiedTotal, 0);

  useEffect(() => {
    if (!canRecord) return;
    AxiosWithToken.get("/users/", { params: { page: 1, size: 300 } })
      .then((r) => {
        const all = r.data?.data?.results || r.data?.results || [];
        const inDept = departmentId ? all.filter((u: any) => String(idOf(u.department)) === String(departmentId)) : all;
        setStaff((inDept.length ? inDept : all).filter((u: any) => u.id !== me.id && u.user_type !== "VENDOR"));
      })
      .catch(() => setStaff([]));
  }, [canRecord, departmentId, me.id]);
  useEffect(() => {
    if (!rows.some((r) => r.status === "COMPLETED" && !r.payment_request)) return;
    AxiosWithToken.get("/finance/fco-numbers/", { params: { size: 200 } })
      .then((r) => setFcos(r.data?.data?.results || r.data?.results || []))
      .catch(() => setFcos([]));
  }, [rows]);

  const act = async (fn: () => Promise<any>, ok: string) => {
    setBusy(true);
    try {
      await fn();
      toast.success(ok);
      await refetch();
      qc.invalidateQueries({ queryKey: ["service-order"] });
      qc.invalidateQueries({ queryKey: ["single-service-order"] });
    } catch (e: any) {
      toast.error("Not done", { description: problem(e), duration: 15000 });
    } finally {
      setBusy(false);
    }
  };

  const record = () =>
    act(async () => {
      const fd = new FormData();
      if (serviceOrderId) fd.append("service_order", serviceOrderId);
      if (purchaseOrderId) fd.append("purchase_order", purchaseOrderId);
      fd.append("service_completion_date", form.completion);
      if (form.start) fd.append("service_start_date", form.start);
      fd.append("quality_rating", form.quality);
      fd.append("remarks", form.remarks);
      fd.append("signoff_by", form.signer);
      if (form.amount) fd.append("amount", form.amount);
      if (form.file) fd.append("service_report_document", form.file);
      await AxiosWithToken.post(BASE, fd, { headers: { "Content-Type": "multipart/form-data" } });
      setForm({ completion: "", start: "", quality: "4", remarks: "", signer: "", amount: "", file: null });
    }, "Job completion recorded and sent for sign-off");

  return (
    <div className="mt-6 rounded-lg border bg-white p-5 space-y-4 print:hidden">
      <div>
        <h3 className="text-lg font-semibold">Job completion</h3>
        <p className="text-sm text-gray-600">
          Services are paid on a job completion report signed off by the requesting department (Manual 4.17.10).
          {value ? ` Order value ${naira(value)}; certified ${naira(certifiedTotal)}.` : ""}
        </p>
      </div>

      {rows.length === 0 && <p className="text-sm text-gray-500">No job completion recorded yet.</p>}
      {rows.map((r) => {
        const canSign = r.status === "PENDING" && String(idOf(r.signoff_by)) === String(me.id);
        const p = pay[r.id] || {};
        return (
          <div key={r.id} className="rounded-md border p-4 space-y-2 text-sm">
            <div className="flex flex-wrap justify-between gap-2">
              <div>
                <div className="font-semibold">{r.certificate_number || "Job completion"} - {naira(r.amount)}</div>
                <div className="text-gray-600">
                  Completed {r.service_completion_date ? new Date(r.service_completion_date).toLocaleDateString("en-GB") : ""}
                  {r.quality_display ? ` - quality: ${r.quality_display}` : ""} - recorded by {r.recorded_by_name}
                </div>
              </div>
              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs h-fit">{r.status_display}</span>
            </div>
            {r.remarks && <div>{r.remarks}</div>}
            <div className="flex flex-wrap gap-4">
              {r.report_url && <a className="text-blue-700 underline" href={r.report_url} target="_blank" rel="noreferrer">Supplier&apos;s completion report</a>}
              {r.status === "COMPLETED" && (
                <Link className="text-blue-700 underline" href={`/dashboard/procurement/job-completion-certificates/${r.id}`}>
                  Job completion certificate {r.certificate_number}
                </Link>
              )}
            </div>
            <div className="text-gray-700">
              {r.status === "PENDING" && <>Waiting for sign-off by <b>{r.signoff_by_name}</b>.</>}
              {r.status === "COMPLETED" && <>Signed off by {r.signed_off_by_name}{r.review_comment ? `: ${r.review_comment}` : "."}</>}
              {r.status === "REJECTED" && <>Returned by {r.returned_by_name}: {r.review_comment}</>}
            </div>
            {r.payment_request && (
              <div>Payment request <Link className="text-blue-700 underline" href={`/dashboard/admin/payment-request/${r.payment_request}`}>{r.payment_request_number || "open"}</Link>
                {r.payment_request_status ? ` (${String(r.payment_request_status).toLowerCase()})` : ""}</div>
            )}

            {canSign && (
              <div className="flex flex-wrap gap-2 items-center">
                <input className="border rounded-md p-2 flex-1 min-w-[220px]" placeholder="Comment (needed to return it)"
                  value={review[r.id] || ""} onChange={(e) => setReview({ ...review, [r.id]: e.target.value })} />
                <Button size="sm" className="bg-green-600 hover:bg-green-700" disabled={busy}
                  onClick={() => act(() => AxiosWithToken.post(`${BASE}${r.id}/review/`, { decision: "ACCEPT", comment: review[r.id] || "" }), "Work signed off; certificate issued")}>
                  Sign off the work
                </Button>
                <Button size="sm" variant="destructive" disabled={busy}
                  onClick={() => act(() => AxiosWithToken.post(`${BASE}${r.id}/review/`, { decision: "RETURN", comment: review[r.id] || "" }), "Returned")}>
                  Return
                </Button>
              </div>
            )}

            {r.status === "COMPLETED" && !r.payment_request && (canPay ?? canRecord) && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-2">
                <input className="border rounded-md p-2" placeholder="Supplier's invoice number" value={p.invoice || ""}
                  onChange={(e) => setPay({ ...pay, [r.id]: { ...p, invoice: e.target.value } })} />
                <input type="date" className="border rounded-md p-2" value={p.date || ""}
                  onChange={(e) => setPay({ ...pay, [r.id]: { ...p, date: e.target.value } })} />
                <select className="border rounded-md p-2" value={p.fco || fcoId || ""}
                  onChange={(e) => setPay({ ...pay, [r.id]: { ...p, fco: e.target.value } })}>
                  <option value="">FCO to charge...</option>
                  {fcos.map((f: any) => <option key={f.id} value={f.id}>{f.number || f.name || f.code || f.id}</option>)}
                </select>
                <Button size="sm" disabled={busy || !p.invoice || !p.date || !(p.fco || fcoId)}
                  onClick={() => act(() => AxiosWithToken.post(`${BASE}${r.id}/raise-payment/`,
                    { invoice_number: p.invoice, invoice_date: p.date, fco_id: p.fco || fcoId }), "Payment request raised")}>
                  Raise payment request
                </Button>
              </div>
            )}
          </div>
        );
      })}

      {canRecord && (value === 0 || left > 0) && (
        <div className="rounded-md border border-dashed p-4 space-y-3 text-sm">
          <div className="font-medium">Record job completion</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <label className="space-y-1"><span>Work completed on *</span>
              <input type="date" className="w-full border rounded-md p-2" value={form.completion} onChange={(e) => setForm({ ...form, completion: e.target.value })} /></label>
            <label className="space-y-1"><span>Work started on</span>
              <input type="date" className="w-full border rounded-md p-2" value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></label>
            <label className="space-y-1"><span>Quality of the service</span>
              <select className="w-full border rounded-md p-2" value={form.quality} onChange={(e) => setForm({ ...form, quality: e.target.value })}>
                <option value="5">Excellent</option><option value="4">Very good</option><option value="3">Good</option><option value="2">Fair</option><option value="1">Poor</option>
              </select></label>
            <label className="space-y-1"><span>Amount certified (NGN)</span>
              <input type="number" className="w-full border rounded-md p-2" placeholder={left ? String(left) : ""} value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              <span className="text-xs text-gray-500">Leave blank for the rest of the order ({naira(left)}).</span></label>
            <label className="space-y-1"><span>Signed off by (requesting department) *</span>
              <select className="w-full border rounded-md p-2" value={form.signer} onChange={(e) => setForm({ ...form, signer: e.target.value })}>
                <option value="">Choose...</option>
                {/* staff at the order's office first: the work is signed off where it was done */}
                {(() => {
                  const opt = (u: any) => <option key={u.id} value={u.id}>{`${u.first_name || ""} ${u.last_name || ""}`.trim() || u.email}</option>;
                  const here = officeName ? staff.filter((u: any) => (typeof u.location === "object" ? u.location?.name : u.location) === officeName) : [];
                  if (!here.length) return staff.map(opt);
                  const others = staff.filter((u: any) => !here.includes(u));
                  return <>
                    <optgroup label={`At ${officeName}`}>{here.map(opt)}</optgroup>
                    {others.length > 0 && <optgroup label="Other offices">{others.map(opt)}</optgroup>}
                  </>;
                })()}
              </select></label>
            <label className="space-y-1"><span>Supplier&apos;s completion report *</span>
              <input type="file" className="w-full" onChange={(e) => setForm({ ...form, file: e.target.files?.[0] || null })} /></label>
          </div>
          <textarea className="w-full border rounded-md p-2" rows={2} placeholder="What was delivered (notes for the certificate)"
            value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} />
          <Button size="sm" disabled={busy || !form.completion || !form.signer || !form.file} onClick={record}>
            Record and send for sign-off
          </Button>
        </div>
      )}
    </div>
  );
}
