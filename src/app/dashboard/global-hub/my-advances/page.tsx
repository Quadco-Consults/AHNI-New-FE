"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertCircle, AlertTriangle, Loader2 } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

type AdvanceState = "OUTSTANDING" | "DELINQUENT" | "RETIRED" | "AWAITING_PAYMENT" | "REJECTED";

interface MyAdvanceRow {
  ea_id: string;
  ta_number: string;
  destinations: string;
  ea_status: string;
  amount: string;
  payment_status: string;
  paid_on: string | null;
  returned_on: string | null;
  retirement_status: string | null;
  retirement_id: string | null;
  state: AdvanceState;
  days_outstanding: number | null;
  delinquent: boolean;
}

interface MyAdvancesData {
  delinquent_after_days: number;
  summary: {
    total_outstanding: string;
    outstanding_count: number;
    delinquent_count: number;
    has_delinquent: boolean;
  };
  advances: MyAdvanceRow[];
}

const naira = (value: string | number | null | undefined) =>
  `₦${Number(value || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const fmtDate = (value: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-NG", { year: "numeric", month: "short", day: "numeric" })
    : "-";

const STATE_LABEL: Record<AdvanceState, { label: string; className: string }> = {
  OUTSTANDING: { label: "Outstanding", className: "bg-amber-100 text-amber-800 hover:bg-amber-100" },
  DELINQUENT: { label: "Delinquent", className: "bg-red-100 text-red-800 hover:bg-red-100" },
  RETIRED: { label: "Retired", className: "bg-green-100 text-green-800 hover:bg-green-100" },
  AWAITING_PAYMENT: { label: "Awaiting payment", className: "bg-blue-100 text-blue-800 hover:bg-blue-100" },
  REJECTED: { label: "Rejected", className: "bg-gray-100 text-gray-700 hover:bg-gray-100" },
};

const RETIREMENT_LABEL: Record<string, string> = {
  PENDING: "Submitted, pending review",
  REVIEWED: "Reviewed",
  AUTHORIZED: "Authorized",
  APPROVED: "Approved",
};

function daysText(row: MyAdvanceRow) {
  if (row.days_outstanding === null) return "-";
  if (row.days_outstanding <= 0) return "Not yet due";
  return `${row.days_outstanding} day${row.days_outstanding === 1 ? "" : "s"} since return`;
}

export default function MyAdvancesPage() {
  const [data, setData] = useState<MyAdvancesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setLoadError(null);
        const response = await AxiosWithToken.get("finance/my-advances/");
        if (!cancelled) setData(response.data?.data ?? null);
      } catch (error: any) {
        if (!cancelled) {
          setLoadError(
            error?.response?.data?.message ||
              error?.response?.data?.detail ||
              "Could not load your advances. Please try again."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const rows = data?.advances ?? [];
  const summary = data?.summary;
  const limit = data?.delinquent_after_days ?? 30;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My Advances</h1>
        <p className="text-muted-foreground mt-1">
          Travel advances paid to you and whether they have been retired. An advance must be retired
          (travel expense report approved) within {limit} days of your return.
        </p>
      </div>

      {summary?.has_delinquent && (
        <div className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-red-800">
          <AlertTriangle className="w-5 h-5 mt-0.5 shrink-0" />
          <div>
            <p className="font-semibold">
              You have {summary.delinquent_count} advance{summary.delinquent_count === 1 ? "" : "s"} not retired
              within {limit} days of return.
            </p>
            <p className="text-sm">
              No further advance can be paid to you until it is retired. Submit your travel expense report as soon as
              possible.
            </p>
          </div>
        </div>
      )}

      {summary && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total outstanding</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{naira(summary.total_outstanding)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Advances not yet retired</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{summary.outstanding_count}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Delinquent</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${summary.delinquent_count ? "text-red-600" : ""}`}>
                {summary.delinquent_count}
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Advances</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Loading your advances...
            </div>
          ) : loadError ? (
            <div className="flex items-center gap-2 py-8 text-red-600">
              <AlertCircle className="w-5 h-5" />
              {loadError}
            </div>
          ) : rows.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              You have no travel advances on record.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>EA number</TableHead>
                    <TableHead>Destination</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Paid on</TableHead>
                    <TableHead>Returned on</TableHead>
                    <TableHead>Retirement (TER)</TableHead>
                    <TableHead>Days outstanding</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => {
                    const badge = STATE_LABEL[row.state] ?? STATE_LABEL.OUTSTANDING;
                    return (
                      <TableRow key={row.ea_id}>
                        <TableCell className="font-medium">
                          <Link
                            href={`/dashboard/admin/expense-authorization/${row.ea_id}`}
                            className="text-primary hover:underline"
                          >
                            {row.ta_number || "View EA"}
                          </Link>
                        </TableCell>
                        <TableCell>{row.destinations || "-"}</TableCell>
                        <TableCell className="text-right">{naira(row.amount)}</TableCell>
                        <TableCell>{fmtDate(row.paid_on)}</TableCell>
                        <TableCell>{fmtDate(row.returned_on)}</TableCell>
                        <TableCell>
                          {row.retirement_status ? (
                            row.retirement_id ? (
                              <Link
                                href={`/dashboard/admin/travel-expenses-report/${row.retirement_id}`}
                                className="text-primary hover:underline"
                              >
                                {RETIREMENT_LABEL[row.retirement_status] ?? row.retirement_status}
                              </Link>
                            ) : (
                              RETIREMENT_LABEL[row.retirement_status] ?? row.retirement_status
                            )
                          ) : row.payment_status === "PAID" ? (
                            <span className="text-muted-foreground">Not submitted</span>
                          ) : (
                            "-"
                          )}
                        </TableCell>
                        <TableCell className={row.delinquent ? "text-red-600 font-semibold" : ""}>
                          {daysText(row)}
                        </TableCell>
                        <TableCell>
                          <Badge className={badge.className}>{badge.label}</Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
