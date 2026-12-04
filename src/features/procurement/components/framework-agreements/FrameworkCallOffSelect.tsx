"use client";

/** Optional "Framework agreement" choice on the purchase order form: only agreements in force for the
 * chosen supplier. Choosing one makes the order a call-off (manual 4.5.7). */
import Link from "next/link";
import { RouteEnum } from "@/constants/RouterConstants";
import { Field, InfoNote, inputClass, money } from "@/components/workflow/RecordUi";
import { FrameworkAgreement, useActiveFrameworkAgreements } from "@/features/procurement/controllers/frameworkAgreementController";

export default function FrameworkCallOffSelect({
  vendor,
  value,
  onChange,
}: {
  vendor?: string | null;
  value: string;
  onChange: (fa: FrameworkAgreement | null) => void;
}) {
  const { data = [], isLoading } = useActiveFrameworkAgreements(vendor);
  const chosen = data.find((fa) => fa.id === value);
  if (!vendor) return null;
  if (!isLoading && data.length === 0 && !value) {
    return <p className="text-xs text-gray-500">No framework agreement is in force with this supplier.</p>;
  }
  return (
    <div className="space-y-2">
      <Field label="Framework agreement (optional)" help="Only approved agreements in force today with this supplier.">
        <select className={inputClass} value={value} onChange={(e) => onChange(data.find((fa) => fa.id === e.target.value) || null)}>
          <option value="">{isLoading ? "Loading..." : "Not a call-off order"}</option>
          {data.map((fa) => (
            <option key={fa.id} value={fa.id}>
              {fa.agreement_number} - {fa.title} (remaining {money(fa.remaining)})
            </option>
          ))}
        </select>
      </Field>
      {chosen && (
        <InfoNote>
          Call-off order under{" "}
          <Link className="font-medium underline" href={RouteEnum.FRAMEWORK_AGREEMENT_DETAILS.replace(":id", chosen.id)} target="_blank">
            {chosen.agreement_number}
          </Link>
          : no new tender needed; prices must not exceed the agreed prices. Items already listed that are on its price list take the agreed unit
          price. Remaining under the ceiling: NGN {money(chosen.remaining)}.
        </InfoNote>
      )}
    </div>
  );
}
