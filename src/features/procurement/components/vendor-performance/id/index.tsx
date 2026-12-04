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
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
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

  // Download PDF function - Client-side generation
  const handleDownloadPDF = async () => {
    try {
      toast.info('Generating PDF...');

      const element = document.getElementById('vendor-performance-content');
      if (!element) {
        toast.error('Vendor performance content not found');
        return;
      }

      // Hide action buttons before generating PDF
      const actionButtons = document.querySelector('.action-buttons') as HTMLElement;
      const originalDisplay = actionButtons?.style.display;
      if (actionButtons) {
        actionButtons.style.display = 'none';
      }

      // Wait for the DOM to update
      await new Promise(resolve => setTimeout(resolve, 100));

      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      // Restore action buttons
      if (actionButtons) {
        actionButtons.style.display = originalDisplay || '';
      }

      if (!canvas || canvas.width === 0 || canvas.height === 0) {
        toast.error('Failed to capture content for PDF');
        return;
      }

      const imgWidth = 210; // A4 width in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pageHeight = 297; // A4 height in mm

      if (imgHeight <= pageHeight) {
        // Single page
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
      } else {
        // Multiple pages
        let sourceHeight = canvas.height;
        let position = 0;
        let pageNumber = 1;

        while (sourceHeight > 0) {
          const pageCanvas = document.createElement('canvas');
          const pageContext = pageCanvas.getContext('2d');

          pageCanvas.width = canvas.width;
          pageCanvas.height = Math.min(canvas.height * pageHeight / imgHeight, sourceHeight);

          if (pageContext) {
            pageContext.drawImage(
              canvas,
              0, position,
              canvas.width, pageCanvas.height,
              0, 0,
              pageCanvas.width, pageCanvas.height
            );

            const pageImgData = pageCanvas.toDataURL('image/jpeg', 0.95);

            if (pageNumber > 1) {
              pdf.addPage();
            }

            pdf.addImage(pageImgData, 'JPEG', 0, 0, imgWidth, pageHeight);
          }

          sourceHeight -= pageCanvas.height;
          position += pageCanvas.height;
          pageNumber++;
        }
      }

      const vendorName = vendorEvaluationData?.data?.vendor?.name || 'vendor';
      const fileName = `Vendor-Performance-${vendorName.replace(/[^a-zA-Z0-9]/g, '-')}-${id}.pdf`;

      pdf.save(fileName);

      toast.success('PDF downloaded successfully');
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Failed to generate PDF. Please try again.');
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
          Download PDF
        </Button>
      </div>

      <DocumentPage id='vendor-performance-content'>
        <DocumentHeader title='Vendor Performance Evaluation' date={ve?.evaluation_date} dateLabel='Evaluation date' />
        <p className='-mt-3 mb-3 text-center text-[12px]'>Tel: +234-09-4615555 / +234-09-461500 | Fax: +234-09-4615511 | Email: info@ahnigeria.org.ng</p>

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
