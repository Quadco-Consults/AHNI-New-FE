"use client";

import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import SearchIcon from "@/components/icons/SearchIcon";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useGetAllProjects } from "@/features/projects/controllers/projectController";
import { projectIdsFrom } from "./ProjectAssignmentFields";

type Staff = { id: string; name: string; record: any };

/**
 * HR → Workforce Database → ⋯ → Assign Projects.
 * Saves only the staff member's projects and main project.
 */
const AssignProjectsDialog = ({ staff, onClose }: { staff: Staff | null; onClose: () => void }) => {
  const qc = useQueryClient();
  const { data: projectsData, isLoading } = useGetAllProjects({ page: 1, size: 1000, search: "" });
  const projects: { id: string; title: string; project_id?: string; status?: string }[] = useMemo(
    () => (projectsData as any)?.data?.results || (projectsData as any)?.results || [],
    [projectsData]
  );

  const [selected, setSelected] = useState<string[]>([]);
  const [main, setMain] = useState("");
  const [search, setSearch] = useState("");

  // Start from the staff member's current projects each time the dialog opens.
  useEffect(() => {
    if (!staff) return;
    const { assigned, main: currentMain } = projectIdsFrom(staff.record);
    const list = currentMain && !assigned.includes(currentMain) ? [...assigned, currentMain] : assigned;
    setSelected(list);
    setMain(currentMain || list[0] || "");
    setSearch("");
  }, [staff]);

  // Main project is always one of the selected ones.
  useEffect(() => {
    if (!selected.includes(main)) setMain(selected[0] || "");
  }, [selected, main]);

  const toggle = (id: string) =>
    setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]));

  const shown = projects.filter((p) =>
    `${p.title} ${p.project_id || ""}`.toLowerCase().includes(search.trim().toLowerCase())
  );
  const titleOf = (id: string) => projects.find((p) => String(p.id) === id)?.title || "Project";

  const save = useMutation({
    mutationFn: async () => {
      const res = await AxiosWithToken.post(`/hr/employees/${staff!.id}/assign-projects/`, {
        projects: selected,
        main_project: main || null,
      });
      return res.data;
    },
    onSuccess: () => {
      toast.success(`Projects updated for ${staff?.name}`);
      qc.invalidateQueries({ queryKey: ["employee-onboardings"] });
      qc.invalidateQueries({ queryKey: ["employee-onboarding"] });
      onClose();
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || "The projects couldn't be saved."),
  });

  return (
    <Dialog open={!!staff} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className='max-w-xl'>
        <DialogHeader>
          <DialogTitle>Assign Projects</DialogTitle>
          <DialogDescription>
            Choose the projects {staff?.name} works on, then their main project.
          </DialogDescription>
        </DialogHeader>

        <div className='space-y-4'>
          <span className='flex items-center w-full px-2 py-2 border rounded-lg'>
            <SearchIcon />
            <input
              className='ml-2 h-6 border-none bg-none focus:outline-none outline-none w-[100%]'
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              type='text'
              placeholder='Search projects...'
              aria-label='Search projects'
            />
          </span>

          <div className='max-h-64 overflow-y-auto rounded-lg border divide-y'>
            {isLoading ? (
              <p className='p-3 text-sm text-gray-500'>Loading projects...</p>
            ) : shown.length === 0 ? (
              <p className='p-3 text-sm text-gray-500'>No projects match.</p>
            ) : (
              shown.map((p) => {
                const id = String(p.id);
                return (
                  <label key={id} className='flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-gray-50'>
                    <Checkbox checked={selected.includes(id)} onCheckedChange={() => toggle(id)} />
                    <span className='flex-1 text-sm'>
                      {p.title}
                      {p.project_id && <span className='ml-1 text-xs text-gray-500'>({p.project_id})</span>}
                    </span>
                    {p.status === "CLOSED" && <span className='text-xs text-gray-400'>Closed</span>}
                  </label>
                );
              })
            )}
          </div>

          <p className='text-sm text-gray-600'>
            {selected.length
              ? `Selected (${selected.length}): ${selected.map(titleOf).join(", ")}`
              : "No projects selected. Saving will remove all of this staff member's projects."}
          </p>

          <div className='space-y-2'>
            <Label>Main Project</Label>
            <Select value={main} onValueChange={setMain} disabled={!selected.length}>
              <SelectTrigger aria-label='Main project'>
                <SelectValue placeholder='Select projects first' />
              </SelectTrigger>
              <SelectContent>
                {selected.map((id) => (
                  <SelectItem key={id} value={id}>
                    {titleOf(id)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <DialogFooter>
          <Button variant='outline' onClick={onClose} disabled={save.isPending}>
            Cancel
          </Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending || !staff}>
            {save.isPending ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default AssignProjectsDialog;
