"use client";

import { useMemo, useState } from "react";
import { ColumnDef } from "@tanstack/react-table";
import { toast } from "sonner";
import { Pencil, Trash2 } from "lucide-react";
import Card from "@/components/Card";
import BreadcrumbCard from "@/components/Breadcrumb";
import DataTable from "@/components/Table/DataTable";
import AddSquareIcon from "@/components/icons/AddSquareIcon";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  OfficeOpeningBalance,
  apiErrorMessage,
  useDeleteOpeningBalance,
  useOfficeAndProjectOptions,
  useOpeningBalances,
  useSaveOpeningBalance,
} from "@/features/programs/controllers/officeFundsController";

const breadcrumbs = [
  { name: "Programs", icon: true },
  { name: "Fund Request", icon: true },
  { name: "Opening Balances", icon: false },
];

const CURRENCIES = ["NGN", "USD"];

const money = (v: string | number, currency: string) =>
  `${currency === "USD" ? "$" : "₦"}${Number(v || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

const emptyForm = () => ({
  id: undefined as string | undefined,
  location: "",
  project: "",
  currency: "NGN",
  amount: "",
  as_of_date: new Date().toISOString().slice(0, 10),
  notes: "",
});

export default function OpeningBalances() {
  const { data: rows = [], isLoading, isError } = useOpeningBalances();
  const { data: options } = useOfficeAndProjectOptions();
  const save = useSaveOpeningBalance();
  const remove = useDeleteOpeningBalance();

  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(emptyForm());
  const [toDelete, setToDelete] = useState<OfficeOpeningBalance | null>(null);

  const set = (k: keyof ReturnType<typeof emptyForm>, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const startAdd = () => { setForm(emptyForm()); setOpen(true); };
  const startEdit = (r: OfficeOpeningBalance) => {
    setForm({ id: r.id, location: r.location, project: r.project, currency: r.currency,
              amount: String(r.amount), as_of_date: r.as_of_date, notes: r.notes || "" });
    setOpen(true);
  };

  const duplicate = !form.id && rows.some(
    (r) => r.location === form.location && r.project === form.project && r.currency === form.currency,
  );

  const submit = async () => {
    if (!form.location || !form.project) return toast.error("Choose the office and the project.");
    if (form.amount === "" || isNaN(Number(form.amount))) return toast.error("Enter the cash at hand.");
    if (!form.as_of_date) return toast.error("Enter the date the balance was taken.");
    if (duplicate) return toast.error("This office already has an opening balance for that project and currency. Edit it instead.");
    try {
      await save.mutateAsync(form);
      toast.success(form.id ? "Opening balance updated" : "Opening balance saved");
      setOpen(false);
    } catch (e: any) {
      toast.error(apiErrorMessage(e, "Could not save the opening balance"));
    }
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await remove.mutateAsync(toDelete.id);
      toast.success("Opening balance removed");
    } catch (e: any) {
      toast.error(apiErrorMessage(e, "Could not remove the opening balance"));
    } finally {
      setToDelete(null);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.location_name, r.project_name, r.project_code, r.currency].some((v) => (v || "").toLowerCase().includes(q)));
  }, [rows, search]);

  const totals = useMemo(() => rows.reduce<Record<string, number>>((acc, r) => {
    acc[r.currency] = (acc[r.currency] || 0) + Number(r.amount || 0);
    return acc;
  }, {}), [rows]);

  const columns: ColumnDef<OfficeOpeningBalance>[] = [
    { header: "Office", accessorKey: "location_name" },
    {
      header: "Project",
      accessorKey: "project_name",
      cell: ({ row }) => (
        <div>
          <p className="font-medium">{row.original.project_code}</p>
          <p className="text-xs text-gray-500">{row.original.project_name}</p>
        </div>
      ),
    },
    {
      header: "Cash at hand",
      accessorKey: "amount",
      cell: ({ row }) => <span className="font-medium">{money(row.original.amount, row.original.currency)}</span>,
    },
    { header: "As of", accessorKey: "as_of_date", cell: ({ row }) => fmtDate(row.original.as_of_date) },
    { header: "Notes", accessorKey: "notes", cell: ({ row }) => <span className="text-gray-600">{row.original.notes || "—"}</span> },
    {
      header: "",
      id: "actions",
      cell: ({ row }) => (
        <div className="flex justify-end gap-1">
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); startEdit(row.original); }} aria-label="Edit">
            <Pencil className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); setToDelete(row.original); }} aria-label="Remove">
            <Trash2 className="h-4 w-4 text-red-600" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <BreadcrumbCard list={breadcrumbs} />

      <div className="flex justify-end gap-3">
        <Button className="flex gap-2 py-6" onClick={startAdd}>
          <AddSquareIcon />
          New Opening Balance
        </Button>
      </div>

      <Card className="space-y-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold">Office opening balances</h2>
            <p className="text-sm text-gray-600">
              Cash each office held for a project on the date the ERP started tracking it. Transfers and payments
              before that date are not counted again. Entered by Finance.
            </p>
          </div>
          <Input className="md:w-72" placeholder="Search office or project" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        {Object.keys(totals).length > 0 && (
          <div className="flex flex-wrap gap-4 text-sm">
            {Object.entries(totals).map(([cur, total]) => (
              <span key={cur} className="rounded-md border border-gray-200 px-3 py-2">
                Total opening cash ({cur}): <b>{money(total, cur)}</b>
              </span>
            ))}
          </div>
        )}

        {isError ? (
          <p className="text-sm text-red-700">Couldn&apos;t load the opening balances. Refresh to try again.</p>
        ) : (
          <DataTable data={filtered} columns={columns} isLoading={isLoading} />
        )}
        {!isLoading && !isError && rows.length === 0 && (
          <p className="text-center text-sm text-gray-500">
            No opening balances yet. Add one for each office and project that already held money.
          </p>
        )}
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{form.id ? "Edit opening balance" : "New opening balance"}</DialogTitle>
            <DialogDescription>The office&apos;s cash at hand for this project on the cut-off date.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-2">
              <Label>Office *</Label>
              <Select value={form.location} onValueChange={(v) => set("location", v)} disabled={!!form.id}>
                <SelectTrigger><SelectValue placeholder="Choose the office" /></SelectTrigger>
                <SelectContent>
                  {(options?.offices || []).map((o) => <SelectItem key={o.id} value={o.id}>{o.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Project *</Label>
              <Select value={form.project} onValueChange={(v) => set("project", v)} disabled={!!form.id}>
                <SelectTrigger><SelectValue placeholder="Choose the project" /></SelectTrigger>
                <SelectContent>
                  {(options?.projects || []).map((p) => <SelectItem key={p.id} value={p.id}>{p.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Currency</Label>
                <Select value={form.currency} onValueChange={(v) => set("currency", v)} disabled={!!form.id}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CURRENCIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>As of *</Label>
                <Input type="date" value={form.as_of_date} onChange={(e) => set("as_of_date", e.target.value)} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Cash at hand ({form.currency}) *</Label>
              <Input type="number" step="0.01" value={form.amount} onChange={(e) => set("amount", e.target.value)} placeholder="0.00" />
              <p className="text-xs text-gray-500">Enter a negative amount if the office was already overspent.</p>
            </div>
            <div className="space-y-2">
              <Label>Notes</Label>
              <Textarea rows={2} value={form.notes} onChange={(e) => set("notes", e.target.value)}
                        placeholder="e.g. from the bank statement of 30 Nov 2026" />
            </div>
            {duplicate && (
              <p className="rounded-md border border-yellow-200 bg-yellow-50 p-2 text-sm text-yellow-800">
                This office already has an opening balance for that project and currency. Edit it instead.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={submit} disabled={save.isPending || duplicate}>
              {save.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this opening balance?</AlertDialogTitle>
            <AlertDialogDescription>
              {toDelete ? `${toDelete.location_name}, ${toDelete.project_code}: ${money(toDelete.amount, toDelete.currency)}. ` : ""}
              The office&apos;s cash at hand will be recalculated without it, counting all earlier transfers and payments.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete} className="bg-red-600 hover:bg-red-700">Remove</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
