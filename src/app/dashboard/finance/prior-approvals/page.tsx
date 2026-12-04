"use client";

/**
 * Prior approvals for costs that need one (finance manual section 3.17): a request names the cost
 * rule, the project (and budget line), the amount it covers and why, with the donor's approval
 * where the donor must agree. Management (the Managing Director or a director) approves or rejects
 * it, never the person who asked.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusPill } from "@/components/ui/status-pill";
import { confirmDialog } from "@/components/ConfirmDialogHost";
import GuardedButton from "@/features/finance/components/common/GuardedButton";
import {
  PRIOR_APPROVAL_STATUS,
  useCostAllowabilityRules,
  useCostPriorApprovals,
} from "@/features/finance/controllers/costAllowabilityController";
import { apiMessage, getMe, listRows, naira, okMessage, sameId, shortDate } from "@/features/finance/utils/financeApi";

const EMPTY = { rule: "", project: "", budget_line: "", amount: "", purpose: "", donor_approval_document: "" };

export default function PriorApprovalsPage() {
  const queryClient = useQueryClient();
  const me = getMe();
  const [status, setStatus] = useState("all");
  const [project, setProject] = useState("all");
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState(EMPTY);

  const { data: rules = [] } = useCostAllowabilityRules();
  const priorRules = rules.filter((r) => r.status === "PRIOR_APPROVAL");
  const { data: approvals = [], isLoading, error } = useCostPriorApprovals({
    status: status === "all" ? undefined : status,
    project: project === "all" ? undefined : project,
  });
  const { data: projects = [] } = useQuery<any[]>({
    queryKey: ["projects-for-prior-approvals"],
    queryFn: async () => listRows((await AxiosWithToken.get("projects/", { params: { page: 1, size: 500 } })).data?.data),
    refetchOnWindowFocus: false,
  });
  const { data: budgetLines = [] } = useQuery<any[]>({
    queryKey: ["finance-budget-lines-for-prior-approvals"],
    queryFn: async () => listRows((await AxiosWithToken.get("finance/budget-lines/", { params: { size: 1000 } })).data?.data),
    refetchOnWindowFocus: false,
  });
  const projectName = (id: string) => {
    const p = projects.find((x: any) => sameId(x.id, id));
    return p ? (p.project_id ? `${p.project_id}: ${p.title}` : p.title) : "";
  };
  const lineName = (id: string | null) => {
    const b = id ? budgetLines.find((x: any) => sameId(x.id, id)) : null;
    return b ? `${b.code ? `${b.code} ` : ""}${b.name}` : "";
  };

  const selectedRule = priorRules.find((r) => r.id === form.rule);
  const problem = useMemo(() => {
    if (!form.rule) return "Choose the cost rule.";
    if (!form.project) return "Choose the project.";
    if (!(Number(form.amount) > 0)) return "Enter the amount the approval covers.";
    if (!form.purpose.trim()) return "Say what the cost is for.";
    if (form.donor_approval_document && !/^https?:\/\//i.test(form.donor_approval_document)) return "The donor approval document must be a link (https://...).";
    return null;
  }, [form]);

  const request = async () => {
    if (problem) return;
    setBusy(true);
    try {
      const r = await AxiosWithToken.post("finance/cost-prior-approvals/", {
        rule: form.rule,
        project: form.project,
        budget_line: form.budget_line || null,
        amount: form.amount,
        purpose: form.purpose.trim(),
        donor_approval_document: form.donor_approval_document || null,
      });
      toast.success(okMessage(r.data, "Prior approval requested"));
      setOpen(false);
      setForm(EMPTY);
      queryClient.invalidateQueries({ queryKey: ["cost-prior-approvals"] });
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const decide = async (pa: any, decision: "approve" | "reject") => {
    const ok = await confirmDialog({
      title: `${decision === "approve" ? "Approve" : "Reject"} prior approval for ${pa.rule_name}?`,
      description: `${naira(pa.amount)} for ${projectName(pa.project) || "the project"}. This decision is final.`,
      confirmText: decision === "approve" ? "Approve" : "Reject",
      destructive: decision === "reject",
    });
    if (!ok) return;
    setBusy(true);
    try {
      const r = await AxiosWithToken.post(`finance/cost-prior-approvals/${pa.id}/${decision}/`, {});
      toast.success(okMessage(r.data, decision === "approve" ? "Approved" : "Rejected"));
      queryClient.invalidateQueries({ queryKey: ["cost-prior-approvals"] });
    } catch (e) {
      toast.error(apiMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 p-1">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Prior approvals</h1>
          <p className="text-sm text-muted-foreground">
            Costs that the <Link href="/dashboard/finance/cost-rules" className="underline">cost rules</Link> allow only
            with prior approval are paid once management has approved them, up to the approved amount.
          </p>
        </div>
        <GuardedButton onClick={() => setOpen(true)}
          blockedReason={rules.length > 0 && priorRules.length === 0 ? "No cost rule needs prior approval, so there is nothing to request." : null}>
          Request prior approval
        </GuardedButton>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-base">Requests</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-3">
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-44"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="APPROVED">Approved</SelectItem>
                <SelectItem value="REJECTED">Rejected</SelectItem>
              </SelectContent>
            </Select>
            <Select value={project} onValueChange={setProject}>
              <SelectTrigger className="w-72"><SelectValue placeholder="All projects" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All projects</SelectItem>
                {projects.map((p: any) => (
                  <SelectItem key={p.id} value={String(p.id)}>{p.project_id ? `${p.project_id}: ${p.title}` : p.title}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {error ? (
            <p className="text-sm text-red-700">{(error as Error).message}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Cost</TableHead>
                  <TableHead>Project / budget line</TableHead>
                  <TableHead className="text-right">Up to</TableHead>
                  <TableHead>Purpose</TableHead>
                  <TableHead>Donor approval</TableHead>
                  <TableHead>Requested</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {approvals.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center text-muted-foreground">
                      {isLoading ? "Loading..." : "No prior approvals"}
                    </TableCell>
                  </TableRow>
                ) : approvals.map((pa) => {
                  const st = PRIOR_APPROVAL_STATUS[pa.status] || { label: pa.status, tone: "gray" as const };
                  const blocked = sameId(pa.requested_by, me.id) ? "You requested this, so someone else must decide it." : null;
                  return (
                    <TableRow key={pa.id}>
                      <TableCell className="font-medium">{pa.rule_name}</TableCell>
                      <TableCell>
                        <div>{projectName(pa.project) || "Project"}</div>
                        {pa.budget_line && <div className="text-xs text-muted-foreground">{lineName(pa.budget_line)}</div>}
                      </TableCell>
                      <TableCell className="text-right font-mono">{naira(pa.amount)}</TableCell>
                      <TableCell className="max-w-xs text-sm">{pa.purpose}</TableCell>
                      <TableCell>
                        {pa.donor_approval_document
                          ? <a href={pa.donor_approval_document} target="_blank" rel="noreferrer" className="text-sm underline">Open</a>
                          : <span className="text-xs text-muted-foreground">None</span>}
                      </TableCell>
                      <TableCell className="text-sm">{pa.requested_by_name}<div className="text-xs text-muted-foreground">{shortDate(pa.created_datetime)}</div></TableCell>
                      <TableCell>
                        <StatusPill label={st.label} tone={st.tone} />
                        {pa.approved_by_name && (
                          <div className="text-xs text-muted-foreground">{pa.approved_by_name} {shortDate(pa.approved_at)}</div>
                        )}
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {pa.status === "PENDING" && (
                          <div className="flex gap-2">
                            <GuardedButton size="sm" disabled={busy} blockedReason={blocked} onClick={() => decide(pa, "approve")}>Approve</GuardedButton>
                            <GuardedButton size="sm" variant="outline" disabled={busy} blockedReason={blocked} onClick={() => decide(pa, "reject")}>Reject</GuardedButton>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
          <p className="text-xs text-muted-foreground">
            Approved by the Managing Director or a director. If you are not management, the server will say so when you try.
          </p>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Request prior approval</DialogTitle>
            <DialogDescription>For a cost the cost rules allow only with prior approval.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Cost rule *</Label>
              <Select value={form.rule} onValueChange={(v) => setForm({ ...form, rule: v })}>
                <SelectTrigger><SelectValue placeholder="Choose the cost" /></SelectTrigger>
                <SelectContent>
                  {priorRules.length === 0 ? (
                    <SelectItem value="none" disabled>No rules need prior approval</SelectItem>
                  ) : priorRules.map((r) => (
                    <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {selectedRule && (
                <p className="text-xs text-muted-foreground">
                  Approved by {selectedRule.approver || "AHNi Management"}
                  {selectedRule.prior_approval_from ? `; needed from ${naira(selectedRule.prior_approval_from)}` : ""}.
                  {selectedRule.comment ? ` ${selectedRule.comment}` : ""}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <Label>Project *</Label>
              <Select value={form.project} onValueChange={(v) => setForm({ ...form, project: v })}>
                <SelectTrigger><SelectValue placeholder="Choose the project" /></SelectTrigger>
                <SelectContent>
                  {projects.map((p: any) => (
                    <SelectItem key={p.id} value={String(p.id)}>{p.project_id ? `${p.project_id}: ${p.title}` : p.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Budget line</Label>
              <Select value={form.budget_line || "none"} onValueChange={(v) => setForm({ ...form, budget_line: v === "none" ? "" : v })}>
                <SelectTrigger><SelectValue placeholder="Optional" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">No specific budget line</SelectItem>
                  {budgetLines.map((b: any) => (
                    <SelectItem key={b.id} value={String(b.id)}>{b.code ? `${b.code} ` : ""}{b.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label>Approved up to (₦) *</Label>
              <Input type="number" min="0" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Purpose *</Label>
              <Textarea rows={3} value={form.purpose} onChange={(e) => setForm({ ...form, purpose: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Donor approval document (link)</Label>
              <Input type="url" placeholder="https://..." value={form.donor_approval_document}
                onChange={(e) => setForm({ ...form, donor_approval_document: e.target.value })} />
              <p className="text-xs text-muted-foreground">Where the donor must agree, link to their written approval.</p>
            </div>
            {problem && <p className="text-xs text-muted-foreground">{problem}</p>}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={busy}>Cancel</Button>
            <Button onClick={request} disabled={busy || !!problem}>{busy ? "Sending..." : "Request"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
