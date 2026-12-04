"use client";

/** A saved fuel check with the per-vehicle summary taken at the time. */
import Link from "next/link";
import { useParams } from "next/navigation";
import { Button } from "@/components/ui/button";
import { AdminRoutes } from "@/constants/RouterConstants";
import { KV, PageHeader, SectionCard, fmtDate, fmtDateTime } from "@/components/workflow/RecordUi";
import { CHECK_KINDS, fuelChecks } from "@/features/admin/controllers/fuelControlController";
import VehicleSummaryTable from "./VehicleSummaryTable";
import FuelNav from "./FuelNav";

export default function FuelCheckDetail() {
  const { id } = useParams() as { id: string };
  const { data: c, isLoading, error } = fuelChecks.useOne(id);

  if (isLoading) return <p className="p-6 text-sm text-gray-500">Loading...</p>;
  if (error || !c) return <p className="p-6 text-sm text-red-700">{(error as Error)?.message || "This fuel check could not be loaded."}</p>;

  const kind = CHECK_KINDS.find((k) => k.value === c.kind)?.label || c.kind;
  const diff = c.coupon_difference;

  return (
    <div className="space-y-5 p-4 md:p-6">
      <FuelNav />
      <PageHeader
        backHref={AdminRoutes.FUEL_CHECKS}
        backLabel="All fuel checks"
        title={`${kind}: ${fmtDate(c.period_start)} to ${fmtDate(c.period_end)}`}
        subtitle={`${c.location_name || "All offices"}, checked by ${c.checked_by_name || "-"} on ${fmtDateTime(c.created_datetime)}`}
        actions={
          <Link href={AdminRoutes.FUEL_CHECK_DOCUMENT.replace(":id", c.id)}>
            <Button variant="outline">Fuel check report</Button>
          </Link>
        }
      />
      <div className="grid gap-5 lg:grid-cols-3">
        <SectionCard title="Coupons">
          <dl className="grid gap-4 text-sm">
            <KV k="Unused coupons counted" v={c.coupons_counted ?? "Not counted"} />
            <KV k="Unused coupons in the register" v={c.coupons_expected ?? "-"} />
            <KV
              k="Difference"
              v={
                diff === null || diff === undefined ? (
                  "-"
                ) : diff === 0 ? (
                  <span className="text-green-700">None: the count agrees with the register</span>
                ) : (
                  <span className="font-semibold text-red-700">
                    {diff > 0 ? `+${diff} more` : `${Math.abs(diff)} fewer`} than the register
                  </span>
                )
              }
            />
          </dl>
        </SectionCard>
        <SectionCard title="Findings and actions" className="lg:col-span-2">
          <dl className="grid gap-4 text-sm">
            <KV k="Findings" v={c.findings} />
            <KV k="Actions" v={c.actions} />
          </dl>
        </SectionCard>
      </div>
      <SectionCard title="Fuel use per vehicle" subtitle="As it stood when the check was saved.">
        <VehicleSummaryTable rows={c.summary?.vehicles || []} />
      </SectionCard>
    </div>
  );
}
