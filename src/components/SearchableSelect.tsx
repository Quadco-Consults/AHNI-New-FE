"use client";

import * as React from "react";
import { Check, ChevronsUpDown } from "lucide-react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";

export interface SearchableOption {
  value: string;
  label: string;
  /** second line, e.g. a code, position or remaining budget */
  hint?: string;
  /** shown greyed out with this reason, not selectable */
  disabledReason?: string;
}

interface Props {
  value?: string | null;
  onChange: (value: string) => void;
  options: SearchableOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  disabled?: boolean;
  loading?: boolean;
  id?: string;
  className?: string;
}

/**
 * A dropdown with a search box, for long lists (projects, locations, facilities, people, trips).
 * Plain selects could not be searched or even scrolled with the mouse wheel.
 */
export default function SearchableSelect({
  value, onChange, options, placeholder = "Select...", searchPlaceholder = "Type to search...",
  emptyText = "Nothing matches", disabled, loading, id, className,
}: Props) {
  const [open, setOpen] = React.useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          id={id}
          type="button"
          variant="outline"
          role="combobox"
          aria-expanded={open}
          disabled={disabled}
          className={cn("w-full justify-between font-normal h-auto min-h-10 py-2 text-left", !selected && "text-muted-foreground", className)}
        >
          <span className="flex flex-col items-start truncate">
            <span className="truncate">{loading ? "Loading..." : selected ? selected.label : placeholder}</span>
            {selected?.hint && <span className="text-xs text-gray-500 truncate">{selected.hint}</span>}
          </span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] min-w-[280px] p-0" align="start">
        <Command
          filter={(itemValue, search) => (itemValue.toLowerCase().includes(search.toLowerCase()) ? 1 : 0)}
        >
          <CommandInput placeholder={searchPlaceholder} />
          <CommandList className="max-h-72">
            <CommandEmpty>{emptyText}</CommandEmpty>
            <CommandGroup>
              {options.map((o) => (
                <CommandItem
                  key={o.value}
                  value={`${o.label} ${o.hint || ""} ${o.value}`}
                  disabled={!!o.disabledReason}
                  onSelect={() => {
                    if (o.disabledReason) return;
                    onChange(o.value);
                    setOpen(false);
                  }}
                  className={cn("flex items-start gap-2", o.disabledReason && "opacity-50")}
                >
                  <Check className={cn("mt-0.5 h-4 w-4 shrink-0", value === o.value ? "opacity-100" : "opacity-0")} />
                  <span className="flex flex-col">
                    <span>{o.label}</span>
                    {(o.hint || o.disabledReason) && (
                      <span className="text-xs text-gray-500">{o.disabledReason || o.hint}</span>
                    )}
                  </span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
