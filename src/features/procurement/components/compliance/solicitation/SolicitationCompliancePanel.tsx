"use client";

/**
 * A published solicitation against the procurement manual: its 4.22 band, procuring office, the
 * RFP scoring and the evaluation criteria (locked once published, Manual 4.7), and the
 * justifications that apply.
 */
import { Lock } from "lucide-react";
import { naira, useProcurementLocations } from "@/features/procurement/controllers/complianceController";
import { BandDetails } from "../ProcurementBandPanel";
import { InfoNote, SectionCard } from "../ComplianceUi";
import { LinkedJustifications } from "../justifications/JustificationList";

export default function SolicitationCompliancePanel({ solicitation }: { solicitation: any }) {
  const { data: locations = [] } = useProcurementLocations();
  if (!solicitation) return null;
  const s = solicitation;
  const published = String(s.status || "OPEN").toUpperCase() !== "DRAFT";
  const isRfp = String(s.request_type || "").toUpperCase() === "REQUEST FOR PROPOSAL";
  const office = locations.find((l) => l.id === s.procuring_office);
  const criteria: any[] = s.solicitation_evaluations || [];
  const prId = typeof s.purchase_request === "object" ? s.purchase_request?.id : s.purchase_request;

  return (
    <div className="space-y-4">
      <SectionCard
        title="Procurement rules (Manual 4.22)"
        subtitle={
          office
            ? `Procuring office: ${office.name}${office.location_type === "HQ" ? " (Head Office)" : " (field office)"}`
            : "Procuring office: the purchase request's location"
        }
      >
        {s.procurement_band ? (
          <BandDetails band={s.procurement_band} />
        ) : (
          <p className="text-sm text-gray-600">No band: this solicitation has no purchase request (an open tender from an EOI follows the advert period only).</p>
        )}
      </SectionCard>

      {(isRfp || criteria.length > 0) && (
        <SectionCard
          title={
            <span className="flex items-center gap-2">
              {published && <Lock size={15} className="text-gray-500" />} Selection criteria {isRfp ? "and scoring" : ""}
            </span>
          }
          subtitle={
            published
              ? "Communicated to suppliers when the solicitation was published; they cannot change (Manual 4.7). Cancel and issue a new solicitation if they must."
              : "Can change until the solicitation is published (Manual 4.7)."
          }
        >
          {isRfp && (
            <dl className="mb-4 grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <dt className="text-gray-500">Technical score weight</dt>
                <dd className="font-medium">{s.technical_weight != null ? `${Number(s.technical_weight)}%` : "Not stated"}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Financial score weight</dt>
                <dd className="font-medium">{s.financial_weight != null ? `${Number(s.financial_weight)}%` : "Not stated"}</dd>
              </div>
              <div>
                <dt className="text-gray-500">Minimum technical score</dt>
                <dd className="font-medium">{s.minimum_technical_score != null ? Number(s.minimum_technical_score) : "None"}</dd>
              </div>
            </dl>
          )}
          {isRfp && (s.technical_weight == null || s.financial_weight == null) && (
            <InfoNote className="mb-3 border-amber-200 bg-amber-50 text-amber-900">
              This RFP was published without technical and financial weights; the award rule (highest combined score) cannot be
              applied to it (Manual 4.9.2, 4.10.6).
            </InfoNote>
          )}
          {criteria.length ? (
            <table className="w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="py-2">Criterion</th>
                  <th className="py-2">What is scored</th>
                  <th className="py-2 text-right">Weight</th>
                </tr>
              </thead>
              <tbody>
                {criteria.map((c) => (
                  <tr key={c.id} className="border-t border-gray-100">
                    <td className="py-2">{c.title || c.criteria_details?.name || "-"}</td>
                    <td className="py-2 text-gray-600">{c.description || c.criteria_details?.description || "-"}</td>
                    <td className="py-2 text-right">{c.weight != null ? `${Number(c.weight)}%` : "-"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-gray-500">No weighted criteria recorded.</p>
          )}
        </SectionCard>
      )}

      <LinkedJustifications
        solicitation={s.id}
        purchaseRequest={prId}
        suggest={["SINGLE_SOURCE", "SOLE_SOURCE", "NOTE_TO_FILE", "EMERGENCY_HUMANITARIAN", "EMERGENCY_OPERATIONAL"]}
        note={
          s.procurement_band?.has_approved_exception
            ? "An approved justification applies: the band rules it names are set aside."
            : s.procurement_band
            ? `Band: ${s.procurement_band.method_label} for ${naira(s.procurement_band.amount)}. A justification is needed to leave this route.`
            : undefined
        }
      />
    </div>
  );
}
