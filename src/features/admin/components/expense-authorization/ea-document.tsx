"use client";

import { useParams, useRouter } from "next/navigation";
import { useGetSingleExpenseAuthorizationQuery } from "@/features/admin/controllers/expenseAuthorizationController";
import { LoadingSpinner } from "@/components/Loading";
import { DocumentToolbar } from "@/components/documents/DocumentShell";
import AhniExpenseAuthorization, { EADestinationBlock, EASheet, EASigner } from "./AhniExpenseAuthorization";

// the EA moves PENDING -> REVIEWED -> AUTHORIZED -> APPROVED; a level has signed once the EA has passed it
const LEVEL_ORDER = ["REVIEW", "AUTHORIZE", "APPROVE"];
const STATUS_RANK: Record<string, number> = { PENDING: 0, REVIEWED: 1, AUTHORIZED: 2, APPROVED: 3 };
const num = (v: unknown) => Number(v || 0) || 0;
const who = (u: any) =>
  u?.fullName || u?.full_name || [u?.first_name, u?.last_name].filter(Boolean).join(" ") || u?.name || "";

export default function EADocument() {
  const { id } = useParams() as { id: string };
  const router = useRouter();

  const { data, isLoading } = useGetSingleExpenseAuthorizationQuery(id || "", !!id);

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

  const ea: any = data.data;
  const traveller = ea.created_by || {};
  const multi = ea.traveler_type === "MULTIPLE" && (ea.travelers || []).length > 0;

  // destinations: on the EA itself, or under each traveller when there are several
  const destinations: any[] = (ea.destinations || []).length
    ? ea.destinations
    : (ea.travelers || []).flatMap((t: any) => t.destinations || []);

  // each destination carries its own fee row; the EA-level list is newest-first, so it cannot be
  // matched to destinations by position (older records without a per-destination fee fall back to it)
  const eaFees: any[] = ea.travel_fees || [];
  const feeOf = (d: any, i: number) => (Array.isArray(d?.travel_fee) ? d.travel_fee[0] : d?.travel_fee) || (destinations.length === eaFees.length ? [...eaFees].reverse()[i] : undefined);

  const blocks: EADestinationBlock[] = destinations.map((d: any, i: number) => {
    const f = feeOf(d, i);
    const nights = f ? Math.max(num(f.number_of_nights), 1) : null;
    const lodging = f ? num(f.lodging) : null;
    const meals = f ? num(f.meals) : null;
    const perNight = f ? num(f.lodging) + num(f.meals) : null;
    const activity = d.activity_code || d.unplanned_activity?.activity_code || d.workplan_activity?.activity_code;
    const budgetLine = d.budget_line?.code || d.budget_line?.name;
    const projectNumbers = [
      ea.fco?.name ? `FCO: ${ea.fco.name}` : "",
      d.project?.project_id || "",
      budgetLine ? `BL ${budgetLine}` : "",
      activity || "",
    ].filter(Boolean).join(" / ");
    const justification = [d.purpose, i === 0 && ea.justification && ea.justification !== d.purpose ? ea.justification : ""]
      .filter(Boolean).join("\n");
    return {
      place: [d.city, d.state].filter(Boolean).join(", "),
      arrival: d.arrival_date,
      departure: d.departure_date,
      projectNumbers,
      justification,
      lodging,
      meals,
      nights,
      perNight,
      total: perNight !== null && nights !== null ? perNight * nights : null,
    };
  });

  // trip totals over every fee row on the EA (the backend works the advance out the same way)
  const allFees: any[] = eaFees.length ? eaFees : destinations.map(feeOf).filter(Boolean);
  const hasFees = allFees.length > 0;
  const sum = (fn: (f: any) => number) => allFees.reduce((t, f) => t + fn(f), 0);
  const nightsOf = (f: any) => Math.max(num(f.number_of_nights), 1);
  const subsistence = sum((f) => (num(f.lodging) + num(f.meals)) * nightsOf(f));
  const airportTaxi = sum((f) => num(f.airport_taxi));
  const interstate = sum((f) => num(f.interstate));
  const carHire = sum((f) => num(f.car_hire));
  const grandTotal = subsistence + airportTaxi + interstate + carHire;

  const pct = ea.is_travel_advances_dependent && ea.travel_advance_percentage != null && ea.travel_advance_percentage !== ""
    ? num(ea.travel_advance_percentage)
    : null;
  const advanceTotal = ea.advance_payment_amount != null && ea.advance_payment_amount !== ""
    ? num(ea.advance_payment_amount)
    : pct !== null && hasFees ? Math.round((grandTotal * pct) / 100) : null;
  const pctText = pct !== null ? `${Number(pct.toFixed(2))}%` : "";

  const arrivals = destinations.map((d) => d.arrival_date).filter(Boolean).sort();
  const departures = destinations.map((d) => d.departure_date).filter(Boolean).sort();

  // approvals: Reviewer -> Supervisor, Authorizer -> Project/Budget Monitor, Approver -> MD/Director/SPM/STL
  const rank = STATUS_RANK[String(ea.status)] ?? 0;
  const signerFor = (level: string): EASigner | undefined => {
    const a = (ea.approvals || []).find((x: any) => x.approval_level === level);
    if (!a) return undefined;
    const rejected = a.approved === false;
    const signed = a.approved === true || rank > LEVEL_ORDER.indexOf(level);
    // older records kept no signing time (the row was only touched on creation)
    const touched = a.updated_datetime && a.updated_datetime !== a.created_datetime
      && Math.abs(new Date(a.updated_datetime).getTime() - new Date(a.created_datetime).getTime()) > 2000;
    return {
      name: who(a.user),
      date: touched ? a.updated_datetime : null,
      done: signed || rejected,
      text: rejected ? "Rejected in AHNi ERP" : "Approved in AHNi ERP",
    };
  };

  const location = traveller.location || {};
  const staffId = ea.employee_details?.serial_id_code || traveller.staff_id || "";
  const phone = ea.requestor_details?.phone || ea.employee_phone || ea.employee_details?.phone_number || "";

  const comments: [string, string | undefined][] = [
    ["Travel advance", ea.travel_advances_dependent_comment],
    ["Documents", ea.document_needed_comment],
    ["Car rental", ea.car_rental_comment],
    ["Hotel reservations", ea.hotel_reservation_comment],
    ["Hotel transfer/transportation", ea.hotel_transport_comment],
  ];

  const sheet: EASheet = {
    taNumber: ea.ta_number,
    requestDate: ea.created_datetime,
    travellers: multi
      ? ea.travelers.map((t: any) => ({ name: who(t.user), address: t.address, email: t.user?.email }))
      : [{ name: who(traveller), address: ea.address, phone, email: traveller.email || ea.requestor_details?.email }],
    isEmployee: !!staffId || !!ea.employee_details,
    employeeId: staffId,
    originatingCity: location.city || location.name || "",
    departureDate: arrivals[0],
    returnDate: departures[departures.length - 1],
    initiatingBU: ea.department?.name || (typeof ea.department === "string" ? ea.department : ""),
    preparedBy: who(traveller),
    mdNotified: !!ea.is_managing_director_notified,
    destinations: blocks,
    requests: [
      {
        label: "Travel Advance?",
        yes: !!ea.is_travel_advances_dependent,
        percent: pctText,
        note: "Travel advances are based on current State Department per diem rates which are updated on a monthly basis or approved local rates for the projects",
      },
      { label: "Documents Needed more than 3 days prior to departure?", yes: !!ea.is_document_needed },
      { label: "Car Rental?  If yes, attach approved per diem variance memo to Travel Manager", yes: !!ea.is_car_rental_allowed },
      { label: "Hotel Reservations?  If yes, specify dates in/out and hotel(s) if known.", yes: !!ea.is_hotel_reservation_required },
      { label: "Hotel transfer/taxi/other transportation needed (International Travel only)", yes: !!ea.is_hotel_transport_required },
    ],
    specialInstructions: [
      ea.special_instructions || "",
      ...comments.filter(([, c]) => c && String(c).trim()).map(([k, c]) => `${k}: ${c}`),
    ].filter(Boolean),
    currency: ea.currency === "USD" ? "US Dollars" : "Naira",
    subsistenceTotal: hasFees ? subsistence : null,
    airportTaxi: hasFees ? airportTaxi : null,
    interstate: hasFees ? interstate : null,
    carHire: hasFees ? carHire : null,
    grandTotal: hasFees ? grandTotal : null,
    advancePercent: pctText,
    advanceTotal,
    signers: {
      traveler: { name: who(traveller), date: ea.created_datetime, done: true, text: "Submitted in AHNi ERP" },
      supervisor: signerFor("REVIEW"),
      budgetMonitor: signerFor("AUTHORIZE"),
      md: signerFor("APPROVE"),
    },
  };

  return (
    <div className='bg-white p-6 print:p-0'>
      <DocumentToolbar onBack={() => router.back()} onPrint={() => window.print()} onDownload={() => window.print()} downloadLabel='Save as PDF' />
      <AhniExpenseAuthorization sheet={sheet} />
    </div>
  );
}
