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
  const rec = ve?.evaluator_recommendation;
  const recommendation =
    (ve?.status === "PENDING" && rec === "BARRED") || !rec
      ? "Pending"
      : rec === "BARRED"
      ? "Barred"
      : rec === "ON_PROBATION"
      ? "On Probation"
      : rec === "RETAIN"
      ? "Retain"
      : "Pending";
  const names = (list: any[] | undefined) => (list || []).map((p: any) => p?.name).filter(Boolean).join(", ");

  return (
    <div className='bg-gray-50 p-6 print:bg-white print:p-0'>
      <div className='action-buttons mx-auto mb-4 flex max-w-[800px] items-center justify-between print:hidden' data-html2canvas-ignore>
        <GoBack />
        <Button variant='outline' onClick={handleDownloadPDF}>
          Save as PDF
        </Button>
      </div>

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
                  <td className={docTd}>{row.criteria}</td>
                  {[1, 2, 3, 4, 5].map((v) => (
                    <td key={v} className={`${docTd} text-center`}>{row?.value == v ? row?.value : "-"}</td>
                  ))}
                </tr>
              ))}
              <tr className='font-bold'>
                <td className={docTd}>Total</td>
                <td colSpan={5} className={docTdRight}>{totals}</td>
              </tr>
            </tbody>
          </table>
        </DocSection>

        <DocSection title='Recommendation'>
          <DocFields
            columns={1}
            rows={[
              ['Recommendation', <span key='r' className='font-bold'>{recommendation}</span>],
              ['Evaluators', names(ve?.evaluators)],
              ['Supervisors', names(ve?.supervisors)],
              ['Evaluation date', docDate(ve?.evaluation_date)],
            ]}
          />
        </DocSection>

        <SignatureBlock
          signatories={[
            ...((ve?.evaluators || []) as any[]).map((p: any) => ({ label: 'Evaluator', name: p?.name, date: ve?.evaluation_date, done: !!p?.name, doneText: 'Evaluated in AHNi ERP' })),
            ...((ve?.supervisors || []) as any[]).map((p: any) => ({ label: 'Supervisor', name: p?.name, date: ve?.evaluation_date, done: !!p?.name, doneText: 'Confirmed in AHNi ERP' })),
          ]}
        />

        <DocumentFooter note={ve?.status ? `Status: ${ve.status}.` : undefined} />
      </DocumentPage>
    </div>
  );
};

export default VendorPerformance;
