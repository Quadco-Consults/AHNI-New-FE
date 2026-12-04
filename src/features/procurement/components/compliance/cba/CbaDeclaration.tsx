"use client";

/**
 * The non-disclosure and conflict-of-interest declaration each evaluator of a CBA signs before
 * evaluating bids (Manual 4.5.1, 4.14, 4.22), and the gate that keeps a committee member's
 * evaluation closed until it is signed (backend: compliance_service.evaluation_start_problems).
 */
import { useState } from "react";
import { toast } from "sonner";
import { FileSignature, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { LoadingSpinner } from "@/components/Loading";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  committeeSizeProblem,
  problemsOf,
  useCbaCompliance,
  useCbaDeclarations,
  useProcurementRole,
  useSignCbaDeclaration,
} from "@/features/procurement/controllers/complianceController";
import { Field, PolicyProblems } from "../ComplianceUi";

export function DeclarationForm({ cbaId, onSigned, defaultName }: { cbaId: string; onSigned?: () => void; defaultName?: string }) {
  const sign = useSignCbaDeclaration(cbaId);
  const [agrees, setAgrees] = useState(false);
  const [conflict, setConflict] = useState(false);
  const [details, setDetails] = useState("");
  const [signature, setSignature] = useState(defaultName || "");
  const [problems, setProblems] = useState<string[]>([]);

  const reason = !agrees
    ? "Agree to keep the bids and the evaluation confidential to sign (Manual 4.14)."
    : conflict && !details.trim()
    ? "Describe the conflict of interest so management can replace you on the committee (Manual 4.14 b)."
    : !signature.trim()
    ? "Type your full name as your signature."
    : null;

  const onSign = async () => {
    setProblems([]);
    try {
      await sign.mutateAsync({
        agrees_confidentiality: agrees,
        has_conflict: conflict,
        conflict_details: conflict ? details.trim() : "",
        signature: signature.trim(),
      });
      toast.success(conflict ? "Declaration recorded. You declared a conflict of interest; management will replace you on the committee." : "Declaration signed.");
      onSigned?.();
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  return (
    <div className="space-y-4 text-sm">
      <PolicyProblems problems={problems} title="The declaration was not recorded" />
      <div className="rounded-md border border-gray-200 bg-gray-50 p-3 leading-6 text-gray-700">
        I will not disclose the bids received, the evaluation or the committee&apos;s deliberations to anyone outside the
        procurement process, and I will tell management at once if I have, or come to have, a personal, family or financial
        interest in any bidder (Manual 4.5.1, 4.14, 4.22).
      </div>
      <label className="flex items-start gap-3">
        <Checkbox checked={agrees} onCheckedChange={(v) => setAgrees(!!v)} className="mt-0.5" />
        <span>I agree to keep the bids, the evaluation and the deliberations confidential.</span>
      </label>
      <label className="flex items-start gap-3">
        <Checkbox checked={conflict} onCheckedChange={(v) => setConflict(!!v)} className="mt-0.5" />
        <span>I have a personal, family or financial interest in one of the bidders.</span>
      </label>
      {conflict && (
        <Field label="Describe the conflict" required help="A member with a conflict is replaced on the committee (Manual 4.14 b).">
          <Textarea rows={3} value={details} onChange={(e) => setDetails(e.target.value)} />
        </Field>
      )}
      <Field label="Signature (your full name)" required>
        <Input value={signature} onChange={(e) => setSignature(e.target.value)} />
      </Field>
      <div className="flex flex-col items-end gap-1">
        <Button onClick={onSign} disabled={!!reason || sign.isPending}>
          {sign.isPending ? "Signing..." : "Sign declaration"}
        </Button>
        {reason && <span className="text-xs text-gray-500">{reason}</span>}
      </div>
    </div>
  );
}

export function DeclarationDialog({
  cbaId,
  open,
  onOpenChange,
  defaultName,
}: {
  cbaId: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
  defaultName?: string;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>Non-disclosure and conflict-of-interest declaration</DialogTitle>
          <DialogDescription>Each evaluator signs before evaluating the bids.</DialogDescription>
        </DialogHeader>
        <DeclarationForm cbaId={cbaId} defaultName={defaultName} onSigned={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

/**
 * Wrap a committee member's evaluation screen: until the member has signed the declaration (and
 * the committee has the size the band requires) the evaluation stays closed and the declaration
 * form is shown instead. People who are not evaluators of this CBA see the children unchanged;
 * the backend refuses them anyway.
 */
export function DeclarationGate({ cbaId, children, className }: { cbaId?: string; children: React.ReactNode; className?: string }) {
  const role = useProcurementRole();
  const { data: rows, isLoading } = useCbaDeclarations(cbaId);
  const { data: compliance, isLoading: loadingCompliance } = useCbaCompliance(cbaId);
  if (!cbaId) return <>{children}</>;
  if (isLoading || loadingCompliance || role.isLoading) return <LoadingSpinner />;
  const mine = rows?.find((r) => r.user === role.userId);
  if (!mine) return <>{children}</>;
  const sizeProblem = committeeSizeProblem(compliance);
  if (mine.signed && !mine.has_conflict && !sizeProblem) return <>{children}</>;

  return (
    <div className={`space-y-4 ${className || ""}`}>
      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <Lock size={20} className="mt-0.5 shrink-0 text-amber-700" />
        <div className="text-sm text-amber-900">
          <p className="font-semibold">Your evaluation is not open yet</p>
          <p className="mt-1">
            {mine.has_conflict
              ? "You declared a conflict of interest on this procurement. You must be replaced on the committee and cannot evaluate these bids (Manual 4.14 b)."
              : !mine.signed
              ? "Sign the non-disclosure and conflict-of-interest declaration below before you evaluate the bids (Manual 4.5.1, 4.14, 4.22)."
              : "The procurement committee is not yet constituted as the manual requires."}
          </p>
        </div>
      </div>
      {sizeProblem && <PolicyProblems problems={[sizeProblem]} title="Committee size" tone="warning" />}
      {!mine.signed && !mine.has_conflict && (
        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <h3 className="mb-3 flex items-center gap-2 text-base font-semibold text-gray-900">
            <FileSignature size={18} /> Non-disclosure and conflict-of-interest declaration
          </h3>
          <DeclarationForm cbaId={cbaId} defaultName={role.name} />
        </div>
      )}
    </div>
  );
}
