"use client";

/**
 * Cost rules: the manual's matrix of allowable and unallowable costs (section 3.17). Finance budget
 * lines are tagged with the rule that applies; a cost that needs prior approval is paid only with
 * an approved prior approval, and an unallowable cost is not charged to a grant.
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusPill } from "@/components/ui/status-pill";
import { ALLOWABILITY, useCostAllowabilityRules } from "@/features/finance/controllers/costAllowabilityController";
import { naira } from "@/features/finance/utils/financeApi";

export default function CostRulesPage() {
  const { data: rules = [], isLoading, error } = useCostAllowabilityRules();
  const [status, setStatus] = useState("all");
  const [search, setSearch] = useState("");

  const shown = useMemo(() => rules.filter((r) =>
    (status === "all" || r.status === status)
    && (!search.trim() || `${r.name} ${r.comment} ${r.approver}`.toLowerCase().includes(search.trim().toLowerCase()))
  ), [rules, status, search]);
  const count = (s: string) => rules.filter((r) => r.status === s).length;

  return (
    <div className="space-y-6 p-1">
      <div>
        <h1 className="text-2xl font-bold">Cost rules</h1>
        <p className="text-sm text-muted-foreground">
          Which costs AHNi may charge to its grants (finance manual section 3.17). Tag each budget line with its rule under
          Classifications. Costs that need prior approval are requested under{" "}
          <Link href="/dashboard/finance/prior-approvals" className="underline">Prior approvals</Link>.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {(["ALLOWABLE", "PRIOR_APPROVAL", "UNALLOWABLE"] as const).map((s) => (
          <Card key={s}>
            <CardHeader className="pb-1"><CardTitle className="text-sm font-medium text-muted-foreground">{ALLOWABILITY[s].label}</CardTitle></CardHeader>
            <CardContent><p className="text-2xl font-bold">{count(s)}</p></CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="space-y-4 pt-6">
          <div className="flex flex-wrap gap-3">
            <Input className="w-72" placeholder="Search cost rules" value={search} onChange={(e) => setSearch(e.target.value)} />
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="w-56"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All rules</SelectItem>
                <SelectItem value="ALLOWABLE">Allowable</SelectItem>
                <SelectItem value="PRIOR_APPROVAL">Allowable with prior approval</SelectItem>
                <SelectItem value="UNALLOWABLE">Unallowable</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {error ? (
            <p className="text-sm text-red-700">{(error as Error).message}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12">No.</TableHead>
                  <TableHead>Cost</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Prior approval needed from</TableHead>
                  <TableHead>Approved by</TableHead>
                  <TableHead>Notes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {shown.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground">
                      {isLoading ? "Loading..." : rules.length === 0
                        ? "No cost rules are set up yet. An administrator loads the manual's cost matrix."
                        : "No rules match these filters"}
                    </TableCell>
                  </TableRow>
                ) : shown.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.number || ""}</TableCell>
                    <TableCell className="font-medium">{r.name}</TableCell>
                    <TableCell><StatusPill label={ALLOWABILITY[r.status]?.label || r.status} tone={ALLOWABILITY[r.status]?.tone || "gray"} /></TableCell>
                    <TableCell>
                      {r.status !== "PRIOR_APPROVAL" ? <span className="text-muted-foreground">Not needed</span>
                        : r.prior_approval_from ? `${naira(r.prior_approval_from)} and above` : "Any amount"}
                    </TableCell>
                    <TableCell>{r.status === "PRIOR_APPROVAL" ? r.approver || "AHNi Management" : ""}</TableCell>
                    <TableCell className="max-w-md text-sm text-muted-foreground">{r.comment}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
