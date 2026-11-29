"use client";

import { useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import Card from "@/components/Card";
import DataTable from "@/components/Table/DataTable";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import AddSquareIcon from "@/components/icons/AddSquareIcon";
import DeleteIcon from "@/components/icons/DeleteIcon";
import EditIcon from "@/components/icons/EditIcon";
import EyeIcon from "@/components/icons/EyeIcon";
import FilterIcon from "@/components/icons/FilterIcon";
import MoreOptionsHorizontalIcon from "@/components/icons/MoreOptionsHorizontalIcon";
import SearchIcon from "@/components/icons/SearchIcon";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ColumnDef } from "@tanstack/react-table";
import { cn } from "@/lib/utils";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { X } from "lucide-react";
import {
  useGetStaffingRequisitions,
  useDeleteStaffingRequisition,
} from "@/features/hr/controllers/staffing-requisition";
import { useGetUserProfile } from "@/features/auth/controllers/userController";
import { format } from "date-fns";
import { toast } from "sonner";
import { formatLabel } from "@/utils/formatLabel";

// AHNI status badge colours (bg-*-50 text-*-500, with "p-1 rounded-lg").
const STATUS_COLORS = {
  DRAFT: "bg-gray-50 text-gray-500",
  PENDING_REVIEW: "bg-yellow-50 text-yellow-600",
  PENDING_APPROVAL: "bg-blue-50 text-blue-500",
  APPROVED: "bg-green-50 text-green-500",
  REJECTED: "bg-red-50 text-red-500",
  CANCELLED: "bg-gray-50 text-gray-500",
};

