"use client";

/** Searchable project chooser (award code and title). */
import { useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

export type ProjectOption = { id: string; project_id?: string; title?: string };

export const projectName = (p?: ProjectOption | null) =>
  p ? [p.title, p.project_id && p.project_id !== p.title ? `(${p.project_id})` : ""].filter(Boolean).join(" ") : "";

export default function ProjectPicker({ projects, value, onChange, loading }: {
  projects: ProjectOption[]; value: string; onChange: (id: string) => void; loading?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = projects.find((p) => String(p.id) === value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" role="combobox" aria-expanded={open} className="w-full justify-between font-normal">
          <span className="truncate">{current ? projectName(current) : loading ? "Loading projects..." : "Choose a project (award)"}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[320px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search by award code or name" />
          <CommandList>
            <CommandEmpty>No project matches.</CommandEmpty>
            {projects.map((p) => (
              <CommandItem key={p.id} value={`${p.project_id || ""} ${p.title || ""} ${p.id}`}
                           onSelect={() => { onChange(String(p.id)); setOpen(false); }}>
                <Check className={`mr-2 h-4 w-4 ${String(p.id) === value ? "opacity-100" : "opacity-0"}`} />
                <span className="flex flex-col">
                  <span>{p.title || p.project_id}</span>
                  {p.project_id && <span className="text-xs text-gray-500">{p.project_id}</span>}
                </span>
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
