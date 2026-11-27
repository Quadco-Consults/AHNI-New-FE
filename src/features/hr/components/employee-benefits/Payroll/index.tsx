"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";

import Card from "@/components/Card";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import DataTable from "@/components/Table/DataTable";
import AddSquareIcon from "@/components/icons/AddSquareIcon";
import DeleteIcon from "@/components/icons/DeleteIcon";
import EyeIcon from "@/components/icons/EyeIcon";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import SearchIcon from "@/components/icons/SearchIcon";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import {
  STATUS_STYLE,
  monthLabel,
  naira,
  payrollError,
  usePayrollActions,
  useSavedPayrolls,
  type PayrollRun,
} from "./payrollApi";

const PAGE_SIZE = 10;

const PayRoll = () => {
  const router = useRouter();
  const { data: runs = [], isLoading } = useSavedPayrolls();
  const { remove } = usePayrollActions();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [deleting, setDeleting] = useState<PayrollRun | null>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? runs.filter((r) => `${monthLabel(r.month)} ${r.month} ${r.status}`.toLowerCase().includes(q)) : runs;
  }, [runs, search]);
  useEffect(() => setPage(1), [search]);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: ColumnDef<PayrollRun>[] = [
    { header: "Period", id: "month", cell: ({ row }) => <span className="font-medium">{monthLabel(row.original.month)}</span> },
    { header: "Employees", accessorKey: "total_employees" },
    { header: "Gross Pay", id: "gross", cell: ({ row }) => naira(row.original.total_gross_payment) },
    { header: "Deductions", id: "ded", cell: ({ row }) => naira(row.original.total_deductions) },
    { header: "Net Pay", id: "net", cell: ({ row }) => <span className="font-semibold">{naira(row.original.total_net_payment)}</span> },
    {
      header: "Status",
      id: "status",
      cell: ({ row }) => (
        <Badge variant="default" className={cn("p-1 rounded-lg capitalize shadow-none hover:bg-inherit", STATUS_STYLE[row.original.status || "draft"])}>
          {row.original.status}
        </Badge>
      ),
    },
    { header: "Prepared By", id: "by", cell: ({ row }) => row.original.created_by_name || "—" },
    {
      header: "Action",
      id: "actions",
      size: 50,
      cell: ({ row }) => (
        <div onClick={(e) => e.stopPropagation()}>
          <Popover>
            <PopoverTrigger asChild>
              <Button variant="ghost" className="flex gap-2 py-6" aria-label="Payroll actions">
                <MoreOptionsHorizontalIcon />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-fit">
              <Link href={`/dashboard/hr/employee-benefit/pay-roll/${row.original.id}`}>
                <Button className="w-full flex items-center justify-start gap-2" variant="ghost">
                  <EyeIcon /> View
                </Button>
              </Link>
              {row.original.status === "draft" && (
                <Button
                  className="w-full flex items-center justify-start gap-2 text-red-600"
                  variant="ghost"
                  onClick={() => setDeleting(row.original)}
                >
                  <DeleteIcon /> Delete
                </Button>
              )}
            </PopoverContent>
          </Popover>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <p className="text-sm text-gray-600">Saved payrolls: {runs.length}</p>
        <Link href="/dashboard/hr/employee-benefit/pay-roll/create">
          <Button>
            <AddSquareIcon /> Generate Payroll
          </Button>
        </Link>
      </div>

      <Card className="space-y-4">
        <span className="flex items-center w-full sm:w-1/3 px-2 py-2 border rounded-lg">
          <SearchIcon />
          <input
            className="ml-2 h-6 border-none bg-none focus:outline-none outline-none w-full"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by month or status…"
            aria-label="Search payrolls"
          />
        </span>
        <DataTable
          data={rows}
          columns={columns}
          isLoading={isLoading}
          onRowClick={(row) => router.push(`/dashboard/hr/employee-benefit/pay-roll/${row.original.id}`)}
          pagination={{ total: filtered.length, pageSize: PAGE_SIZE, page, onChange: setPage }}
        />
      </Card>

      <ConfirmationDialog
        open={!!deleting}
        title="Delete this draft payroll?"
        description={`The draft payroll for ${monthLabel(deleting?.month)} will be removed. You can generate it again.`}
        loading={remove.isPending}
        onCancel={() => setDeleting(null)}
        onOk={async () => {
          try {
            await remove.mutateAsync(deleting!.id!);
            toast.success("Payroll deleted");
          } catch (e) {
            toast.error(payrollError(e));
          } finally {
            setDeleting(null);
          }
        }}
      />
    </div>
  );
};

export default PayRoll;
