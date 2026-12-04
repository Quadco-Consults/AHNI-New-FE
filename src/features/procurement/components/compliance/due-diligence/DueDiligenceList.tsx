"use client";

/** Supplier due diligence records (Manual 4.10.10, 4.22): the list, and the summary the CBA and
 * purchase order screens show for the selected supplier. */
import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Plus, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/Loading";
import {
  SupplierDueDiligence,
  naira,
  useDueDiligenceList,
  useVendorOptions,
} from "@/features/procurement/controllers/complianceController";
import { SectionCard, StatusBadge, fmtDate, inputClass } from "../ComplianceUi";

function ClearCell({ r }: { r: SupplierDueDiligence }) {
  if (r.is_clear) return <StatusBadge status="CLEAR" label="Clear" />;
  return (
    <div>
      <StatusBadge status={r.result === "ADVERSE" ? "ADVERSE" : "PENDING"} label={r.result === "ADVERSE" ? "Adverse" : "Not clear"} />
      {r.problems?.length > 0 && (
        <ul className="mt-1 list-disc pl-4 text-xs text-gray-600">
          {r.problems.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function DueDiligenceList() {
  const search = useSearchParams();
  const [vendor, setVendor] = useState(search?.get("vendor") || "");
  const [result, setResult] = useState("");
  const { data: vendors = [] } = useVendorOptions();
  const { data = [], isLoading, error } = useDueDiligenceList({
    vendor,
    result,
    cba: search?.get("cba") || undefined,
    solicitation: search?.get("solicitation") || undefined,
    purchase_request: search?.get("purchase_request") || undefined,
  });
  const createHref = `/dashboard/procurement/compliance/due-diligence/create${search?.toString() ? `?${search.toString()}` : ""}`;

  return (
    <div className="space-y-5 p-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Supplier due diligence</h1>
          <p className="text-sm text-gray-500">
            Debarment, terrorism (OFAC) and SAM searches on the supplier to be awarded, with reference checks for awards of
            N30,000,000 and above (Manual 4.10.10, 4.22).
          </p>
        </div>
        <Link href={createHref}>
          <Button className="gap-2">
            <Plus size={16} /> Record due diligence
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-3">
        <select className={`${inputClass} w-72`} value={vendor} onChange={(e) => setVendor(e.target.value)}>
          <option value="">All suppliers</option>
          {vendors.map((v) => (
            <option key={v.id} value={v.id}>
              {v.company_name}
            </option>
          ))}
        </select>
        <select className={`${inputClass} w-48`} value={result} onChange={(e) => setResult(e.target.value)}>
          <option value="">All results</option>
          <option value="PENDING">Pending</option>
          <option value="CLEAR">Clear</option>
          <option value="ADVERSE">Adverse</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        {isLoading ? (
          <div className="p-8">
            <LoadingSpinner />
          </div>
        ) : error ? (
          <p className="p-6 text-sm text-red-700">{(error as Error).message}</p>
        ) : data.length === 0 ? (
          <p className="p-6 text-sm text-gray-500">No due diligence recorded.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">Supplier</th>
                <th className="px-4 py-3">Searched on</th>
                <th className="px-4 py-3">By</th>
                <th className="px-4 py-3">Award value</th>
                <th className="px-4 py-3">Result</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id} className="border-t border-gray-100 align-top">
                  <td className="px-4 py-3 font-medium text-gray-900">{r.vendor_name || r.vendor}</td>
                  <td className="px-4 py-3">{fmtDate(r.performed_on)}</td>
                  <td className="px-4 py-3">{r.performed_by_name || "-"}</td>
                  <td className="px-4 py-3">{r.award_value ? naira(r.award_value) : "-"}</td>
                  <td className="px-4 py-3">
                    <ClearCell r={r} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link href={`/dashboard/procurement/compliance/due-diligence/${r.id}`} className="text-blue-700 hover:underline">
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

/**
 * The due diligence on one supplier for one award, for the CBA and purchase order screens. Shows
 * whether a clear record exists and links to record or open one.
 */
export function SupplierDueDiligenceSummary({
  vendor,
  vendorName,
  cba,
  solicitation,
  purchaseRequest,
  awardValue,
  returnTo,
  className,
}: {
  vendor?: string | null;
  vendorName?: string | null;
  cba?: string | null;
  solicitation?: string | null;
  purchaseRequest?: string | null;
  awardValue?: string | number | null;
  returnTo?: string;
  className?: string;
}) {
  const { data = [], isLoading } = useDueDiligenceList({ vendor: vendor || undefined }, !!vendor);
  if (!vendor) return null;
  const relevant = data.filter(
    (r) => (cba && r.cba === cba) || (solicitation && r.solicitation === solicitation) || (purchaseRequest && r.purchase_request === purchaseRequest)
  );
  const clear = relevant.find((r) => r.is_clear);
  const latest = relevant[0];
  const params = new URLSearchParams();
  params.set("vendor", vendor);
  if (cba) params.set("cba", cba);
  if (solicitation) params.set("solicitation", solicitation);
  if (purchaseRequest) params.set("purchase_request", purchaseRequest);
  if (awardValue) params.set("award_value", String(awardValue));
  if (returnTo) params.set("return", returnTo);

  return (
    <SectionCard
      className={className}
      title={
        <span className="flex items-center gap-2">
          <ShieldCheck size={16} /> Supplier due diligence{vendorName ? `: ${vendorName}` : ""}
        </span>
      }
      subtitle="A clear debarment, OFAC and SAM search on this supplier is needed before approval and before the purchase order (Manual 4.10.10, 4.22)."
      actions={
        <Link href={`/dashboard/procurement/compliance/due-diligence/create?${params.toString()}`}>
          <Button size="sm" variant={clear ? "outline" : "default"}>
            Record due diligence
          </Button>
        </Link>
      }
    >
      {isLoading ? (
        <LoadingSpinner />
      ) : clear ? (
        <div className="flex items-center justify-between text-sm">
          <span>
            <StatusBadge status="CLEAR" label="Clear" /> searched on {fmtDate(clear.performed_on)} by {clear.performed_by_name || "-"}
          </span>
          <Link className="text-blue-700 hover:underline" href={`/dashboard/procurement/compliance/due-diligence/${clear.id}`}>
            Open
          </Link>
        </div>
      ) : latest ? (
        <div className="space-y-2 text-sm">
          <div className="flex items-center justify-between">
            <span>
              <StatusBadge status={latest.result === "ADVERSE" ? "ADVERSE" : "PENDING"} label={latest.result === "ADVERSE" ? "Adverse" : "Not clear"} /> latest record, {fmtDate(latest.performed_on)}
            </span>
            <Link className="text-blue-700 hover:underline" href={`/dashboard/procurement/compliance/due-diligence/${latest.id}`}>
              Complete it
            </Link>
          </div>
          {latest.problems?.length > 0 && (
            <ul className="list-disc pl-5 text-xs text-gray-700">
              {latest.problems.map((p, i) => (
                <li key={i}>{p}</li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <p className="text-sm text-amber-800">No due diligence recorded for this supplier on this procurement.</p>
      )}
    </SectionCard>
  );
}
