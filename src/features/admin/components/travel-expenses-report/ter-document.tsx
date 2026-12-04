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

  // Calculate totals
  const calculateTotals = () => {
    const totals = {
      airportTaxi: 0,
      registration: 0,
      interCityTaxi: 0,
      others: 0,
    };

    ter.activities?.forEach((activity: any) => {
      totals.airportTaxi += parseFloat(activity.airport_taxi_fee || 0);
      totals.registration += parseFloat(activity.registration_fee || 0);
      totals.interCityTaxi += parseFloat(activity.inter_city_taxi_fee || 0);
      totals.others += parseFloat(activity.other_expenses || 0);
    });

    return totals;
  };

  const totals = calculateTotals();
  const grandTotal = totals.airportTaxi + totals.registration + totals.interCityTaxi + totals.others;

  const travellerName = ter.user?.fullName || (ter.user as any)?.full_name || "N/A";
  const time = (v?: string | null) => (v ? format(new Date(v), "hh:mm a") : "");
  const point = (place?: string | null, at?: string | null) =>
    place ? (
      <>
        {place}
        {at && <><br />{time(at)}</>}
      </>
    ) : "N/A";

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
              ["Travel period", ter.start_date && ter.end_date ? `${docDate(ter.start_date)} - ${docDate(ter.end_date)}` : "N/A"],
            ]}
          />
        </DocSection>

        <DocSection title='Travel activities and expenses'>
          <table className={`${docTable} text-[12px]`}>
            <thead>
              <tr>
                <th className={`${docTh} w-10`}>Day</th>
                <th className={docTh}>Departure time/point</th>
                <th className={docTh}>Arrival time/point</th>
                <th className={docTh}>Assignment location</th>
                <th className={docTh}>Visa free</th>
                <th className={docThRight}>Airport taxi (NGN)</th>
                <th className={docThRight}>Registration (NGN)</th>
                <th className={docThRight}>Inter-city taxi (NGN)</th>
                <th className={docThRight}>Others (NGN)</th>
              </tr>
            </thead>
            <tbody>
              {ter.activities?.map((activity: any, index: number) => (
                <tr key={activity.id}>
                  <td className={docTd}>{index + 1}</td>
                  <td className={docTd}>{point(activity.point_of_departure, activity.time_of_departure)}</td>
                  <td className={docTd}>{point(activity.point_of_arrival, activity.time_of_arrival)}</td>
                  <td className={docTd}>{activity.assignment_location || "N/A"}</td>
                  <td className={docTd}>{activity.visa_free ? "Yes" : "No"}</td>
                  <td className={docTdRight}>{docMoney(activity.airport_taxi_fee)}</td>
                  <td className={docTdRight}>{docMoney(activity.registration_fee)}</td>
                  <td className={docTdRight}>{docMoney(activity.inter_city_taxi_fee)}</td>
                  <td className={docTdRight}>{docMoney(activity.other_expenses)}</td>
                </tr>
              ))}
              <tr className='font-bold'>
                <td colSpan={5} className={`${docTd} text-right`}>Total</td>
                <td className={docTdRight}>{docMoney(totals.airportTaxi)}</td>
                <td className={docTdRight}>{docMoney(totals.registration)}</td>
                <td className={docTdRight}>{docMoney(totals.interCityTaxi)}</td>
                <td className={docTdRight}>{docMoney(totals.others)}</td>
              </tr>
              <tr className='font-bold'>
                <td colSpan={8} className={`${docTd} text-right`}>Grand total</td>
                <td className={docTdRight}>{docMoney(grandTotal)}</td>
              </tr>
            </tbody>
          </table>
        </DocSection>

        <SignatureBlock
          columns={3}
          signatories={[
            { label: "Traveller", name: travellerName },
            { label: "Reviewer" },
            { label: "Authoriser" },
          ]}
        />

        <DocumentFooter note={`Status: ${ter.status || "PENDING"}. Tel: +234-09-4615555 / +234-09-461500 | Fax: +234-09-4615511 | Email: info@ahnigeria.org.ng. Computer-generated document.`} />
      </DocumentPage>
    </div>
  );
}
