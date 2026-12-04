"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DocSection, DocumentFooter, DocumentHeader, DocumentPage, docMoney, docTable, docTd, docTdRight, docTh, docThRight } from "@/components/documents/DocumentShell";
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
import { TrendingUp, FileText, Calendar as CalendarIcon, ArrowDownCircle, ArrowUpCircle, Activity, XCircle } from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { LoadingSpinner } from "@/components/Loading";
import { useCashFlowStatement } from "../hooks/useFinancialStatements";
import { useGetAllProjects } from "@/features/projects/controllers/projectController";
import { cn } from "@/lib/utils";

export default function CashFlowPage() {
  const [startDate, setStartDate] = useState<Date>(new Date(new Date().getFullYear(), 0, 1));
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [projectId, setProjectId] = useState<string | undefined>(undefined);

  // Fetch all projects for dropdown
  const { data: projectsData } = useGetAllProjects({
    page: 1,
    size: 1000,
    search: "",
  });

  const { data, isLoading, error } = useCashFlowStatement({
    start_date: startDate,
    end_date: endDate,
    project_id: projectId,
  });

  const exportToPDF = () => {
    toast.info("PDF export feature coming soon!");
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
        <p className="ml-4">Loading Cash Flow Statement...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Error Loading Cash Flow Statement</h2>
          <p className="text-gray-600">{(error as Error).message}</p>
        </div>
      </div>
    );
  }

  const netCashChange = data?.net_change || 0;
  const isPositiveCashFlow = netCashChange >= 0;

  return (
    <div className="space-y-6 p-6 print:p-0">
      {/* Header - hide on print */}
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <TrendingUp className="w-8 h-8" />
            {data?.statement_name || "Cash Flow Statement"}
          </h1>
          <p className="text-muted-foreground mt-1">
            {data?.period || `${format(startDate, "MMMM dd, yyyy")} - ${format(endDate, "MMMM dd, yyyy")}`}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportToExcel}>
            <FileText size={16} className="mr-2" />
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
                !startDate && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              From: {startDate ? format(startDate, "PPP") : "Pick start date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={startDate}
              onSelect={(date) => date && setStartDate(date)}
              initialFocus
            />
          </PopoverContent>
        </Popover>

        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                "justify-start text-left font-normal",
                !endDate && "text-muted-foreground"
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              To: {endDate ? format(endDate, "PPP") : "Pick end date"}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0">
            <Calendar
              mode="single"
              selected={endDate}
              onSelect={(date) => date && setEndDate(date)}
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
            {projectsData?.data?.results?.map((project: any) => (
              <SelectItem key={project.id} value={project.id}>
                {project.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 print:hidden">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Opening Cash</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              ₦{data?.opening_cash?.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Net Cash Change</CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-2xl font-bold ${isPositiveCashFlow ? 'text-green-600' : 'text-red-600'}`}>
              {isPositiveCashFlow ? '+' : ''}₦{netCashChange?.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Closing Cash</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">
              ₦{data?.closing_cash?.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || "0.00"}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-gray-600">Cash Flow Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              {isPositiveCashFlow ? (
                <ArrowUpCircle className="w-6 h-6 text-green-600" />
              ) : (
                <ArrowDownCircle className="w-6 h-6 text-red-600" />
              )}
              <p className={`text-2xl font-bold ${isPositiveCashFlow ? 'text-green-600' : 'text-red-600'}`}>
                {isPositiveCashFlow ? 'Positive' : 'Negative'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cash flow statement (screen and print) */}
      <DocumentPage>
        <DocumentHeader
          title={data?.statement_name || "Cash Flow Statement"}
          subtitle={data?.period}
          date={new Date()}
        />
        <table className={docTable}>
          <tbody>
            <tr className="font-bold">
              <td className={docTd}>Cash at Beginning of Period</td>
              <td className={`${docTdRight} w-[180px]`}>{docMoney(data?.opening_cash || 0)}</td>
            </tr>
          </tbody>
        </table>
        {([
          ["Cash from Operating Activities", data?.operating_activities, "Net Cash from Operating Activities", "No operating activities recorded"],
          ["Cash from Investing Activities", data?.investing_activities, "Net Cash from Investing Activities", "No investing activities recorded"],
          ["Cash from Financing Activities", data?.financing_activities, "Net Cash from Financing Activities", "No financing activities recorded"],
        ] as [string, any, string, string][]).map(([title, section, totalLabel, empty]) => (
          <DocSection key={title} title={title}>
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={docTh}>Description</th>
                  <th className={`${docThRight} w-[180px]`}>Amount (NGN)</th>
                </tr>
              </thead>
              <tbody>
                {section?.activities && section.activities.length > 0 ? (
                  <>
                    {section.activities.map((activity: any, index: number) => (
                      <tr key={index}>
                        <td className={docTd}>{activity.description}</td>
                        <td className={docTdRight}>{docMoney(activity.amount)}</td>
                      </tr>
                    ))}
                    <tr className="border-t-2 border-black font-bold">
                      <td className={`${docTd} text-right`}>{totalLabel}</td>
                      <td className={docTdRight}>{docMoney(section.total || 0)}</td>
                    </tr>
                  </>
                ) : (
                  <tr>
                    <td colSpan={2} className={`${docTd} text-center`}>{empty}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </DocSection>
        ))}

        <DocSection title="Summary">
          <table className={docTable}>
            <tbody>
              <tr><td className={docTd}>Net Cash from Operating Activities</td><td className={`${docTdRight} w-[180px]`}>{docMoney(data?.operating_activities?.total || 0)}</td></tr>
              <tr><td className={docTd}>Net Cash from Investing Activities</td><td className={docTdRight}>{docMoney(data?.investing_activities?.total || 0)}</td></tr>
              <tr><td className={docTd}>Net Cash from Financing Activities</td><td className={docTdRight}>{docMoney(data?.financing_activities?.total || 0)}</td></tr>
              <tr className="border-t-2 border-black font-bold"><td className={docTd}>Net Increase/(Decrease) in Cash</td><td className={docTdRight}>{docMoney(netCashChange)}</td></tr>
              <tr><td className={docTd}>Cash at Beginning of Period</td><td className={docTdRight}>{docMoney(data?.opening_cash || 0)}</td></tr>
              <tr className="border-t-2 border-black font-bold"><td className={docTd}>Cash at End of Period</td><td className={docTdRight}>{docMoney(data?.closing_cash || 0)}</td></tr>
            </tbody>
          </table>
          <p className="mt-2 text-[13px]">
            <span className="font-bold">Note for NGO operations:</span> This cash flow statement categorizes all cash movements into operating, investing, and financing activities to provide a clear picture of how cash is generated and used in the organization&apos;s mission and programs.
          </p>
        </DocSection>
        <DocumentFooter />
      </DocumentPage>
    </div>
  );
}
