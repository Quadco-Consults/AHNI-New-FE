"use client";

/** Record a monthly or surprise fuel check: period, office, unused coupons physically counted, findings and
 * actions. The server compares the count with the register and saves the per-vehicle summary. */
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AdminRoutes } from "@/constants/RouterConstants";
import { problemsOf } from "@/lib/apiResource";
import { Field, InfoNote, PageHeader, ReasonButton, SectionCard, ServerProblems, inputClass, today } from "@/components/workflow/RecordUi";
import { useLocationOptions } from "@/features/admin/controllers/storesPolicyController";
import { CHECK_KINDS, couponBatches, fuelChecks, useCouponPage, useFuelReport } from "@/features/admin/controllers/fuelControlController";
import VehicleSummaryTable from "./VehicleSummaryTable";
import FuelNav from "./FuelNav";

const lastMonth = () => {
  const d = new Date();
  const start = new Date(d.getFullYear(), d.getMonth() - 1, 1);
  const end = new Date(d.getFullYear(), d.getMonth(), 0);
  const f = (x: Date) => `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
  return [f(start), f(end)];
};

export default function FuelCheckCreate() {
  const router = useRouter();
  const save = fuelChecks.useSave();
  const { data: locations } = useLocationOptions();
  const [kind, setKind] = useState("MONTHLY");
  const [location, setLocation] = useState("");
  const [start, setStart] = useState(lastMonth()[0]);
  const [end, setEnd] = useState(lastMonth()[1]);
  const [counted, setCounted] = useState("");
  const [findings, setFindings] = useState("");
  const [actions, setActions] = useState("");
  const [problems, setProblems] = useState<string[]>([]);

  const badRange = !!start && !!end && start > end;
  const preview = useFuelReport({ date_from: start, date_to: end, location }, !!start && !!end && !badRange);

  // unused coupons in the register (for the office: coupons from booklets received for it)
  const { data: stockPage } = useCouponPage({ status: "IN_STOCK", size: location ? 2000 : 1 });
  const { data: batches = [] } = couponBatches.useList({ status: "RECEIVED", location }, !!location);
  const inRegister = useMemo(() => {
    if (!stockPage) return null;
    if (!location) return stockPage.pagination?.count ?? stockPage.results.length;
    const ids = new Set(batches.map((b) => b.id));
    return stockPage.results.filter((c) => ids.has(c.batch)).length;
  }, [stockPage, batches, location]);

  const n = counted === "" ? null : Number(counted);
  const diff = n !== null && inRegister !== null ? n - inRegister : null;

  const why = !start || !end
    ? "Enter the period checked."
    : badRange
    ? "The start of the period is after its end."
    : n !== null && (!Number.isInteger(n) || n < 0)
    ? "The coupons counted is a whole number."
    : !findings.trim()
    ? "Write down the findings (even \"nothing found\")."
    : save.isPending
    ? "Saving..."
    : null;

  const onSave = async () => {
    setProblems([]);
    try {
      const rec = await save.mutateAsync({
        payload: { kind, location: location || null, period_start: start, period_end: end, coupons_counted: n, findings: findings.trim(), actions: actions.trim() },
      });
      toast.success("Fuel check saved.");
      router.push(AdminRoutes.FUEL_CHECK_DETAIL.replace(":id", rec?.id || ""));
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  return (
    <div className="space-y-5 p-4 md:p-6">
      <FuelNav />
      <PageHeader backHref={AdminRoutes.FUEL_CHECKS} backLabel="All fuel checks" title="New fuel check" />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />
      <SectionCard title="Check">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Kind of check" required>
            <select className={inputClass} value={kind} onChange={(e) => setKind(e.target.value)}>
              {CHECK_KINDS.map((k) => (
                <option key={k.value} value={k.value}>
                  {k.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Office" help="Leave on all offices for an organisation-wide check.">
            <select className={inputClass} value={location} onChange={(e) => setLocation(e.target.value)}>
              <option value="">All offices</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Period from" required>
            <input type="date" className={inputClass} value={start} max={today()} onChange={(e) => setStart(e.target.value)} />
          </Field>
          <Field label="Period to" required>
            <input type="date" className={inputClass} value={end} max={today()} onChange={(e) => setEnd(e.target.value)} />
          </Field>
          <Field label="Unused coupons counted" help="The coupons physically in the safe / booklets today.">
            <input type="number" min={0} step={1} className={inputClass} value={counted} onChange={(e) => setCounted(e.target.value)} />
          </Field>
          <div className="space-y-1 text-sm">
            <p className="font-medium text-gray-800">Unused coupons in the register</p>
            <p className="text-2xl font-semibold tabular-nums text-gray-900">{inRegister ?? "-"}</p>
            {diff !== null && (
              <p className={diff === 0 ? "text-green-700" : "font-semibold text-red-700"}>
                {diff === 0 ? "The count agrees with the register." : `${diff > 0 ? "+" : ""}${diff} against the register: explain it in the findings.`}
              </p>
            )}
            <p className="text-xs text-gray-500">The server records the register figure when the check is saved.</p>
          </div>
          <div className="md:col-span-2">
            <Field label="Findings" required help="Unusual consumption, missing coupons, odometer problems, receipts not matching.">
              <textarea className={`${inputClass} h-24`} value={findings} onChange={(e) => setFindings(e.target.value)} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Actions" help="What will be done, by whom.">
              <textarea className={`${inputClass} h-20`} value={actions} onChange={(e) => setActions(e.target.value)} />
            </Field>
          </div>
        </div>
      </SectionCard>
      <SectionCard title="Fuel use in the period" subtitle="Saved with the check as it stands now.">
        {badRange ? (
          <p className="text-sm text-red-700">The start of the period is after its end.</p>
        ) : preview.isLoading ? (
          <p className="text-sm text-gray-500">Loading...</p>
        ) : (
          <VehicleSummaryTable rows={preview.data || []} />
        )}
      </SectionCard>
      <InfoNote>Flags (low km per litre, big odometer jumps, two fills a day, more than requested) are the points to look into.</InfoNote>
      <div className="flex justify-end">
        <ReasonButton disabledReason={why} onClick={onSave}>
          Save the fuel check
        </ReasonButton>
      </div>
    </div>
  );
}
