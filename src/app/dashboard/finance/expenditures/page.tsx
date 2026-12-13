"use client";

import { useState } from "react";
import Link from "next/link";
import { ColumnDef } from "@tanstack/react-table";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import DataTable from "@/components/Table/DataTable";
import { useApiGet } from "@/lib/apiResource";

// Recorded expenditures: every payment charged to a project, written when its payment voucher is paid.
// (The page was built for a different model - titles, categories, approvals, tax - none of which the
// records have, so every column but the number and amount was blank and the totals read 0.)
type Expenditure = {
  id: string;
  expenditure_number: string;
  expenditure_date: string;
  project_name?: string;
  project_title?: string;
  amount: string;
  description: string;
  vendor_payee?: string;
  obligation_number?: string | null;
  journal_entry_number?: string | null;
  disbursement_number?: string | null;
  account?: string | null;
};

const naira = (v: any) =>
  `₦${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const voucherOf = (e: Expenditure) => (e.description?.match(/^PV (\S+)/)?.[1] ?? e.disbursement_number ?? "");
const what = (e: Expenditure) => e.description?.replace(/^PV \S+ - /, "") ?? "";

export default function RecordedExpensesPage() {
  const [search, setSearch] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState<Expenditure | null>(null);
  const filters = { search, date_from: from, date_to: to };

  const list = useApiGet<any>("finance/expenditures/", { ...filters, page, size: 20 });
  const summary = useApiGet<any>("finance/expenditures/summary/", filters);
  const rows: Expenditure[] = list.data?.results ?? [];
  const total = list.data?.pagination?.count ?? rows.length;
  const s = summary.data ?? {};

  const columns: ColumnDef<Expenditure>[] = [
    { header: "Expense #", accessorKey: "expenditure_number" },
    { header: "Date", accessorKey: "expenditure_date" },
    { header: "Project", cell: ({ row }) => row.original.project_name || "-" },
    { header: "Payee", cell: ({ row }) => row.original.vendor_payee || "-" },
    { header: "For", cell: ({ row }) => <span className="line-clamp-2 max-w-xs">{what(row.original)}</span> },
    { header: "Voucher", cell: ({ row }) => voucherOf(row.original) || "-" },
    { header: "Commitment", cell: ({ row }) => row.original.obligation_number || "-" },
    { header: "Amount", cell: ({ row }) => <span className="font-medium">{naira(row.original.amount)}</span> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Recorded Expenses</h1>
        <p className="text-sm text-gray-600">
          Every payment charged to a project. A payment is recorded here when its payment voucher is paid, and it
          settles the commitment raised for the request. Payments are made through{" "}
          <Link href="/dashboard/finance/payment-vouchers" className="text-primary underline">Payment Vouchers</Link>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card><CardContent className="p-4">
          <p className="text-xs text-gray-600">Payments recorded</p>
          <p className="text-2xl font-bold">{summary.isLoading ? "…" : s.total_count ?? 0}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-gray-600">Total spent</p>
          <p className="text-2xl font-bold">{summary.isLoading ? "…" : naira(s.total_amount)}</p>
        </CardContent></Card>
        <Card><CardContent className="p-4">
          <p className="text-xs text-gray-600">By project</p>
          {(s.by_project ?? []).length === 0 ? <p className="text-sm text-gray-500">-</p> :
            (s.by_project ?? []).slice(0, 3).map((p: any) => (
              <p key={p.project__project_id} className="text-sm">
                <span className="font-medium">{p.project__project_id}</span>: {naira(p.total)} ({p.count})
              </p>
            ))}
        </CardContent></Card>
      </div>

      <Card><CardContent className="flex flex-wrap items-end gap-3 p-4">
        <div className="min-w-[220px] flex-1">
          <label className="text-xs text-gray-600">Search</label>
          <Input placeholder="Expense #, payee or what it was for" value={search}
                 onChange={(e) => { setSearch(e.target.value); setPage(1); }} />
        </div>
        <div>
          <label className="text-xs text-gray-600">From</label>
          <Input type="date" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
        </div>
        <div>
          <label className="text-xs text-gray-600">To</label>
          <Input type="date" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
        </div>
      </CardContent></Card>

      <DataTable data={rows} columns={columns} isLoading={list.isLoading} onRowClick={(r: any) => setOpen(r.original ?? r)}
                 pagination={{ total, pageSize: 20, page, onChange: setPage }} />

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>{open?.expenditure_number}</DialogTitle></DialogHeader>
          {open && (
            <dl className="grid grid-cols-3 gap-y-2 text-sm">
              {[
                ["Date", open.expenditure_date],
                ["Project", open.project_title || open.project_name],
                ["Payee", open.vendor_payee],
                ["For", what(open)],
                ["Amount", naira(open.amount)],
                ["Payment voucher", voucherOf(open)],
                ["Commitment settled", open.obligation_number],
                ["Journal entry", open.journal_entry_number],
                ["Account", open.account],
              ].map(([k, v]) => (
                <div key={k as string} className="contents">
                  <dt className="text-gray-600">{k}</dt>
                  <dd className="col-span-2">{v || "-"}</dd>
                </div>
              ))}
            </dl>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
