"use client";

import { useParams } from "next/navigation";
import { useGetSingleExpenseAuthorizationQuery } from "@/features/admin/controllers/expenseAuthorizationController";
import { LoadingSpinner } from "@/components/Loading";
import {
  DocFields,
  DocSection,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  DocumentToolbar,
  SignatureBlock,
  docDate,
  docTable,
  docTd,
  docTh,
} from "@/components/documents/DocumentShell";
import { useRouter } from "next/navigation";

const LEVEL_LABEL: Record<string, string> = { REVIEW: "Reviewed by", AUTHORIZE: "Authorised by", APPROVE: "Approved by" };

export default function EADocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();

  const { data, isLoading } = useGetSingleExpenseAuthorizationQuery(id || "", !!id);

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
        <div className="text-red-500">Error loading expense authorization data</div>
      </div>
    );
  }

  const ea = data.data;

  const yesNo = (v: unknown) => (v ? "Yes" : "No");
  const who = (u: any) => u?.fullName || u?.full_name || "N/A";

  return (
    <div className='bg-white p-6 print:p-0'>
      <DocumentToolbar onBack={() => router.back()} onPrint={handlePrint} onDownload={handleDownload} downloadLabel='Save as PDF' />

      <DocumentPage>
        <DocumentHeader title='Expense Authorisation' reference={ea.ta_number} referenceLabel='EA No' date={(ea as any).created_datetime} />

        <DocSection title='Traveller information'>
          <DocFields
            rows={[
              ["Traveller name", who(ea.created_by)],
              ["Email", ea.created_by.email || "N/A"],
              ["Phone number", ea.requestor_details?.phone || "N/A"],
              ["Department", ea.department?.name || "N/A"],
              ["Address", ea.address || "N/A"],
              ["Traveller type", ea.traveler_type || "N/A"],
            ]}
          />
        </DocSection>

        <DocSection title='Charged to'>
          <DocFields rows={[["FCO", ea.fco?.name || "N/A"]]} columns={1} />
        </DocSection>

        <DocSection title='Travel destinations'>
          <table className={docTable}>
            <thead>
              <tr>
                <th className={`${docTh} w-10`}>S/N</th>
                <th className={docTh}>Project</th>
                <th className={docTh}>Destination</th>
                <th className={docTh}>Purpose</th>
                <th className={docTh}>Arrival date</th>
                <th className={docTh}>Departure date</th>
              </tr>
            </thead>
            <tbody>
              {ea.destinations?.map((destination: any, index: number) => (
                <tr key={destination.id}>
                  <td className={docTd}>{index + 1}</td>
                  <td className={docTd}>{destination.project?.title || "N/A"}</td>
                  <td className={docTd}>{destination.city && destination.state ? `${destination.city}, ${destination.state}` : "N/A"}</td>
                  <td className={docTd}>{destination.purpose || "N/A"}</td>
                  <td className={docTd}>{docDate(destination.arrival_date) || "N/A"}</td>
                  <td className={docTd}>{docDate(destination.departure_date) || "N/A"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </DocSection>

        <DocSection title='Special requests'>
          <DocFields
            columns={1}
            rows={[
              ["Travel advances based on State Department per diem rates", yesNo(ea.is_travel_advances_dependent)],
              ["Documents needed more than 3 days prior to departure", yesNo(ea.is_document_needed)],
              ["Car rental", yesNo(ea.is_car_rental_allowed)],
              ["Hotel reservations", yesNo(ea.is_hotel_reservation_required)],
              ["Hotel transfer/taxi/other transportation (international only)", yesNo(ea.is_hotel_transport_required)],
              ["Managing Director notified", yesNo(ea.is_managing_director_notified)],
            ]}
          />
        </DocSection>

        <DocSection title='Status'>
          <DocFields rows={[["Authorisation status", ea.status], ["Security clearance", ea.security_clearance_status]]} />
        </DocSection>

        {ea.approvals?.length > 0 && (
          <SignatureBlock
            title='Approvals'
            signatories={ea.approvals.map((approval: any) => ({
              label: LEVEL_LABEL[approval.approval_level] || approval.approval_level,
              name: who(approval.user),
              date: approval.updated_datetime || approval.created_datetime,
              done: approval.approved === true || approval.approved === false,
              doneText: approval.approved === false ? "Rejected in AHNi ERP" : undefined,
              note: approval.comments || undefined,
            }))}
          />
        )}

        <DocumentFooter note='Tel: +234-09-4615555 / +234-09-461500 | Fax: +234-09-4615511 | Email: info@ahnigeria.org.ng. Computer-generated document.' />
      </DocumentPage>
    </div>
  );
}
