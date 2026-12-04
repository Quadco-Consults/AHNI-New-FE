"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertCircle, FileText, Loader2 } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import PayslipViewer from "@/features/hr/components/payslip/PayslipViewer";
import { formatCurrency, formatDate } from "@/features/hr/controllers/payslipController";

interface MyPayslipRow {
  id: string;
  month: string;
  period: string;
  gross_salary: number;
  total_deductions: number;
  net_salary: number;
  batch_status: string;
  payment_status: string;
  payment_date: string | null;
  pay_date: string | null;
}

function statusBadge(row: MyPayslipRow) {
  if (row.payment_status === "paid" || row.batch_status === "paid") {
    return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Paid</Badge>;
  }
  if (row.payment_status === "failed") {
    return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Payment failed</Badge>;
  }
  return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">Approved, awaiting payment</Badge>;
}

export default function MyPayslipsPage() {
  const [rows, setRows] = useState<MyPayslipRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setLoadError(null);
        const response = await AxiosWithToken.get("hr/employee-benefits/payslips/mine/");
        const data = response.data?.data;
        if (!cancelled) setRows(Array.isArray(data) ? data : []);
      } catch (error: any) {
        if (!cancelled) {
          setLoadError(
            error?.response?.data?.message ||
              error?.response?.data?.detail ||
              "Could not load your payslips. Please try again."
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

  const latest = rows[0];

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My Payslips</h1>
        <p className="text-muted-foreground mt-1">
          Your payslips from approved payroll runs. Open one to view, print or save it as PDF.
        </p>
      </div>

      {latest && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Latest period</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{latest.period}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Latest gross pay</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(latest.gross_salary)}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Latest net pay</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(latest.net_salary)}</div>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Payslips</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-12 text-muted-foreground">
              <Loader2 className="w-5 h-5 animate-spin mr-2" />
              Loading your payslips...
            </div>
          ) : loadError ? (
            <div className="flex items-center gap-2 py-8 text-red-600">
              <AlertCircle className="w-5 h-5" />
              {loadError}
            </div>
          ) : rows.length === 0 ? (
            <div className="py-12 text-center text-muted-foreground">
              No payslips yet. Payslips appear here once a payroll run that includes you is approved.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Period</TableHead>
                    <TableHead className="text-right">Gross pay</TableHead>
                    <TableHead className="text-right">Deductions</TableHead>
                    <TableHead className="text-right">Net pay</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Paid on</TableHead>
                    <TableHead className="text-right">Payslip</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">{row.period}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.gross_salary)}</TableCell>
                      <TableCell className="text-right">{formatCurrency(row.total_deductions)}</TableCell>
                      <TableCell className="text-right font-semibold">{formatCurrency(row.net_salary)}</TableCell>
                      <TableCell>{statusBadge(row)}</TableCell>
                      <TableCell>
                        {row.payment_date ? formatDate(row.payment_date) : row.pay_date ? `Due ${formatDate(row.pay_date)}` : "-"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="outline" size="sm" onClick={() => setOpenId(row.id)}>
                          <FileText className="w-4 h-4 mr-1" />
                          View / Print
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {openId && (
        <PayslipViewer open={!!openId} onClose={() => setOpenId(null)} payrollRecordId={openId} />
      )}
    </div>
  );
}
