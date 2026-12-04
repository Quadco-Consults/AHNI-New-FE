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
  docMoney,
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";
import { useRouter } from "next/navigation";

const LEVEL_LABEL: Record<string, string> = { REVIEW: "Reviewed by", AUTHORIZE: "Authorised by", APPROVE: "Approved by" };
// the EA moves PENDING -> REVIEWED -> AUTHORIZED -> APPROVED; a level has signed once the EA has passed it
const LEVEL_ORDER = ["REVIEW", "AUTHORIZE", "APPROVE"];
const STATUS_RANK: Record<string, number> = { PENDING: 0, REVIEWED: 1, AUTHORIZED: 2, APPROVED: 3 };
const num = (v: unknown) => Number(v || 0) || 0;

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
  const who = (u: any) => u?.fullName || u?.full_name || [u?.first_name, u?.last_name].filter(Boolean).join(" ") || "";
  const fees: any[] = (ea as any).travel_fees || [];
  const feeRows = fees.map((f: any, i: number) => {
    const nights = Math.max(num(f.number_of_nights), 1);
    const lodging = num(f.lodging) * nights;
    const meals = num(f.meals) * nights;
    const transport = num(f.interstate) + num(f.airport_taxi) + num(f.car_hire);
    const dest = ea.destinations?.[i];
    return { i, f, nights, lodging, meals, transport, total: lodging + meals + transport,
      place: dest?.city && dest?.state ? `${dest.city}, ${dest.state}` : dest?.city || dest?.state || "" };
  });
  const feeTotal = feeRows.reduce((t, r) => t + r.total, 0);
  const cur = (ea as any).currency === "USD" ? "USD" : "NGN";
  const rank = STATUS_RANK[String(ea.status)] ?? 0;
  const approvals = [...(ea.approvals || [])].sort(
    (a: any, b: any) => LEVEL_ORDER.indexOf(a.approval_level) - LEVEL_ORDER.indexOf(b.approval_level),
  );

  return (
    <div className='bg-white p-6 print:p-0'>
      <DocumentToolbar onBack={() => router.back()} onPrint={handlePrint} onDownload={handleDownload} downloadLabel='Save as PDF' />

      <DocumentPage>
        <DocumentHeader title='Expense Authorisation' reference={ea.ta_number} referenceLabel='EA No' date={(ea as any).created_datetime} />

        <DocSection title='Traveller information'>
          <DocFields
            rows={[
              ["Traveller name", who(ea.created_by)],
              ["Email", ea.created_by?.email || "N/A"],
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

        {feeRows.length > 0 && (
          <DocSection title='Estimated travel costs'>
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={`${docTh} w-10`}>S/N</th>
                  <th className={docTh}>Destination</th>
                  <th className={docThRight}>Nights</th>
                  <th className={docThRight}>Lodging ({cur})</th>
                  <th className={docThRight}>Meals ({cur})</th>
                  <th className={docThRight}>Transport ({cur})</th>
                  <th className={docThRight}>Total ({cur})</th>
                </tr>
              </thead>
              <tbody>
                {feeRows.map((r) => (
                  <tr key={r.f.id || r.i}>
                    <td className={docTd}>{r.i + 1}</td>
                    <td className={docTd}>{r.place || "-"}</td>
                    <td className={docTdRight}>{r.nights}</td>
                    <td className={docTdRight}>{docMoney(r.lodging)}</td>
                    <td className={docTdRight}>{docMoney(r.meals)}</td>
                    <td className={docTdRight}>{docMoney(r.transport)}</td>
                    <td className={docTdRight}>{docMoney(r.total)}</td>
                  </tr>
                ))}
                <tr className='font-bold'>
                  <td colSpan={6} className={`${docTd} text-right`}>Total</td>
                  <td className={docTdRight}>{docMoney(feeTotal)}</td>
                </tr>
              </tbody>
            </table>
            {(ea as any).advance_payment_requested && (
              <p className='mt-1.5 text-[13px]'>Travel advance requested: {docMoney((ea as any).advance_payment_amount, `${cur} `)}</p>
            )}
          </DocSection>
        )}

        {(ea as any).justification && (
          <DocSection title='Justification'>
            <p className='whitespace-pre-wrap text-[13px]'>{(ea as any).justification}</p>
          </DocSection>
        )}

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

        <SignatureBlock
          title='Approvals'
          signatories={[
            {
              label: "Requested by",
              name: who(ea.created_by),
              date: (ea as any).created_datetime,
              done: true,
              doneText: "Submitted in AHNi ERP",
            },
            ...approvals.map((approval: any) => {
              const rejected = approval.approved === false;
              const signed = approval.approved === true || rank > LEVEL_ORDER.indexOf(approval.approval_level);
              // older records kept no signing time (the row was only touched on creation)
              const touched = approval.updated_datetime && approval.updated_datetime !== approval.created_datetime
                && Math.abs(new Date(approval.updated_datetime).getTime() - new Date(approval.created_datetime).getTime()) > 2000;
              return {
                label: LEVEL_LABEL[approval.approval_level] || approval.approval_level,
                name: who(approval.user),
                date: touched ? approval.updated_datetime : null,
                done: signed || rejected,
                doneText: rejected ? "Rejected in AHNi ERP" : undefined,
                note: approval.comments || undefined,
              };
            }),
          ]}
        />

        <DocumentFooter note='Computer-generated document.' />
      </DocumentPage>
    </div>
  );
}
