"use client";

/** Raise a coupon replenishment (also edits a draft or rejected one with ?id=). */
import { useEffect, useState } from "react";
import { useFuelMe } from "./FuelNav";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { AdminRoutes } from "@/constants/RouterConstants";
import { problemsOf } from "@/lib/apiResource";
import { Field, InfoNote, PageHeader, ReasonButton, SectionCard, ServerProblems, inputClass, money } from "@/components/workflow/RecordUi";
import { useLocationOptions } from "@/features/admin/controllers/storesPolicyController";
import { couponBatches, serialOf, useStationOptions } from "@/features/admin/controllers/fuelControlController";

export default function CouponBatchCreate() {
  const router = useRouter();
  const id = useSearchParams()?.get("id") || null;
  const { data: existing } = couponBatches.useOne(id);
  const save = couponBatches.useSave();
  const { data: stations } = useStationOptions();
  const { data: locations } = useLocationOptions();
  const [vendor, setVendor] = useState("");
  const [location, setLocation] = useState("");
  // a state office raises fuel for itself only (HQ for any office)
  const fuelMe = useFuelMe();
  const ownOffice = !fuelMe.sees_all_offices && fuelMe.office ? String(fuelMe.office.id) : null;
  useEffect(() => {
    if (ownOffice && location !== ownOffice) setLocation(ownOffice);
  }, [ownOffice, location]);
  const [prefix, setPrefix] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [value, setValue] = useState("");
  const [reason, setReason] = useState("");
  const [problems, setProblems] = useState<string[]>([]);

  useEffect(() => {
    if (!existing) return;
    setVendor(existing.vendor);
    setLocation(existing.location);
    setPrefix(existing.serial_prefix || "");
    setFrom(String(existing.serial_from));
    setTo(String(existing.serial_to));
    setValue(existing.coupon_value ? String(Number(existing.coupon_value)) : "");
    setReason(existing.reason || "");
  }, [existing]);

  const a = Number(from);
  const b = Number(to);
  const rangeOk = from !== "" && to !== "" && Number.isInteger(a) && Number.isInteger(b) && a >= 0 && b >= a;
  const count = rangeOk ? b - a + 1 : 0;
  const editable = !existing || existing.status === "DRAFT" || existing.status === "REJECTED";

  const why = !editable
    ? "Only a draft or rejected replenishment can be changed."
    : !vendor
    ? "Choose the filling station."
    : !location
    ? "Choose the office the coupons are for."
    : from === "" || to === ""
    ? "Enter the first and last serial numbers."
    : !rangeOk
    ? "The last serial must be the same as or after the first (whole numbers)."
    : count > 2000
    ? "At most 2,000 coupons per replenishment."
    : !reason.trim()
    ? "Say why the replenishment is needed."
    : save.isPending
    ? "Saving..."
    : null;

  const onSave = async () => {
    setProblems([]);
    try {
      const rec = await save.mutateAsync({
        id,
        payload: {
          vendor,
          location,
          serial_prefix: prefix.trim(),
          serial_from: a,
          serial_to: b,
          coupon_value: value === "" ? null : value,
          reason: reason.trim(),
        },
      });
      toast.success(`Replenishment ${rec?.batch_number || ""} saved as a draft. Submit it to the Director of Finance.`);
      router.push(AdminRoutes.FUEL_COUPON_BATCH_DETAIL.replace(":id", rec?.id || id || ""));
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={AdminRoutes.FUEL_COUPON_BATCHES}
        backLabel="All replenishments"
        title={id ? `Edit replenishment ${existing?.batch_number || ""}` : "New coupon replenishment"}
        subtitle="One booklet (or serial range) of coupons from a filling station for an office. It is saved as a draft; submit it for the Director of Finance's approval."
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />
      <SectionCard title="Booklet">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Filling station" required>
            <select className={inputClass} value={vendor} onChange={(e) => setVendor(e.target.value)}>
              <option value="">Choose the station</option>
              {stations.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Office" required help="The office whose fuel requests the coupons are issued to.">
            <select className={inputClass} value={location} disabled={!!ownOffice} onChange={(e) => setLocation(e.target.value)}>
              <option value="">Choose the office</option>
              {locations.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Serial prefix" help="Printed before the number on each coupon, e.g. TOT-. Optional.">
            <input className={inputClass} value={prefix} maxLength={20} onChange={(e) => setPrefix(e.target.value)} />
          </Field>
          <Field label="Value per coupon (NGN)" help="Only if the coupons carry a naira value.">
            <input type="number" min={0} step="0.01" className={inputClass} value={value} onChange={(e) => setValue(e.target.value)} />
          </Field>
          <Field label="First serial number" required>
            <input type="number" min={0} step={1} className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
          </Field>
          <Field label="Last serial number" required>
            <input type="number" min={0} step={1} className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} />
          </Field>
          <div className="md:col-span-2">
            <Field label="Reason" required help="Why the stock needs topping up (current stock, expected use).">
              <textarea className={`${inputClass} h-20`} value={reason} onChange={(e) => setReason(e.target.value)} />
            </Field>
          </div>
        </div>
        {rangeOk && (
          <InfoNote className="mt-4">
            {count.toLocaleString()} coupon{count === 1 ? "" : "s"}: {serialOf(prefix, a, b)} to {serialOf(prefix, b, b)}
            {value ? `, worth ${money(Number(value) * count, "NGN ")} in all` : ""}.
          </InfoNote>
        )}
      </SectionCard>
      <div className="flex justify-end">
        <ReasonButton disabledReason={why} onClick={onSave}>
          Save draft
        </ReasonButton>
      </div>
    </div>
  );
}
