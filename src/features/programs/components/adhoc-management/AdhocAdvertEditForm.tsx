"use client";

/**
 * Edit an ad hoc advert. The advert's "Edit" button used to open the consultancy application form
 * (empty and unrelated). Ad hoc adverts are created from an approved requisition; this edits the
 * details HR may need to change before or while it is published.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import BackNavigation from "@/components/BackNavigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  useGetSingleAdhocAdvertisement,
  useUpdateAdhocAdvertisement,
} from "@/features/programs/controllers/adhocAdvertisementController";
import { useLocationClusters } from "@/features/programs/hooks/useLocationClusters";

type Form = {
  position_title: string;
  number_of_positions: string;
  application_deadline: string;
  start_date: string;
  end_date: string;
  proposed_salary: string;
  lga: string;
  cluster_ref: string;
  job_description: string;
  key_responsibilities: string;
  qualifications_required: string;
  additional_requirements: string;
};

const EMPTY: Form = {
  position_title: "",
  number_of_positions: "1",
  application_deadline: "",
  start_date: "",
  end_date: "",
  proposed_salary: "",
  lga: "",
  cluster_ref: "",
  job_description: "",
  key_responsibilities: "",
  qualifications_required: "",
  additional_requirements: "",
};

const NO_CLUSTER = "__none__";

export function AdhocAdvertCreateHint() {
  return (
    <section className="space-y-6">
      <BackNavigation />
      <div className="rounded-xl border bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold text-gray-900">Ad hoc adverts</h1>
        <p className="mt-2 text-gray-700">
          An ad hoc advert is created from an approved ad hoc requisition (open the requisition and choose
          &quot;Convert to advert&quot;). To change an existing advert, use the edit button on the advert.
        </p>
        <Button asChild className="mt-4">
          <Link href="/dashboard/hr/adhoc/requisitions">Go to ad hoc requisitions</Link>
        </Button>
      </div>
    </section>
  );
}

export default function AdhocAdvertEditForm({ id }: { id: string }) {
  const router = useRouter();
  const { data: res, isLoading } = useGetSingleAdhocAdvertisement(id, !!id);
  const advert: any = (res as any)?.data ?? res;
  const update = useUpdateAdhocAdvertisement(id);
  const [form, setForm] = useState<Form>(EMPTY);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const locationId = advert?.location?.id ?? advert?.location ?? null;
  const { data: clusterOptions = [] } = useLocationClusters(locationId);

  useEffect(() => {
    if (!advert?.id || loadedId === advert.id) return;
    const v = (x: any) => (x === null || x === undefined ? "" : String(x));
    setForm({
      position_title: v(advert.position_title),
      number_of_positions: v(advert.number_of_positions || 1),
      application_deadline: v(advert.application_deadline).slice(0, 10),
      start_date: v(advert.start_date).slice(0, 10),
      end_date: v(advert.end_date).slice(0, 10),
      proposed_salary: v(advert.proposed_salary),
      lga: v(advert.lga),
      cluster_ref: v(advert.cluster_ref?.id ?? advert.cluster_ref),
      job_description: v(advert.job_description),
      key_responsibilities: v(advert.key_responsibilities),
      qualifications_required: v(advert.qualifications_required),
      additional_requirements: v(advert.additional_requirements),
    });
    setLoadedId(advert.id);
  }, [advert, loadedId]);

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.position_title.trim()) {
      toast.error("Enter the position title.");
      return;
    }
    if (form.application_deadline && form.start_date && form.application_deadline >= form.start_date) {
      toast.error("The application deadline must be before the start date.");
      return;
    }
    if (form.start_date && form.end_date && form.end_date < form.start_date) {
      toast.error("The end date cannot be before the start date.");
      return;
    }
    const payload: Record<string, unknown> = {
      position_title: form.position_title.trim(),
      number_of_positions: Number(form.number_of_positions) || 1,
      application_deadline: form.application_deadline || null,
      start_date: form.start_date || null,
      end_date: form.end_date || null,
      proposed_salary: form.proposed_salary || null,
      lga: form.lga,
      cluster_ref: form.cluster_ref || null,
      job_description: form.job_description,
      key_responsibilities: form.key_responsibilities,
      qualifications_required: form.qualifications_required,
      additional_requirements: form.additional_requirements,
    };
    try {
      await update.mutateAsync(payload as any);
      toast.success("Advert updated.");
      router.push(`/dashboard/hr/adhoc/adverts/${id}/details`);
    } catch (err: any) {
      const d = err?.response?.data;
      toast.error(d?.message || "The advert could not be updated.");
    }
  };

  if (isLoading) return <div className="p-6 text-gray-600">Loading advert…</div>;
  if (!advert?.id) {
    return (
      <section className="space-y-6">
        <BackNavigation />
        <div className="rounded-xl border bg-white p-6 text-gray-700">This advert could not be found.</div>
      </section>
    );
  }

  const field = "grid gap-1.5";
  return (
    <section className="space-y-6">
      <BackNavigation />
      <form onSubmit={save} className="space-y-6 rounded-xl border bg-white p-6 shadow-sm" noValidate>
        <div>
          <h1 className="text-xl font-bold text-gray-900">Edit ad hoc advert</h1>
          <p className="mt-1 text-sm text-gray-600">
            {advert.advertisement_number} · {advert.location_name ?? advert.location?.name ?? ""}
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          <div className={`${field} md:col-span-2`}>
            <Label htmlFor="position_title">Position title *</Label>
            <Input id="position_title" value={form.position_title} onChange={set("position_title")} />
          </div>
          <div className={field}>
            <Label htmlFor="number_of_positions">Number of positions</Label>
            <Input id="number_of_positions" type="number" min={1} value={form.number_of_positions} onChange={set("number_of_positions")} />
          </div>
          <div className={field}>
            <Label htmlFor="application_deadline">Application deadline</Label>
            <Input id="application_deadline" type="date" value={form.application_deadline} onChange={set("application_deadline")} />
          </div>
          <div className={field}>
            <Label htmlFor="start_date">Start date</Label>
            <Input id="start_date" type="date" value={form.start_date} onChange={set("start_date")} />
          </div>
          <div className={field}>
            <Label htmlFor="end_date">End date</Label>
            <Input id="end_date" type="date" value={form.end_date} onChange={set("end_date")} />
          </div>
          <div className={field}>
            <Label htmlFor="proposed_salary">Proposed pay (₦ per month)</Label>
            <Input id="proposed_salary" type="number" min={0} step="0.01" value={form.proposed_salary} onChange={set("proposed_salary")} />
          </div>
          <div className={field}>
            <Label htmlFor="cluster_ref">Cluster</Label>
            <Select
              value={form.cluster_ref || NO_CLUSTER}
              onValueChange={(v) => setForm((f) => ({ ...f, cluster_ref: v === NO_CLUSTER ? "" : v }))}
            >
              <SelectTrigger id="cluster_ref">
                <SelectValue placeholder="Select cluster" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_CLUSTER}>Whole state (no cluster)</SelectItem>
                {clusterOptions.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className={field}>
            <Label htmlFor="lga">LGA</Label>
            <Input id="lga" value={form.lga} onChange={set("lga")} />
          </div>
        </div>

        <div className="grid gap-5">
          {(
            [
              ["job_description", "Job description"],
              ["key_responsibilities", "Key responsibilities"],
              ["qualifications_required", "Qualifications required"],
              ["additional_requirements", "Other requirements"],
            ] as [keyof Form, string][]
          ).map(([k, label]) => (
            <div key={k} className={field}>
              <Label htmlFor={k}>{label}</Label>
              <Textarea id={k} rows={4} value={form[k]} onChange={set(k)} />
            </div>
          ))}
        </div>

        <div className="flex justify-end gap-2 border-t pt-4">
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button type="submit" disabled={update.isPending}>
            {update.isPending ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </section>
  );
}
