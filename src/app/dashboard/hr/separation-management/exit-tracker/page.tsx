"use client";

import { localISODate } from "@/utils/localDate";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import { Download } from "lucide-react";
import * as XLSX from "xlsx";
import { toast } from "sonner";

import Card from "@/components/Card";
import DataTable from "@/components/Table/DataTable";
import SearchIcon from "@/components/icons/SearchIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { downloadBlob } from "@/utils/pdfDownloader";
import useDebounce from "@/utils/useDebounce";
import {
  PAYMENT_LABEL,
  TRACKER_STAGES,
  exitError,
  fetchAllTrackerRows,
  fmt,
  useExitTracker,
  type Stage,
  type TrackerRow,
} from "@/features/hr/components/separation-management/exitApi";

const PAGE_SIZE = 20;
const tone = { ok: "bg-green-50 text-green-600", wait: "bg-gray-100 text-gray-500", next: "bg-yellow-50 text-yellow-700", bad: "bg-red-50 text-red-500" };
const B = ({ t, children, title }: { t: keyof typeof tone; children: React.ReactNode; title?: string }) => (
  <Badge variant="default" title={title} className={cn("p-1 rounded-lg font-medium shadow-none hover:bg-inherit whitespace-nowrap", tone[t])}>
    {children}
  </Badge>
);

const StageCell = ({ s, next }: { s: Stage; next: boolean }) =>
  s.done ? (
    <B t="ok" title={s.by ? `By ${s.by.name}` : undefined}>
      ✓ {fmt(s.date)}
    </B>
  ) : (
    <B t={next ? "next" : "wait"}>{next ? "Next" : "Pending"}</B>
  );

const payTone = (p: TrackerRow["payment_status"]) => (p === "payment_confirmed" || p === "paid" ? "ok" : p === "submitted_to_finance" ? "next" : "wait");

