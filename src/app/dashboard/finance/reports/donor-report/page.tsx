"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DocFields, DocSection, DocumentFooter, DocumentHeader, DocumentPage, docDate, docMoney, docTable, docTd, docTdRight, docTh, docThRight } from "@/components/documents/DocumentShell";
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
import {
  Download,
  FileText,
  Calendar as CalendarIcon,
  TrendingUp,
  DollarSign,
  Target,
  Activity,
  Users,
  XCircle,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import { LoadingSpinner } from "@/components/Loading";
import { cn } from "@/lib/utils";
import axiosInstance from "@/constants/api_management/MyHttpHelperWithToken";

export default function DonorReportPage() {
  const [startDate, setStartDate] = useState<Date>(
    new Date(new Date().getFullYear(), 0, 1)
  );
  const [endDate, setEndDate] = useState<Date>(new Date());
  const [selectedProject, setSelectedProject] = useState<string>("");

  // Fetch projects list
  const { data: projectsData } = useQuery({
    queryKey: ["projects-for-reports"],
    queryFn: async () => {
      const response = await axiosInstance.get(
        "/finance/reports/projects-list/"
      );
      return response.data;
    },
  });

  // Fetch donor report
  const {
    data: reportData,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["donor-report", selectedProject, startDate, endDate],
    queryFn: async () => {
      if (!selectedProject) return null;

      const params = new URLSearchParams({
        project_id: selectedProject,
        start_date: format(startDate, "yyyy-MM-dd"),
        end_date: format(endDate, "yyyy-MM-dd"),
      });

      const response = await axiosInstance.get(
        `/finance/reports/donor-monthly-report/?${params.toString()}`
      );
      return response.data;
    },
    enabled: !!selectedProject,
  });

  const exportToPDF = async () => {
    if (!selectedProject) {
      toast.error("Please select a project first");
      return;
    }

    try {
      const params = new URLSearchParams({
        project_id: selectedProject,
        start_date: format(startDate, "yyyy-MM-dd"),
        end_date: format(endDate, "yyyy-MM-dd"),
      });

      const response = await axiosInstance.get(
        `/finance/reports/donor-monthly-report/pdf/?${params.toString()}`,
        { responseType: "blob" }
      );

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Donor_Report_${format(startDate, "yyyy-MM-dd")}_to_${format(endDate, "yyyy-MM-dd")}.pdf`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();

      toast.success("Donor report exported to PDF successfully!");
    } catch (error) {
      toast.error("Failed to export PDF");
      console.error(error);
    }
  };

  const printReport = () => {
    window.print();
  };

  if (!selectedProject) {
    return (
      <div className="space-y-6 p-6">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Users className="w-8 h-8" />
            Donor Financial Reports
          </h1>
          <p className="text-muted-foreground mt-1">
            Project-specific financial summaries for donors
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Select a Project</CardTitle>
          </CardHeader>
          <CardContent>
            <Select value={selectedProject} onValueChange={setSelectedProject}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a project to generate report" />
              </SelectTrigger>
              <SelectContent>
                {projectsData?.projects?.map((project: any) => (
                  <SelectItem key={project.id} value={project.id}>
                    {project.project_id} - {project.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <LoadingSpinner />
        <p className="ml-4">Loading donor report...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <XCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold mb-2">Error Loading Report</h2>
          <p className="text-gray-600">{(error as Error).message}</p>
        </div>
      </div>
    );
  }

  const projectInfo = reportData?.project_information;
  const executiveSummary = reportData?.executive_summary;
  const financialMetrics = reportData?.financial_metrics;

  return (
    <div className="space-y-6 p-6 print:p-0">
      {/* Header */}
      <div className="flex items-center justify-between print:hidden">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Users className="w-8 h-8" />
            Donor Financial Report
          </h1>
          <p className="text-muted-foreground mt-1">
            {projectInfo?.project_name}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={exportToPDF}>
            <FileText size={16} className="mr-2" />
            PDF
          </Button>
          <Button onClick={printReport}>Print</Button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-4 flex-wrap print:hidden">
        <Select value={selectedProject} onValueChange={setSelectedProject}>
          <SelectTrigger className="w-64">
            <SelectValue placeholder="Select Project" />
          </SelectTrigger>
          <SelectContent>
            {projectsData?.projects?.map((project: any) => (
              <SelectItem key={project.id} value={project.id}>
                {project.project_id} - {project.title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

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
              From: {startDate ? format(startDate, "PPP") : <span>Start</span>}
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
              To: {endDate ? format(endDate, "PPP") : <span>End</span>}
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
      </div>

      {/* Donor financial report (screen and print) */}
      <DocumentPage>
        <DocumentHeader
          title={reportData?.report_type || "Donor Financial Report"}
          subtitle={executiveSummary?.period_covered}
          date={reportData?.report_date || new Date()}
          dateLabel="Report date"
        />

        <DocSection title="Key figures">
          <DocFields
            rows={[
              ["Total award", docMoney(executiveSummary?.total_award, "NGN ")],
              ["Funds spent", `${docMoney(executiveSummary?.funds_spent, "NGN ")}${executiveSummary?.utilization_rate !== undefined ? ` (${Number(executiveSummary.utilization_rate).toFixed(1)}% utilised)` : ""}`],
              ["Remaining balance (award not yet spent)", docMoney(executiveSummary?.remaining_balance, "NGN ")],
              ["Project health", executiveSummary?.project_health],
              ...(executiveSummary?.cash_on_hand !== undefined
                ? ([
                    ["Cash on hand", docMoney(executiveSummary.cash_on_hand, "NGN ")],
                    ["Funds received", docMoney(executiveSummary?.funds_received || 0, "NGN ")],
                  ] as [string, string][])
                : []),
            ]}
          />
        </DocSection>

        <DocSection title="Executive summary">
          <DocFields
            columns={1}
            rows={[
              ["Reporting period", executiveSummary?.period_covered],
              ["Revenue recognised", docMoney(executiveSummary?.revenue_recognized, "NGN ")],
              ["Expenses incurred", docMoney(executiveSummary?.expenses_incurred, "NGN ")],
              [<span key="np" className="font-bold">Net position</span>, <span key="npv" className="font-bold">{docMoney(executiveSummary?.net_position, "NGN ")}</span>],
            ]}
          />
        </DocSection>

        <DocSection title="Financial metrics">
          <table className={docTable}>
            <thead>
              <tr>
                <th className={docTh}>Measure</th>
                <th className={docThRight}>Amount (NGN)</th>
                <th className={docThRight}>% of total award</th>
              </tr>
            </thead>
            <tbody>
              <tr><td className={docTd}>Obligations</td><td className={docTdRight}>{docMoney(financialMetrics?.total_obligations)}</td><td className={docTdRight}>{financialMetrics?.obligation_rate}%</td></tr>
              <tr><td className={docTd}>Disbursements</td><td className={docTdRight}>{docMoney(financialMetrics?.total_disbursements)}</td><td className={docTdRight}>{financialMetrics?.disbursement_rate}%</td></tr>
              <tr><td className={docTd}>Expenditures</td><td className={docTdRight}>{docMoney(financialMetrics?.total_expenditures)}</td><td className={docTdRight}>{financialMetrics?.expenditure_rate}%</td></tr>
            </tbody>
          </table>
        </DocSection>

        {reportData?.donor_information && reportData.donor_information.length > 0 && (
          <DocSection title="Donor information">
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={docTh}>Donor</th>
                  <th className={docTh}>Contact</th>
                  <th className={docTh}>Email</th>
                </tr>
              </thead>
              <tbody>
                {reportData.donor_information.map((donor: any, index: number) => (
                  <tr key={index}>
                    <td className={docTd}>{donor.name}</td>
                    <td className={docTd}>{donor.contact_person || "-"}</td>
                    <td className={docTd}>{donor.email || "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DocSection>
        )}

        <DocumentFooter
          note={
            <>
              Report generated: {docDate(reportData?.report_date)}. System: AHNi ERP Financial Management System. This report provides a
              comprehensive financial summary for the specified project and period. For detailed financial statements, please refer to the
              Balance Sheet and Income Statement sections.
            </>
          }
        />
      </DocumentPage>
    </div>
  );
}
