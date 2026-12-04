import { ColumnDef } from "@tanstack/react-table";
import { IFuelRequestPaginatedData } from "@/features/admin/types/fleet-management/fuel-request";
import DeleteIcon from "@/components/icons/DeleteIcon";
import EyeIcon from "@/components/icons/EyeIcon";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import Link from "next/link";
import { useState } from "react";
import { format } from "date-fns";
import PencilIcon from "@/components/icons/PencilIcon";
import { toast } from "sonner";
import { useDeleteFuelConsumption, useGetSingleFuelConsumption } from "@/features/admin/controllers/fuelConsumptionController";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { FileText } from "lucide-react";
import { formatNumberCurrency } from "@/utils/utls";

export const fuelConsumptionColumns: ColumnDef<IFuelRequestPaginatedData>[] = [
  {
    header: "Asset",
    id: "asset",
    accessorKey: "asset",
    size: 150,
  },
  {
    header: "Driver",
    id: "assigned_driver",
    accessorKey: "assigned_driver",
    size: 150,
  },
  {
    header: "Location",
    id: "location",
    accessorKey: "location",
    size: 120,
  },
  {
    header: "Vendor",
    id: "vendor",
    accessorKey: "vendor.name",
    size: 120,
  },
  {
    header: "Date",
    id: "date",
    accessorFn: ({ date }) => format(new Date(date), "dd-MMM-yyyy"),
    size: 100,
  },
  {
    header: "Quantity (L)",
    id: "quantity",
    accessorKey: "quantity",
    size: 100,
  },
  {
    header: "Price/L",
    id: "price_per_litre",
    accessorFn: ({ price_per_litre }) => `₦${price_per_litre}`,
    size: 100,
  },
  {
    header: "Total Amount",
    id: "amount",
    accessorFn: ({ amount }) => `₦${amount}`,
    size: 120,
  },
  {
    header: "Odometer",
    id: "odometer",
    accessorFn: ({ odometer }) => `${odometer} km`,
    size: 100,
  },
  {
    header: "Status",
    id: "status",
    accessorKey: "status",
    cell: ({ getValue }) => {
      const status = getValue() as string;
      return (
        <Badge
          variant='default'
          className={cn(
            "p-1 rounded-lg font-medium",
            status === "PENDING" &&
              "bg-yellow-100 text-yellow-800 border-yellow-200",
            status === "APPROVED" &&
              "bg-green-100 text-green-800 border-green-200",
            status === "REJECTED" && "bg-red-100 text-red-800 border-red-200"
          )}
        >
          {status}
        </Badge>
      );
    },
    size: 100,
  },
  {
    header: "Created",
    id: "created_datetime",
    accessorFn: ({ created_datetime }) =>
      format(new Date(created_datetime), "dd-MMM-yyyy"),
    size: 120,
  },
  {
    header: "Actions",
    accessorKey: "actions",
    cell: ({ row }) => {
      return <TableMenu {...row.original} />;
    },
    size: 80,
  },
];

