"use client";

import GoBack from "@/components/GoBack";
import { useParams } from "next/navigation";
import VendorsEvaluaionAndPerformanceAPI from "@/features/procurement/controllers/vendorPerformanceEvaluationController";
import { Button } from "@/components/ui/button";
import {
  DocFields,
  DocSection,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  SignatureBlock,
  docDate,
  docTable,
  docTd,
  docTdRight,
  docTh,
} from "@/components/documents/DocumentShell";
import { downloadDocumentPdf } from "@/components/documents/downloadDocumentPdf";
import { toast } from "sonner";
import EvaluationActions from "./EvaluationActions";

const VendorPerformance = () => {
  const { id } = useParams();

  const { data: vendorEvaluationData } =
    VendorsEvaluaionAndPerformanceAPI.useGetSingleVendorEvaluation(id as string);

  // @ts-ignore
  const totals = vendorEvaluationData?.data?.criteria_scores.reduce(
    // @ts-ignore

    (sum, item) => sum + item.value,
    0
  );

  // Save as PDF function - Client-side generation
  const handleDownloadPDF = async () => {
    try {
      await downloadDocumentPdf(document.getElementById('vendor-performance-content'), `Vendor-Performance-${String(vendorEvaluationData?.data?.vendor?.name || 'vendor').replace(/[^a-zA-Z0-9]/g, '-')}-${id}.pdf`);
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Could not open the document for saving. Please try again.');
    }
  };

  const ve: any = vendorEvaluationData?.data;
  const words = (v: any) => ({ RETAIN: "Retain", ON_PROBATION: "On probation", BARRED: "Barred" } as any)[v] || "Pending";
  const recommendation = ve?.status === "PENDING" ? "Pending" : words(ve?.evaluator_recommendation);
  const decision = ve?.status === "COMPLETED" ? words(ve?.supervisor_recommendation) : "Waiting for the supervisor";
  const labels: Record<string, string> = ve?.criteria_labels || {};
  const names = (list: any[] | undefined) => (list || []).map((p: any) => p?.name).filter(Boolean).join(", ");

  return (
    <div className='bg-gray-50 p-6 print:bg-white print:p-0'>
      <div className='action-buttons mx-auto mb-4 flex max-w-[800px] items-center justify-between print:hidden' data-html2canvas-ignore>
        <GoBack />
        <Button variant='outline' onClick={handleDownloadPDF}>
          Save as PDF
        </Button>
      </div>

      {ve && <EvaluationActions evaluation={ve} />}
      <DocumentPage id='vendor-performance-content'>
        <DocumentHeader title='Vendor Performance Evaluation' date={ve?.evaluation_date} dateLabel='Evaluation date' />

        <DocFields
          columns={1}
          rows={[
            ['Vendor', ve?.vendor?.name],
            ['Location of service', ve?.location_of_service],
            ['Review period start', docDate(ve?.reviewed_period_start)],
            ['Review period end', docDate(ve?.reviewed_period_end)],
          ]}
        />

        <DocSection title='Evaluation'>
          <table className={docTable}>
            <thead>
              <tr>
                <th className={docTh}>Competency areas</th>
                <th className={`${docTh} w-16 text-center`}>1 - Low</th>
                <th className={`${docTh} w-16 text-center`}>2 - Fair</th>
                <th className={`${docTh} w-20 text-center`}>3 - Satisfactory</th>
                <th className={`${docTh} w-16 text-center`}>4 - Good</th>
                <th className={`${docTh} w-20 text-center`}>5 - Excellent</th>
              </tr>
            </thead>
            <tbody>
              {(ve?.criteria_scores || []).map((row: any, index: number) => (
                <tr key={index}>
                  <td className={docTd}>{labels[row.criteria] || String(row.criteria).replace(/_/g, " ")}</td>
                  {[1, 2, 3, 4, 5].map((v) => (
                    <td key={v} className={`${docTd} text-center`}>{row?.value == v ? row?.value : "-"}</td>
                  ))}
                </tr>
              ))}
              <tr className='font-bold'>
                <td className={docTd}>Total</td>
                <td colSpan={5} className={docTdRight}>{totals} / {ve?.max_score || 30}</td>
              </tr>
            </tbody>
          </table>
        </DocSection>

        <DocSection title='Recommendation'>
          <DocFields
            columns={1}
            rows={[
              ['Service', ve?.service],
              ["Evaluator's recommendation", <span key='r' className='font-bold'>{recommendation}</span>],
              ["Supervisor's decision", <span key='d' className='font-bold'>{decision}</span>],
              ...(ve?.supervisor_comment ? [["Supervisor's comment", ve.supervisor_comment]] : []) as any,
              ...(ve?.comments ? [["Evaluator's comments", ve.comments]] : []) as any,
              ['Evaluators', names(ve?.evaluators)],
              ['Supervisors', names(ve?.supervisors)],
              ['Evaluation date', docDate(ve?.evaluation_date)],
            ]}
          />
        </DocSection>

        <SignatureBlock
          signatories={[
            ...((ve?.evaluators || []) as any[]).map((p: any) => ({ label: 'Evaluator', name: p?.name, date: ve?.evaluation_date, done: ve?.status !== 'PENDING', doneText: 'Scored in AHNi ERP' })),
            ...((ve?.supervisors || []) as any[]).map((p: any) => ({ label: 'Supervisor', name: p?.name, date: ve?.supervisor_reviewed_at, done: ve?.status === 'COMPLETED', doneText: 'Decided in AHNi ERP' })),
          ]}
        />

        <DocumentFooter note={ve?.status_display ? `Status: ${ve.status_display}.` : undefined} />
      </DocumentPage>
    </div>
  );
};

export default VendorPerformance;
