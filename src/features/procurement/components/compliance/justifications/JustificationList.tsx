"use client";

/** Procurement justifications: list with filters, and the panel the purchase request, RFQ and
 * purchase order screens use to show (and raise) the justifications that apply to them. */
import Link from "next/link";
import { useState } from "react";
import { FileWarning, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/Loading";
import {
  JUSTIFICATION_TYPES,
  JustificationType,
  justificationTypeLabel,
  useJustifications,
} from "@/features/procurement/controllers/complianceController";
import { InfoNote, SectionCard, StatusBadge, fmtDate, inputClass } from "../ComplianceUi";

export default function JustificationList() {
  const [status, setStatus] = useState("");
  const [type, setType] = useState("");
  const { data = [], isLoading, error } = useJustifications({ status, justification_type: type });

  return (
    <div className="space-y-5 p-1">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-gray-900">Procurement justifications</h1>
          <p className="text-sm text-gray-500">
            Single and sole source (4.5.4, 4.5.5), notes to file (4.23), emergency procurement (4.24) and supplementary
            order memos (4.12). Each takes effect once the Managing Director approves it.
          </p>
        </div>
        <Link href="/dashboard/procurement/compliance/justifications/create">
          <Button className="gap-2">
            <Plus size={16} /> New justification
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-3">
        <select className={`${inputClass} w-56`} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {["DRAFT", "SUBMITTED", "APPROVED", "REJECTED"].map((s) => (
            <option key={s} value={s}>
              {s.charAt(0) + s.slice(1).toLowerCase()}
            </option>
          ))}
        </select>
        <select className={`${inputClass} w-80`} value={type} onChange={(e) => setType(e.target.value)}>
          <option value="">All types</option>
          {JUSTIFICATION_TYPES.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label} ({t.section})
            </option>
          ))}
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
          <p className="p-6 text-sm text-gray-500">No justifications yet.</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 text-left text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-4 py-3">Title</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3">Raised by</th>
                <th className="px-4 py-3">Submitted</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody>
              {data.map((j) => (
                <tr key={j.id} className="border-t border-gray-100 hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/procurement/compliance/justifications/${j.id}`} className="font-medium text-blue-700 hover:underline">
                      {j.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{justificationTypeLabel(j.justification_type)}</td>
                  <td className="px-4 py-3">{j.requested_by_name || "-"}</td>
                  <td className="px-4 py-3">{fmtDate(j.submitted_at)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={j.status} />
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
 * The justifications recorded for a purchase request, solicitation or purchase order, with a link
 * to raise a new one. `suggest` names the types that fit the screen.
 */
export function LinkedJustifications({
  purchaseRequest,
  solicitation,
  purchaseOrder,
  vendor,
  suggest = ["SINGLE_SOURCE", "SOLE_SOURCE", "NOTE_TO_FILE", "EMERGENCY_HUMANITARIAN", "EMERGENCY_OPERATIONAL"],
  note,
  className,
}: {
  purchaseRequest?: string | null;
  solicitation?: string | null;
  purchaseOrder?: string | null;
  vendor?: string | null;
  suggest?: JustificationType[];
  note?: React.ReactNode;
  className?: string;
}) {
  const filter = purchaseOrder
    ? { purchase_order: purchaseOrder }
    : solicitation
    ? { solicitation }
    : { purchase_request: purchaseRequest || undefined };
  const enabled = !!(purchaseRequest || solicitation || purchaseOrder);
  const { data = [], isLoading } = useJustifications(filter, enabled);
  // a justification on the purchase request also covers its solicitation
  const { data: viaPr = [] } = useJustifications({ purchase_request: purchaseRequest || undefined }, !!purchaseRequest && !!solicitation);
  const rows = [...data, ...viaPr.filter((r) => !data.some((d) => d.id === r.id))];
  if (!enabled) return null;

  const params = new URLSearchParams();
  if (purchaseRequest) params.set("purchase_request", purchaseRequest);
  if (solicitation) params.set("solicitation", solicitation);
  if (purchaseOrder) params.set("purchase_order", purchaseOrder);
  if (vendor) params.set("vendor", vendor);

  return (
    <SectionCard
      className={className}
      title={
        <span className="flex items-center gap-2">
          <FileWarning size={16} /> Procurement justifications
        </span>
      }
      subtitle="An MD-approved justification sets aside the band rules it names (Manual 4.5.4, 4.5.5, 4.12, 4.23, 4.24)."
      actions={
        <div className="flex flex-wrap gap-2">
          {suggest.map((t) => {
            const p = new URLSearchParams(params);
            p.set("type", t);
            const info = JUSTIFICATION_TYPES.find((x) => x.value === t);
            return (
              <Link key={t} href={`/dashboard/procurement/compliance/justifications/create?${p.toString()}`}>
                <Button size="sm" variant="outline">
                  {info?.label}
                </Button>
              </Link>
            );
          })}
        </div>
      }
    >
      {note && <InfoNote className="mb-3">{note}</InfoNote>}
      {isLoading ? (
        <LoadingSpinner />
      ) : rows.length === 0 ? (
        <p className="text-sm text-gray-500">None recorded.</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {rows.map((j) => (
            <li key={j.id} className="flex items-center justify-between gap-3 py-2 text-sm">
              <div>
                <Link href={`/dashboard/procurement/compliance/justifications/${j.id}`} className="font-medium text-blue-700 hover:underline">
                  {j.title}
                </Link>
                <p className="text-xs text-gray-500">{justificationTypeLabel(j.justification_type)}</p>
              </div>
              <StatusBadge status={j.status} />
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
