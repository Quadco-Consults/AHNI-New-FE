"use client";

/** AHNi Fuel Request / Coupon Issue Slip: view, print or save as PDF. The driver signs for the coupon. */
import { useParams, useRouter } from "next/navigation";
import {
  DocFields,
  DocSection,
  DocTextBlock,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  DocumentToolbar,
  SignatureBlock,
  docNumber,
} from "@/components/documents/DocumentShell";
import { useLocationOptions } from "@/features/admin/controllers/storesPolicyController";
import { REQUEST_STATUS, fuelRequests, useVehicleOptions } from "@/features/admin/controllers/fuelControlController";

export default function FuelRequestSlip() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data: r, isLoading, error } = fuelRequests.useOne(id);
  const { data: vehicles } = useVehicleOptions();
  const { data: locations } = useLocationOptions();

  const v = r ? vehicles.find((x) => x.id === r.vehicle) : undefined;
  const issued = !!r?.coupon;
  const approved = !!r?.approved_at && r?.status !== "REJECTED" && r?.status !== "PENDING";

  return (
    <div className="bg-gray-50 p-4 print:bg-white print:p-0">
      <DocumentToolbar onBack={() => router.back()} onPrint={() => window.print()} printLabel="Print or save as PDF" />
      {isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading...</p>
      ) : error || !r ? (
        <p className="text-center text-sm text-gray-600">This fuel request could not be loaded.</p>
      ) : (
        <DocumentPage>
          <DocumentHeader
            title={issued ? "Fuel Request and Coupon Issue Slip" : "Fuel Request"}
            reference={r.request_number}
            referenceLabel="Request no."
            date={r.created_datetime}
            meta={[["Status", REQUEST_STATUS[r.status] || r.status]]}
          />
          <DocSection title="Vehicle and driver">
            <DocFields
              rows={[
                ["Vehicle", r.vehicle_name],
                ["Tank capacity", v?.tank ? `${docNumber(v.tank)} litres` : "-"],
                ["Driver", r.driver_name],
                ["Office", locations.find((l) => l.id === r.location)?.name],
                ["Odometer at request", r.odometer_now !== null && r.odometer_now !== undefined ? `${docNumber(r.odometer_now)} km` : ""],
                ["Project", r.project_name],
              ]}
            />
            <DocTextBlock label="Purpose">{r.purpose}</DocTextBlock>
          </DocSection>
          <DocSection title="Fuel">
            <DocFields
              rows={[
                ["Litres requested", `${docNumber(r.litres_requested)} litres`],
                ["Filling station", r.vendor_name || "Any station"],
                ["Coupon serial no.", r.coupon ? <span className="font-bold">{r.coupon.serial_number}</span> : "Not issued"],
              ]}
            />
          </DocSection>
          {r.decision_comment && <DocTextBlock label="Approver's comment">{r.decision_comment}</DocTextBlock>}
          <SignatureBlock
            columns={2}
            signatories={[
              { label: "Requested by", name: r.created_by_name, date: r.created_datetime, done: true, doneText: "Submitted in AHNi ERP" },
              { label: "Approved by (admin / transport officer)", name: approved ? r.approved_by_name : "", date: r.approved_at, done: approved },
              // the API does not name who issued the coupon: signed on paper
              {
                label: "Coupon issued by",
                name: (r as any).issued_by_name || undefined,
                done: issued && !!(r as any).issued_by_name,
                date: (r as any).coupon?.issued_at || undefined,
                doneText: "Issued in AHNi ERP",
              },
              {
                label: "Coupon received by (driver)",
                name: r.driver_name,
                done: false,
                note: issued ? `I received coupon ${r.coupon?.serial_number} for ${docNumber(r.litres_requested)} litres for ${r.vehicle_name}.` : undefined,
              },
            ]}
          />
          <DocumentFooter note="Each coupon pays for one fill-up. Return an unused coupon to the admin / transport officer." />
        </DocumentPage>
      )}
    </div>
  );
}
