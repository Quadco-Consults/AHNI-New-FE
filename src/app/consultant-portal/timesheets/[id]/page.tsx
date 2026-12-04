"use client";

import { localISODate } from "@/utils/localDate";
import { useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  ArrowLeft,
  Calendar,
  Clock,
  CheckCircle,
  XCircle,
  AlertTriangle,
  User,
  FileText,
  Printer,
  Download,
} from "lucide-react";
import { useTimesheetDetail } from "@/features/consultant-portal/controllers/timesheetController";
import { LoadingSpinner } from "@/components/Loading";
import {
  DocFields,
  DocSection,
  DocTextBlock,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  SignatureBlock,
  docDate,
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";
import { useReactToPrint } from "react-to-print";

export default function TimesheetDetailPage() {
  const router = useRouter();
  const params = useParams();
  const timesheetId = params?.id as string;
  const printRef = useRef<HTMLDivElement>(null);

  const { data: timesheetData, isLoading, error } = useTimesheetDetail(timesheetId);
  const timesheet = timesheetData?.data;

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Timesheet_${localISODate()}`,
    pageStyle: `
      @page {
        size: A4;
        margin: 20mm;
      }
      @media print {
        body {
          -webkit-print-color-adjust: exact;
          print-color-adjust: exact;
        }
        .no-print {
          display: none !important;
        }
      }
    `,
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case 'approved':
        return <Badge className="bg-green-500 text-white">Approved</Badge>;
      case 'submitted':
        return <Badge className="bg-blue-500 text-white">Pending Review</Badge>;
      case 'rejected':
        return <Badge variant="destructive">Rejected</Badge>;
      case 'draft':
        return <Badge variant="secondary">Draft</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'approved':
        return <CheckCircle className="h-6 w-6 text-green-500" />;
      case 'rejected':
        return <XCircle className="h-6 w-6 text-red-500" />;
      default:
        return <Clock className="h-6 w-6 text-blue-500" />;
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-96">
        <LoadingSpinner />
        <span className="ml-2">Loading timesheet...</span>
      </div>
    );
  }

  if (error || !timesheet) {
    return (
      <div className="space-y-4">
        <Button variant="outline" onClick={() => router.back()}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <Alert variant="destructive">
          <AlertDescription>
            Failed to load timesheet. It may not exist or you don't have permission to view it.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between no-print">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            size="icon"
            onClick={() => router.back()}
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Timesheet Report</h1>
            <p className="text-gray-600 mt-1">View your submitted timesheet</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handlePrint()}>
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
          <Button variant="outline" onClick={() => handlePrint()}>
            <Download className="h-4 w-4 mr-2" />
            Download PDF
          </Button>
        </div>
      </div>

        {/* Status Card */}
        <Card className="mb-6 no-print">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {getStatusIcon(timesheet.status)}
                <div>
                  <p className="text-sm text-gray-600 mb-1">Status</p>
                  {getStatusBadge(timesheet.status)}
                </div>
              </div>
              {timesheet.approved_datetime && (
                <div className="text-right">
                  <p className="text-sm text-gray-600">Approved On</p>
                  <p className="font-medium">{formatDate(timesheet.approved_datetime)}</p>
                </div>
              )}
              {timesheet.submitted_datetime && !timesheet.approved_datetime && (
                <div className="text-right">
                  <p className="text-sm text-gray-600">Submitted On</p>
                  <p className="font-medium">{formatDate(timesheet.submitted_datetime)}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Rejection Alert */}
        {timesheet.status === 'rejected' && timesheet.rejection_reason && (
          <Alert variant="destructive" className="mb-6 no-print">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              <div className="font-semibold">Timesheet Rejected</div>
              <div className="text-sm mt-1">{timesheet.rejection_reason}</div>
            </AlertDescription>
          </Alert>
        )}

      {/* Printable Content */}
      <div ref={printRef}>
        <DocumentPage>
          <DocumentHeader title="Consultant Timesheet" />

          <DocFields
            rows={[
              ["Start Date", docDate(timesheet.start_date)],
              ["End Date", docDate(timesheet.end_date)],
              ["Total Hours", timesheet.total_hours],
              ["Status", timesheet.status],
              ...(timesheet.submitted_datetime ? ([["Submitted On", docDate(timesheet.submitted_datetime)]] as [string, string][]) : []),
              ...(timesheet.approved_datetime ? ([["Approved On", docDate(timesheet.approved_datetime)]] as [string, string][]) : []),
            ]}
          />

          <DocSection title="Work Performed">
            {timesheet.entries && timesheet.entries.length > 0 ? (
              <table className={docTable}>
                <thead>
                  <tr>
                    <th className={`${docTh} w-10`}>S/N</th>
                    <th className={docTh}>Activity</th>
                    <th className={`${docTh} w-40`}>Date</th>
                    <th className={`${docThRight} w-20`}>Hours</th>
                  </tr>
                </thead>
                <tbody>
                  {timesheet.entries.map((entry, index) => (
                    <tr key={entry.id}>
                      <td className={docTd}>{index + 1}</td>
                      <td className={docTd}>
                        <p className="font-bold">{entry.activity_name}</p>
                        {entry.description && <p className="whitespace-pre-wrap">{entry.description}</p>}
                      </td>
                      <td className={docTd}>{entry.date ? docDate(entry.date) : ""}</td>
                      <td className={docTdRight}>{entry.hours_worked}</td>
                    </tr>
                  ))}
                  <tr className="font-bold">
                    <td colSpan={3} className={`${docTd} text-right`}>Total Hours</td>
                    <td className={docTdRight}>{timesheet.total_hours}</td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <p className="italic">No activity details available</p>
            )}
          </DocSection>

          {timesheet.status === "rejected" && timesheet.rejection_reason && (
            <DocTextBlock label="Rejection reason">{timesheet.rejection_reason}</DocTextBlock>
          )}

          <SignatureBlock
            signatories={[
              {
                label: "Supervisor / Approver",
                name: timesheet.approved_by?.name || timesheet.approver?.name,
                position: timesheet.approver?.email ? `Email: ${timesheet.approver.email}` : undefined,
                date: timesheet.approved_datetime,
                done: !!(timesheet.approved_by && timesheet.approved_datetime),
              },
            ]}
          />

          <DocumentFooter note="Achieving Health Nigeria Initiative - Consultant Portal. Tel: +234-09-4615555 / +234-09-461500 | Email: info@ahnigeria.org.ng" />
        </DocumentPage>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-2 no-print">
        <Button variant="outline" onClick={() => router.push('/consultant-portal/timesheets')}>
          Back to Timesheets
        </Button>
      </div>
    </div>
  );
}
