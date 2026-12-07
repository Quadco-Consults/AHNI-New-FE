"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

/**
 * A supplier at a glance: who they are, how to reach and pay them, what they are approved for, the
 * work and money between AHNi and them, and the due diligence on file. (The overview listed twelve
 * fields one per row; contacts, branches, key clients and staff were on another tab that read field
 * names the record does not have; activity was a third tab whose API failed.)
 */

const money = (v: any) =>
  `NGN ${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d);
  return isNaN(t.getTime()) ? "" : t.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const words = (v: any) => String(v || "").replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());
const list = (v: any) => (Array.isArray(v) ? v.filter(Boolean) : v ? [v] : []);

function Field({ label, value }: { label: string; value: any }) {
  if (value === null || value === undefined || value === "") return null;
  return (
    <div className="flex gap-3 py-1 text-sm">
      <div className="w-40 shrink-0 text-gray-500">{label}</div>
      <div className="text-gray-900 break-words">{value}</div>
    </div>
  );
}

function Card({ title, children, action }: { title: string; children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="rounded-xl border bg-white p-5 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">{title}</h3>
        {action}
      </div>
      {children}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-lg bg-gray-50 p-3">
      <div className="text-xs text-gray-500">{label}</div>
      <div className="mt-1 text-lg font-semibold text-gray-900">{value}</div>
    </div>
  );
}

function Table({ head, rows, empty }: { head: string[]; rows: React.ReactNode[][]; empty: string }) {
  if (!rows.length) return <p className="text-sm text-gray-500">{empty}</p>;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b text-left text-gray-500">
            {head.map((h) => <th key={h} className="py-2 pr-4 font-medium">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-b last:border-0">
              {r.map((c, j) => (
                <td key={j} className={`py-2 pr-4 align-top ${typeof c === "string" && /^NGN /.test(c) ? "whitespace-nowrap" : ""}`}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function VendorProfile({ vendor: v }: { vendor: any }) {
  const { data: act } = useQuery<any>({
    queryKey: ["vendor-activity", v?.id],
    enabled: !!v?.id,
    queryFn: async () => (await AxiosWithToken.get(`procurements/vendors/${v.id}/activity/`)).data,
  });
  if (!v) return null;

  const s = act?.summary || {};
  const pos: any[] = act?.purchase_orders?.purchase_orders || [];
  const contracts: any[] = act?.contracts?.contracts || [];
  const sos: any[] = act?.service_orders?.service_orders || [];
  const pays = act?.payments || {};
  const dds: any[] = act?.due_diligence?.checks || [];
  const approved: any[] = v.approved_categories_details || [];
  const submitted: any[] = (v.submitted_categories_details || []).filter((c: any) => !approved.some((a: any) => (a.id || a.name) === (c.id || c.name)));
  const phones = list(v.phone_numbers).join(", ");
  const clients = list(v.key_client);
  const missing = list(v.missing_documents);

  return (
    <div className="space-y-5">
      {/* who they are, how to reach and pay them */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card title="Company">
          <Field label="Registration no." value={v.company_registration_number} />
          <Field label="Business type" value={v.type_of_business} />
          <Field label="Incorporated" value={v.year_or_incorperation} />
          <Field label="Nature of business" value={v.nature_of_business} />
          <Field label="Chairman / MD" value={v.company_chairman} />
          <Field label="Supplier type" value={words(v.vendor_type)} />
          <Field label="Small business" value={v.is_small_business ? "Yes" : null} />
        </Card>
        <Card title="Contact">
          <Field label="Address" value={v.company_address} />
          <Field label="State" value={v.state} />
          <Field label="Email" value={v.email && <a className="text-blue-700 hover:underline" href={`mailto:${v.email}`}>{v.email}</a>} />
          <Field label="Phone" value={phones} />
          <Field label="Website" value={v.website && <a className="text-blue-700 hover:underline" href={v.website} target="_blank" rel="noreferrer">{v.website}</a>} />
        </Card>
        <Card title="Bank and tax">
          <Field label="Bank" value={v.bank_name} />
          <Field label="Account name" value={v.account_name} />
          <Field label="Account number" value={v.account_number} />
          <Field label="Bank address" value={v.bank_address} />
          <Field label="TIN" value={v.tin} />
          <Field label="WHT rate" value={v.default_wht_rate != null ? `${v.default_wht_rate}%` : null} />
          <Field label="VAT rate" value={v.default_vat_rate != null ? `${v.default_vat_rate}%` : null} />
          <Field label="Tax exempt" value={v.is_tax_exempt ? "Yes" : null} />
        </Card>
      </div>

      {/* what they can be invited for */}
      <Card title="Categories">
        <div className="flex flex-wrap gap-2">
          {approved.map((c: any, i: number) => (
            <span key={c.id || c.code || `${c.name}-${i}`} className="rounded-full bg-green-50 px-3 py-1 text-sm text-green-800">{c.code ? `${c.code}: ` : ""}{c.name}</span>
          ))}
          {submitted.map((c: any, i: number) => (
            <span key={c.id || c.code || `s-${c.name}-${i}`} className="rounded-full bg-amber-50 px-3 py-1 text-sm text-amber-800">{c.name} (applied, not approved)</span>
          ))}
          {!approved.length && !submitted.length && <p className="text-sm text-amber-700">Not approved for any category yet, so the supplier is not invited to RFQs by category.</p>}
        </div>
        {missing.length > 0 && (
          <p className="mt-3 text-sm text-red-700">Missing documents: {missing.map(words).join(", ")}</p>
        )}
        {v.review_note && <p className="mt-2 text-sm text-gray-700">Review note: {v.review_note}</p>}
      </Card>

      {/* the work and money between AHNi and this supplier */}
      <Card title="Work with AHNi">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
          <Stat label="Business awarded" value={money(s.total_business_value)} />
          <Stat label="Paid" value={money(pays.paid)} />
          <Stat label="Payments in process" value={money(pays.in_process)} />
          <Stat label="Bids won / submitted" value={`${s.bids_won ?? 0} / ${s.bids_submitted ?? 0}`} />
          <Stat label="Invited to tender" value={s.rfqs_received ?? 0} />
        </div>
        <div className="mt-5 space-y-5">
          <div>
            <div className="mb-1 text-sm font-medium text-gray-700">Purchase orders</div>
            <Table head={["Number", "Date", "Amount", "Status"]} empty="None."
              rows={pos.slice(0, 5).map((p) => [
                <Link key="n" className="text-blue-700 hover:underline" href={`/dashboard/procurement/purchase-order/${p.id}`}>{p.po_number}</Link>,
                day(p.order_date), money(p.total_amount), words(p.status)])} />
          </div>
          {(contracts.length > 0 || sos.length > 0) && (
            <div>
              <div className="mb-1 text-sm font-medium text-gray-700">Contracts and service orders</div>
              <Table head={["Number", "What", "Value", "Status"]} empty="None."
                rows={[
                  ...contracts.map((c) => [
                    <Link key="n" className="text-blue-700 hover:underline" href={`/dashboard/c-and-g/agreements/${c.id}/view`}>{c.contract_number || "Draft contract"}</Link>,
                    c.service || c.type, c.value != null ? money(c.value) : "", words(c.status)]),
                  ...sos.map((o) => [
                    <Link key="n" className="text-blue-700 hover:underline" href={`/dashboard/procurement/service-orders/${o.id}`}>{o.number}</Link>,
                    o.description, money(o.value), words(o.status)]),
                ]} />
            </div>
          )}
          <div>
            <div className="mb-1 text-sm font-medium text-gray-700">Payments</div>
            <Table head={["Date", "For", "Amount", "Status"]} empty="None."
              rows={(pays.payments || []).slice(0, 5).map((p: any) => [
                day(p.date),
                <Link key="r" className="text-blue-700 hover:underline" href={`/dashboard/admin/payment-request/${p.id}`}>{p.reason || p.number}</Link>,
                money(p.amount), words(p.status)])} />
          </div>
        </div>
      </Card>

      {/* debarment / OFAC / SAM checks (Manual 4.10.10) */}
      <Card title="Due diligence">
        <Table head={["Searched on", "For", "Award value", "Result", "By"]} empty="No debarment, OFAC or SAM search recorded for this supplier."
          rows={dds.map((d) => [day(d.searched_on), d.reference || "", d.award_value != null ? money(d.award_value) : "",
            <span key="r" className={d.result === "CLEAR" ? "text-green-700" : d.result === "ADVERSE" ? "text-red-700" : "text-amber-700"}>{words(d.result)}</span>,
            d.searched_by || ""])} />
      </Card>

      {/* people and places (one line when nothing is recorded) */}
      {!list(v.key_staff).length && !list(v.share_holders).length && !list(v.branches).length && !clients.length ? (
        <p className="text-sm text-gray-500">No key staff, shareholders, branches or key clients recorded. <span className="text-gray-400">Edit the supplier to add them.</span></p>
      ) : (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Key staff and shareholders">
          <Table head={["Name", "Role", "Contact"]} empty="None recorded."
            rows={[
              ...list(v.key_staff).map((p: any) => [p.name || p.full_name || "", p.position || p.designation || p.role || "Key staff", p.email || p.phone_number || ""]),
              ...list(v.share_holders).map((p: any) => [p.name || p.full_name || "", `Shareholder${p.percentage || p.share ? ` (${p.percentage || p.share}%)` : ""}`, p.email || p.phone_number || ""]),
            ]} />
        </Card>
        <Card title="Branches and key clients">
          <Table head={["Name", "Address", "Contact"]} empty="None recorded."
            rows={[
              ...list(v.branches).map((b: any) => [b.name || "Branch", b.address || "", b.phone_number || ""]),
              ...clients.map((c: any) => [`${c.company_name || ""} (client)`, c.company_address || "",
                [c.contact_person, c.contact_person_position, c.contact_person_email, c.contact_person_phone].filter(Boolean).join(", ")]),
            ]} />
        </Card>
      </div>
      )}
    </div>
  );
}
