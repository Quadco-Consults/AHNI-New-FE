"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import DataTable from "@/components/Table/DataTable";
import { useApiGet } from "@/lib/apiResource";

// Supplier invoices: every payment request that pays a supplier, as the invoice it pays. Suppliers are paid
// only through payment request -> approval -> payment voucher; this page shows what is owed and where each
// invoice is. (It offered Add / Approve / Pay bill buttons with nothing behind them on the server.)
type Row = {
  id: string;
  supplier: string;
  invoice_number: string;
  invoice_date: string | null;
  order: string;
  project: string;
  description: string;
  amount: number;
  stage: "in_approval" | "approved" | "voucher" | "paid" | "rejected";
  stage_label: string;
  voucher_number: string;
  voucher_id: string;
  paid_date: string | null;
  days_waiting: number | null;
};

const naira = (v: any) =>
  `₦${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const stageColour: Record<string, string> = {
  in_approval: "bg-amber-100 text-amber-800",
  approved: "bg-blue-100 text-blue-800",
  voucher: "bg-indigo-100 text-indigo-800",
  paid: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-800",
};

export default function SupplierInvoicesPage() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [stage, setStage] = useState("all");
  const [page, setPage] = useState(1);
  const q = useApiGet<any>("finance/supplier-invoices/", {
    search, stage: stage === "all" ? undefined : stage, page, size: 20,
  });
  const rows: Row[] = q.data?.results ?? [];
  const s = q.data?.summary ?? {};
  const n = (v: any) => (q.isLoading ? "…" : v);

  const open = (r: Row) =>
    router.push(r.stage === "approved"
      ? `/dashboard/finance/approved-payment-requests/${r.id}`
      : `/dashboard/admin/payment-request/${r.id}`);

  const columns: ColumnDef<Row>[] = [
    { header: "Supplier", cell: ({ row }) => <span className="font-medium">{row.original.supplier || "-"}</span> },
    { header: "Invoice #", cell: ({ row }) => row.original.invoice_number || "-" },
    { header: "Invoice date", cell: ({ row }) => row.original.invoice_date || "-" },
    { header: "Order", cell: ({ row }) => row.original.order || "-" },
    { header: "Project", cell: ({ row }) => row.original.project || "-" },
    { header: "Amount", cell: ({ row }) => naira(row.original.amount) },
    {
      header: "Where it is",
      cell: ({ row }) => <Badge className={stageColour[row.original.stage]}>{row.original.stage_label}</Badge>,
    },
    {
      header: "Voucher",
      cell: ({ row }) => row.original.voucher_id ? (
        <Link href={`/dashboard/finance/payment-vouchers/${row.original.voucher_id}`} className="text-primary underline"
              onClick={(e) => e.stopPropagation()}>{row.original.voucher_number}</Link>
      ) : "-",
    },
    {
      header: "Waiting",
      cell: ({ row }) => row.original.stage === "paid" ? `Paid ${row.original.paid_date ?? ""}`
        : row.original.days_waiting == null ? "-" : `${row.original.days_waiting} days`,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Supplier Invoices</h1>
        <p className="text-sm text-gray-600">
          Invoices from suppliers and where each one is. A supplier is paid through a payment request: it is
          approved, then Finance prepares the payment voucher from{" "}
          <Link href="/dashboard/finance/approved-payment-requests" className="text-primary underline">
            Approved Payment Requests</Link>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-4">
          <p className="text-xs text-gray-600">Unpaid invoices</p>
          <p className="text-2xl font-bold">{n(s.unpaid_count ?? 0)}</p>
          <p className="text-xs text-gray-500">{n(naira(s.unpaid_amount))}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-gray-600">Approved, waiting for a voucher</p>
          <p className="text-2xl font-bold">{n(s.approved_waiting_voucher ?? 0)}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-gray-600">Paid this month</p>
          <p className="text-2xl font-bold">{n(naira(s.paid_this_month))}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="mb-1 text-xs text-gray-600">Unpaid, by days waiting</p>
          {Object.entries(s.aging ?? {}).map(([k, v]) => (
            <p key={k} className="flex justify-between text-xs"><span>{k} days</span><span>{naira(v)}</span></p>
          ))}
        </CardContent></Card>
      </div>

      <Card><CardContent className="flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[240px] flex-1">
          <label className="text-xs text-gray-600">Search</label>
          <Input placeholder="Supplier, invoice, order or description" value={search}
                 onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div className="w-60">
          <label className="text-xs text-gray-600">Where it is</label>
          <Select value={stage} onValueChange={(v) => { setStage(v); setPage(1); }}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="in_approval">In approval</SelectItem>
              <SelectItem value="approved">Approved, no voucher yet</SelectItem>
              <SelectItem value="voucher">Voucher in progress</SelectItem>
              <SelectItem value="paid">Paid</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent></Card>

      <DataTable data={rows} columns={columns} isLoading={q.isLoading} onRowClick={(r: any) => open(r.original ?? r)}
                 pagination={{ total: q.data?.count ?? rows.length, pageSize: 20, page, onChange: setPage }} />
    </div>
  );
}
