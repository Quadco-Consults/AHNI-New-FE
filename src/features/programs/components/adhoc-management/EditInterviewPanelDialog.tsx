"use client";

/**
 * Change who sits on an ad hoc interview panel after it was scheduled. The server adds a pending score
 * for each new member and drops the pending score of anyone removed; scores already submitted stay.
 */
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useGetAllUsers } from "@/features/auth/controllers/userController";

type Member = { id: string; name: string };

export default function EditInterviewPanelDialog({
  interviewId,
  members,
  submittedIds,
  onSaved,
}: {
  interviewId: string;
  members: Member[];
  /** members who have already submitted a score (their score is kept even if removed) */
  submittedIds: string[];
  onSaved: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const { data, isLoading } = useGetAllUsers({ page: 1, size: 2000, enabled: open });

  const users = useMemo(() => {
    const all = ((data as any)?.data?.results ?? []) as any[];
    const staff = all.filter((u) => !["VENDOR", "SUPPLIER", "CONTRACTOR", "EXTERNAL", "PARTNER"].includes((u?.user_type || "").toUpperCase()));
    const q = search.trim().toLowerCase();
    const named = staff.map((u) => ({ id: u.id as string, name: `${u.first_name ?? ""} ${u.last_name ?? ""}`.trim() || u.email, email: u.email as string }));
    const hits = q ? named.filter((u) => `${u.name} ${u.email}`.toLowerCase().includes(q)) : named;
    // current members first
    return hits.sort((a, b) => Number(selected.includes(b.id)) - Number(selected.includes(a.id)) || a.name.localeCompare(b.name));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, search, open]);

  const openDialog = () => {
    setSelected(members.map((m) => m.id));
    setSearch("");
    setOpen(true);
  };

  const toggle = (id: string) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));

  const save = async () => {
    if (!selected.length) {
      toast.error("Keep at least one panel member.");
      return;
    }
    setSaving(true);
    try {
      await AxiosWithToken.patch(`programs/adhoc/interviews/${interviewId}/`, { committee_members: selected });
      toast.success("Interview panel updated.");
      setOpen(false);
      onSaved();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "The panel could not be updated.");
    } finally {
      setSaving(false);
    }
  };

  const removedWithScores = members.filter((m) => submittedIds.includes(m.id) && !selected.includes(m.id));

  return (
    <>
      <Button variant="outline" size="sm" onClick={openDialog}>
        Edit panel
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Interview panel</DialogTitle>
            <DialogDescription>
              Tick everyone who sits on this panel. New members can score the candidate straight away.
            </DialogDescription>
          </DialogHeader>
          <Input placeholder="Search staff by name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
          <div className="max-h-80 space-y-1 overflow-y-auto rounded-md border p-2">
            {isLoading && <p className="p-2 text-sm text-gray-500">Loading staff…</p>}
            {!isLoading && !users.length && <p className="p-2 text-sm text-gray-500">No staff match.</p>}
            {users.map((u) => (
              <label key={u.id} className="flex cursor-pointer items-center gap-3 rounded px-2 py-1.5 text-sm hover:bg-gray-50">
                <Checkbox checked={selected.includes(u.id)} onCheckedChange={() => toggle(u.id)} />
                <span className="flex-1">
                  {u.name}
                  <span className="block text-xs text-gray-500">{u.email}</span>
                </span>
                {submittedIds.includes(u.id) && <span className="text-xs text-green-700">scored</span>}
              </label>
            ))}
          </div>
          {removedWithScores.length > 0 && (
            <p className="text-xs text-amber-700">
              {removedWithScores.map((m) => m.name).join(", ")} already scored this candidate. Their score is kept.
            </p>
          )}
          <DialogFooter>
            <span className="mr-auto self-center text-sm text-gray-500">{selected.length} selected</span>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save panel"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
