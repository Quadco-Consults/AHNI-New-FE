"use client";

/** Searchable list of one project's classes; pick one (or clear the class). */
import { useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ChargeClass, componentName, fetchClasses } from "./classApi";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projectId: string;
  title?: string;
  description?: string;
  currentId?: string | null;
  saving?: boolean;
  allowClear?: boolean;
  onPick: (cls: ChargeClass | null) => void;
};

export default function ClassPickerDialog({
  open, onOpenChange, projectId, title = "Choose the class", description, currentId, saving, allowClear = true, onPick,
}: Props) {
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<ChargeClass[]>([]);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState("");

  useEffect(() => {
    if (!open || !projectId) return;
    let alive = true;
    setLoading(true);
    const t = setTimeout(() => {
      fetchClasses(projectId, search, 100)
        .then((r) => { if (alive) { setRows(r); setFailed(""); } })
        .catch(() => { if (alive) { setRows([]); setFailed("The classes could not be loaded."); } })
        .finally(() => alive && setLoading(false));
    }, 250);
    return () => { alive = false; clearTimeout(t); };
  }, [open, projectId, search]);

  useEffect(() => { if (!open) setSearch(""); }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>
            {description || "Only this project's classes are listed. Search by code (for example ODC/1.10), office or name."}
          </DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input autoFocus className="pl-9" placeholder="Search classes by code, office or name"
                 value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="max-h-[50vh] overflow-y-auto rounded-md border">
          {!projectId && <p className="p-4 text-sm text-gray-500">This record has no project, so no class can be chosen.</p>}
          {projectId && loading && rows.length === 0 && <p className="p-4 text-sm text-gray-500">Loading classes...</p>}
          {projectId && failed && <p className="p-4 text-sm text-red-600">{failed}</p>}
          {projectId && !loading && !failed && rows.length === 0 && (
            <p className="p-4 text-sm text-gray-500">
              {search ? `No class matches "${search}".` : "This project has no classes yet. Add them under Finance > Project Budget Lines."}
            </p>
          )}
          {rows.map((c) => {
            const current = currentId && String(currentId) === String(c.id);
            return (
              <button key={c.id} type="button" disabled={saving}
                      onClick={() => onPick(c)}
                      className={`flex w-full items-start justify-between gap-3 border-b px-3 py-2 text-left text-sm last:border-b-0 hover:bg-gray-50 disabled:opacity-50 ${current ? "bg-blue-50" : ""}`}>
                <span>
                  <span className="font-mono font-medium">{c.code}</span>
                  <span className="ml-2 text-xs text-gray-500">{componentName(c.component)}</span>
                  <span className="block text-xs text-gray-600">{c.label}</span>
                  {c.description && <span className="block text-xs text-gray-500">{c.description}</span>}
                </span>
                {current && <span className="shrink-0 text-xs font-medium text-blue-700">Current</span>}
              </button>
            );
          })}
          {rows.length >= 100 && <p className="p-2 text-center text-xs text-gray-500">Showing the first 100. Search to narrow the list.</p>}
        </div>
        <DialogFooter className="gap-2 sm:justify-between">
          {allowClear && currentId ? (
            <Button type="button" variant="outline" disabled={saving} onClick={() => onPick(null)}>Remove the class</Button>
          ) : <span />}
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
