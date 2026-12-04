"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DocSection, DocumentFooter, DocumentHeader, DocumentPage, docDate, docMoney, docTable, docTd, docTdRight, docTh, docThRight } from "@/components/documents/DocumentShell";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Download, FileText, Calendar as CalendarIcon, Building2, CheckCircle2, XCircle } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { LoadingSpinner } from "@/components/Loading";
import { useBalanceSheet } from "../hooks/useFinancialStatements";
import { cn } from "@/lib/utils";
import axiosInstance from "@/constants/api_management/MyHttpHelperWithToken";
import { BalanceSheetPieChart, AssetsBreakdownChart, LiabilitiesEquityChart } from "../components/FinancialCharts";

export default function BalanceSheetPage() {
  const [asOfDate, setAsOfDate] = useState<Date>(new Date());
  const [projectId, setProjectId] = useState<string | undefined>(undefined);

  const { data, isLoading, error } = useBalanceSheet({
    as_of_date: asOfDate,
    project_id: projectId,
  });

  const exportToPDF = async () => {
    try {
      const params = new URLSearchParams();
      if (asOfDate) {
        params.append("as_of_date", format(asOfDate, "yyyy-MM-dd"));
      }
      if (projectId) {
        params.append("project_id", projectId);
      }

      const response = await axiosInstance.get(
        `/finance/financial-statements/balance-sheet/pdf/?${params.toString()}`,
        { responseType: "blob" }
      );

      // Create download link
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Balance_Sheet_${format(asOfDate, "yyyy-MM-dd")}.pdf`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success("Balance Sheet exported to PDF successfully!");
    } catch (error) {
      toast.error("Failed to export PDF");
      console.error(error);
    }
  };

  const exportToExcel = () => {
    toast.info("Excel export feature coming soon!");
  };

  const printReport = () => {
    window.print();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <LoadingSpinner />
        <p className="ml-4">Loading Balance Sheet...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Error Loading Balance Sheet</h2>
          <p className="text-gray-600">{(error as Error).message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 print:p-0">
      {/* Header - hide on print */}
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Building2 className="w-8 h-8" />
            {data?.statement_name || "Statement of Financial Position"}
          </h1>
          <p className="text-muted-foreground mt-1">
            As of {data?.as_of_date || format(asOfDate, "MMMM dd, yyyy")}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportToExcel}>
            <Download size={16} className="mr-2" />
            Excel
          </Button>
          <Button variant="outline" onClick={exportToPDF}>
            <FileText size={16} className="mr-2" />
            PDF
          </Button>
          <Button onClick={printReport}>Print</Button>
        </div>
      </div>

      {/* Filters - hide on print */}
      <div className="flex gap-4 print:hidden">
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "justify-start text-left font-normal",
                !asOfDate && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {asOfDate ? format(asOfDate, "PPP") : <span>Pick a date</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={asOfDate}
              onSelect={(date) => date && setAsOfDate(date)}
              initialFocus
            />
          </PopoverContent>
        </Popover>

        <Select value={projectId || "ALL"} onValueChange={(val) => setProjectId(val === "ALL" ? undefined : val)}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder="Select Project" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">All Projects</SelectItem>
            {/* TODO: Add dynamic projects list */}
          </SelectContent>
        </Select>
      </div>

      {/* Balance Status */}
      {data?.is_balanced !== undefined && (
        <div className={`flex items-center gap-2 p-4 rounded-lg ${data.is_balanced ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'} print:hidden`}>
          {data.is_balanced ? (
            <>
              <CheckCircle2 className="w-5 h-5" />
              <span className="font-medium">Balance Sheet is balanced</span>
            </>
          ) : (
            <>
              <XCircle className="w-5 h-5" />
              <span className="font-medium">Warning: Balance Sheet is not balanced!</span>
            </>
          )}
        </div>
      )}

      {/* Visualizations - hide on print */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:hidden">
        <BalanceSheetPieChart data={data || {}} />
        <AssetsBreakdownChart data={data || {}} />
      </div>

      {data && (data.liabilities?.accounts?.length || 0) > 0 && (
        <div className="print:hidden">
          <LiabilitiesEquityChart data={data} />
        </div>
      )}

      {/* Statement of financial position (screen and print) */}
      <DocumentPage>
        <DocumentHeader
          title={data?.statement_name || "Statement of Financial Position"}
          subtitle={`As of ${data?.as_of_date ? docDate(data.as_of_date) : docDate(asOfDate)}`}
          date={new Date()}
        />
        {([
          ["Assets", data?.assets?.accounts, "Total Assets", data?.total_assets, "No asset accounts with balances"],
          ["Liabilities", data?.liabilities?.accounts, "Total Liabilities", data?.total_liabilities, "No liability accounts with balances"],
          ["Net Assets (Equity)", data?.equity?.accounts, "Total Net Assets", data?.total_equity, "No equity accounts with balances"],
        ] as [string, any[] | undefined, string, number | undefined, string][]).map(([title, accounts, totalLabel, total, empty]) => (
          <DocSection key={title} title={title}>
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={`${docTh} w-[120px]`}>Account Code</th>
                  <th className={docTh}>Account Name</th>
                  <th className={`${docThRight} w-[180px]`}>Amount (NGN)</th>
                </tr>
              </thead>
              <tbody>
                {accounts && accounts.length > 0 ? (
                  accounts.map((account: any) => (
                    <tr key={account.account_code}>
                      <td className={docTd}>{account.account_code}</td>
                      <td className={docTd}>{account.account_name}</td>
                      <td className={docTdRight}>{account.formatted}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className={`${docTd} text-center`}>{empty}</td>
                  </tr>
                )}
                {accounts && accounts.length > 0 && (
                  <tr className="border-t-2 border-black font-bold">
                    <td colSpan={2} className={`${docTd} text-right`}>{totalLabel}</td>
                    <td className={docTdRight}>{docMoney(total)}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </DocSection>
        ))}

        <DocSection title="Balance check">
          <table className={docTable}>
            <tbody>
              <tr>
                <td className={docTd}>Total Assets</td>
                <td className={`${docTdRight} w-[180px]`}>{docMoney(data?.total_assets)}</td>
              </tr>
              <tr>
                <td className={docTd}>Total Liabilities + Equity</td>
                <td className={docTdRight}>{docMoney((data?.total_liabilities || 0) + (data?.total_equity || 0))}</td>
              </tr>
              <tr className="border-t-2 border-black font-bold">
                <td className={docTd}>Difference</td>
                <td className={docTdRight}>{docMoney((data?.total_assets || 0) - ((data?.total_liabilities || 0) + (data?.total_equity || 0)))}</td>
              </tr>
            </tbody>
          </table>
          {data?.is_balanced !== undefined && (
            <p className="mt-2">Status: {data.is_balanced ? "Balanced" : "Not balanced"}</p>
          )}
        </DocSection>
        <DocumentFooter />
      </DocumentPage>
    </div>
  );
}
