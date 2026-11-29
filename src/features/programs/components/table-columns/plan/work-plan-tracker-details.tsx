import { ColumnDef } from "@tanstack/react-table";
import { Badge } from "@/components/ui/badge";
import { TWorkPlanTrackerData } from "@/features/programs/types/activity-tracker";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import Link from "next/link";
import DeleteIcon from "@/components/icons/DeleteIcon";
import { RouteEnum } from "@/constants/RouterConstants";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import { toast } from "sonner";
import { useDeleteActivityTracker } from "@/features/programs/controllers/activityTrackerController";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import EditIcon from "@/components/icons/EditIcon";
import { formatNumberCurrency } from "@/utils/utls";

// the tracker row as the API returns it (more fields than the TWorkPlanTrackerData type lists)
const d = (row: any): any => row.original;
const present = (v: any) => v !== null && v !== undefined && v !== "";
const num = (v: any) => {
  if (!present(v)) return "-";
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString("en-NG", { maximumFractionDigits: 2 }) : "-";
};
const pct = (v: any) => (present(v) && Number.isFinite(Number(v)) ? `${num(v)}%` : "-");
const signed = (v: any, cur: "NGN" | "USD") => {
  if (!present(v)) return "-";
  const n = Number(v);
  return <span className={n < 0 ? "text-red-600 font-medium" : n > 0 ? "text-green-600 font-medium" : ""}>{formatNumberCurrency(n, cur)}</span>;
};

export const getWorkPlanTrackerDetailsColumns = (
  workPlanId: string,
  exchangeRate?: number | null
): ColumnDef<TWorkPlanTrackerData>[] => [
  {
    header: "Activity Type",
    accessorKey: "activity_type",
    size: 120,
    cell: ({ row }) => {
      const activityType = row.original.activity_type || "PLANNED";
      return (
        <Badge
          className={`${
            activityType === "UNPLANNED" ? "bg-orange-500" : "bg-blue-500"
          }`}
        >
          {activityType}
        </Badge>
      );
    },
  },

  // Columns and rules of the AHNi Workplan Tracker template (5 MAY 2025). The figures are worked out
  // on the server (WorkPlanTracker.derived_values) - this table used to recalculate them with other
  // inputs (Gantt vs expected-result numbers, free-text achievements -> "NaN%", "Inefficient" on 0).
  {
    header: "Activity Code/ Number",
    accessorKey: "activity_number",
    size: 150,
    cell: ({ row }) => d(row).activity_number || d(row).activity_reference_number || "N/A",
  },
  {
    header: "Budget Line",
    accessorKey: "budget_line",
    size: 150,
    cell: ({ row }) => d(row).budget_line_name || d(row).budget_line || "N/A",
  },
  {
    header: "Objectives/IR/Sub-Objectives",
    accessorKey: "objectives_sub_objectives",
    size: 250,
    cell: ({ row }) => d(row).objectives_sub_objectives || "N/A",
  },
  {
    header: "Activities Planned",
    accessorKey: "activity",
    size: 300,
    cell: ({ row }) => d(row).activity || d(row).activity_name || "N/A",
  },
  {
    header: "Location",
    accessorKey: "location",
    size: 150,
    cell: ({ row }) => d(row).location || "N/A",
  },
  {
    header: "Lead Dept",
    accessorKey: "lead_dept",
    size: 150,
    cell: ({ row }) => d(row).lead_dept || "N/A",
  },
  {
    header: "Lead Partner",
    accessorKey: "lead_partner",
    size: 150,
    cell: ({ row }) => d(row).lead_partner || "AHNi",
  },
  {
    header: "Frequency",
    accessorKey: "gant_chart",
    size: 130,
    cell: ({ row }) => {
      const g: Record<string, any> = d(row).gant_chart || d(row).activity_frequency;
      if (!g) return "N/A";
      const values = Object.values(g).map((v) => Number(v) || 0);
      const months = values.filter((v) => v > 0).length;
      const total = values.reduce((t, v) => t + v, 0);
      if (months === 12 && total === 12) return "Monthly";
      if (months === 4 && total === 4) return "Quarterly";
      if (months === 2 && total === 2) return "Bi-annually";
      if (total === 1) return "One off";
      return `${total}x in ${months} month${months === 1 ? "" : "s"}`;
    },
  },
  {
    header: "Planned Output",
    accessorKey: "planned_output_number",
    size: 120,
    cell: ({ row }) => num(d(row).planned_output_total ?? d(row).planned_output_number),
  },
  {
    header: "Description of Output",
    accessorKey: "description_of_output",
    size: 300,
    cell: ({ row }) => d(row).description_of_output || d(row).planned_output || d(row).output_description || "N/A",
  },
  {
    header: "Achieved Output",
    accessorKey: "achieved_output_number",
    size: 120,
    cell: ({ row }) => (
      <div title={d(row).achieved_output || ""}>{num(d(row).achieved_output_number)}</div>
    ),
  },
  {
    header: "% Achievement",
    accessorKey: "achievement_percentage",
    size: 120,
    cell: ({ row }) => pct(d(row).achievement_percentage ?? d(row).auto_calculated_achievement_percentage),
  },
  {
    header: "Status",
    accessorKey: "status",
    size: 140,
    cell: ({ row }) => {
      const label: string = d(row).status_label || "Not done";
      const color = label === "Completed" ? "bg-green-500" : label === "Uncompleted" ? "bg-yellow-500" : "bg-red-500";
      return <Badge className={color}>{label}</Badge>;
    },
  },
  {
    header: "Total NGN",
    accessorKey: "total_amount_ngn",
    size: 150,
    cell: ({ row }) => formatNumberCurrency(d(row).total_amount_ngn || 0, "NGN"),
  },
  {
    header: "Total USD",
    accessorKey: "total_amount_usd",
    size: 150,
    cell: ({ row }) => (
      <div title={d(row).planning_usd_rate ? `at the planning rate ₦${num(d(row).planning_usd_rate)} = $1` : ""}>
        {present(d(row).total_amount_usd) ? formatNumberCurrency(d(row).total_amount_usd, "USD") : "-"}
      </div>
    ),
  },
  {
    header: "Amount Expended (NGN)",
    accessorKey: "amount_expended_ngn",
    size: 150,
    cell: ({ row }) => formatNumberCurrency(d(row).amount_expended_ngn || 0, "NGN"),
  },
  {
    header: "Implementation USD rate",
    accessorKey: "implementation_usd_rate",
    size: 150,
    cell: ({ row }) => (present(d(row).implementation_usd_rate) ? `₦${num(d(row).implementation_usd_rate)} = $1` : "-"),
  },
  {
    header: "Amount Expended (USD)",
    accessorKey: "amount_expended_usd",
    size: 150,
    cell: ({ row }) => (present(d(row).amount_expended_usd) ? formatNumberCurrency(d(row).amount_expended_usd, "USD") : "-"),
  },
  {
    header: "Expenditure Rate (NGN)",
    accessorKey: "expenditure_ngn_rate",
    size: 140,
    cell: ({ row }) => {
      const r = Number(d(row).expenditure_ngn_rate ?? 0);
      const color = r > 100 ? "text-red-600" : r > 80 ? "text-yellow-600" : "text-green-600";
      return <span className={`font-medium ${color}`}>{pct(r)}</span>;
    },
  },
  {
    header: "Variance (NGN)",
    accessorKey: "variance_ngn",
    size: 150,
    cell: ({ row }) => signed(d(row).variance_ngn, "NGN"),
  },
  {
    header: "Variance (USD)",
    accessorKey: "variance_usd",
    size: 150,
    cell: ({ row }) => signed(d(row).variance_usd, "USD"),
  },
  {
    header: "% Variance (NGN)",
    accessorKey: "percentage_variance_ngn",
    size: 130,
    cell: ({ row }) => pct(d(row).percentage_variance_ngn),
  },
  {
    header: "% Variance (USD)",
    accessorKey: "percentage_variance_usd",
    size: 130,
    cell: ({ row }) => pct(d(row).percentage_variance_usd),
  },
  {
    header: "Efficiency Output vs Expenditure (Ratio)",
    accessorKey: "efficiency_output_expenditure_ratio",
    size: 150,
    cell: ({ row }) => num(d(row).efficiency_output_expenditure_ratio),
  },
  {
    header: "Efficiency Output vs Expenditure (Level)",
    accessorKey: "efficiency_level_text",
    size: 150,
    cell: ({ row }) => {
      const t: string = d(row).efficiency_level_text || "-";
      return <span className={t === "Efficient" ? "text-green-700" : t === "Inefficient" ? "text-red-600" : "text-gray-500"}>{t}</span>;
    },
  },
  {
    header: "Comments (e.g Provide reasons for non completion, variance)",
    accessorKey: "comments",
    size: 300,
  },

  {
    header: "",
    size: 80,
    id: "actions",
    cell: ({ row }) => (
      <TableAction {...row.original} workPlanId={workPlanId} />
    ),
  },
];

