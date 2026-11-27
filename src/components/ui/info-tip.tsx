"use client";

/**
 * InfoTip — the small ⓘ button that explains what a field or section expects
 * (OrangeHRM-style field help).
 *
 *  - Hover (mouse) previews it; click/tap pins it open (works on touch devices).
 *  - Keyboard: Tab to the ⓘ, Enter/Space to open, Escape to close.
 *  - Screen readers announce "More information about <label>".
 *
 * Usage:
 *   <InfoTip label="Partial Days" content={leaveHelp.partialDays} />
 *   <FieldLabel htmlFor="from" required info={leaveHelp.fromDate}>From Date</FieldLabel>
 *   <InfoHeading as="h2" info={leaveHelp.balances}>Your Leave Balances</InfoHeading>
 *   <FormInput name="tin" label="TIN" info={vendorHelp.tin} />   // shared form fields
 *
 * Keep help text in src/content/fieldHelp/<module>.ts so wording stays consistent.
 */

import * as React from "react";
import { Info } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Structured help: what to enter, an optional example and rules. */
export interface FieldHelp {
  text: string;
  example?: string;
  rules?: string[];
}

export type InfoContent = FieldHelp | React.ReactNode;

const isFieldHelp = (c: InfoContent): c is FieldHelp =>
  typeof c === "object" && c !== null && !React.isValidElement(c) && typeof (c as FieldHelp).text === "string";

const HOVER_OPEN_DELAY = 150;
const HOVER_CLOSE_DELAY = 200;

interface InfoTipProps {
  content: InfoContent;
  /** Field / section name, used for the accessible label. */
  label?: string;
  side?: "top" | "right" | "bottom" | "left";
  align?: "start" | "center" | "end";
  className?: string;
}

export function InfoTip({ content, label, side = "top", align = "start", className }: InfoTipProps) {
  const [open, setOpen] = React.useState(false);
  const [pinned, setPinned] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout>>();

  const clear = () => timer.current && clearTimeout(timer.current);
  React.useEffect(() => clear, []);

  const hoverOpen = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return; // touch uses tap
    clear();
    timer.current = setTimeout(() => setOpen(true), HOVER_OPEN_DELAY);
  };
  const hoverClose = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || pinned) return;
    clear();
    timer.current = setTimeout(() => setOpen(false), HOVER_CLOSE_DELAY);
  };

  return (
    <Popover
      open={open}
      onOpenChange={next => {
        // Radix calls this on outside click / Escape (close) and trigger click (toggle)
        clear();
        setOpen(next);
        if (!next) setPinned(false);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label={label ? `More information about ${label}` : "More information"}
          className={cn(
            "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors",
            "hover:text-blue-600 focus-visible:text-blue-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1",
            open && "text-blue-600",
            className
          )}
          onPointerEnter={hoverOpen}
          onPointerLeave={hoverClose}
          onClick={e => {
            // Don't let a click inside a <label> or form row do anything else
            e.preventDefault();
            e.stopPropagation();
            clear();
            if (open && !pinned) {
              setPinned(true); // hovered open → click pins it
              return;
            }
            setPinned(!open);
            setOpen(!open);
          }}
        >
          <Info className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </PopoverTrigger>
      <PopoverContent
        side={side}
        align={align}
        sideOffset={6}
        className="mr-0 w-72 max-w-[calc(100vw-2rem)] p-3 text-sm leading-relaxed"
        onOpenAutoFocus={e => e.preventDefault()} // keep focus on the field/trigger
        onPointerEnter={() => clear()}
        onPointerLeave={e => hoverClose(e as unknown as React.PointerEvent)}
      >
        {label && <p className="mb-1 font-semibold text-gray-900">{label}</p>}
        {isFieldHelp(content) ? (
          <div className="space-y-1.5 text-gray-700">
            <p>{content.text}</p>
            {content.rules && content.rules.length > 0 && (
              <ul className="list-disc space-y-0.5 pl-4 text-gray-600">
                {content.rules.map(r => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            )}
            {content.example && (
              <p className="rounded bg-gray-50 px-2 py-1 text-xs text-gray-600">
                <span className="font-medium text-gray-700">e.g.</span> {content.example}
              </p>
            )}
          </div>
        ) : (
          <div className="text-gray-700">{content}</div>
        )}
      </PopoverContent>
    </Popover>
  );
}

/** Label + optional required star + optional ⓘ. Drop-in for shadcn <Label>. */
export function FieldLabel({
  htmlFor,
  children,
  info,
  infoLabel,
  required,
  className,
}: {
  htmlFor?: string;
  children: React.ReactNode;
  info?: InfoContent;
  /** Name for the ⓘ (screen readers + popover title) when children isn't plain text. */
  infoLabel?: string;
  required?: boolean;
  className?: string;
}) {
  // Margin classes belong on the row, not the label — otherwise the ⓘ is centred
  // on the label *plus* its margin and sits low (e.g. className="mb-2 block").
  const tokens = (className ?? "").split(/\s+/).filter(Boolean);
  const isMargin = (t: string) => /^-?m[trblxy]?-/.test(t.replace(/^[a-z0-9]+:/, ""));
  const wrapperMargin = tokens.filter(isMargin).join(" ");
  const labelClass = tokens.filter(t => !isMargin(t)).join(" ");

  return (
    <div className={cn("flex items-center gap-1", wrapperMargin)}>
      <Label htmlFor={htmlFor} className={labelClass || undefined}>
        {children}
        {required && (
          <span className="ml-0.5 text-red-500" aria-hidden="true">
            *
          </span>
        )}
      </Label>
      {info && <InfoTip content={info} label={infoLabel ?? (typeof children === "string" ? children : undefined)} />}
    </div>
  );
}

/** Heading (section title / table header text) with an optional ⓘ. */
export function InfoHeading({
  as: Tag = "h2",
  children,
  info,
  className,
}: {
  as?: "h1" | "h2" | "h3" | "h4" | "span";
  children: React.ReactNode;
  info?: InfoContent;
  className?: string;
}) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <Tag className={className}>{children}</Tag>
      {info && <InfoTip content={info} label={typeof children === "string" ? children : undefined} />}
    </span>
  );
}
