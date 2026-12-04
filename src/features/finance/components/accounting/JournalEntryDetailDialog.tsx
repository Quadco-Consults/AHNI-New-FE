"use client";

/**
 * A journal entry with its approval (manual md 495, 555): the preparer submits a balanced draft
 * with the journal voucher and supporting documents, naming the Director of Finance (authorises)
 * and the Managing Director (approves, which posts it). Either signer can reject it back to the
 * preparer with a reason. A posted entry is never unposted: it is corrected by a reversing entry,
 * and the two are linked both ways.
 */
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { StatusPill } from "@/components/ui/status-pill";
import { confirmDialog } from "@/components/ConfirmDialogHost";
import { useApprovalPeople, approvalPersonLabel } from "@/features/auth/controllers/useApprovalPeople";
import GuardedButton from "@/features/finance/components/common/GuardedButton";
import { apiMessage, getMe, listRows, naira, okMessage, sameId, shortDate, unwrapAll } from "@/features/finance/utils/financeApi";
import { localISODate } from "@/utils/localDate";

export const JE_APPROVAL: Record<string, { label: string; tone: "gray" | "amber" | "blue" | "green" | "red" }> = {
  DRAFT: { label: "Draft", tone: "gray" },
  PENDING_AUTHORISATION: { label: "Awaiting authorisation", tone: "amber" },
  PENDING_APPROVAL: { label: "Awaiting approval", tone: "amber" },
  APPROVED: { label: "Approved", tone: "blue" },
  REJECTED: { label: "Rejected", tone: "red" },
};

/** One pill for where an entry stands: posted, or its approval status. */
export function JournalEntryStatus({ entry }: { entry: any }) {
  if (entry?.is_posted) {
    return <StatusPill label={entry?.reversal_of ? "Posted (reversal)" : "Posted"} tone="green" />;
  }
  const s = JE_APPROVAL[entry?.approval_status || "DRAFT"] || JE_APPROVAL.DRAFT;
  return <StatusPill label={s.label} tone={s.tone} />;
}

/** Only an unposted draft (or one returned by a signer) can be edited or deleted. */
export const isEditableEntry = (entry: any) =>
  !!entry && !entry.is_posted && ["DRAFT", "REJECTED", undefined, null, ""].includes(entry.approval_status);

const fetchEntry = async (id: string) => unwrapAll(await AxiosWithToken.get(`finance/journal-entries/${id}/`).then((r) => r.data));