const ExitTrackerDashboard = () => {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [pending, setPending] = useState("all");
  const [payment, setPayment] = useState("all");
  const [page, setPage] = useState(1);
  const debounced = useDebounce(search, 400);
  useEffect(() => setPage(1), [debounced, pending, payment]);
  const { data, isLoading } = useExitTracker({ search: debounced, pending, payment_status: payment, page, size: PAGE_SIZE });
  const rows = data?.results ?? [];
  const [exporting, setExporting] = useState(false);

  const columns: ColumnDef<TrackerRow>[] = [
    { header: "STAFF ID", id: "staff_id", cell: ({ row }) => <span className="whitespace-nowrap">{row.original.staff_id || "—"}</span> },
    {
      header: "STAFF NAME",
      id: "name",
      cell: ({ row }) => (
        <div className="min-w-[150px]">
          <p className="font-medium text-gray-900">{row.original.staff_name}</p>
          <p className="text-xs text-gray-500">{row.original.separation_type}</p>
        </div>
      ),
    },
    { header: "POSITION", id: "position", cell: ({ row }) => <span className="block min-w-[120px]">{row.original.position || "—"}</span> },
    { header: "LOCATION", id: "location", cell: ({ row }) => <span className="block min-w-[110px]">{row.original.location || "—"}</span> },
    { header: "JOIN DATE", id: "join", cell: ({ row }) => <span className="whitespace-nowrap">{fmt(row.original.join_date)}</span> },
    { header: "EXIT DATE", id: "exit", cell: ({ row }) => <span className="whitespace-nowrap">{fmt(row.original.exit_date)}</span> },
    {
      header: "EXIT CHECKLIST RECEIVED",
      id: "received",
      cell: ({ row }) => {
        const s = row.original.stages.checklist_received;
        return s.done ? <B t="ok">✓ {fmt(s.date)}</B> : <B t="next">Not received</B>;
      },
    },
    {
      header: "TIMESHEET STATUS",
      id: "timesheet",
      cell: ({ row }) => {
        const t = row.original.timesheet_status;
        return <B t={t.ok ? "ok" : t.ok === false ? "bad" : "wait"}>{t.label}</B>;
      },
    },
    { header: "LEAVE BALANCE", id: "leave", cell: ({ row }) => <span className="whitespace-nowrap">{row.original.leave_balance.label}</span> },
    ...TRACKER_STAGES.map(
      ({ key, header }): ColumnDef<TrackerRow> => ({
        header,
        id: key,
        cell: ({ row }) => <StageCell s={row.original.stages[key]} next={row.original.next_step === row.original.stages[key].label} />,
      })
    ),
    {
      header: "PAYMENT STATUS",
      id: "payment",
      cell: ({ row }) => (
        <B t={payTone(row.original.payment_status)}>
          {row.original.payment_status_label}
          {row.original.payment_date ? ` · ${fmt(row.original.payment_date)}` : ""}
        </B>
      ),
    },
  ];

  const exportExcel = async () => {
    setExporting(true);
    try {
      const all = await fetchAllTrackerRows();
      const st = (s: Stage) => (s.done ? `${fmt(s.date)}${s.by ? ` (${s.by.name})` : ""}` : "Pending");
      const sheetRows = all.map((r) => ({
        "STAFF ID": r.staff_id,
        "STAFF NAME": r.staff_name,
        POSITION: r.position ?? "",
        LOCATION: r.location ?? "",
        "JOIN DATE": r.join_date ?? "",
        "EXIT DATE": r.exit_date ?? "",
        "EXIT CHECKLIST RECEIVED": r.stages.checklist_received.done ? r.stages.checklist_received.date ?? "Yes" : "No",
        "TIMESHEET STATUS": r.timesheet_status.label,
        "LEAVE BALANCE": r.leave_balance.days ?? r.leave_balance.label,
        ...Object.fromEntries(TRACKER_STAGES.map(({ key, header }) => [header, st(r.stages[key])])),
        "PAYMENT STATUS": `${PAYMENT_LABEL[r.payment_status]}${r.payment_date ? ` (${r.payment_date})` : ""}`,
      }));
      const ws = XLSX.utils.json_to_sheet(sheetRows);
      ws["!cols"] = Object.keys(sheetRows[0] ?? { a: 1 }).map((k) => ({ wch: Math.max(12, k.length + 2) }));
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Exit Tracker");
      const out = XLSX.write(wb, { bookType: "xlsx", type: "array" });
      downloadBlob(
        new Blob([out], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
        `AHNi_Exit_Tracker_${localISODate()}.xlsx`
      );
    } catch (e) {
      toast.error(exitError(e, "Could not export the tracker"));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6 md:pr-12">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Exit Tracker</h1>
          <p className="text-sm text-gray-600">
            Every exit from checklist to payment. Open a row to work through the AHNi exit clearance checklist and record each step.
          </p>
        </div>
        <Button variant="outline" onClick={exportExcel} disabled={exporting}>
          <Download className="h-4 w-4 mr-1" /> {exporting ? "Exporting…" : "Export to Excel"}
        </Button>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center w-full sm:w-1/3 px-2 py-2 border rounded-lg">
            <SearchIcon />
            <input
              className="ml-2 h-6 border-none bg-none focus:outline-none outline-none w-full"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or staff ID…"
              aria-label="Search exits"
            />
          </span>
          <Select value={pending} onValueChange={setPending}>
            <SelectTrigger className="w-[230px]" aria-label="Waiting for">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All stages</SelectItem>
              <SelectItem value="checklist_received">Waiting: exit checklist</SelectItem>
              {TRACKER_STAGES.map((s) => (
                <SelectItem key={s.key} value={s.key}>
                  Waiting: {s.header.toLowerCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={payment} onValueChange={setPayment}>
            <SelectTrigger className="w-[210px]" aria-label="Payment status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All payment statuses</SelectItem>
              {Object.entries(PAYMENT_LABEL).map(([k, v]) => (
                <SelectItem key={k} value={k}>
                  {v}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <span className="ml-auto text-sm text-gray-500">{data?.count ?? 0} exit(s)</span>
        </div>
        <div className="overflow-x-auto">
          <DataTable
            data={rows}
            columns={columns}
            isLoading={isLoading}
            onRowClick={(row) => router.push(`/dashboard/hr/separation-management/${row.original.id}?tab=exit_checklist`)}
            pagination={{ total: data?.count ?? 0, pageSize: PAGE_SIZE, page, onChange: setPage }}
          />
        </div>
      </Card>
    </div>
  );
};

export default ExitTrackerDashboard;
