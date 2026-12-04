import RaiseFuelPaymentDialog from "@/features/admin/components/fleet-management/fuel-request/RaiseFuelPaymentDialog";
import { ColumnDef } from "@tanstack/react-table";
import EyeIcon from "@/components/icons/EyeIcon";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { VendorsResultsData } from "definitions/procurement-types/vendors";
import { useGetVendorFuelStatistics } from "@/features/admin/controllers/fuelConsumptionController";

export const fuelRequestVendorColumns: ColumnDef<VendorsResultsData>[] = [
  {
    header: "Company Name",
    id: "company_name",
    accessorKey: "company_name",
  },

  {
    header: "State",
    id: "state",
    cell: ({ row }) => (row.original as any).state || "-",
    size: 100,
  },

  {
    header: "Vehicles fuelled",
    id: "vehicles",
    cell: ({ row }) => {
      const vs: any[] = (row.original as any).vehicles || [];
      if (!vs.length) return "-";
      return (
        <ul className="space-y-0.5 text-xs">
          {vs.map((v) => (
            <li key={v.vehicle_id}>
              <span className="font-medium">{v.vehicle}</span>
              {v.plate_number ? ` (${v.plate_number})` : ""}: {Number(v.litres || 0).toLocaleString()} L, {v.fill_ups} fill-up{v.fill_ups === 1 ? "" : "s"}
              {Number(v.unpaid_value || 0) > 0
                ? `, ₦${Number(v.unpaid_value).toLocaleString("en-NG", { minimumFractionDigits: 2 })} unpaid`
                : ""}
            </li>
          ))}
        </ul>
      );
    },
    size: 260,
  },

  {
    header: "Email",
    id: "email",
    accessorKey: "email",
  },

  {
    header: "Total Fuel Supplied",
    id: "total_fuel",
    cell: ({ row }) => `${Number((row.original as any).total_litres || 0).toLocaleString()} L`,
    size: 150,
  },

  {
    header: "Total Value",
    id: "total_value",
    cell: ({ row }) => `₦${Number((row.original as any).total_value || 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}`,
    size: 120,
  },

  {
    header: "Transactions",
    id: "transactions",
    cell: ({ row }) => (row.original as any).transactions ?? 0,
    size: 100,
  },

  {
    // approved fill-ups the vendor has not yet been paid for (what its next invoice should list)
    header: "Approved, unpaid",
    id: "unpaid",
    cell: ({ row }) => {
      const r: any = row.original;
      return r.unpaid_count
        ? `${r.unpaid_count} · ₦${Number(r.unpaid_value || 0).toLocaleString("en-NG", { minimumFractionDigits: 2 })}`
        : "-";
    },
    size: 140,
  },

  {
    header: "Invoice",
    id: "raise_payment",
    cell: ({ row }) => <RaiseFuelPaymentDialog vendorId={row.original.id} vendorName={(row.original as any).company_name} />,
  },

  {
    header: "",
    accessorKey: "action",
    cell: ({ row }) => {
      return <TableMenu {...row.original} />;
    },
  },
];

// Simplified component using backend statistics API
const VendorFuelSummary = ({
  vendorId,
  type,
}: {
  vendorId: string;
  type: "fuel" | "value" | "status";
}) => {
  const { data: stats, isLoading, error } = useGetVendorFuelStatistics(vendorId);

  if (isLoading) {
    return <span className='text-gray-400 text-sm'>Loading...</span>;
  }

  if (error) {
    return <span className='text-red-400 text-xs' title={`Error: ${error.message}`}>Error</span>;
  }

  if (!stats?.data?.statistics) {
    return <span className='text-gray-400 text-sm'>No data</span>;
  }

  const { statistics, status_breakdown } = stats?.data;

  if (type === "fuel") {
    return (
      <span className='font-medium'>
        {statistics.total_liters?.toLocaleString() || 0} L
      </span>
    );
  }

  if (type === "value") {
    return (
      <span className='font-medium text-green-600'>
        ₦{statistics.total_amount?.toLocaleString() || 0}
      </span>
    );
  }

  if (type === "status") {
    const approved = status_breakdown?.APPROVED || 0;
    const pending = status_breakdown?.PENDING || 0;
    const rejected = status_breakdown?.REJECTED || 0;

    return (
      <div className='flex gap-1'>
        {approved > 0 && (
          <Badge
            variant='secondary'
            className='bg-green-100 text-green-800 text-xs px-1'
          >
            {approved}
          </Badge>
        )}
        {pending > 0 && (
          <Badge
            variant='secondary'
            className='bg-yellow-100 text-yellow-800 text-xs px-1'
          >
            {pending}
          </Badge>
        )}
        {rejected > 0 && (
          <Badge
            variant='secondary'
            className='bg-red-100 text-red-800 text-xs px-1'
          >
            {rejected}
          </Badge>
        )}
      </div>
    );
  }

  return null;
};

const TableMenu = ({ id, request_id }: VendorsResultsData) => {
  // Use the vendor's actual ID, not the request_id
  const vendorId = id || request_id;

  return (
    <div className='flex items-center gap-2'>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant='ghost' className='flex gap-2 py-6'>
            <MoreOptionsHorizontalIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent className=' w-fit'>
          <div className='flex flex-col items-start justify-between gap-1'>
            <Link
              href={`/dashboard/admin/fleet-management/fuel-request/${vendorId}/vendor`}
            >
              <Button
                className='w-full flex items-center justify-start gap-2'
                variant='ghost'
              >
                <EyeIcon />
                View All Fuel Requests for This Vendor
              </Button>
            </Link>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
};
