"use client";

import { ColumnDef } from "@tanstack/react-table";
import AddSquareIcon from "@/components/icons/AddSquareIcon";
import DeleteIcon from "@/components/icons/DeleteIcon";
import EyeIcon from "@/components/icons/EyeIcon";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import SearchIcon from "@/components/icons/SearchIcon";
import Card from "@/components/Card";
import DataTable from "@/components/Table/DataTable";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HrRoutes } from "@/constants/RouterConstants";
import { cn } from "@/lib/utils";
import Link from "next/link";
import React, { useState } from "react";
import { toast } from "sonner";
import { useGetSeparationManagement, useDeleteSeparationManagement } from "@/features/hr/controllers/separationManagementController";
import { SeparationManagement as SeparationManagementType } from "@/features/hr/types/separation-management";
import useDebounce from "@/utils/useDebounce";
import { formatLabel } from "@/utils/formatLabel";

const PAGE_SIZE = 20;

const STATUS_STYLES: Record<string, string> = {
  Pending: "bg-yellow-50 text-yellow-500",
  "In Progress": "bg-blue-50 text-blue-500",
  Completed: "bg-green-50 text-green-500",
  Cancelled: "bg-red-50 text-red-500",
};

const formatDate = (value?: string | null) => {
  if (!value) return "N/A";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "N/A" : d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const SeparationManagement = () => {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [itemToDelete, setItemToDelete] = useState<SeparationManagementType | null>(null);
  const [page, setPage] = useState(1);

  const debouncedSearch = useDebounce(searchQuery, 500);

  React.useEffect(() => setPage(1), [debouncedSearch, selectedStatus]);

  const { data: separationData, isLoading, refetch } = useGetSeparationManagement({
    search: debouncedSearch,
    status: selectedStatus,
    page,
    size: PAGE_SIZE,
  });

  // The delete endpoint is bound to the record awaiting confirmation.
  const { deleteSeparationManagement, isLoading: isDeleting } = useDeleteSeparationManagement(
    itemToDelete?.id || ""
  );

  const confirmDelete = async () => {
    if (!itemToDelete) return;
    try {
      await deleteSeparationManagement();
      toast.success("Separation record deleted successfully");
      refetch();
    } catch (error) {
      toast.error("Failed to delete separation record");
    } finally {
      setItemToDelete(null);
    }
  };

  const columns: ColumnDef<SeparationManagementType>[] = [
    {
      header: "Employee",
      id: "employee",
      size: 200,
      cell: ({ row }) => (
        <div className='max-w-[200px]'>
          <p className='font-medium text-black dark:text-white truncate'>
            {[row.original.employee?.legal_firstname, row.original.employee?.legal_lastname]
              .filter(Boolean)
              .join(" ") || "N/A"}
          </p>
          <p className='text-xs text-gray-500 truncate'>
            {row.original.employee?.position?.name || "N/A"}
          </p>
        </div>
      ),
    },
    {
      header: "Method",
      id: "exit_method",
      size: 120,
      cell: ({ row }) => <p className='whitespace-nowrap'>{row.original.exit_method || "N/A"}</p>,
    },
    {
      header: "Location / Project",
      id: "location_project",
      size: 180,
      cell: ({ row }) => (
        <div className='max-w-[180px]'>
          <p className='truncate'>{row.original.employee?.location?.name || "N/A"}</p>
          <p className='text-xs text-gray-500 truncate'>
            {row.original.project?.title || row.original.project?.project_name || "No project"}
          </p>
        </div>
      ),
    },
    {
      header: "Submit Date",
      id: "submit_date",
      size: 110,
      cell: ({ row }) => <p className='whitespace-nowrap'>{formatDate(row.original.submit_date)}</p>,
    },
    {
      header: "Exit Date",
      id: "exit_date",
      size: 110,
      cell: ({ row }) => <p className='whitespace-nowrap'>{formatDate(row.original.exit_date)}</p>,
    },
    {
      header: "Status",
      accessorKey: "status",
      size: 110,
      cell: ({ getValue }) => {
        // Older records store the status in lower case ("pending")
        const raw = formatLabel((getValue() as string) || "Pending");
        const value = raw.replace(/\b\w/g, (c) => c.toUpperCase());
        return (
          <Badge
            variant='default'
            className={cn("p-1 rounded-lg whitespace-nowrap", STATUS_STYLES[value] || "bg-gray-50 text-gray-500")}
          >
            {value}
          </Badge>
        );
      },
    },
    {
      header: "Actions",
      id: "actions",
      size: 70,
      cell: ({ row }) => <ActionList id={row.original.id} onDelete={() => setItemToDelete(row.original)} />,
    },
  ];

  return (
    <div className='space-y-6'>
      <div className='flex justify-end items-center'>
        <Link href={HrRoutes.SEPARATION_MANAGEMENT_CREATE}>
          <Button>
            <AddSquareIcon />
            Add New
          </Button>
        </Link>
      </div>

      <Card className='space-y-4'>
        <div className='flex items-center justify-start gap-2'>
          <span className='flex items-center w-full sm:w-1/3 px-2 py-2 border rounded-lg'>
            <SearchIcon />
            <input
              placeholder='Search by name'
              type='text'
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className='ml-2 h-6 border-none bg-none focus:outline-none outline-none w-[100%]'
              aria-label='Search separations'
            />
          </span>
          <Select
            value={selectedStatus || "all"}
            onValueChange={(v) => setSelectedStatus(v === "all" ? "" : v)}
          >
            <SelectTrigger className='w-[180px]' aria-label='Filter by status'>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value='all'>All statuses</SelectItem>
              {Object.keys(STATUS_STYLES).map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className='w-full overflow-x-auto'>
          <DataTable
            data={separationData?.data?.results || []}
            columns={columns}
            isLoading={isLoading}
            pagination={{
              total: separationData?.data?.pagination?.count || separationData?.data?.results?.length || 0,
              pageSize: PAGE_SIZE,
              page,
              onChange: (p: number) => setPage(p),
            }}
          />
        </div>
      </Card>

      <ConfirmationDialog
        open={!!itemToDelete}
        title='Delete this separation record?'
        description={
          itemToDelete
            ? `The separation record for ${[itemToDelete.employee?.legal_firstname, itemToDelete.employee?.legal_lastname]
                .filter(Boolean)
                .join(" ") || "this employee"} will be permanently deleted.`
            : undefined
        }
        loading={isDeleting}
        onCancel={() => setItemToDelete(null)}
        onOk={confirmDelete}
      />
    </div>
  );
};

export default SeparationManagement;

interface ActionListProps {
  id: string;
  onDelete: () => void;
}

const ActionList: React.FC<ActionListProps> = ({ id, onDelete }) => {
  const handleDeleteClick = () => onDelete();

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
                href={`/dashboard/hr/separation-management/${id}`}
              >
                <Button
                  className='w-full flex items-center justify-start gap-2'
                  variant='ghost'
                >
                  <EyeIcon />
                  View
                </Button>
              </Link>

              <Button
                onClick={handleDeleteClick}
                className='w-full flex items-center justify-start gap-2'
                variant='ghost'
              >
                <DeleteIcon />
                Delete
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      </>
    </div>
  );
};
