"use client";

// Bank reconciliation, per bank account: the bank statement's closing balance against the cash book
// (the ledger balance of the bank account's own GL account at the statement's end date).
//   Adjusted bank = statement closing balance + deposits in transit - unpresented cheques + bank adjustments
//   Adjusted book = book balance (ledger) + book adjustments (bank charges / interest not yet booked)
// The book balance is computed by the server from the ledger, never typed in, and is recomputed when
// the reconciliation is completed. (This page used to show hard-coded sample reconciliations.)
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  useGetBankAccounts,
  useGetBankStatements,
  useCreateBankStatement,
  useGetBankReconciliations,
  useCreateBankReconciliation,
  useCompleteBankReconciliation,
  useRecalculateReconciliation,
} from "@/features/finance/controllers/bankReconciliationController";
import { localISODate } from "@/utils/localDate";
import ReconciliationSignoff from "@/features/finance/components/banking/ReconciliationSignoff";
import StaleChequesCard from "@/features/finance/components/banking/StaleChequesCard";
import { apiMessage } from "@/features/finance/utils/financeApi";

const num = (v: any) => Number(v ?? 0) || 0;
const money = (v: any, currency = "NGN") =>
  `${currency === "USD" ? "$" : "₦"}${num(v).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const rows = (res: any): any[] => res?.data?.results ?? res?.results ?? (Array.isArray(res?.data) ? res.data : []);
const errText = (e: any) => apiMessage(e, e?.message || "Something went wrong");

export default function BankReconciliationPage() {
  const [accountId, setAccountId] = useState("");
  const { data: accountsRes } = useGetBankAccounts({ is_active: true } as any);
  const accounts = rows(accountsRes);
  const account = accounts.find((a: any) => String(a.id) === accountId);
  const currency = account?.currency || "NGN";

  const { data: statementsRes } = useGetBankStatements({ bank_account_id: accountId }, !!accountId);
  const statements = rows(statementsRes);
  const { data: recsRes } = useGetBankReconciliations({ bank_account_id: accountId || undefined });
  const reconciliations = rows(recsRes).filter((r: any) => !accountId || String(r.bank_account) === accountId);

  const { createBankStatement, isLoading: savingStatement } = useCreateBankStatement();
  const { createBankReconciliation, isLoading: creatingRec } = useCreateBankReconciliation();
  const { completeReconciliation, isLoading: completing } = useCompleteBankReconciliation();
  const { recalculateReconciliation } = useRecalculateReconciliation();

  // new statement (the bank's figures)
  const [stmt, setStmt] = useState({ statement_date: localISODate(), statement_period_start: "", statement_period_end: "", beginning_balance: "", ending_balance: "" });
  // new reconciliation (reconciling items)
  const [statementId, setStatementId] = useState("");
  const [items, setItems] = useState({ outstanding_deposits: "", outstanding_checks: "", bank_adjustments: "", book_adjustments: "", notes: "" });

  const unreconciledStatements = useMemo(() => statements.filter((s: any) => !s.is_reconciled), [statements]);

  const addStatement = async () => {
    if (!accountId) return toast.error("Choose the bank account first");
    if (!stmt.statement_period_start || !stmt.statement_period_end || stmt.ending_balance === "") {
      return toast.error("Enter the statement period and its closing balance");
    }
    try {
      await createBankStatement({
        bank_account_id: accountId,
        statement_date: stmt.statement_date || stmt.statement_period_end,
        statement_period_start: stmt.statement_period_start,
        statement_period_end: stmt.statement_period_end,
        beginning_balance: num(stmt.beginning_balance),
        ending_balance: num(stmt.ending_balance),
      });
      toast.success("Bank statement recorded");
      setStmt({ statement_date: localISODate(), statement_period_start: "", statement_period_end: "", beginning_balance: "", ending_balance: "" });
    } catch (e: any) {
      toast.error(errText(e));
    }
  };

  const startReconciliation = async () => {
    const st = statements.find((s: any) => String(s.id) === statementId);
    if (!accountId || !st) return toast.error("Choose the bank account and the statement to reconcile");
    try {
      await createBankReconciliation({
        bank_account_id: accountId,
        bank_statement_id: statementId,
        reconciliation_date: localISODate(),
        // the server takes these from the statement and the ledger
        statement_ending_balance: num(st.ending_balance),
        book_balance: 0,
        outstanding_deposits: num(items.outstanding_deposits),
        outstanding_checks: num(items.outstanding_checks),
        bank_adjustments: num(items.bank_adjustments),
        book_adjustments: num(items.book_adjustments),
        notes: items.notes,
      } as any);
      toast.success("Reconciliation prepared against the cash book");
      setItems({ outstanding_deposits: "", outstanding_checks: "", bank_adjustments: "", book_adjustments: "", notes: "" });
      setStatementId("");
    } catch (e: any) {
      toast.error(errText(e));
    }
  };

  const complete = async (id: string) => {
    try {
      await completeReconciliation(id, { notes: "" });
      toast.success("Reconciliation completed");
    } catch (e: any) {
      toast.error(errText(e));
    }
  };

  const recalc = async (id: string) => {
    try {
      await recalculateReconciliation(id);
      toast.success("Recalculated");
    } catch (e: any) {
      toast.error(errText(e));
    }
  };

  return (
    <div className="space-y-6 p-1">
      <div>
        <h1 className="text-2xl font-bold">Bank Reconciliation</h1>
        <p className="text-sm text-muted-foreground">
          Reconcile each bank account&apos;s statement to its cash book. The book balance comes from the ledger
          (the bank account&apos;s own GL account) at the statement&apos;s end date.
        </p>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Bank account</CardTitle></CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <Select value={accountId} onValueChange={setAccountId}>
              <SelectTrigger><SelectValue placeholder="Choose a bank account" /></SelectTrigger>
              <SelectContent>
                {accounts.map((a: any) => (
                  <SelectItem key={a.id} value={String(a.id)}>
                    {a.account_name} - {a.bank_name} ({a.account_number}) · {a.currency}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {account && (
            <div className="rounded-md border p-3 text-sm">
              <p className="text-muted-foreground">Cash book (ledger) today</p>
              <p className="text-lg font-semibold">{money(account.book_balance, currency)}</p>
              {account.last_reconciled_date && (
                <p className="text-xs text-muted-foreground">Last reconciled {account.last_reconciled_date}</p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {accountId && (
        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle className="text-base">1. Record the bank statement</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div><Label>Period start *</Label><Input type="date" value={stmt.statement_period_start} onChange={(e) => setStmt({ ...stmt, statement_period_start: e.target.value })} /></div>
              <div><Label>Period end *</Label><Input type="date" value={stmt.statement_period_end} onChange={(e) => setStmt({ ...stmt, statement_period_end: e.target.value })} /></div>
              <div><Label>Opening balance (per bank)</Label><Input type="number" step="0.01" value={stmt.beginning_balance} onChange={(e) => setStmt({ ...stmt, beginning_balance: e.target.value })} /></div>
              <div><Label>Closing balance (per bank) *</Label><Input type="number" step="0.01" value={stmt.ending_balance} onChange={(e) => setStmt({ ...stmt, ending_balance: e.target.value })} /></div>
              <div className="sm:col-span-2"><Button onClick={addStatement} disabled={savingStatement}>{savingStatement ? "Saving..." : "Save statement"}</Button></div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">2. Reconcile a statement</CardTitle></CardHeader>
            <CardContent className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label>Statement *</Label>
                <Select key={`stmt-${reconciliations.length}`} value={statementId} onValueChange={setStatementId}>
                  <SelectTrigger><SelectValue placeholder={unreconciledStatements.length ? "Choose a statement" : "No unreconciled statements"} /></SelectTrigger>
                  <SelectContent>
                    {unreconciledStatements.map((s: any) => (
                      <SelectItem key={s.id} value={String(s.id)}>
                        {s.statement_period_start} to {s.statement_period_end} · closing {money(s.ending_balance, currency)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div><Label>Deposits in transit</Label><Input type="number" step="0.01" placeholder="In the books, not yet on the statement" value={items.outstanding_deposits} onChange={(e) => setItems({ ...items, outstanding_deposits: e.target.value })} /></div>
              <div><Label>Unpresented cheques / transfers</Label><Input type="number" step="0.01" placeholder="Paid in the books, not yet cleared" value={items.outstanding_checks} onChange={(e) => setItems({ ...items, outstanding_checks: e.target.value })} /></div>
              <div><Label>Bank adjustments</Label><Input type="number" step="0.01" placeholder="Bank errors to correct" value={items.bank_adjustments} onChange={(e) => setItems({ ...items, bank_adjustments: e.target.value })} /></div>
              <div><Label>Book adjustments</Label><Input type="number" step="0.01" placeholder="Charges / interest not yet booked (charges negative)" value={items.book_adjustments} onChange={(e) => setItems({ ...items, book_adjustments: e.target.value })} /></div>
              <div className="sm:col-span-2"><Label>Notes</Label><Textarea value={items.notes} onChange={(e) => setItems({ ...items, notes: e.target.value })} /></div>
              <div className="sm:col-span-2"><Button onClick={startReconciliation} disabled={creatingRec}>{creatingRec ? "Preparing..." : "Prepare reconciliation"}</Button></div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader><CardTitle className="text-base">Reconciliations{account ? ` - ${account.account_name}` : ""}</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Statement date</TableHead>
                <TableHead>Bank account</TableHead>
                <TableHead className="text-right">Per bank</TableHead>
                <TableHead className="text-right">Adjusted bank</TableHead>
                <TableHead className="text-right">Cash book</TableHead>
                <TableHead className="text-right">Adjusted book</TableHead>
                <TableHead className="text-right">Difference</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Sign-off</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {reconciliations.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground">No reconciliations yet</TableCell></TableRow>
              ) : (
                reconciliations.map((r: any) => {
                  // the list API returns the balances and the difference (adjusted bank - adjusted book),
                  // not always the reconciling items, so derive the adjusted bank figure from those
                  const adjBook = num(r.book_balance) + num(r.book_adjustments);
                  const adjBank = adjBook + num(r.difference);
                  const done = !!r.completed_datetime;
                  return (
                    <TableRow key={r.id}>
                      <TableCell>{r.statement_date || r.reconciliation_date}</TableCell>
                      <TableCell>{r.bank_account_name}</TableCell>
                      <TableCell className="text-right font-mono">{money(r.statement_ending_balance, currency)}</TableCell>
                      <TableCell className="text-right font-mono">{money(adjBank, currency)}</TableCell>
                      <TableCell className="text-right font-mono">{money(r.book_balance, currency)}</TableCell>
                      <TableCell className="text-right font-mono">{money(adjBook, currency)}</TableCell>
                      <TableCell className={`text-right font-mono ${r.is_balanced ? "text-green-700" : "text-red-700"}`}>{money(r.difference, currency)}</TableCell>
                      <TableCell>
                        {done ? <Badge className="bg-green-100 text-green-800">Completed</Badge>
                          : r.is_balanced ? <Badge className="bg-blue-100 text-blue-800">Balanced</Badge>
                          : <Badge className="bg-red-100 text-red-800">Not balanced</Badge>}
                      </TableCell>
                      <TableCell>
                        {done ? <ReconciliationSignoff reconciliationId={String(r.id)} completedByName={r.completed_by_name} />
                          : <span className="text-xs text-muted-foreground">Complete it first</span>}
                      </TableCell>
                      <TableCell className="space-x-2 whitespace-nowrap">
                        {!done && <Button size="sm" variant="outline" onClick={() => recalc(r.id)}>Recalculate</Button>}
                        {!done && <Button size="sm" onClick={() => complete(r.id)} disabled={completing || !r.is_balanced}>Complete</Button>}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
          <p className="mt-2 text-xs text-muted-foreground">
            A completed reconciliation is reviewed by the Finance Manager and then approved by the Director of Finance,
            neither of whom may be the person who prepared it.
          </p>
        </CardContent>
      </Card>

      <StaleChequesCard bankAccountId={accountId || undefined} accountName={account?.account_name} />
    </div>
  );
}
