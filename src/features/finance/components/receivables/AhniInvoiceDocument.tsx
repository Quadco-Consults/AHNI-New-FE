"use client";

// AHNi's invoice, laid out as its own template (Finance Templates: INVOICE AHNI TEMPLATE / Invoice Template):
// INVOICE, date, invoice number, customer ID; To: the customer; payment due; numbered lines with unit, cost
// and total; TOTAL; the account to pay into; the signatory's name and designation. Finance picks the account
// and the signatory above the page (not printed).
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { LoadingSpinner } from "@/components/Loading";
import { useApiGet } from "@/lib/apiResource";
import { DocumentPage, DocumentToolbar, docMoney } from "@/components/documents/DocumentShell";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const longDate = (v?: string | null) =>
  v ? new Date(`${v}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) : "";

export default function AhniInvoiceDocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const qc = useQueryClient();
  const path = `finance/invoices/${id}/document/`;
  const q = useApiGet<any>(path, {}, !!id);
  const accounts = useApiGet<any>("finance/bank-accounts/", { is_active: true, size: 200 });
  const staff = useApiGet<any>("users/", { size: 300, is_active: true });
  if (q.isLoading) return <div className="flex min-h-screen items-center justify-center"><LoadingSpinner /></div>;
  const inv = q.data;
  if (!inv) return <div className="p-8 text-red-600">This invoice could not be loaded.</div>;

  const acctRows: any[] = (accounts.data?.results ?? accounts.data ?? []).filter((a: any) => a.account_type !== "other");
  const staffRows: any[] = (staff.data?.results ?? staff.data ?? []);
  const choose = async (field: "pay_to_account" | "signatory", value: string) => {
    try {
      await AxiosWithToken.patch(path, { [field]: value });
      await qc.invalidateQueries({ queryKey: [path] });
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Could not save");
    }
  };
  const showUnits = (inv.lines || []).some((l: any) => Number(l.unit) !== 1);

  return (
    <div className="bg-gray-50 py-6">
      <DocumentToolbar onBack={() => router.back()} onPrint={() => window.print()} onDownload={() => window.print()} downloadLabel="Save as PDF" />
      <div className="mx-auto mb-4 grid max-w-[800px] gap-3 sm:grid-cols-2 print:hidden">
        <div>
          <p className="mb-1 text-xs text-gray-600">Payment to be made to</p>
          <Select value={inv.pay_to?.id || ""} onValueChange={(v) => choose("pay_to_account", v)}>
            <SelectTrigger><SelectValue placeholder="Choose the account" /></SelectTrigger>
            <SelectContent>
              {acctRows.map((a) => <SelectItem key={a.id} value={String(a.id)}>{a.account_name} ({a.account_number})</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div>
          <p className="mb-1 text-xs text-gray-600">Signed by</p>
          <Select value={inv.signatory?.id || ""} onValueChange={(v) => choose("signatory", v)}>
            <SelectTrigger><SelectValue placeholder="Choose who signs" /></SelectTrigger>
            <SelectContent>
              {staffRows.map((u) => (
                <SelectItem key={u.id} value={String(u.id)}>
                  {[u.first_name, u.last_name].filter(Boolean).join(" ") || u.email}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <DocumentPage>
        <div className="ml-[45%] space-y-1">
          <div className="text-[20px] font-bold">{inv.title}</div>
          <div>Date: {longDate(inv.date)}</div>
          <div>Invoice No.&nbsp;&nbsp;&nbsp;&nbsp; {inv.invoice_number}</div>
          <div>Customer ID:&nbsp; {inv.customer_id}</div>
        </div>

        <table className="mt-6 text-[14px]">
          <tbody>
            <tr><td className="pr-4 align-top font-bold">To:</td><td>{inv.to_name}</td></tr>
            {(inv.to_address || []).map((l: string, i: number) => <tr key={i}><td /><td>{l}</td></tr>)}
            {inv.to_phone && <tr><td /><td>{inv.to_phone}</td></tr>}
          </tbody>
        </table>
        <div className="ml-[45%] mt-4">Payment Due Date: {inv.payment_due}</div>

        <table className="mt-6 w-full border-collapse text-[14px]">
          <thead>
            <tr>
              <th className="w-[8%] border border-black px-2 py-1 text-left">S/N</th>
              <th className="border border-black px-2 py-1 text-left">Description</th>
              {showUnits && <th className="w-[10%] border border-black px-2 py-1 text-right">Unit</th>}
              <th className="w-[18%] border border-black px-2 py-1 text-right">COST</th>
              <th className="w-[18%] border border-black px-2 py-1 text-right">{showUnits ? "TOTAL" : "Total"}</th>
            </tr>
          </thead>
          <tbody>
            {inv.description && (
              <tr>
                <td className="border border-black px-2 py-1" />
                <td className="border border-black px-2 py-1 italic" colSpan={showUnits ? 4 : 3}>{inv.description}</td>
              </tr>
            )}
            {(inv.lines || []).map((l: any) => (
              <tr key={l.sn} className="doc-keep">
                <td className="border border-black px-2 py-1">{l.sn}</td>
                <td className="border border-black px-2 py-1">{l.description}</td>
                {showUnits && <td className="border border-black px-2 py-1 text-right tabular-nums">{Number(l.unit)}</td>}
                <td className="border border-black px-2 py-1 text-right tabular-nums">{docMoney(l.cost)}</td>
                <td className="border border-black px-2 py-1 text-right tabular-nums">{docMoney(l.total)}</td>
              </tr>
            ))}
            {Array.from({ length: Math.max(0, 4 - (inv.lines || []).length) }, (_, i) => (
              <tr key={`b${i}`}>
                {Array.from({ length: showUnits ? 5 : 4 }, (_, j) => <td key={j} className="border border-black px-2 py-1">&nbsp;</td>)}
              </tr>
            ))}
            {Number(inv.tax_amount) > 0 && (
              <tr>
                <td colSpan={showUnits ? 4 : 3} className="border border-black px-2 py-1 text-right">Tax</td>
                <td className="border border-black px-2 py-1 text-right tabular-nums">{docMoney(inv.tax_amount)}</td>
              </tr>
            )}
            <tr className="font-bold">
              <td colSpan={showUnits ? 4 : 3} className="border border-black px-2 py-1 text-right">TOTAL</td>
              <td className="border border-black px-2 py-1 text-right tabular-nums">{docMoney(inv.total)}</td>
            </tr>
          </tbody>
        </table>

        <div className="doc-keep mt-8 space-y-1">
          <div className="font-bold">Payment to be made to:</div>
          <div>Account Name: {inv.pay_to?.account_name || ""}</div>
          <div>Account Number: {inv.pay_to?.account_number || ""}</div>
          <div>Bank Name: {inv.pay_to?.bank_name || ""}</div>
        </div>

        <div className="doc-keep mt-16">
          <div className="w-56 border-b border-black" />
          <div className="mt-1 font-bold">{inv.signatory?.name || ""}</div>
          <div>{inv.signatory?.designation || ""}</div>
        </div>
      </DocumentPage>
    </div>
  );
}
