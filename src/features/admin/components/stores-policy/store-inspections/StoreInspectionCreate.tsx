"use client";

/** Start a store inspection: the count sheet is filled from everything the store holds. */
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { AdminRoutes } from "@/constants/RouterConstants";
import { problemsOf } from "@/lib/apiResource";
import { Field, InfoNote, PageHeader, ReasonButton, SectionCard, ServerProblems, inputClass, today } from "@/components/workflow/RecordUi";
import { storeInspections, useStoreOptions, useStoreStock } from "@/features/admin/controllers/storesPolicyController";

export default function StoreInspectionCreate() {
  const router = useRouter();
  const [store, setStore] = useState("");
  const [date, setDate] = useState(today());
  const [condition, setCondition] = useState("");
  const [problems, setProblems] = useState<string[]>([]);
  const { data: stores, isLoading } = useStoreOptions();
  const { data: stock } = useStoreStock(store);
  const save = storeInspections.useSave();

  const submit = async () => {
    setProblems([]);
    try {
      const rec = await save.mutateAsync({ payload: { store, inspection_date: date, general_condition: condition } });
      toast.success(`Inspection ${rec.report_number} started. Enter the physical counts.`);
      router.push(AdminRoutes.STORE_INSPECTION_DETAIL.replace(":id", rec.id));
    } catch (e) {
      setProblems(problemsOf(e));
    }
  };

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader backHref={AdminRoutes.STORE_INSPECTIONS} title="New store inspection" subtitle="Choose the store to count. The count sheet lists every item the store holds, with its system quantity." />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />
      <SectionCard title="Inspection">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Store" required>
            <select className={inputClass} value={store} onChange={(e) => setStore(e.target.value)}>
              <option value="">{isLoading ? "Loading..." : "Choose a store"}</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.code ? `(${s.code})` : ""}
                </option>
              ))}
            </select>
            {store && <p className="text-xs text-gray-500">{stock.length} item(s) held in this store will be on the count sheet.</p>}
          </Field>
          <Field label="Inspection date" required>
            <input type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <div className="md:col-span-2">
            <Field label="General condition of the store" help="Storage, security, cleanliness, fire safety.">
              <textarea className={`${inputClass} h-24`} value={condition} onChange={(e) => setCondition(e.target.value)} />
            </Field>
          </div>
        </div>
      </SectionCard>
      <InfoNote>You are recorded as the inspector. Name a witness on the count sheet before you submit.</InfoNote>
      <div className="flex justify-end">
        <ReasonButton
          disabledReason={!store ? "Choose the store first." : !date ? "Enter the inspection date." : save.isPending ? "Saving..." : null}
          onClick={submit}
        >
          Start count sheet
        </ReasonButton>
      </div>
    </div>
  );
}