const TableMenu = (fuelData: IFuelRequestPaginatedData) => {
  const { id } = fuelData;
  const [dialogOpen, setDialogOpen] = useState(false);

  const { deleteFuelConsumption, isLoading } = useDeleteFuelConsumption(id);
  const { data: fullFuelData } = useGetSingleFuelConsumption(id, false); // Don't auto-fetch, only when needed

  const onDelete = async () => {
    try {
      await deleteFuelConsumption();
      toast.success("Fuel consumption record deleted successfully");
    } catch (error: any) {
      toast.error(error?.data?.message ?? "Something went wrong");
    }
  };

  const generatePDF = () => {
    // Use data from the row or fetch full data if needed
    const data = fullFuelData?.data || fuelData;

    const printWindow = window.open("", "_blank");

    if (!printWindow) {
      toast.error("Please allow popups to generate PDF");
      return;
    }

    const esc = (v: unknown) =>
      String(v ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const cell = (v: unknown) => (v === null || v === undefined || v === "" ? "N/A" : esc(v));
    const row = (k1: string, v1: unknown, k2?: string, v2?: unknown) =>
      `<tr><th>${k1}</th><td${k2 ? "" : ' colspan="3"'}>${cell(v1)}</td>${k2 ? `<th>${k2}</th><td>${cell(v2)}</td>` : ""}</tr>`;

    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>Fuel Request - ${esc(data.fuel_coupon || data.id?.substring(0, 8))}</title>
          <style>
            @page { size: A4; margin: 14mm 12mm 16mm; @bottom-right { content: "Page " counter(page) " of " counter(pages); font-size: 9pt; } }
            * { box-sizing: border-box; }
            body { font-family: "Times New Roman", Times, serif; font-size: 14px; color: #000; background: #fff; margin: 0 auto; max-width: 190mm; }
            .top { display: flex; justify-content: space-between; align-items: flex-start; }
            .org { font-weight: bold; font-size: 13px; margin: 6px 0 0; }
            .addr { font-size: 12px; margin: 0; }
            .meta { font-size: 13px; border-collapse: collapse; }
            .meta th { text-align: left; padding: 0 6px 0 0; }
            h1 { text-align: center; font-size: 17px; text-transform: uppercase; letter-spacing: 0.5px; margin: 18px 0 0; padding-bottom: 6px; border-bottom: 1px solid #000; }
            h2 { font-size: 14px; text-transform: uppercase; margin: 18px 0 6px; }
            table.f { width: 100%; border-collapse: collapse; font-size: 13px; }
            table.f th, table.f td { border: 1px solid #000; padding: 4px 8px; text-align: left; vertical-align: top; }
            table.f th { width: 22%; }
            .num { text-align: right !important; }
            footer { margin-top: 28px; border-top: 1px solid #000; padding-top: 4px; font-size: 11px; }
            footer p { margin: 0; }
          </style>
        </head>
        <body>
          <div class="top">
            <div>
              <img src="/imgs/logo.png" alt="AHNi" width="130" />
              <p class="org">Achieving Health Nigeria Initiative (AHNi)</p>
              <p class="addr">No. 30 Anthony Enahoro Street, Utako District, Abuja, Nigeria</p>
            </div>
            <table class="meta">
              <tr><th>Fuel coupon:</th><td>${cell(data.fuel_coupon)}</td></tr>
              <tr><th>Date:</th><td>${data.date ? format(new Date(data.date), "d MMMM yyyy") : "N/A"}</td></tr>
              <tr><th>Status:</th><td>${esc(data.status || "PENDING")}</td></tr>
            </table>
          </div>

          <h1>Fuel Consumption Request Form</h1>

          <h2>Request information</h2>
          <table class="f">
            ${row("Created by", data.created_by?.full_name || data.created_by, "Created", data.created_datetime ? format(new Date(data.created_datetime), "d MMMM yyyy, HH:mm") : "N/A")}
          </table>

          <h2>Vehicle and driver details</h2>
          <table class="f">
            ${row("Vehicle/asset", data.asset?.name || data.asset, "Assigned driver", data.assigned_driver?.full_name || data.assigned_driver)}
            ${row("Location", data.location?.name || data.location, "Vendor", data.vendor?.company_name || data.vendor?.name)}
          </table>

          <h2>Fuel and odometer information</h2>
          <table class="f">
            <tr><th style="width:40%">Quantity (litres)</th><td class="num">${esc(Number(data.quantity || 0).toLocaleString("en-NG"))}</td></tr>
            <tr><th>Price per litre</th><td class="num">${esc(formatNumberCurrency(data.price_per_litre || 0, "NGN"))}</td></tr>
            <tr><th>Odometer reading (km)</th><td class="num">${data.odometer ? esc(data.odometer.toLocaleString()) : "N/A"}</td></tr>
            <tr><th>Distance covered (km)</th><td class="num">${data.distance_covered ? esc(data.distance_covered.toLocaleString()) : "N/A"}</td></tr>
            <tr><th>Total amount</th><td class="num"><b>${esc(formatNumberCurrency(data.amount || 0, "NGN"))}</b></td></tr>
          </table>

          ${data.comments ? `
            <h2>Comments</h2>
            <table class="f"><tr><td>${esc(data.comments)}</td></tr></table>
          ` : ""}

          <footer>
            <p>Tel: +234-09-4615555 / +234-09-461500 | Fax: +234-09-4615511 | Email: info@ahnigeria.org.ng</p>
            <p>Fleet Management - Fuel Consumption Request. This is a computer-generated document and does not require a signature.</p>
            <p>Generated from AHNi ERP on ${format(new Date(), "d MMMM yyyy, HH:mm")}.</p>
          </footer>

          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 100);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(html);
    printWindow.document.close();
  };

  return (
    <div className='flex items-center gap-2'>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant='ghost' className='flex gap-2 py-6'>
            <MoreOptionsHorizontalIcon />
          </Button>
        </PopoverTrigger>
        <PopoverContent className='w-fit'>
          <div className='flex flex-col items-start justify-between gap-1'>
            <Link
              href={`/dashboard/admin/fleet-management/fuel-request/${id}?type=vehicle`}
            >
              <Button
                className='w-full flex items-center justify-start gap-2'
                variant='ghost'
              >
                <EyeIcon />
                View Details
              </Button>
            </Link>
            <Button
              className='w-full flex items-center justify-start gap-2'
              variant='ghost'
              onClick={generatePDF}
            >
              <FileText size={16} />
              Generate PDF
            </Button>
            <Link
              href={`/dashboard/admin/fleet-management/fuel-request/create?id=${id}`}
            >
              <Button
                className='w-full flex items-center justify-start gap-2'
                variant='ghost'
              >
                <PencilIcon />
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

      <ConfirmationDialog
        open={dialogOpen}
        title='Are you sure you want to delete this fuel consumption record?'
        loading={isLoading}
        onCancel={() => setDialogOpen(false)}
        onOk={onDelete}
      />
    </div>
  );
};
