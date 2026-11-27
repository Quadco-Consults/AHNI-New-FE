"use client";

/**
 * Shared facilities (Shared Services manual, "Service Centre Allocation"):
 * - Setup: each shared location, the account its costs are paid from, and the co-tenants with their
 *   share of each cost type (security, rent, utilities...).
 * - Month-end close: the period's paid shared-cost vouchers are split - each co-tenant is invoiced its
 *   share (a refund of AHNi's cost) and AHNi's remainder is charged to projects by level of effort
 *   (approved timesheet hours at the location). Preview first; nothing is posted until "Post".
 */
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Plus, Trash2 } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Tenant = { customer: string; cost_type: string; share_percent: string; customer_name?: string };
type Facility = {
  id?: string;
  name: string;
  location: string | null;
  bank_account: string | null;
  is_active: boolean;
  notes: string;
  tenants: Tenant[];
  location_name?: string | null;
  bank_account_name?: string | null;
  open_cost?: string;
};

const EMPTY: Facility = { name: "", location: null, bank_account: null, is_active: true, notes: "", tenants: [] };
const money = (v: any) => `₦${(Number(v) || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const list = (r: any) => r?.data?.data?.results || r?.data?.results || r?.data?.data || r?.data || [];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export default function SharedFacilitiesPage() {
  const [facilities, setFacilities] = useState<Facility[]>([]);
  const [locations, setLocations] = useState<any[]>([]);
  const [banks, setBanks] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [costTypes, setCostTypes] = useState<{ value: string; label: string }[]>([]);
  const [editing, setEditing] = useState<Facility | null>(null);
  const [saving, setSaving] = useState(false);

  // month-end close
  const now = new Date();
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
  const [closing, setClosing] = useState<Facility | null>(null);
  const [from, setFrom] = useState(iso(lastMonthStart));
  const [to, setTo] = useState(iso(lastMonthEnd));
  const [preview, setPreview] = useState<any>(null);
  const [posting, setPosting] = useState(false);

  const load = () =>
    AxiosWithToken.get("finance/shared-facilities/")
      .then((r) => setFacilities(list(r)))
      .catch(() => setFacilities([]));

  useEffect(() => {
    load();
    AxiosWithToken.get("config/locations/?size=500").then((r) => setLocations(list(r))).catch(() => setLocations([]));
    AxiosWithToken.get("finance/bank-accounts/?size=500").then((r) => setBanks(list(r))).catch(() => setBanks([]));
    AxiosWithToken.get("finance/customers/?page_size=500").then((r) => setCustomers(list(r))).catch(() => setCustomers([]));
    AxiosWithToken.get("finance/shared-facilities/cost-types/").then((r) => setCostTypes(list(r))).catch(() => setCostTypes([]));
  }, []);

  const typeLabel = useMemo(() => Object.fromEntries(costTypes.map((c) => [c.value, c.label])), [costTypes]);

  const save = async () => {
    if (!editing) return;
    if (!editing.name.trim()) return toast.error("Enter the facility name.");
    if (editing.tenants.some((t) => !t.customer || !(Number(t.share_percent) > 0)))
      return toast.error("Each co-tenant needs a customer and a share above 0%.");
    setSaving(true);
    const body = {
      name: editing.name.trim(),
      location: editing.location || null,
      bank_account: editing.bank_account || null,
      is_active: editing.is_active,
      notes: editing.notes,
      tenants: editing.tenants.map((t) => ({ customer: t.customer, cost_type: t.cost_type || "", share_percent: t.share_percent })),
    };
    try {
      if (editing.id) await AxiosWithToken.patch(`finance/shared-facilities/${editing.id}/`, body);
      else await AxiosWithToken.post("finance/shared-facilities/", body);
      toast.success("Shared facility saved.");
      setEditing(null);
      load();
    } catch (e: any) {
      const d = e?.response?.data;
      toast.error(d?.message || (d?.tenants && String(d.tenants)) || "The facility could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const runPreview = async (f: Facility) => {
    setClosing(f);
    setPreview(null);
    try {
      const r = await AxiosWithToken.get(`finance/shared-facilities/${f.id}/close-preview/?date_from=${from}&date_to=${to}`);
      setPreview(r.data?.data ?? r.data);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "The split could not be worked out.");
    }
  };

  const post = async () => {
    if (!closing) return;
    setPosting(true);
    try {
      const r = await AxiosWithToken.post(`finance/shared-facilities/${closing.id}/close/`, { date_from: from, date_to: to });
      toast.success(r.data?.message || "Closed.");
      setPreview(null);
      setClosing(null);
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "The close could not be posted.");
    } finally {
      setPosting(false);
    }
  };

  const setTenant = (i: number, patch: Partial<Tenant>) =>
    editing && setEditing({ ...editing, tenants: editing.tenants.map((t, k) => (k === i ? { ...t, ...patch } : t)) });

  return (
    <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Shared facilities</h1>
          <p className="max-w-3xl text-sm text-gray-600">
            Locations whose costs (security, rent, utilities…) are shared. Mark those payment vouchers as shared facility costs; at month
            end, co-tenants are invoiced their share (a refund of AHNi&apos;s cost) and AHNi&apos;s remainder is charged to projects by
            staff level of effort from approved timesheets.
          </p>
        </div>
        <Button type="button" onClick={() => setEditing({ ...EMPTY, tenants: [] })}>
          <Plus className="mr-1 h-4 w-4" /> Add shared facility
        </Button>
      </div>

      {editing && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="grid gap-3 md:grid-cols-3">
            <div>
              <label className="text-sm font-medium">Facility</label>
              <Input value={editing.name} placeholder="e.g. HQ Abuja (ANSO building)" onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </div>
            <div>
              <label className="text-sm font-medium">Location (staff here are used for the project split)</label>
              <select className="h-10 w-full rounded-md border px-2 text-sm" value={editing.location || ""}
                      onChange={(e) => setEditing({ ...editing, location: e.target.value || null })}>
                <option value="">Choose a location</option>
                {locations.map((l: any) => <option key={l.id} value={String(l.id)}>{l.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium">Paid from / refunds into</label>
              <select className="h-10 w-full rounded-md border px-2 text-sm" value={editing.bank_account || ""}
                      onChange={(e) => setEditing({ ...editing, bank_account: e.target.value || null })}>
                <option value="">Choose a bank account</option>
                {banks.map((b: any) => <option key={b.id} value={String(b.id)}>{b.account_name}</option>)}
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">Co-tenants and their shares</h3>
              <Button type="button" size="sm" variant="outline"
                      onClick={() => setEditing({ ...editing, tenants: [...editing.tenants, { customer: "", cost_type: "", share_percent: "" }] })}>
                <Plus className="mr-1 h-4 w-4" /> Add share
              </Button>
            </div>
            {customers.length === 0 && (
              <p className="text-sm text-amber-700">Add the co-tenants under Finance → Donors &amp; Income → Customers / Donors first.</p>
            )}
            {editing.tenants.map((t, i) => (
              <div key={i} className="grid items-center gap-2 md:grid-cols-[2fr_1.5fr_1fr_auto]">
                <select className="h-10 rounded-md border px-2 text-sm" value={t.customer} onChange={(e) => setTenant(i, { customer: e.target.value })}>
                  <option value="">Co-tenant (customer)</option>
                  {customers.map((c: any) => <option key={c.id} value={String(c.id)}>{c.customer_name}</option>)}
                </select>
                <select className="h-10 rounded-md border px-2 text-sm" value={t.cost_type} onChange={(e) => setTenant(i, { cost_type: e.target.value })}>
                  <option value="">Every cost type</option>
                  {costTypes.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
                <Input inputMode="decimal" placeholder="Share %" value={t.share_percent}
                       onChange={(e) => setTenant(i, { share_percent: e.target.value.replace(/[^\d.]/g, "") })} />
                <Button type="button" variant="ghost" size="icon" aria-label="Remove share"
                        onClick={() => setEditing({ ...editing, tenants: editing.tenants.filter((_, k) => k !== i) })}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {editing.tenants.length === 0 && <p className="text-sm text-gray-500">No co-tenants: AHNi carries the whole cost.</p>}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="button" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left">
              <th className="p-2">Facility</th>
              <th className="p-2">Location</th>
              <th className="p-2">Account</th>
              <th className="p-2">Co-tenants</th>
              <th className="p-2 text-right">Not yet split</th>
              <th className="p-2" />
            </tr>
          </thead>
          <tbody>
            {facilities.length === 0 && (
              <tr><td colSpan={6} className="p-4 text-center text-gray-500">No shared facilities yet.</td></tr>
            )}
            {facilities.map((f) => (
              <tr key={f.id} className="border-t align-top">
                <td className="p-2 font-medium">{f.name}</td>
                <td className="p-2">{f.location_name || "-"}</td>
                <td className="p-2">{f.bank_account_name || "-"}</td>
                <td className="p-2">
                  {f.tenants.length === 0 ? "-" : f.tenants.map((t, i) => (
                    <div key={i}>{t.customer_name}: {Number(t.share_percent)}% of {t.cost_type ? (typeLabel[t.cost_type] || t.cost_type).toLowerCase() : "all costs"}</div>
                  ))}
                </td>
                <td className="p-2 text-right font-mono">{money(f.open_cost)}</td>
                <td className="p-2">
                  <div className="flex justify-end gap-2">
                    <Button type="button" size="sm" variant="outline"
                            onClick={() => setEditing({ ...f, location: f.location ? String(f.location) : null, bank_account: f.bank_account ? String(f.bank_account) : null,
                              tenants: f.tenants.map((t) => ({ ...t, customer: String(t.customer), share_percent: String(t.share_percent) })) })}>
                      Edit
                    </Button>
                    <Button type="button" size="sm" onClick={() => runPreview(f)}>Month-end close</Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {closing && (
        <div className="space-y-4 rounded-lg border p-4">
          <div className="flex flex-wrap items-end gap-3">
            <h3 className="mr-auto text-lg font-semibold">Month-end close: {closing.name}</h3>
            <div>
              <label className="text-sm font-medium">From</label>
              <Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium">To</label>
              <Input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <Button type="button" variant="outline" onClick={() => runPreview(closing)}>Work out the split</Button>
            <Button type="button" variant="ghost" onClick={() => { setClosing(null); setPreview(null); }}>Close panel</Button>
          </div>

          {preview && (
            <>
              <div className="grid gap-3 md:grid-cols-3">
                {[["Shared costs paid", preview.total_cost], ["Invoiced to co-tenants", preview.recovered], ["AHNi's share (to projects)", preview.ahni_share]].map(([k, v]) => (
                  <div key={k} className="rounded-lg border p-3">
                    <p className="text-xs text-gray-500">{k}</p>
                    <p className="font-mono text-lg font-semibold">{money(v)}</p>
                  </div>
                ))}
              </div>
              {preview.problems?.map((p: string, i: number) => (
                <p key={i} className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">{p}</p>
              ))}

              <div>
                <h4 className="mb-1 font-semibold">Vouchers in this period ({preview.vouchers.length})</h4>
                {preview.vouchers.length === 0 ? (
                  <p className="text-sm text-gray-500">No paid vouchers marked as this facility&apos;s shared costs (or they are already closed).</p>
                ) : (
                  <table className="w-full text-sm">
                    <tbody>
                      {preview.vouchers.map((v: any) => (
                        <tr key={v.id} className="border-t">
                          <td className="p-1 font-mono">{v.pv_number}</td>
                          <td className="p-1">{v.date}</td>
                          <td className="p-1">{typeLabel[v.cost_type] || v.cost_type}</td>
                          <td className="p-1">{v.payee}</td>
                          <td className="p-1 text-right font-mono">{money(v.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {preview.invoices.map((inv: any) => (
                <div key={inv.customer_id}>
                  <h4 className="mb-1 font-semibold">Invoice to {inv.customer}: {money(inv.total)}</h4>
                  <table className="w-full text-sm">
                    <tbody>
                      {inv.lines.map((l: any, i: number) => (
                        <tr key={i} className="border-t">
                          <td className="p-1">{l.description}</td>
                          <td className="p-1 text-right">{Number(l.percent)}% of {money(l.cost)}</td>
                          <td className="p-1 text-right font-mono">{money(l.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}

              {preview.allocation.length > 0 && (
                <div>
                  <h4 className="mb-1 font-semibold">AHNi&apos;s share by project (level of effort)</h4>
                  <table className="w-full text-sm">
                    <thead><tr className="text-left text-gray-500"><th className="p-1">Project</th><th className="p-1">FCO</th><th className="p-1 text-right">Hours</th><th className="p-1 text-right">LOE</th><th className="p-1 text-right">Charged</th></tr></thead>
                    <tbody>
                      {preview.allocation.map((a: any) => (
                        <tr key={a.project_id} className="border-t">
                          <td className="p-1">{a.project}</td>
                          <td className="p-1">{a.fco || "-"}</td>
                          <td className="p-1 text-right">{Number(a.hours)}</td>
                          <td className="p-1 text-right">{a.percent}%</td>
                          <td className="p-1 text-right font-mono">{money(a.amount)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex justify-end">
                <Button type="button" onClick={post} disabled={posting || preview.vouchers.length === 0}>
                  {posting ? "Posting…" : "Post: raise invoices and charge projects"}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
