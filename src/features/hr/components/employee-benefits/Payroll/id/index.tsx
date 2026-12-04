"use client";

import React, { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, Download, Trash2 } from "lucide-react";
import { toast } from "sonner";

import Card from "@/components/Card";
import ConfirmationDialog from "@/components/ConfirmationDialog";
import GoBack from "@/components/GoBack";
import { Loading } from "@/components/Loading";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import Summary from "./Summary";
import BreakDown from "./DetailedBreakdown";
import { STATUS_STYLE, monthLabel, payrollError, usePayrollActions, usePayrollRun } from "../payrollApi";
import { downloadPayrollReport } from "../payrollPdf";
import { PayDateNote, PayrollFlags } from "../PayrollPolicy";

const PayRollDetails = () => {
  const id = (useParams<{ id: string }>()?.id ?? '') as string;
  const router = useRouter();
  const { data: run, isLoading, error } = usePayrollRun(id);
  const { approve, remove } = usePayrollActions();
  const [confirm, setConfirm] = useState<"approve" | "delete" | null>(null);

  if (isLoading) return <Loading />;
  if (error || !run)
    return (
      <Card>
        <p className="text-sm text-gray-600">This payroll was not found.</p>
      </Card>
    );

  const act = async () => {
    try {
      if (confirm === "approve") {
        await approve.mutateAsync(run.id!);
        toast.success("Payroll approved");
      } else if (confirm === "delete") {
        await remove.mutateAsync(run.id!);
        toast.success("Payroll deleted");
        router.push("/dashboard/hr/employee-benefit/pay-roll");
      }
    } catch (e) {
      toast.error(payrollError(e));
    } finally {
      setConfirm(null);
    }
  };

  return (
    <div className="space-y-5">
      <Tabs defaultValue="payroll-summary">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <GoBack />
            <TabsList>
              <TabsTrigger value="payroll-summary">Payroll Summary</TabsTrigger>
              <TabsTrigger value="detailed-breakdown">Detailed Breakdown</TabsTrigger>
            </TabsList>
            <Badge variant="default" className={cn("p-1 rounded-lg capitalize shadow-none hover:bg-inherit", STATUS_STYLE[run.status || "draft"])}>
              {run.status}
            </Badge>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => downloadPayrollReport(run).catch((e) => toast.error(payrollError(e, "Could not create the PDF")))}>
              <Download className="h-4 w-4 mr-1" /> Download PDF
            </Button>
            {run.status === "draft" && (
              <>
                <Button variant="outline" className="text-red-600" onClick={() => setConfirm("delete")}>
                  <Trash2 className="h-4 w-4 mr-1" /> Delete
                </Button>
                <Button onClick={() => setConfirm("approve")}>
                  <CheckCircle2 className="h-4 w-4 mr-1" /> Approve
                </Button>
              </>
            )}
          </div>
        </div>
        {run.notes && <p className="mt-3 text-sm text-gray-600">Notes: {run.notes}</p>}
        <PayDateNote payDate={run.pay_date} className="mt-3" />
        {!!run.flags?.length && (
          <div className="mt-3">
            <PayrollFlags flags={run.flags} />
          </div>
        )}
        <TabsContent value="payroll-summary">
          <Summary {...run} />
        </TabsContent>
        <TabsContent value="detailed-breakdown">
          <BreakDown employees={run.employees} payrollId={id} />
        </TabsContent>
      </Tabs>

      <ConfirmationDialog
        open={!!confirm}
        title={confirm === "approve" ? `Approve the ${monthLabel(run.month)} payroll?` : "Delete this draft payroll?"}
        description={
          confirm === "approve"
            ? `${run.total_employees} employee(s). Once approved it can't be changed or deleted, salary withholdings are recorded as recovered, and Finance can process payment.` +
              (run.flags?.length ? ` ${run.flags.length} employee(s) still have timesheet or compensation issues listed on this page.` : "")
            : "The draft will be removed. You can generate it again."
        }
        loading={approve.isPending || remove.isPending}
        onCancel={() => setConfirm(null)}
        onOk={act}
      />
    </div>
  );
};

export default PayRollDetails;
