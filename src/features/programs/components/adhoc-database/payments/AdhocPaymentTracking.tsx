"use client";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Card from "@/components/Card";
import BackNavigation from "@/components/BackNavigation";
import { Button } from "@/components/ui/button";
import { DollarSign, CheckCircle, Clock, XCircle, Plus, FileText, TrendingUp } from "lucide-react";
import { LoadingSpinner } from "@/components/Loading";
import { useApiGet } from "@/lib/apiResource";

// An ad hoc staff member's payments: the payment request lines that pay them. (The page showed three
// made-up stipends, and looked the person up among C&G's consultancy applicants, so their name was blank.)
type Payment = {
  id: string; amount: string; gross: string; period: string; request_date: string | null;
  status: string; payment_date: string | null; voucher: string; description: string;
};

const statusColor = (s: string) => ({
  PAID: "bg-green-100 text-green-800 border-green-200",
  APPROVED: "bg-blue-100 text-blue-800 border-blue-200",
  REJECTED: "bg-red-100 text-red-800 border-red-200",
}[s] || "bg-amber-100 text-amber-800 border-amber-200");
const statusIcon = (s: string) =>
  s === "PAID" ? <CheckCircle className="h-5 w-5" /> : s === "APPROVED" ? <TrendingUp className="h-5 w-5" />
    : s === "REJECTED" ? <XCircle className="h-5 w-5" /> : <Clock className="h-5 w-5" />;
const naira = (v: any) => `₦${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}`;
const day = (d?: string | null) => (d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "");

export default function AdhocPaymentTracking() {
  const params = useParams();
  const router = useRouter();
  const staffId = params?.id as string;
  const person = useApiGet<any>(`programs/adhoc/applicants/${staffId}/`, {}, !!staffId);
  const pay = useApiGet<any>(`programs/adhoc/applicants/${staffId}/payments/`, {}, !!staffId);
  const a = person.data ?? {};
  const name = [a.surname, a.other_names].filter(Boolean).join(" ") || a.email || "";
  const payments: Payment[] = pay.data?.results ?? [];
  const totalPaid = payments.filter((p) => p.status === "PAID").reduce((t, p) => t + Number(p.amount || 0), 0);
  const totalPending = payments.filter((p) => !["PAID", "REJECTED"].includes(p.status)).reduce((t, p) => t + Number(p.amount || 0), 0);
  const newRequest = () => router.push("/dashboard/admin/payment-request/create");

  if (person.isLoading || pay.isLoading) return <LoadingSpinner />;

  return (
    <div className="p-6">
      <BackNavigation />
      <div className="mt-6 space-y-6">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-800">Payment Tracking</h1>
            <p className="mt-1 text-gray-600">Payment requests that pay {name || "this ad hoc staff member"}.</p>
          </div>
          <Button className="flex items-center gap-2 bg-yellow-darker hover:bg-[#c48f04]" onClick={newRequest}>
            <Plus className="h-4 w-4" />
            New Payment Request
          </Button>
        </div>

        <Card className="border-2 border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <div><p className="text-sm text-gray-600">Staff name</p><p className="font-semibold text-gray-900">{name || "-"}</p></div>
            <div><p className="text-sm text-gray-600">Designation</p><p className="font-semibold text-gray-900">{a.designation || "-"}</p></div>
            <div><p className="text-sm text-gray-600">Paid</p><p className="font-semibold text-green-700">{naira(totalPaid)}</p></div>
            <div><p className="text-sm text-gray-600">In progress</p><p className="font-semibold text-amber-700">{naira(totalPending)}</p></div>
          </div>
          {pay.data && !pay.data.has_account && (
            <p className="mt-3 text-sm text-amber-800">
              This person has no ERP account yet, so no payment can name them. Send them their portal set-up link first.
            </p>
          )}
        </Card>

        <Card>
          <h2 className="mb-4 text-lg font-semibold">Payments</h2>
          {payments.length === 0 ? (
            <div className="py-12 text-center">
              <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
                <DollarSign className="h-8 w-8 text-gray-400" />
              </div>
              <h3 className="mb-2 text-lg font-semibold text-gray-900">No payment requests</h3>
              <p className="mb-4 text-gray-600">No payment request has paid this ad hoc staff member yet.</p>
              <Button className="bg-yellow-darker hover:bg-[#c48f04]" onClick={newRequest}>Create a payment request</Button>
            </div>
          ) : (
            <div className="space-y-3">
              {payments.map((p) => (
                <div key={p.id} className="flex items-start justify-between gap-4 rounded-lg border p-4">
                  <div className="flex items-start gap-3">
                    <div className={`rounded-lg border-2 p-2 ${statusColor(p.status)}`}>{statusIcon(p.status)}</div>
                    <div>
                      <p className="font-semibold">{p.period || day(p.request_date)}</p>
                      <p className="text-sm text-gray-600">{naira(p.amount)} net{p.gross !== p.amount ? ` (${naira(p.gross)} gross)` : ""}</p>
                      <p className="text-xs text-gray-500">
                        Requested {day(p.request_date)} · {p.status === "PAID" ? `paid ${day(p.payment_date)}` : p.status.toLowerCase()}
                        {p.voucher ? ` · voucher ${p.voucher}` : ""}
                      </p>
                      {p.description && <p className="mt-1 text-sm text-gray-600">{p.description}</p>}
                    </div>
                  </div>
                  <Button size="sm" variant="outline" asChild>
                    <Link href={`/dashboard/admin/payment-request/${p.id}`}><FileText className="mr-1 h-4 w-4" />View</Link>
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
