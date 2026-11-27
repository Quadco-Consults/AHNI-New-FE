"use client";

/**
 * Field help lookup for the ⓘ InfoTips.
 *
 * Shared form fields (FormInput, FormSelect, FormTextArea, FormRadio, FormCombobox,
 * FormMultiSelect, FormCheckBox) look up help by their react-hook-form `name` when no
 * explicit `info` prop is passed. Help maps live in src/content/fieldHelp/<module>.ts and
 * are loaded per route by <RouteFieldHelpProvider> (mounted in the dashboard layout), so a
 * form gets ⓘ help without any code change.
 *
 * Precedence: explicit `info` prop > nearest <FieldHelpProvider> > route module map.
 * Pass `info={false}` on a field to suppress help.
 */

import * as React from "react";
import { usePathname } from "next/navigation";
import type { InfoContent } from "@/components/ui/info-tip";
import { fieldHelpRegistry } from "@/content/fieldHelp";

export type FieldHelpMap = Record<string, InfoContent>;

const FieldHelpContext = React.createContext<FieldHelpMap | null>(null);

/** Provide (or override) help for a subtree. Nested providers merge, inner wins. */
export function FieldHelpProvider({ help, children }: { help: FieldHelpMap; children: React.ReactNode }) {
  const parent = React.useContext(FieldHelpContext);
  const merged = React.useMemo(() => (parent ? { ...parent, ...help } : help), [parent, help]);
  return <FieldHelpContext.Provider value={merged}>{children}</FieldHelpContext.Provider>;
}

/** Normalise array paths so `items.3.quantity` / `items[3].quantity` match `items.*.quantity`. */
export function normaliseFieldName(name: string): string {
  // handles items.3.x, items[3].x and items.[3].x
  return name.replace(/\.?\[(\d+)\]/g, ".$1").replace(/\.\d+(?=\.|$)/g, ".*");
}

/** Help for a field name from the nearest provider, or undefined. */
export function useFieldHelp(name?: string): InfoContent | undefined {
  const map = React.useContext(FieldHelpContext);
  if (!map || !name) return undefined;
  return map[name] ?? map[normaliseFieldName(name)];
}

/** Resolve a field's help: explicit prop wins, `false` suppresses, else lookup by name. */
export function useResolvedHelp(name: string | undefined, info: InfoContent | false | undefined) {
  const fromContext = useFieldHelp(name);
  if (info === false) return undefined;
  return info ?? fromContext;
}

/**
 * Loads the help map for the current route (longest matching prefix in the registry)
 * and provides it. Each module's help file is code-split and only loaded on its pages.
 */
export function RouteFieldHelpProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "";
  const entry = React.useMemo(
    () =>
      fieldHelpRegistry
        .filter(e => pathname === e.prefix || pathname.startsWith(e.prefix + "/"))
        .sort((a, b) => b.prefix.length - a.prefix.length)[0],
    [pathname]
  );
  const [loaded, setLoaded] = React.useState<{ prefix: string; map: FieldHelpMap } | null>(null);

  React.useEffect(() => {
    if (!entry || loaded?.prefix === entry.prefix) return;
    let cancelled = false;
    entry
      .load()
      .then(map => {
        if (!cancelled) setLoaded({ prefix: entry.prefix, map });
      })
      .catch(() => {
        // help is optional — never break the page
      });
    return () => {
      cancelled = true;
    };
  }, [entry, loaded?.prefix]);

  const map = entry && loaded?.prefix === entry.prefix ? loaded.map : EMPTY;
  // Always render the provider so the tree shape never changes when help loads
  // (otherwise the whole page would remount and lose form state).
  return <FieldHelpProvider help={map}>{children}</FieldHelpProvider>;
}

const EMPTY: FieldHelpMap = {};
