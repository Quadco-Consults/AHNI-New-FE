"use client";

/**
 * In-app replacement for window.confirm().
 *
 *   if (!(await confirmDialog({ title: "Publish test?", description: "…" }))) return;
 *
 * window.confirm()/alert() open a native browser dialog that freezes the page (and
 * blocks automation/testing) until answered. This renders a styled AlertDialog
 * instead and resolves a Promise with true (confirm) / false (cancel).
 * <ConfirmDialogHost /> is mounted once in app/providers.tsx.
 */

import * as React from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

export interface ConfirmOptions {
  title: string;
  description?: React.ReactNode;
  confirmText?: string;
  cancelText?: string;
  /** Red confirm button for destructive actions */
  destructive?: boolean;
  /** Only an OK button (replacement for alert()) */
  alertOnly?: boolean;
}

type Pending = ConfirmOptions & { resolve: (ok: boolean) => void };

let enqueue: ((p: Pending) => void) | null = null;

export function confirmDialog(options: ConfirmOptions): Promise<boolean> {
  return new Promise(resolve => {
    if (enqueue) enqueue({ ...options, resolve });
    // Host not mounted (shouldn't happen): fall back to the native dialog.
    else resolve(typeof window !== "undefined" ? window.confirm(options.title) : false);
  });
}

/** Replacement for alert(): a single OK button. */
export function alertDialog(title: string, description?: React.ReactNode) {
  return confirmDialog({ title, description, alertOnly: true, confirmText: "OK" });
}

export default function ConfirmDialogHost() {
  const [queue, setQueue] = React.useState<Pending[]>([]);
  const current = queue[0];

  React.useEffect(() => {
    enqueue = p => setQueue(q => [...q, p]);
    return () => {
      enqueue = null;
    };
  }, []);

  const close = (ok: boolean) => {
    current?.resolve(ok);
    setQueue(q => q.slice(1));
  };

  return (
    <AlertDialog open={!!current} onOpenChange={open => !open && close(false)}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{current?.title}</AlertDialogTitle>
          {current?.description && <AlertDialogDescription>{current.description}</AlertDialogDescription>}
        </AlertDialogHeader>
        <AlertDialogFooter>
          {!current?.alertOnly && (
            <AlertDialogCancel onClick={() => close(false)}>{current?.cancelText ?? "Cancel"}</AlertDialogCancel>
          )}
          <AlertDialogAction
            onClick={() => close(true)}
            className={cn(current?.destructive && "bg-red-600 hover:bg-red-700")}
          >
            {current?.confirmText ?? "Confirm"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
