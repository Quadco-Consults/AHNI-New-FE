"use client";

import { useState } from "react";
import Link from "next/link";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import BlacklistVendorModal from "@/features/procurement/components/modals/BlacklistVendorModal";

/**
 * What the person looking at an evaluation can do now (Manual 4.20): a named evaluator scores it, a
 * named supervisor decides retain / on probation / barred, and a barred supplier can be dropped.
 * Hidden when the form is printed or saved as PDF.
 */

const me = (): string | null => {
  try {
    const u = JSON.parse(localStorage.getItem("user") || "null");
    return u?.id ? String(u.id) : null;
  } catch {
    return null;
  }
};
const named = (list: any[] | undefined, id: string | null) =>
  !!id && (list || []).some((p: any) => String(p?.user_id ?? p?.id ?? p) === id);

const CHOICES = [
  { value: "RETAIN", label: "Retain" },
  { value: "ON_PROBATION", label: "On probation" },
  { value: "BARRED", label: "Barred (drop the supplier)" },
];

export default function EvaluationActions({ evaluation: ve }: { evaluation: any }) {
  const qc = useQueryClient();
  const userId = typeof window !== "undefined" ? me() : null;
  const [decision, setDecision] = useState<string>(ve?.evaluator_recommendation || "RETAIN");
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [dropOpen, setDropOpen] = useState(false);

  const canScore = ve?.status === "PENDING" && named(ve?.evaluators, userId);
  const canDecide = ve?.status === "IN_PROGRESS" && named(ve?.supervisors, userId);
  const barred = ve?.status === "COMPLETED" && ve?.supervisor_recommendation === "BARRED";
  const differs = decision !== ve?.evaluator_recommendation;

  const decide = async () => {
    if (differs && !comment.trim()) {
      toast.error("Explain why you differ from the evaluator's recommendation.");
      return;
    }
    setBusy(true);
    try {
      await AxiosWithToken.post(`procurements/vendor-evaluation/${ve.id}/supervisor-review/`, { recommendation: decision, comment });
      toast.success("Decision recorded.");
      qc.invalidateQueries();
    } catch (e: any) {
      const d = e?.response?.data;
      toast.error(d?.detail || d?.comment || d?.recommendation || "The decision could not be recorded.");
    } finally {
      setBusy(false);
    }
  };

  if (!canScore && !canDecide && !barred && ve?.status !== "PENDING" && ve?.status !== "IN_PROGRESS") return null;

  return (
    <div className="mx-auto mb-4 max-w-[800px] rounded-lg border bg-white p-4 print:hidden" data-html2canvas-ignore>
      {canScore && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-700">You are an evaluator on this evaluation. Score the supplier on the six criteria.</p>
          <Link href={`/dashboard/procurement/vendor-performance/${ve.id}/form`}>
            <Button>Score the supplier</Button>
          </Link>
        </div>
      )}
      {!canScore && ve?.status === "PENDING" && (
        <p className="text-sm text-gray-600">Waiting for {(ve?.evaluators || []).map((p: any) => p?.name).filter(Boolean).join(", ") || "the evaluator"} to score the supplier.</p>
      )}
      {canDecide && (
        <div className="space-y-3">
          <p className="text-sm text-gray-700">
            The evaluator scored {Number(ve.total_score)} / {ve.max_score} and recommends{" "}
            <b>{CHOICES.find((c) => c.value === ve.evaluator_recommendation)?.label.replace(/ \(.*\)/, "") || "-"}</b>. Record your decision.
          </p>
          <div className="flex flex-wrap gap-4">
            {CHOICES.map((c) => (
              <label key={c.value} className="flex items-center gap-2 text-sm">
                <input type="radio" name="decision" checked={decision === c.value} onChange={() => setDecision(c.value)} />
                {c.label}
              </label>
            ))}
          </div>
          <textarea
            className="w-full rounded-md border p-2 text-sm"
            rows={2}
            placeholder={differs ? "Why you differ from the evaluator (required)" : "Comment (optional)"}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <Button onClick={decide} disabled={busy}>{busy ? "Saving..." : "Record decision"}</Button>
        </div>
      )}
      {!canDecide && ve?.status === "IN_PROGRESS" && (
        <p className="text-sm text-gray-600">Scored. Waiting for {(ve?.supervisors || []).map((p: any) => p?.name).filter(Boolean).join(", ") || "the supervisor"} to decide.</p>
      )}
      {barred && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-red-700">The supervisor barred this supplier. Drop it from AHNi&apos;s supplier list (Manual 4.20).</p>
          <Button variant="destructive" onClick={() => setDropOpen(true)}>Drop supplier</Button>
          <Dialog open={dropOpen} onOpenChange={setDropOpen}>
            <DialogContent>
              <BlacklistVendorModal vendorId={String(ve?.vendor?.vendor_id || ve?.vendor?.id || "")} vendorName={ve?.vendor?.name || ""} onClose={() => setDropOpen(false)} />
            </DialogContent>
          </Dialog>
        </div>
      )}
    </div>
  );
}
