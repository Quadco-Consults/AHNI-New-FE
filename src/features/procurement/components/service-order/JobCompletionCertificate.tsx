"use client";

import { useQuery } from "@tanstack/react-query";
import { Printer } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import GoBack from "@/components/GoBack";
import { LoadingSpinner } from "@/components/Loading";
import logoPng from "assets/imgs/logo.png";

/** The Job Completion Certificate (Manual 4.17.10), under the AHNi heading used on the payment
 * voucher and purchase order (no AHNi sample of this form has been supplied yet). */

const money = (v: any) =>
  `NGN ${Number(v || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const day = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d);
  return isNaN(t.getTime()) ? "" : t.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

export default function JobCompletionCertificate({ id }: { id: string }) {
  const { data: c, isLoading } = useQuery<any>({
    queryKey: ["job-completion-certificate", id],
    enabled: !!id,
    queryFn: async () => {
      const r = await AxiosWithToken.get(`/admins/job-completion-certificates/${id}/`);
      return r.data?.data ?? r.data;
    },
  });
  if (isLoading) return <LoadingSpinner />;
  if (!c) return <p className="p-6 text-sm text-red-700">The certificate could not be loaded.</p>;

  const cell = "border border-gray-500 px-3 py-2 text-sm";
  const row = (label: string, value: any) => (
    <tr><td className={`${cell} font-semibold w-1/3`}>{label}</td><td className={cell}>{value}</td></tr>
  );
  return (
    <div className="space-y-4 p-4">
      <div className="flex gap-3 print:hidden">
        <GoBack />
        <Button variant="outline" onClick={() => window.print()}><Printer size={16} /> Print / save as PDF</Button>
      </div>
      <div className="mx-auto max-w-3xl bg-white p-8 text-black print:p-0" style={{ fontFamily: "Calibri, Carlito, Arial, Helvetica, sans-serif" }}>
        <div className="text-center mb-6">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={(logoPng as any).src || (logoPng as any)} alt="AHNi" style={{ height: 64, margin: "0 auto 6px", display: "block" }} />
          <div className="font-bold">Achieving Health Nigeria Initiative (AHNi)</div>
          <div className="text-sm">30 Anthony Enahoro Street, Utako, Abuja, Nigeria.</div>
          <div className="font-black mt-3">JOB COMPLETION CERTIFICATE</div>
          {c.status !== "COMPLETED" && <div className="mt-1 text-red-700 text-sm font-semibold">{c.status_display}: not yet a valid certificate</div>}
        </div>
        <table className="w-full border-collapse mb-6">
          <tbody>
            {row("Certificate number", c.certificate_number)}
            {row(c.service_order ? "Service order" : "Purchase order", c.order_number)}
            {row("Supplier", c.vendor_name)}
            {row("Requesting department", c.department_name)}
            {row("Service", c.service_description)}
            {row("Period of work", [day(c.service_start_date), day(c.service_completion_date)].filter(Boolean).join(" to "))}
            {row("Amount certified", money(c.amount))}
            {row("Quality of the service", c.quality_display)}
            {row("Work delivered", c.remarks)}
          </tbody>
        </table>
        <p className="text-sm mb-8">
          We certify that the service above was delivered and completed to our satisfaction and may be paid for the
          amount certified, in line with the order (AHNi Shared Services Manual 4.17.10).
        </p>
        <div className="grid grid-cols-2 gap-10 text-sm">
          <div className="space-y-1">
            <div className="font-bold">Recorded by</div>
            <div>Name: {c.recorded_by_name}</div>
            <div>Date: {day(c.created_datetime)}</div>
            <div>Signed: <i>Recorded in AHNi ERP</i></div>
          </div>
          <div className="space-y-1">
            <div className="font-bold">Signed off by (requesting department)</div>
            <div>Name: {c.signed_off_by_name || c.signoff_by_name}</div>
            <div>Date: {day(c.accepted_datetime)}</div>
            {c.review_comment && <div>Comment: {c.review_comment}</div>}
            <div>Signed: {c.status === "COMPLETED" ? <i>Approved in AHNi ERP</i> : ""}</div>
          </div>
        </div>
        {c.report_url && (
          <p className="mt-8 text-xs print:hidden">Supplier&apos;s completion report: <a className="underline" href={c.report_url} target="_blank" rel="noreferrer">open</a></p>
        )}
      </div>
    </div>
  );
}