// Backward compatibility export
export const workPlanTrackerDetailscolumns =
  getWorkPlanTrackerDetailsColumns("");

const TableAction = ({
  id,
  status,
  workPlanId,
}: TWorkPlanTrackerData & { workPlanId: string }) => {
  console.log({ id, workPlanId });

  const [dialogOpen, setDialogOpen] = useState(false);

  const { deleteActivityTracker, isLoading } = useDeleteActivityTracker(id);

  const handleDeleteWorkPlanTracker = async () => {
    try {
      await deleteActivityTracker();
      toast.success("Work Plan Tracker Deleted");
      setDialogOpen(false);
    } catch (error: any) {
      toast.error(error.response?.data?.message ?? error.message ?? "Something went wrong");
    }
  };

  return (
    <div className='flex items-center gap-2'>
      <>
        <Popover>
          <PopoverTrigger asChild>
            <Button variant='ghost' className='flex gap-2 py-6'>
              <MoreOptionsHorizontalIcon />
            </Button>
          </PopoverTrigger>
          <PopoverContent className=' w-fit'>
            <div className='flex flex-col items-start justify-between gap-1'>
              <Link
                className='w-full'
                href={{
                  pathname: RouteEnum.PROGRAM_ACTIVITY_TRACKER_CREATE,
                  search: `?plan=${workPlanId}&id=${id}`,
                }}
              >
                <Button
                  className='w-full flex items-center justify-start gap-2'
                  variant='ghost'
                >
                  <EditIcon />
                  Edit
                </Button>
              </Link>

              <Button
                className='w-full flex items-center justify-start gap-2'
                variant='ghost'
                onClick={() => setDialogOpen(true)}
              >
                <DeleteIcon />
                Delete
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </>

      <ConfirmationDialog
        open={dialogOpen}
        title='Are you sure you want to delete this work plan tracker?'
        onCancel={() => setDialogOpen(false)}
        onOk={handleDeleteWorkPlanTracker}
        loading={isLoading}
      />
    </div>
  );
};
