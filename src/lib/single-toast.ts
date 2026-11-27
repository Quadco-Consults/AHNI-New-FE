/**
 * One toast per action.
 *
 * A single click often fires several toasts: useApiManager shows the server's success message,
 * the screen shows its own, and a follow-up call or the error handler adds another. Every
 * toast.success / error / info / warning / message call made within a short burst now updates
 * ONE toast (Sonner replaces a toast in place when the id is reused) instead of stacking:
 *   - an identical message is ignored;
 *   - an error or warning always replaces a success/info (problems are never hidden);
 *   - a success never replaces an error shown in the same burst;
 *   - a generic "Operation completed successfully." never replaces a specific message.
 * Calls that pass their own `id` (loading -> success flows, toast.promise) are left alone.
 */
import { toast } from "sonner";

const BURST_MS = 1500;
const KINDS = ["message", "info", "success", "warning", "error"] as const;
type Kind = (typeof KINDS)[number];
const RANK: Record<Kind, number> = { message: 0, info: 1, success: 2, warning: 3, error: 3 };
const GENERIC = /^(operation (completed|was) successful(ly)?\.?|success(ful)?\.?|done\.?|ok\.?)$/i;

type Burst = { id: string; kind: Kind; text: string | null; generic: boolean; at: number };

export function makeSingleToast(target: any, now: () => number = Date.now) {
  if (target.__singleToast) return target;
  let burst: Burst | null = null;
  let seq = 0;

  for (const kind of KINDS) {
    const original = target[kind];
    if (typeof original !== "function") continue;
    target[kind] = (message: unknown, data?: Record<string, unknown>) => {
      if (data && data.id !== undefined) return original.call(target, message, data);

      const text = typeof message === "string" ? message.trim() : null;
      const generic = !!text && GENERIC.test(text);
      const t = now();

      if (burst && t - burst.at < BURST_MS) {
        burst.at = t; // keep the burst open while calls keep coming
        if (text !== null && text === burst.text) return burst.id;
        const weaker = RANK[kind] < RANK[burst.kind];
        const vaguer = generic && !burst.generic && RANK[kind] <= RANK[burst.kind];
        if (weaker || vaguer) return burst.id;
        burst = { ...burst, kind, text, generic };
        return original.call(target, message, { ...data, id: burst.id });
      }

      burst = { id: `app-toast-${++seq}`, kind, text, generic, at: t };
      return original.call(target, message, { ...data, id: burst.id });
    };
  }
  target.__singleToast = true;
  return target;
}

makeSingleToast(toast);

// Dev only: lets you try the rule from the browser console (window.__appToast.success("…")).
if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") (window as any).__appToast = toast;