export default function StaffingRequisitionsPage() {
  const router = useRouter();
  const [deleteDialog, setDeleteDialog] = useState(false);
  const [requisitionToDelete, setRequisitionToDelete] = useState<{
    id: string;
    code: string;
  } | null>(null);

  // Filter and search state
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [departmentFilter, setDepartmentFilter] = useState<string>("all");
  const [locationFilter, setLocationFilter] = useState<string>("all");
  const [requesterFilter, setRequesterFilter] = useState<string>("all");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [showFilters, setShowFilters] = useState(false);

  const { data: requisitions, isLoading } = useGetStaffingRequisitions();
  const { data: currentUser } = useGetUserProfile();
  const deleteMutation = useDeleteStaffingRequisition();

  const isSuperUser = currentUser?.data?.is_superuser || false;

  // Extract unique departments and locations for filters
  const departments = useMemo(() => {
    if (!requisitions) return [];
    const uniqueDepts = new Map();
    requisitions.forEach((req) => {
      if (req.department?.id) {
        uniqueDepts.set(req.department.id, req.department.name);
      }
    });
    return Array.from(uniqueDepts.entries()).map(([id, name]) => ({ id, name }));
  }, [requisitions]);

  const locations = useMemo(() => {
    if (!requisitions) return [];
    const uniqueLocs = new Map();
    requisitions.forEach((req) => {
      if (req.location?.id) {
        uniqueLocs.set(req.location.id, req.location.name);
      }
    });
    return Array.from(uniqueLocs.entries()).map(([id, name]) => ({ id, name }));
  }, [requisitions]);

  const requesters = useMemo(() => {
    if (!requisitions) return [];
    const uniqueRequesters = new Map();
    requisitions.forEach((req) => {
      if (req.created_by?.id) {
        const name = req.created_by.first_name && req.created_by.last_name
          ? `${req.created_by.first_name} ${req.created_by.last_name}`
          : req.created_by.email || 'Unknown';
        uniqueRequesters.set(req.created_by.id, name);
      }
    });
    return Array.from(uniqueRequesters.entries()).map(([id, name]) => ({ id, name }));
  }, [requisitions]);

  // Filter and search logic
  const filteredRequisitions = useMemo(() => {
    if (!requisitions) return [];

    return requisitions.filter((req) => {
      // Search filter
      const matchesSearch =
        searchTerm === "" ||
        req.requisition_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.position.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        req.department.name.toLowerCase().includes(searchTerm.toLowerCase());

      // Status filter
      const matchesStatus = statusFilter === "all" || req.status === statusFilter;

      // Department filter
      const matchesDepartment =
        departmentFilter === "all" || req.department.id === departmentFilter;

      // Location filter
      const matchesLocation =
        locationFilter === "all" ||
        (req.location?.id && req.location.id === locationFilter);

      // Requester filter
      const matchesRequester =
        requesterFilter === "all" ||
        (req.created_by?.id && req.created_by.id === requesterFilter);

      // Date range filter
      const reqDate = new Date(req.date);
      const matchesFromDate = !fromDate || reqDate >= new Date(fromDate);
      const matchesToDate = !toDate || reqDate <= new Date(toDate);

      return matchesSearch && matchesStatus && matchesDepartment && matchesLocation && matchesRequester && matchesFromDate && matchesToDate;
    });
  }, [requisitions, searchTerm, statusFilter, departmentFilter, locationFilter, requesterFilter, fromDate, toDate]);

  // Clear all filters
  const clearFilters = () => {
    setSearchTerm("");
    setStatusFilter("all");
    setDepartmentFilter("all");
    setLocationFilter("all");
    setRequesterFilter("all");
    setFromDate("");
    setToDate("");
  };

  // Check if any filters are active
  const hasActiveFilters =
    searchTerm !== "" ||
    statusFilter !== "all" ||
    departmentFilter !== "all" ||
    locationFilter !== "all" ||
    requesterFilter !== "all" ||
    fromDate !== "" ||
    toDate !== "";

  // Handle delete confirmation
  const handleDeleteClick = (id: string, code: string) => {
    setRequisitionToDelete({ id, code });
    setDeleteDialog(true);
  };

  // Handle delete action
  const handleDelete = () => {
    if (!requisitionToDelete) return;

    deleteMutation.mutate(requisitionToDelete.id, {
      onSuccess: () => {
        toast.success("Requisition deleted successfully");
        setDeleteDialog(false);
        setRequisitionToDelete(null);
      },
      onError: (error: any) => {
        toast.error(
          error?.response?.data?.error || "Failed to delete requisition"
        );
      },
    });
  };

  // Check permissions for each requisition
  const canEdit = (requisition: any) => {
    const isRequester = requisition.created_by?.id === currentUser?.data?.id;
    return (
      isSuperUser ||
      (isRequester &&
        requisition.status !== "APPROVED" &&
        requisition.status !== "REJECTED")
    );
  };

  const canDelete = (requisition: any) => {
    const isRequester = requisition.created_by?.id === currentUser?.data?.id;
    return (
      isSuperUser ||
      (isRequester &&
        requisition.status !== "APPROVED" &&
        requisition.status !== "REJECTED")
    );
  };

  // DataTable shows 10 rows per page.
  const PAGE_SIZE = 10;
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(filteredRequisitions.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = filteredRequisitions.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  type Requisition = (typeof filteredRequisitions)[number];
  const columns: ColumnDef<Requisition>[] = [
    {
      header: "Code",
      id: "code",
      size: 130,
      cell: ({ row }) => <p className="font-medium text-black dark:text-white">{row.original.requisition_code}</p>,
    },
    {
      header: "Date",
      id: "date",
      size: 120,
      cell: ({ row }) => format(new Date(row.original.date), "MMM dd, yyyy"),
    },
    { header: "Position", id: "position", size: 180, cell: ({ row }) => row.original.position?.title || "N/A" },
    { header: "Department", id: "department", size: 160, cell: ({ row }) => row.original.department?.name || "N/A" },
    {
      header: "Requester",
      id: "requester",
      size: 160,
      cell: ({ row }) => {
        const u = row.original.created_by as any;
        return u?.first_name && u?.last_name ? `${u.first_name} ${u.last_name}` : u?.email || "Unknown";
      },
    },
    { header: "Qty", id: "qty", size: 60, cell: ({ row }) => <p className="text-center">{row.original.number_of_staff}</p> },
    {
      header: "Status",
      id: "status",
      size: 150,
      cell: ({ row }) => (
        <Badge
          className={cn(
            "p-1 rounded-lg whitespace-nowrap capitalize",
            STATUS_COLORS[row.original.status as keyof typeof STATUS_COLORS] || "bg-gray-50 text-gray-500"
          )}
        >
          {formatLabel(row.original.status)}
        </Badge>
      ),
    },
    { header: "Progress", id: "progress", size: 90, cell: ({ row }) => `${row.original.approval_progress}%` },
    {
      header: "Actions",
      id: "actions",
      size: 80,
      cell: ({ row }) => {
        const req = row.original;
        return (
          <div onClick={(e) => e.stopPropagation()}>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="ghost" className="flex gap-2 py-6" aria-label="Requisition actions">
                  <MoreOptionsHorizontalIcon />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-fit">
                <div className="flex flex-col items-start justify-between gap-1">
                  <Button
                    className="w-full flex items-center justify-start gap-2"
                    variant="ghost"
                    onClick={() => router.push(`/dashboard/hr/staffing-requisitions/${req.id}`)}
                  >
                    <EyeIcon />
                    View
                  </Button>
                  {canEdit(req) && (
                    <Button
                      className="w-full flex items-center justify-start gap-2"
                      variant="ghost"
                      onClick={() => router.push(`/dashboard/hr/staffing-requisitions/${req.id}/edit`)}
                    >
                      <EditIcon />
                      Edit
                    </Button>
                  )}
                  {canDelete(req) && (
                    <Button
                      className="w-full flex items-center justify-start gap-2"
                      variant="ghost"
                      onClick={() => handleDeleteClick(req.id, req.requisition_code)}
                    >
                      <DeleteIcon />
                      Delete
                    </Button>
                  )}
                </div>
              </PopoverContent>
            </Popover>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <p className="text-sm text-gray-600">
          Total Requisitions: {requisitions?.length || 0}
          {hasActiveFilters && ` (${filteredRequisitions.length} match your filters)`}
        </p>
        <Button onClick={() => router.push("/dashboard/hr/staffing-requisitions/create")}>
          <AddSquareIcon /> New Requisition
        </Button>
      </div>

      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-start gap-2">
          <span className="flex items-center w-full sm:w-1/3 px-2 py-2 border rounded-lg">
            <SearchIcon />
            <input
              className="ml-2 h-6 border-none bg-none focus:outline-none outline-none w-[100%]"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              type="text"
              placeholder="Search by code, position or department..."
              aria-label="Search requisitions"
            />
          </span>
          <Button
            className="shadow-sm"
            variant={showFilters ? "outline" : "ghost"}
            onClick={() => setShowFilters(!showFilters)}
            aria-label="Filters"
          >
            <FilterIcon />
            {hasActiveFilters && (
              <span className="ml-1 rounded-full bg-primary px-1.5 text-xs text-white">
                {[statusFilter, departmentFilter, locationFilter, requesterFilter].filter((f) => f !== "all").length +
                  (fromDate ? 1 : 0) +
                  (toDate ? 1 : 0)}
              </span>
            )}
          </Button>
        </div>

      {showFilters && (
        <div className="rounded-lg border p-4">
          <div className="space-y-4">
            <div className="space-y-4">
              {/* First Row: Status, Department, Location, Requester */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Status Filter */}
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="DRAFT">Draft</SelectItem>
                  <SelectItem value="PENDING_REVIEW">Pending Review</SelectItem>
                  <SelectItem value="PENDING_APPROVAL">Pending Approval</SelectItem>
                  <SelectItem value="APPROVED">Approved</SelectItem>
                  <SelectItem value="REJECTED">Rejected</SelectItem>
                  <SelectItem value="CANCELLED">Cancelled</SelectItem>
                </SelectContent>
              </Select>

              {/* Department Filter */}
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Departments" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {departments.map((dept) => (
                    <SelectItem key={dept.id} value={dept.id}>
                      {dept.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Location Filter */}
              <Select value={locationFilter} onValueChange={setLocationFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Locations" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Locations</SelectItem>
                  {locations.map((loc) => (
                    <SelectItem key={loc.id} value={loc.id}>
                      {loc.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Requester Filter */}
              <Select value={requesterFilter} onValueChange={setRequesterFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="All Requesters" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Requesters</SelectItem>
                  {requesters.map((req) => (
                    <SelectItem key={req.id} value={req.id}>
                      {req.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              </div>

              {/* Second Row: Date Range and Clear Button */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* From Date */}
                <div className="space-y-2">
                  <Label htmlFor="from-date" className="text-sm font-medium">
                    From Date
                  </Label>
                  <Input
                    id="from-date"
                    type="date"
                    value={fromDate}
                    onChange={(e) => setFromDate(e.target.value)}
                  />
                </div>

                {/* To Date */}
                <div className="space-y-2">
                  <Label htmlFor="to-date" className="text-sm font-medium">
                    To Date
                  </Label>
                  <Input
                    id="to-date"
                    type="date"
                    value={toDate}
                    onChange={(e) => setToDate(e.target.value)}
                  />
                </div>

                {/* Clear Filters Button */}
                {hasActiveFilters && (
                  <div className="flex items-end">
                    <Button
                      variant="outline"
                      onClick={clearFilters}
                      className="gap-2 w-full"
                    >
                      <X className="h-4 w-4" />
                      Clear All Filters
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

        <DataTable
          data={pageRows}
          columns={columns}
          isLoading={isLoading}
          onRowClick={(row) => router.push(`/dashboard/hr/staffing-requisitions/${row.original.id}`)}
          pagination={{
            total: filteredRequisitions.length,
            pageSize: PAGE_SIZE,
            page,
            onChange: (p: number) => setPage(p),
          }}
        />
        {hasActiveFilters && !isLoading && filteredRequisitions.length === 0 && (
          <div className="text-center">
            <Button variant="link" onClick={clearFilters}>
              <X className="mr-1 h-4 w-4" /> Clear all filters
            </Button>
          </div>
        )}
      </Card>

      <ConfirmationDialog
        open={deleteDialog}
        title={`Delete requisition ${requisitionToDelete?.code ?? ""}?`}
        description="This action cannot be undone."
        loading={deleteMutation.isPending}
        onCancel={() => {
          setDeleteDialog(false);
          setRequisitionToDelete(null);
        }}
        onOk={handleDelete}
      />
    </div>
  );
}