export default function JournalEntryDetailDialog({
  entryId,
  open,
  onOpenChange,
  onOpenEntry,
}: {
  entryId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Show another entry (the reversal or the reversed entry) in this dialog. */
  onOpenEntry?: (id: string) => void;
}) {
  const queryClient = useQueryClient();
  const me = getMe();
  const { authorizerOptions, approverOptions, authorizers, approvers, reviewers } = useApprovalPeople({ enabled: open });
  const { data: entry, isLoading } = useQuery<any>({
    queryKey: ["journal-entry", entryId],
    queryFn: () => fetchEntry(String(entryId)),
    enabled: open && !!entryId,
    refetchOnWindowFocus: false,
  });
  // The entry that reverses this one, if any (it carries reference REV-<entry number>)
  const { data: reversedBy } = useQuery<any>({
    queryKey: ["journal-entry-reversal", entry?.entry_number],
    queryFn: async () => {
      const r = await AxiosWithToken.get("finance/journal-entries/", { params: { search: `REV-${entry.entry_number}`, size: 5 } });
      return listRows(r.data?.data ?? r.data).find((e: any) => sameId(e.reversal_of, entry.id)) || null;
    },
    enabled: open && !!entry?.is_posted && !!entry?.entry_number,
    refetchOnWindowFocus: false,
  });

  const [busy, setBusy] = useState(false);
  const [panel, setPanel] = useState<"" | "submit" | "reject" | "reverse">("");
  const [submitForm, setSubmitForm] = useState<{ file: File | null; authorizer: string; approver: string }>({ file: null, authorizer: "", approver: "" });
  const [reason, setReason] = useState("");
  const [reverseDate, setReverseDate] = useState(localISODate());

  useEffect(() => {
    setPanel("");
    setReason("");
    setSubmitForm({ file: null, authorizer: "", approver: "" });
    setReverseDate(localISODate());
  }, [entryId, open]);

  const people = useMemo(() => [...reviewers, ...authorizers, ...approvers], [reviewers, authorizers, approvers]);
  const nameOf = (id: any) => {
    if (!id) return "";
    if (sameId(id, me.id)) return "you";
    const u = people.find((p: any) => sameId(p.id, id));
    return u ? approvalPersonLabel(u) : "the person assigned";
  };

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: ["journal-entry", entryId] });
    queryClient.invalidateQueries({ queryKey: ["journal-entries"] });
    queryClient.invalidateQueries({ queryKey: ["journal-entry-reversal"] });
  };

  const post = async (action: string, body: any, after?: (data: any) => void) => {
    setBusy(true);
    try {
      const r = await AxiosWithToken.post(`finance/journal-entries/${entryId}/${action}/`, body);
      toast.success(okMessage(r.data));
      setPanel("");
      await refresh();
      after?.(unwrapAll(r.data));
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    const fd = new FormData();
    if (submitForm.file) fd.append("supporting_document", submitForm.file);
    fd.append("authorizer", submitForm.authorizer);
    fd.append("approver", submitForm.approver);
    post("submit", fd);
  };

  const reverse = async () => {
    const ok = await confirmDialog({
      title: `Reverse ${entry?.entry_number}?`,
      description: "This posts a new entry with the debits and credits swapped. The original stays posted. It cannot be undone.",
      confirmText: "Post reversing entry",
      destructive: true,
    });
    if (!ok) return;
    post("reverse", { reason: reason.trim(), entry_date: reverseDate || undefined }, (rev) => {
      if (rev?.id && onOpenEntry) onOpenEntry(String(rev.id));
    });
  };

  const status: string = entry?.approval_status || "DRAFT";
  const isCreator = sameId(entry?.created_by, me.id);
  const canSubmitState = entry && !entry.is_posted && (status === "DRAFT" || status === "REJECTED");
  const submitBlocked = !canSubmitState ? null
    : !entry.is_balanced || !Number(entry.total_debit) ? "The entry must have lines and balance (total debits equal total credits) before it is submitted."
    : null;
  const authoriseBlocked = status !== "PENDING_AUTHORISATION" ? null
    : entry?.authorizer && !sameId(entry.authorizer, me.id) ? `Only ${nameOf(entry.authorizer)} can authorise this entry. It was assigned to them.`
    : isCreator ? "You prepared this entry, so you can't authorise it (segregation of duties)."
    : null;
  const approveBlocked = status !== "PENDING_APPROVAL" ? null
    : entry?.approver && !sameId(entry.approver, me.id) ? `Only ${nameOf(entry.approver)} can approve this entry. It was assigned to them.`
    : isCreator ? "You prepared this entry, so you can't approve it (segregation of duties)."
    : sameId(entry?.authorized_by, me.id) ? "You authorised this entry, so you can't approve it too (segregation of duties)."
    : null;
  const waitingOn = status === "PENDING_AUTHORISATION" ? entry?.authorizer : status === "PENDING_APPROVAL" ? entry?.approver : null;
  const rejectBlocked = waitingOn && !sameId(waitingOn, me.id) ? `Only ${nameOf(waitingOn)}, who it is waiting on, can reject it.` : null;
  const reverseBlocked = !entry?.is_posted ? null
    : reversedBy ? `Already reversed by ${reversedBy.entry_number}.`
    : null;

  const submitProblem = !submitForm.file && !entry?.supporting_document ? "Attach the journal voucher and its supporting documents."
    : !submitForm.authorizer || !submitForm.approver ? "Choose the Director of Finance and the Managing Director."
    : new Set([me.id, submitForm.authorizer, submitForm.approver]).size < 3 ? "You, the authoriser and the approver must be three different people (segregation of duties)."
    : null;

  const lines: any[] = entry?.lines || entry?.line_items || [];
  const docUrl: string | null = entry?.supporting_document || null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2">
            Journal entry {entry?.entry_number || ""} {entry && <JournalEntryStatus entry={entry} />}
          </DialogTitle>
          <DialogDescription>{entry?.description || (isLoading ? "Loading..." : "")}</DialogDescription>
        </DialogHeader>

        {entry && (
          <div className="space-y-5">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-4 text-sm">
              <div><p className="text-xs text-muted-foreground">Date</p><p>{shortDate(entry.entry_date)}</p></div>
              <div><p className="text-xs text-muted-foreground">Reference</p><p>{entry.reference || "None"}</p></div>
              <div><p className="text-xs text-muted-foreground">Prepared by</p><p>{entry.created_by_name || (entry.is_system_generated ? "System" : "Unknown")}</p></div>
              <div><p className="text-xs text-muted-foreground">Period</p><p>{entry.accounting_period_name || "None"}</p></div>
            </div>

            {(entry.reversal_of || reversedBy) && (
              <div className="rounded-md border border-blue-200 bg-blue-50 p-3 text-sm text-blue-900">
                {entry.reversal_of && (
                  <p>
                    This entry reverses{" "}
                    <button type="button" className="font-mono underline" onClick={() => onOpenEntry?.(String(entry.reversal_of))}>
                      the original entry
                    </button>.
                  </p>
                )}
                {reversedBy && (
                  <p>
                    Reversed by{" "}
                    <button type="button" className="font-mono underline" onClick={() => onOpenEntry?.(String(reversedBy.id))}>
                      {reversedBy.entry_number}
                    </button>{" "}
                    on {shortDate(reversedBy.entry_date)}.
                  </p>
                )}
              </div>
            )}

            {/* Approval */}
            <div className="rounded-lg border p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="font-semibold">Approval</p>
                <div className="flex flex-wrap items-start gap-2">
                  {canSubmitState && (
                    <GuardedButton size="sm" disabled={busy} blockedReason={submitBlocked} onClick={() => setPanel(panel === "submit" ? "" : "submit")}>
                      {status === "REJECTED" ? "Resubmit" : "Submit for approval"}
                    </GuardedButton>
                  )}
                  {status === "PENDING_AUTHORISATION" && (
                    <GuardedButton size="sm" disabled={busy} blockedReason={authoriseBlocked} onClick={() => post("authorise", {})}>
                      Authorise
                    </GuardedButton>
                  )}
                  {status === "PENDING_APPROVAL" && (
                    <GuardedButton size="sm" disabled={busy} blockedReason={approveBlocked}
                      onClick={async () => {
                        const ok = await confirmDialog({
                          title: `Approve and post ${entry.entry_number}?`,
                          description: "Approving posts the entry to the general ledger.",
                          confirmText: "Approve and post",
                        });
                        if (ok) post("approve", {});
                      }}>
                      Approve and post
                    </GuardedButton>
                  )}
                  {(status === "PENDING_AUTHORISATION" || status === "PENDING_APPROVAL") && (
                    <GuardedButton size="sm" variant="outline" disabled={busy} blockedReason={rejectBlocked} onClick={() => setPanel(panel === "reject" ? "" : "reject")}>
                      Reject
                    </GuardedButton>
                  )}
                  {entry.is_posted && (
                    <GuardedButton size="sm" variant="outline" disabled={busy} blockedReason={reverseBlocked} onClick={() => setPanel(panel === "reverse" ? "" : "reverse")}>
                      Reverse
                    </GuardedButton>
                  )}
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-3 text-xs">
                <div className="rounded-md bg-muted/40 p-2">
                  <p className="font-medium">Prepared</p>
                  <p className="text-muted-foreground">{entry.created_by_name || "System"}</p>
                </div>
                <div className="rounded-md bg-muted/40 p-2">
                  <p className="font-medium">Authoriser (Director of Finance)</p>
                  {entry.authorized_by ? (
                    <p className="text-green-700">Authorised by {nameOf(entry.authorized_by)} {shortDate(entry.authorized_at)}</p>
                  ) : entry.authorizer ? (
                    <p className="text-muted-foreground">Assigned to {nameOf(entry.authorizer)}</p>
                  ) : <p className="text-muted-foreground">Not assigned</p>}
                </div>
                <div className="rounded-md bg-muted/40 p-2">
                  <p className="font-medium">Approver (Managing Director)</p>
                  {entry.approved_by ? (
                    <p className="text-green-700">Approved by {nameOf(entry.approved_by)} {shortDate(entry.approved_at)}</p>
                  ) : entry.approver ? (
                    <p className="text-muted-foreground">Assigned to {nameOf(entry.approver)}</p>
                  ) : <p className="text-muted-foreground">Not assigned</p>}
                </div>
              </div>

              <p className="text-xs">
                Supporting document:{" "}
                {docUrl ? <a href={docUrl} target="_blank" rel="noreferrer" className="underline">open the journal voucher</a>
                  : <span className="text-muted-foreground">none attached</span>}
              </p>

              {status === "REJECTED" && entry.rejection_reason && (
                <p className="rounded-md bg-red-50 p-2 text-sm text-red-800">Returned: {entry.rejection_reason}</p>
              )}
              {entry.is_posted === false && status === "APPROVED" && (
                <p className="text-xs text-amber-800">Approved but not yet posted (the posting failed). Fix the cause and post it.</p>
              )}

              {panel === "submit" && (
                <div className="grid gap-3 rounded-md border p-3 sm:grid-cols-2">
                  <div className="sm:col-span-2 space-y-1">
                    <Label>Journal voucher and supporting documents {entry.supporting_document ? "" : "*"}</Label>
                    <Input type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx,.xls,.xlsx"
                      onChange={(e) => setSubmitForm({ ...submitForm, file: e.target.files?.[0] || null })} />
                    {entry.supporting_document && !submitForm.file && (
                      <p className="text-xs text-muted-foreground">The document already attached will be used unless you choose another.</p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label>Authoriser (Director of Finance) *</Label>
                    <Select value={submitForm.authorizer} onValueChange={(v) => setSubmitForm({ ...submitForm, authorizer: v })}>
                      <SelectTrigger><SelectValue placeholder="Choose a person" /></SelectTrigger>
                      <SelectContent>
                        {authorizerOptions.filter((o) => o.value !== me.id).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label>Approver (Managing Director) *</Label>
                    <Select value={submitForm.approver} onValueChange={(v) => setSubmitForm({ ...submitForm, approver: v })}>
                      <SelectTrigger><SelectValue placeholder="Choose a person" /></SelectTrigger>
                      <SelectContent>
                        {approverOptions.filter((o) => o.value !== me.id).map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-2">
                    <Button size="sm" disabled={busy || !!submitProblem} onClick={submit}>Submit</Button>
                    <Button size="sm" variant="ghost" onClick={() => setPanel("")}>Cancel</Button>
                    {submitProblem && <span className="text-xs text-muted-foreground">{submitProblem}</span>}
                  </div>
                </div>
              )}

              {panel === "reject" && (
                <div className="space-y-2 rounded-md border p-3">
                  <Label>Why is it rejected? *</Label>
                  <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={2} />
                  <div className="flex gap-2">
                    <Button size="sm" variant="destructive" disabled={busy || !reason.trim()} onClick={() => post("reject", { reason: reason.trim() })}>
                      Reject and return to preparer
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setPanel("")}>Cancel</Button>
                  </div>
                </div>
              )}

              {panel === "reverse" && (
                <div className="grid gap-3 rounded-md border p-3 sm:grid-cols-3">
                  <div className="sm:col-span-2 space-y-1">
                    <Label>Reason for reversing *</Label>
                    <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. posted to the wrong project" />
                  </div>
                  <div className="space-y-1">
                    <Label>Reversal date</Label>
                    <Input type="date" value={reverseDate} onChange={(e) => setReverseDate(e.target.value)} />
                  </div>
                  <div className="sm:col-span-3 flex flex-wrap items-center gap-2">
                    <Button size="sm" variant="destructive" disabled={busy || !reason.trim()} onClick={reverse}>Post reversing entry</Button>
                    <Button size="sm" variant="ghost" onClick={() => setPanel("")}>Cancel</Button>
                    <span className="text-xs text-muted-foreground">The reversal must be dated in an open accounting period.</span>
                  </div>
                </div>
              )}
            </div>

            {/* Lines */}
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-2 text-left font-medium">Account</th>
                    <th className="px-4 py-2 text-left font-medium">Description</th>
                    <th className="px-4 py-2 text-right font-medium">Debit</th>
                    <th className="px-4 py-2 text-right font-medium">Credit</th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line: any, i: number) => {
                    const acct = line.account_details || (typeof line.account === "object" ? line.account : null);
                    return (
                      <tr key={line.id || i} className="border-t">
                        <td className="px-4 py-2">{acct ? `${acct.account_code || ""} ${acct.account_name || ""}`.trim() : String(line.account || "")}</td>
                        <td className="px-4 py-2">{line.description || ""}</td>
                        <td className="px-4 py-2 text-right font-mono">{Number(line.debit_amount) > 0 ? naira(line.debit_amount) : ""}</td>
                        <td className="px-4 py-2 text-right font-mono">{Number(line.credit_amount) > 0 ? naira(line.credit_amount) : ""}</td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-gray-50 font-semibold">
                  <tr>
                    <td colSpan={2} className="px-4 py-2">Total {entry.is_balanced === false && <span className="text-red-700">(not balanced)</span>}</td>
                    <td className="px-4 py-2 text-right font-mono">{naira(entry.total_debit)}</td>
                    <td className="px-4 py-2 text-right font-mono">{naira(entry.total_credit)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
