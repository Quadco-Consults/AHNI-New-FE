"use client";

import { useParams } from "next/navigation";
import { useGetSingleAssetMaintenanceQuery } from "@/features/admin/controllers/assetMaintenanceController";
import { LoadingSpinner } from "@/components/Loading";
import {
  DocFields,
  DocSection,
  DocTextBlock,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  DocumentToolbar,
  SignatureBlock,
  docMoney,
  docTable,
  docTdRight,
  docTh,
} from "@/components/documents/DocumentShell";
import { useRouter } from "next/navigation";

export default function MaintenanceTicket() {
  const { id } = useParams() as { id: string };
  const router = useRouter();

  const { data, isLoading } = useGetSingleAssetMaintenanceQuery(id || "", !!id);

  // The API returns created_by as an object, not just an ID
  // So we don't need to fetch the user separately

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    // Trigger print which allows user to save as PDF
    window.print();
  };

  if (isLoading) {
    return (
      <div className='bg-white p-8 flex justify-center items-center min-h-screen'>
        <LoadingSpinner />
      </div>
    );
  }

  if (!data?.data) {
    return (
      <div className='bg-white p-8 flex justify-center items-center min-h-screen'>
        <div className="text-red-500">Error loading asset maintenance data</div>
      </div>
    );
  }

  const maintenance = data.data;

  // Get creator info from the created_by object (API returns it as an object)
  const creator = (maintenance.created_by as any);

  const staffName =
    maintenance.staff_name ||
    creator?.full_name ||
    (creator?.first_name && creator?.last_name ? `${creator.first_name} ${creator.last_name}` : "N/A");

  return (
    <div className='bg-white p-6 print:p-0'>
      <DocumentToolbar onBack={() => router.back()} onPrint={handlePrint} onDownload={handleDownload} downloadLabel='Save as PDF' />

      <DocumentPage>
        <DocumentHeader title='Asset Maintenance Ticket' reference={maintenance.id.substring(0, 8).toUpperCase()} date={maintenance.created_datetime} dateLabel='Created' />

        <DocFields
          rows={[
            ["Staff name", staffName],
            ["Status", maintenance.status],
            ["Department", maintenance.department?.name || creator?.department?.name || creator?.department || "N/A"],
            ["Location", maintenance.location?.name || creator?.location?.name || creator?.location || "N/A"],
          ]}
        />

        <DocSection title='Asset and maintenance information'>
          <DocFields
            rows={[
              ["Asset name", maintenance.asset?.name || "N/A"],
              ["Maintenance type", maintenance.maintenance_type || "N/A"],
              ["Description type", maintenance.description_type || "N/A"],
            ]}
          />
          {maintenance.description && <DocTextBlock label='Description of problem'>{maintenance.description}</DocTextBlock>}
          {maintenance.disposal_justification && <DocTextBlock label='Justification for disposal'>{maintenance.disposal_justification}</DocTextBlock>}
        </DocSection>

        <DocSection title='Cost breakdown'>
          <table className={docTable}>
            <tbody>
              <tr>
                <th className={`${docTh} w-[40%]`}>Rate</th>
                <td className={docTdRight}>{maintenance.rate || "N/A"}</td>
              </tr>
              <tr>
                <th className={docTh}>Cost estimate (NGN)</th>
                <td className={docTdRight}>{docMoney(maintenance.cost_estimate)}</td>
              </tr>
              <tr className='font-bold'>
                <th className={docTh}>Total cost estimate (NGN)</th>
                <td className={docTdRight}>{docMoney(maintenance.total_cost_estimate)}</td>
              </tr>
            </tbody>
          </table>
        </DocSection>

        {maintenance.approvals?.length > 0 && (
          <SignatureBlock
            title='Approvals'
            signatories={maintenance.approvals.map((approval: any) => ({
              label: approval.approval_level,
              name: approval.user?.full_name || "N/A",
              date: approval.created_datetime,
              done: true,
              doneText: "Recorded in AHNi ERP",
            }))}
          />
        )}

        <DocumentFooter note='Tel: +234-09-4615555 / +234-09-461500 | Fax: +234-09-4615511 | Email: info@ahnigeria.org.ng. Computer-generated document.' />
      </DocumentPage>
    </div>
  );
}
