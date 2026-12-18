"use client";

/** A button that builds and downloads a PDF (score sheets, member evaluations...), with a busy state and an error toast. */
import { useState } from "react";
import { toast } from "sonner";
import { Download, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function PdfDownloadButton({
  label,
  make,
  size = "sm",
  variant = "outline",
  className,
}: {
  label: string;
  make: () => Promise<void>;
  size?: "sm" | "default";
  variant?: "outline" | "default" | "ghost";
  className?: string;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      type="button"
      size={size}
      variant={variant}
      disabled={busy}
      className={cn("whitespace-nowrap", className)}
      onClick={async (e) => {
        e.stopPropagation();
        setBusy(true);
        try {
          await make();
        } catch (err: any) {
          toast.error(err?.message || "The document couldn't be created.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Download className="mr-1 h-4 w-4" />}
      {label}
    </Button>
  );
}
