"use client";

/**
 * Advance aging (manual md 502-504): travel and activity advances not yet retired, by traveller,
 * office, department and supervisor, oldest first. An advance is delinquent when it is still
 * unretired more than 30 days after the activity ended (the server sets the limit).
 */
import { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, RefreshCw } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { StatusPill } from "@/components/ui/status-pill";
import { apiMessage, naira, shortDate } from "@/features/finance/utils/financeApi";

type AgingRow = {
  ea_id: string;
  ta_number: string;
  traveller: string;
  office: string;
  department: string;
  supervisor: string;
  amount: string;
  paid_on: string | null;
  returned_on: string | null;
  days_since_return: number;
  bucket: string;
  delinquent: boolean;
};

type AgingReport = {
  delinquent_after_days: number;
  count: number;
  delinquent_count: number;
  totals_by_bucket: Record<string, number>;
  advances: AgingRow[];
};

const BUCKETS = ["not yet due", "1-30 days", "31-60 days", "61-90 days", "over 90 days"];

export default function AdvanceAgingPage() {
  const [delinquentOnly, setDelinquentOnly] = useState(false);
  const [office, setOffice] = useState("");
  const [department, setDepartment] = useState("");
  const params = useMemo(() => ({
    delinquent: delinquentOnly ? "true" : undefined,
    office: office.trim() || undefined,
    department: department.trim() || undefined,
  }), [delinquentOnly, office, department]);

  const { data, isLoading, error, refetch, isFetching } = useQuery<AgingReport>({
    queryKey: ["advance-aging", params],
    queryFn: async () => {
      try {
        const r = await AxiosWithToken.get("finance/reports/advance-aging/", { params });
        return (r.data?.advances ? r.data : r.data?.data) as AgingReport;
      } catch (e) {
        throw new Error(apiMessage(e, "The advance aging report could not be loaded."));
      }
    },
    refetchOnWindowFocus: false,
  });

  const rows = data?.advances || [];
  const total = rows.reduce((t, r) => t + Number(r.amount || 0), 0);
  const limit = data?.delinquent_after_days ?? 30;

  return (
    <div className="space-y-6 p-1">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <Link href="/dashboard/finance/financial-reports" className="mb-1 inline-flex items-center text-sm text-muted-foreground hover:underline">
            <ArrowLeft className="mr-1 h-4 w-4" /> Financial reports
          </Link>
          <h1 className="text-2xl font-bold">Advance aging</h1>
          <p className="text-sm text-muted-foreground">
            Advances not yet retired, oldest first. An advance is delinquent when it is still unretired more than {limit} days
            after the traveller returned.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className="mr-2 h-4 w-4" /> Refresh
        </Button>
      </div>

      <Card>
        <CardContent className="grid gap-4 pt-6 sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <Switch id="delinquent" checked={delinquentOnly} onCheckedChange={setDelinquentOnly} />
            <Label htmlFor="delinquent">Delinquent only (over {limit} days)</Label>
          </div>
          <div className="space-y-1">
            <Label htmlFor="office">Office</Label>
            <Input id="office" placeholder="e.g. Abuja" value={office} onChange={(e) => setOffice(e.target.value)} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="department">Department</Label>
            <Input id="department" placeholder="e.g. Programs" value={department} onChange={(e) => setDepartment(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <Card>
          <CardHeader className="pb-1"><CardTitle className="text-sm font-medium text-muted-foreground">Outstanding</CardTitle></CardHeader>
          <CardContent>
            <p className="text-xl font-bold">{naira(total)}</p>
            <p className="text-xs text-muted-foreground">{data?.count ?? 0} advances, {data?.delinquent_count ?? 0} delinquent</p>
          </CardContent>
        </Card>
        {BUCKETS.map((b) => (
          <Card key={b}>
            <CardHeader className="pb-1"><CardTitle className="text-sm font-medium capitalize text-muted-foreground">{b}</CardTitle></CardHeader>
            <CardContent>
              <p className={`text-xl font-bold ${b === "61-90 days" || b === "over 90 days" ? "text-red-700" : ""}`}>
                {naira(data?.totals_by_bucket?.[b] || 0)}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="pt-6">
          {error ? (
            <p className="text-sm text-red-700">{(error as Error).message}</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Travel authorisation</TableHead>
                  <TableHead>Traveller</TableHead>
                  <TableHead>Office</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead>Supervisor</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Paid</TableHead>
                  <TableHead>Returned</TableHead>
                  <TableHead className="text-right">Days since return</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={10} className="text-center text-muted-foreground">
                      {isLoading ? "Loading..." : "No outstanding advances match these filters"}
                    </TableCell>
                  </TableRow>
                ) : rows.map((r) => (
                  <TableRow key={r.ea_id}>
                    <TableCell className="font-mono">{r.ta_number || "None"}</TableCell>
                    <TableCell>{r.traveller}</TableCell>
                    <TableCell>{r.office || "None"}</TableCell>
                    <TableCell>{r.department || "None"}</TableCell>
                    <TableCell>{r.supervisor || "None"}</TableCell>
                    <TableCell className="text-right font-mono">{naira(r.amount)}</TableCell>
                    <TableCell>{shortDate(r.paid_on)}</TableCell>
                    <TableCell>{shortDate(r.returned_on)}</TableCell>
                    <TableCell className="text-right">{r.days_since_return > 0 ? r.days_since_return : "Not yet due"}</TableCell>
                    <TableCell>
                      {r.delinquent ? <StatusPill label="Delinquent" tone="red" />
                        : r.days_since_return > 0 ? <StatusPill label={r.bucket} tone="amber" />
                        : <StatusPill label="Not yet due" tone="gray" />}
                    </TableCell>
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
