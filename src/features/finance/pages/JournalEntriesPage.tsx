"use client";
import { confirmDialog } from "@/components/ConfirmDialogHost";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Plus, Search, Filter, FileText, Eye, Edit, Trash2 } from "lucide-react";
import { toast } from "sonner";
import DataTable from "@/components/Table/DataTable";
import {
  useGetJournalEntries,
  useCreateJournalEntry,
  useUpdateJournalEntry,
  useDeleteJournalEntry,
} from "../controllers/accountingController";
import { JournalEntry, JournalEntryFormData } from "../types/accounting.types";
import JournalEntryForm from "../components/accounting/JournalEntryForm";
import JournalEntryDetailDialog, { JournalEntryStatus, isEditableEntry } from "../components/accounting/JournalEntryDetailDialog";
import { apiMessage } from "../utils/financeApi";

// Where an entry stands: POSTED once in the ledger, otherwise its approval status. Amounts are naira.
const entryStatus = (e: any) => (e?.is_posted ? "POSTED" : e?.approval_status || "DRAFT");
const naira = (v: any) =>
  `₦${(Number(v) || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function JournalEntriesPage() {
  const [filters, setFilters] = useState<{
    status?: string;
    date_from?: string;
    date_to?: string;
    search?: string;
    page?: number;
    page_size?: number;
  }>({
    page: 1,
    page_size: 10,
  });

  const [formOpen, setFormOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  const [selectedEntry, setSelectedEntry] = useState<JournalEntry | null>(null);
  const [viewEntryId, setViewEntryId] = useState<string | null>(null);

  // Data fetching
  const { data: journalData, isLoading } = useGetJournalEntries(filters);
  const { createJournalEntry, isLoading: isCreating } = useCreateJournalEntry();

  // Single entry operations
  const { updateJournalEntry, isLoading: isUpdating } = useUpdateJournalEntry(
    selectedEntry?.id || ""
  );
  const { deleteJournalEntry, isLoading: isDeleting } = useDeleteJournalEntry();

  const journalEntries = journalData?.data?.results || [];
  const totalEntries = journalData?.data?.count || 0;

  // Handlers
  const handleSearch = (search: string) => {
    setFilters(prev => ({ ...prev, search, page: 1 }));
  };

  const handleFilterChange = (key: string, value: any) => {
    setFilters(prev => ({ ...prev, [key]: value, page: 1 }));
  };

  const handlePageChange = (page: number) => {
    setFilters(prev => ({ ...prev, page }));
  };

  const handleCreateEntry = async (data: JournalEntryFormData) => {
    await createJournalEntry(data);
  };

  const clearFilters = () => {
    setFilters({ page: 1, page_size: 10 });
  };

  // CRUD Handlers
  const handleViewEntry = (entry: JournalEntry) => {
    setViewEntryId(entry.id);
    setViewDialogOpen(true);
  };

  const handleEditEntry = (entry: JournalEntry) => {
    setSelectedEntry(entry);
    setEditDialogOpen(true);
  };

  const handleDeleteEntry = async (entry: JournalEntry) => {
    if (!(await confirmDialog({ title: `Delete journal entry "${entry.entry_number}"?`, confirmText: "Delete", destructive: true }))) {
      return;
    }

    try {
      await deleteJournalEntry(entry.id);
      toast.success("Journal entry deleted successfully");
    } catch (error: any) {
      toast.error(apiMessage(error, error?.message || "Failed to delete journal entry"));
    }
  };

  const handleUpdateEntry = async (data: JournalEntryFormData) => {
    try {
      await updateJournalEntry(data);
      toast.success("Journal entry updated successfully");
      setEditDialogOpen(false);
      setSelectedEntry(null);
    } catch (error: any) {
      toast.error(error?.message || "Failed to update journal entry");
    }
  };

  // Column definitions
  const columns = [
    {
      accessorKey: "entry_number",
      header: "Entry #",
      cell: ({ row }: any) => (
        <span className="font-mono text-sm">
          {row.getValue("entry_number")}
        </span>
      ),
    },
    {
      accessorKey: "entry_date",
      header: "Date",
      cell: ({ row }: any) => (
        <span className="text-sm">
          {new Date(row.getValue("entry_date")).toLocaleDateString()}
        </span>
      ),
    },
    {
      accessorKey: "description",
      header: "Description",
      cell: ({ row }: any) => (
        <span className="text-sm max-w-xs truncate">
          {row.getValue("description")}
        </span>
      ),
    },
    {
      accessorKey: "reference",
      header: "Reference",
      cell: ({ row }: any) => (
        <span className="text-sm">
          {row.original.reference || row.original.reference_number || "—"}
        </span>
      ),
    },
    {
      accessorKey: "total_debit",
      header: "Amount",
      cell: ({ row }: any) => (
        <span className="font-mono text-sm">
          {naira(row.getValue("total_debit"))}
        </span>
      ),
    },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }: any) => <JournalEntryStatus entry={row.original} />,
    },
    {
      accessorKey: "created_by",
      header: "Created By",
      cell: ({ row }: any) => (
        <span className="text-sm">
          {row.original.created_by_name || (row.original.is_system_generated ? "System" : "—")}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }: any) => {
        const entry = row.original;
        return (
          <div className="flex items-center space-x-1">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              title="View Details"
              onClick={() => handleViewEntry(entry)}
            >
              <Eye className="h-4 w-4" />
            </Button>
            {isEditableEntry(entry) && (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0"
                  title="Edit Entry"
                  onClick={() => handleEditEntry(entry)}
                >
                  <Edit className="h-4 w-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                  title="Delete Entry"
                  onClick={() => handleDeleteEntry(entry)}
                  disabled={isDeleting}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </>
            )}
          </div>
        );
      },
    },
  ];

  // Statistics
  const statusCounts = journalEntries.reduce((acc, entry) => {
    acc[entryStatus(entry)] = (acc[entryStatus(entry)] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <div className="flex items-center space-x-3">
            <h1 className="text-3xl font-bold tracking-tight">Journal Entries</h1>
          </div>
          <p className="text-gray-600">
            Prepare a balanced entry, submit it with its journal voucher to the Director of Finance and the
            Managing Director; it is posted when approved. Posted entries are corrected by reversing them.
          </p>
        </div>
        <Button onClick={() => setFormOpen(true)}>
          <Plus size={20} className="mr-2" />
          New Journal Entry
        </Button>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-lg border">
          <div className="text-2xl font-bold text-blue-600">{totalEntries}</div>
          <div className="text-sm text-gray-600">Total Entries</div>
        </div>
        <div className="bg-white p-4 rounded-lg border">
          <div className="text-2xl font-bold text-yellow-600">{statusCounts.DRAFT || 0}</div>
          <div className="text-sm text-gray-600">Draft</div>
        </div>
        <div className="bg-white p-4 rounded-lg border">
          <div className="text-2xl font-bold text-blue-600">{(statusCounts.PENDING_AUTHORISATION || 0) + (statusCounts.PENDING_APPROVAL || 0)}</div>
          <div className="text-sm text-gray-600">Awaiting approval</div>
        </div>
        <div className="bg-white p-4 rounded-lg border">
          <div className="text-2xl font-bold text-green-600">{statusCounts.POSTED || 0}</div>
          <div className="text-sm text-gray-600">Posted</div>
        </div>
        <div className="bg-white p-4 rounded-lg border">
          <div className="text-2xl font-bold text-red-600">{statusCounts.REJECTED || 0}</div>
          <div className="text-sm text-gray-600">Rejected</div>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center space-x-2">
            <Search className="w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search entries..."
              value={filters.search || ""}
              onChange={(e) => handleSearch(e.target.value)}
              className="w-64"
            />
          </div>

          <Select
            value={filters.status || "all"}
            onValueChange={(value) => handleFilterChange("status", value === "all" ? undefined : value)}
          >
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="DRAFT">Not posted</SelectItem>
              <SelectItem value="POSTED">Posted</SelectItem>
            </SelectContent>
          </Select>

          <div className="flex items-center space-x-2">
            <Input
              type="date"
              placeholder="From Date"
              value={filters.date_from || ""}
              onChange={(e) => handleFilterChange("date_from", e.target.value || undefined)}
              className="w-40"
            />
            <span className="text-gray-400">to</span>
            <Input
              type="date"
              placeholder="To Date"
              value={filters.date_to || ""}
              onChange={(e) => handleFilterChange("date_to", e.target.value || undefined)}
              className="w-40"
            />
          </div>

          {(filters.search || filters.status || filters.date_from || filters.date_to) && (
            <Button variant="outline" onClick={clearFilters}>
              Clear Filters
            </Button>
          )}

          <div className="ml-auto flex items-center space-x-2 text-sm text-gray-600">
            <Filter className="w-4 h-4" />
            <span>
              {journalEntries.length} of {totalEntries} entries
            </span>
          </div>
        </div>
      </Card>

      {/* Journal Entries Table */}
      <Card className="p-6">
        {journalEntries.length === 0 && !isLoading ? (
          <div className="text-center py-12">
            <FileText className="w-12 h-12 mx-auto text-gray-400 mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Journal Entries Found</h3>
            <p className="text-gray-600 mb-4">
              {filters.search || filters.status || filters.date_from || filters.date_to
                ? "No entries match your current filters."
                : "Get started by creating your first journal entry."}
            </p>
            <Button onClick={() => setFormOpen(true)}>
              <Plus size={16} className="mr-2" />
              Create Journal Entry
            </Button>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={journalEntries}
            loading={isLoading}
            pagination={{
              page: filters.page || 1,
              pageSize: filters.page_size || 10,
              total: totalEntries,
              onPageChange: handlePageChange,
            }}
          />
        )}
      </Card>

      {/* Journal Entry Form */}
      <JournalEntryForm
        open={formOpen}
        onOpenChange={setFormOpen}
        onSubmit={handleCreateEntry}
        loading={isCreating}
      />

      {/* View Journal Entry Dialog: approval, reversal and lines */}
      <JournalEntryDetailDialog
        entryId={viewEntryId}
        open={viewDialogOpen}
        onOpenChange={(o) => {
          setViewDialogOpen(o);
          if (!o) setViewEntryId(null);
        }}
        onOpenEntry={(id) => setViewEntryId(id)}
      />

      {/* Edit Journal Entry Dialog */}
      {selectedEntry && (
        <JournalEntryForm
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          onSubmit={handleUpdateEntry}
          loading={isUpdating}
          initialData={{
            entry_date: selectedEntry.entry_date.split('T')[0],
            description: selectedEntry.description,
            reference_number: selectedEntry.reference_number || '',
            line_items: (selectedEntry.line_items || (selectedEntry as any).lines)?.map((line: any) => ({
              account: typeof line.account === 'string' ? line.account : line.account?.id || '',
              description: line.description || '',
              debit_amount: line.debit_amount,
              credit_amount: line.credit_amount,
              project: line.project || '',
              department: line.department || '',
            })) || []
          }}
        />
      )}
    </div>
  );
}