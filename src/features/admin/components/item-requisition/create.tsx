"use client";

/**
 * Store requisition (AHNi "Store Consumables Check"): a staff member asks a store for items.
 * Someone in the Admin department approves it (never the requester); approval holds the quantities in
 * the store, and the store keeper then issues the items, which leave the store's stock and appear on
 * each item's bin card.
 */
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Minus, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { AdminRoutes } from "@/constants/RouterConstants";
import {
  Field,
  InfoNote,
  PageHeader,
  ReasonButton,
  SectionCard,
  ServerProblems,
  inputClass,
  qty,
} from "@/components/workflow/RecordUi";
import { apiCall, problemsOf } from "@/lib/apiResource";
import { useGetAllStores } from "@/features/admin/controllers/storeController";
import { useGetStoreInventory } from "@/features/admin/controllers/itemStoreStockController";
import { useGetRequisitionApprovers, useGetSingleItemRequisitionQuery } from "@/features/admin/controllers/itemRequisitionController";
import { useGetUserProfile } from "@/features/auth/controllers/userController";

type Line = { item: string; quantity: string };

export default function CreateItemRequisition() {
  const router = useRouter();
  const id = useSearchParams()?.get("id");
  const { data: profile } = useGetUserProfile();
  const me: any = (profile as any)?.data ?? profile;
  const myDept = me?.department;

  const { data: existing } = useGetSingleItemRequisitionQuery(id || "", !!id);
  const { data: storesData, isLoading: storesLoading } = useGetAllStores({ page: 1, size: 200, is_active: true });
  const stores: any[] = (storesData as any)?.data?.results || [];

  const [store, setStore] = useState("");
  const [approver, setApprover] = useState("");
  const [note, setNote] = useState("");
  const [lines, setLines] = useState<Line[]>([{ item: "", quantity: "" }]);
  const [problems, setProblems] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  // one store in the user's office: choose it for them
  useEffect(() => {
    if (!id && !store && stores.length === 1) setStore(String(stores[0].id));
  }, [stores, id, store]);

  useEffect(() => {
    const r: any = (existing as any)?.data;
    if (!r) return;
    setStore(String(r.store ?? r.store_detail?.id ?? ""));
    setApprover(String(r.approver ?? r.approver_detail?.id ?? ""));
    setNote(r.note || "");
    setLines((r.consummables || []).map((c: any) => ({ item: String(c.item?.id ?? ""), quantity: String(c.quantity) })));
  }, [existing]);

  const { data: inventory } = useGetStoreInventory(store, !!store);
  const stock: any[] = ((inventory as any)?.data?.results || []).filter((s: any) => Number(s.available_quantity) > 0);
  const stockOf = (itemId: string) => stock.find((s) => String(s.item) === itemId);

  const { data: approverList, isLoading: approversLoading } = useGetRequisitionApprovers();
  // the store keeper issues the items, and whoever approves may not issue them, so the keeper isn't offered
  const chosenStore: any = stores.find((st: any) => String(st.id) === store);
  const keeperId = String(chosenStore?.store_keeper?.id ?? chosenStore?.store_keeper ?? chosenStore?.store_keeper_detail?.id ?? "");
  const approverOptions = (approverList || [])
    .filter((u) => u.id !== String(me?.id))
    .filter((u) => !keeperId || String(u.id) !== keeperId)
    .map((u) => ({ value: u.id, label: [u.name, u.position, u.office].filter(Boolean).join(" - ") }));

  const lineProblem = (l: Line) => {
    if (!l.item) return null;
    const s = stockOf(l.item);
    const n = Number(l.quantity);
    if (!l.quantity) return "Enter the quantity.";
    if (!Number.isInteger(n) || n < 1) return "Whole units, at least 1.";
    if (s && n > Number(s.available_quantity)) return `Only ${qty(s.available_quantity)} available in this store.`;
    return null;
  };
  const chosen = lines.filter((l) => l.item);
  const dup = new Set(chosen.map((l) => l.item)).size !== chosen.length;
  const reason = !store
    ? "Choose the store."
    : !chosen.length
      ? "Add at least one item."
      : chosen.some(lineProblem)
        ? "Correct the quantities marked below."
        : dup
          ? "An item is listed twice; put the total on one line."
          : !approver
            ? "Choose who approves it (someone in the Admin department)."
            : saving
              ? "Saving..."
              : null;

  const save = async () => {
    setProblems([]);
    setSaving(true);
    const payload = {
      store: Number(store),
      department: myDept?.id ?? myDept ?? null,
      approver,
      note,
      consummables: chosen.map((l) => ({ consummable: l.item, quantity: Number(l.quantity) })),
    };
    try {
      await apiCall(() =>
        id ? AxiosWithToken.patch(`/admins/inventory/item-requisitions/${id}/`, payload) : AxiosWithToken.post("/admins/inventory/item-requisitions/", payload)
      );
      toast.success(id ? "Requisition updated." : "Requisition sent for approval.");
      router.push(AdminRoutes.ITEM_REQUISITION);
    } catch (e) {
      setProblems(problemsOf(e));
    } finally {
      setSaving(false);
    }
  };

  const itemOptions = useMemo(
    () => stock.map((s) => ({ value: String(s.item), label: `${s.item_detail?.name || "Item"} (${qty(s.available_quantity)} ${s.item_detail?.uom || ""} available)` })),
    [stock]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title={id ? "Edit store requisition" : "New store requisition"}
        backHref={AdminRoutes.ITEM_REQUISITION}
        backLabel="Item requisitions"
        subtitle="Ask the store for consumables. Admin approves it (the quantities are then held for you), then the store keeper issues the items."
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />

      <SectionCard title="Request">
        <div className="grid gap-4 md:grid-cols-3">
          <Field label="Requested by">
            <input className={inputClass} disabled value={[me?.first_name, me?.last_name].filter(Boolean).join(" ") || me?.email || ""} />
          </Field>
          <Field label="Department">
            <input className={inputClass} disabled value={myDept?.name || String(myDept || "")} />
          </Field>
          <Field label="Store" required help={!storesLoading && !stores.length ? "No active store in your office yet. Ask Admin to set one up." : "Stores in your office."}>
            <select aria-label="Store" className={inputClass} value={store} onChange={(e) => { setStore(e.target.value); setLines([{ item: "", quantity: "" }]); }}>
              <option value="">{stores.length ? "Choose a store" : "No store available"}</option>
              {stores.map((s) => (
                <option key={s.id} value={String(s.id)}>{s.name} ({s.code})</option>
              ))}
            </select>
          </Field>
        </div>
      </SectionCard>

      <SectionCard title="Items" subtitle="Only items the store has in stock are listed.">
        {store && !stock.length && <InfoNote>This store has nothing available right now. Ask the store keeper.</InfoNote>}
        {store && !!stock.length && (
          <InfoNote>Available = what the store holds minus what is already approved for others and not yet issued.</InfoNote>
        )}
        <div className="space-y-3">
          {lines.map((l, i) => {
            const p = lineProblem(l);
            return (
              <div key={i} className="grid items-start gap-3 md:grid-cols-[1fr_160px_40px]">
                <Field label={`Item ${i + 1}`}>
                  <select
                    aria-label={`Item ${i + 1}`}
                    className={inputClass}
                    value={l.item}
                    disabled={!store}
                    title={!store ? "Choose the store first" : undefined}
                    onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, item: e.target.value } : x)))}
                  >
                    <option value="">{store ? "Choose an item" : "Choose the store first"}</option>
                    {itemOptions.map((o) => (
                      <option key={o.value} value={o.value}>{o.label}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Quantity" error={p}>
                  <input
                    aria-label={`Quantity ${i + 1}`}
                    className={inputClass}
                    inputMode="numeric"
                    value={l.quantity}
                    disabled={!l.item}
                    onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, quantity: e.target.value } : x)))}
                  />
                </Field>
                <Button
                  type="button"
                  variant="ghost"
                  className="mt-6"
                  aria-label={`Remove item ${i + 1}`}
                  disabled={lines.length === 1}
                  title={lines.length === 1 ? "A requisition needs at least one line" : "Remove this line"}
                  onClick={() => setLines(lines.filter((_, j) => j !== i))}
                >
                  <Minus size={16} />
                </Button>
              </div>
            );
          })}
          <Button type="button" variant="outline" disabled={!store} title={!store ? "Choose the store first" : undefined} onClick={() => setLines([...lines, { item: "", quantity: "" }])}>
            <Plus size={16} /> Add item
          </Button>
        </div>
      </SectionCard>

      <SectionCard title="Approval">
        <div className="grid gap-4 md:grid-cols-2">
          <Field
            label="Approved by"
            required
            help={
              !approversLoading && !approverOptions.length
                ? "No one in the Admin department can be chosen yet. Ask HR to set staff departments."
                : "Someone in the Admin department other than the store keeper (who issues the items). Nobody approves their own requisition."
            }
          >
            <select aria-label="Approver" className={inputClass} value={approver} onChange={(e) => setApprover(e.target.value)}>
              <option value="">{approversLoading ? "Loading Admin staff..." : "Choose the Admin approver"}</option>
              {approverOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Purpose / remark">
            <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="What the items are for" />
          </Field>
        </div>
      </SectionCard>

      <div className="flex justify-end">
        <ReasonButton disabledReason={reason} onClick={save}>
          {id ? "Save changes" : "Send for approval"}
        </ReasonButton>
      </div>
    </div>
  );
}
