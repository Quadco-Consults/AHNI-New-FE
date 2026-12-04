"use client";

/**
 * A button that, when the current user may not use it, stays visible but disabled and says why
 * (on hover, and optionally underneath). Finance approvals are tied to named people, so hiding the
 * button would leave users guessing what is holding a document up.
 */
import * as React from "react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = ButtonProps & {
  /** Why the action is not available. When set, the button is disabled. */
  blockedReason?: string | null;
  /** Show the reason as text under the button, not only on hover. */
  showReason?: boolean;
};

export default function GuardedButton({ blockedReason, showReason, disabled, className, title, ...rest }: Props) {
  const blocked = !!blockedReason;
  const button = (
    <Button
      {...rest}
      className={className}
      disabled={disabled || blocked}
      title={blocked ? undefined : title}
      aria-disabled={disabled || blocked}
    />
  );
  if (!blocked) return button;
  return (
    <span className={cn("inline-flex flex-col gap-1", showReason ? "items-start" : "")} title={blockedReason || undefined}>
      {/* disabled buttons get no pointer events, so the wrapper carries the hover text */}
      <span className="inline-flex cursor-not-allowed">{button}</span>
      {showReason && <span className="max-w-xs text-xs text-muted-foreground">{blockedReason}</span>}
    </span>
  );
}
