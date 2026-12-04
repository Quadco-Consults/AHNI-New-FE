"use client";

import { useParams } from "next/navigation";
import { useGetSingleTravelExpenseQuery } from "@/features/admin/controllers/travelExpenseController";
import { LoadingSpinner } from "@/components/Loading";
import { format } from "date-fns";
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

export default function TERDocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();

  const { data, isLoading } = useGetSingleTravelExpenseQuery(id || "", !!id);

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
        <div className="text-red-500">Error loading travel expense report data</div>
      </div>
    );
  }

  const ter = data.data;

  // cost columns as recorded on each day of the report (models: TravelExpenseReportActivity)
  const COLS: [string, string][] = [
    ["visa_fee", "Visa"],
    ["airport_taxi_fee", "Airport taxi"],
    ["registration_fee", "Registration"],
    ["inter_city_taxi_fee", "Inter-city taxi"],
    ["within_city_taxi_fee", "Within-city taxi"],
    ["mileage_cost", "Mileage"],
    ["hotel_accommodation", "Hotel"],
    ["per_diem", "Per diem"],
    ["communication_costs", "Communication"],
  ];
  const n = (v: unknown) => Number(v || 0) || 0;
  const activities: any[] = [...((ter as any).activities || [])].sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
  // only the columns that have an amount, so the table fits the page
  const cols = COLS.filter(([k]) => activities.some((a) => n(a[k]) !== 0));
  const rowTotal = (a: any) => (a.total_amount !== undefined && a.total_amount !== null ? n(a.total_amount) : COLS.reduce((t, [k]) => t + n(a[k]), 0));
  const colTotal = (k: string) => activities.reduce((t, a) => t + n(a[k]), 0);
  const grandTotal = activities.reduce((t, a) => t + rowTotal(a), 0);
  const allowedTotal = (ter as any).allowed_total;
  const days = activities.map((a) => a.date).filter(Boolean).sort();
  const period = days.length ? (days[0] === days[days.length - 1] ? docDate(days[0]) : `${docDate(days[0])} to ${docDate(days[days.length - 1])}`) : "";

  const who = (u: any) => u?.fullName || u?.full_name || [u?.first_name, u?.last_name].filter(Boolean).join(" ") || "";
  const travellerName = who(ter.user) || "N/A";
  const time = (v?: string | null) => (v ? format(new Date(v), "HH:mm") : "");
  const LEVELS = ["REVIEW", "AUTHORIZE", "APPROVE"];
  const LABEL: Record<string, string> = { REVIEW: "Reviewed by", AUTHORIZE: "Authorised by", APPROVE: "Approved by" };
  const RANK: Record<string, number> = { PENDING: 0, REVIEWED: 1, AUTHORIZED: 2, APPROVED: 3 };
  const rank = RANK[String(ter.status)] ?? 0;
  const approvals = [...((ter as any).approvals || [])].sort((a: any, b: any) => LEVELS.indexOf(a.approval_level) - LEVELS.indexOf(b.approval_level));

  return (
    <div className='bg-white p-6 print:p-0'>
      <DocumentToolbar onBack={() => router.back()} onPrint={handlePrint} onDownload={handleDownload} downloadLabel='Save as PDF' />

      <DocumentPage wide>
        <DocumentHeader title='Travel Expense Report' reference={ter.id?.slice(0, 8)} referenceLabel='TER ID' date={ter.created_datetime} dateLabel='Date submitted' />

        <DocSection title='Traveller information'>
          <DocFields
            rows={[
              ["Employee name", travellerName],
              ["Staff ID", ter.staff_id || "N/A"],
              ["Date submitted", docDate(ter.created_datetime) || "N/A"],
              ["Expense authorisation", ter.expense_authorization?.ta_number || "N/A"],
              ["Purpose of travel", ter.travel_purpose || "N/A"],
              ["Travel period", period || "N/A"],
            ]}
          />
        </DocSection>

        <DocSection title='Travel activities and expenses'>
          <table className={`${docTable} text-[12px]`}>
            <thead>
              <tr>
                <th className={`${docTh} w-10`}>Day</th>
                <th className={`${docTh} min-w-[150px]`}>Date / activity</th>
                <th className={docTh}>Travel</th>
                <th className={docTh}>Location</th>
                {cols.map(([k, label]) => <th key={k} className={docThRight}>{label}</th>)}
                <th className={docThRight}>Total (NGN)</th>
              </tr>
            </thead>
            <tbody>
              {activities.map((a: any, index: number) => (
                <tr key={a.id || index}>
                  <td className={docTd}>{index + 1}</td>
                  <td className={docTd}>{a.date ? format(new Date(`${a.date}T12:00:00`), "dd/MM/yyyy") : ""}{a.activity ? <><br />{a.activity}</> : null}</td>
                  <td className={`${docTd} whitespace-nowrap`}>{a.departure_point ? <>From {a.departure_point}<br /></> : null}{time(a.departure_datetime)}{a.arrival_datetime ? ` - ${time(a.arrival_datetime)}` : ""}</td>
                  <td className={docTd}>{a.assignment_location || ""}</td>
                  {cols.map(([k]) => <td key={k} className={docTdRight}>{docMoney(a[k])}</td>)}
                  <td className={docTdRight}>{docMoney(rowTotal(a))}</td>
                </tr>
              ))}
              <tr className='font-bold'>
                <td colSpan={4} className={`${docTd} text-right`}>Total</td>
                {cols.map(([k]) => <td key={k} className={docTdRight}>{docMoney(colTotal(k))}</td>)}
                <td className={docTdRight}>{docMoney(grandTotal)}</td>
              </tr>
              {allowedTotal !== undefined && allowedTotal !== null && n(allowedTotal) !== grandTotal && (
                <tr className='font-bold'>
                  <td colSpan={4 + cols.length} className={`${docTd} text-right`}>Allowed by Finance</td>
                  <td className={docTdRight}>{docMoney(allowedTotal)}</td>
                </tr>
              )}
            </tbody>
          </table>
        </DocSection>

        <SignatureBlock
          title='Approvals'
          signatories={[
            { label: "Traveller", name: travellerName, date: ter.created_datetime, done: true, doneText: "Submitted in AHNi ERP" },
            ...approvals.map((a: any) => {
              const signed = a.is_executed === true || rank > LEVELS.indexOf(a.approval_level);
              const touched = a.updated_datetime && Math.abs(new Date(a.updated_datetime).getTime() - new Date(a.created_datetime).getTime()) > 2000;
              return {
                label: LABEL[a.approval_level] || a.approval_level,
                name: who(a.user),
                date: signed && touched ? a.updated_datetime : null,
                done: signed,
                note: a.comments || undefined,
              };
            }),
          ]}
        />

        <DocumentFooter note={`Status: ${ter.status || "PENDING"}. Computer-generated document.`} />
      </DocumentPage>
    </div>
  );
}
