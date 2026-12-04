"use client";

/** Raise (or edit, while draft) a Stock Release Form, showing what each item has available in the store. */
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { AdminRoutes } from "@/constants/RouterConstants";
import { problemsOf } from "@/lib/apiResource";
import { Field, InfoNote, PageHeader, ReasonButton, SectionCard, ServerProblems, inputClass, qty } from "@/components/workflow/RecordUi";
import {
  RECIPIENT_TYPES,
  stockReleases,
  useLocationOptions,
  usePartnerOptions,
  useProjectOptions,
  useStoreOptions,
  useStoreStock,
} from "@/features/admin/controllers/storesPolicyController";

type Row = { item: string; quantity: string; remark: string };

export default function StockReleaseForm() {
  const router = useRouter();
  const search = useSearchParams();
  const editId = search?.get("id") || "";
  const { data: existing } = stockReleases.useOne(editId, !!editId);
  const [store, setStore] = useState("");
  const [type, setType] = useState("PARTNER");
  const [partner, setPartner] = useState("");
  const [location, setLocation] = useState("");
  const [recipient, setRecipient] = useState("");
  const [officer, setOfficer] = useState("");
  const [project, setProject] = useState("");
  const [purpose, setPurpose] = useState("");
  const [waybill, setWaybill] = useState("");
  const [rows, setRows] = useState<Row[]>([{ item: "", quantity: "", remark: "" }]);
  const [problems, setProblems] = useState<string[]>([]);

  const { data: stores } = useStoreOptions();
  const { data: stock, isLoading: stockLoading } = useStoreStock(store);
  const { data: partners } = usePartnerOptions();
  const { data: locations } = useLocationOptions();
  const { data: projects } = useProjectOptions();
  const save = stockReleases.useSave();

  useEffect(() => {
    if (!existing) return;
    setStore(existing.store);
    setType(existing.recipient_type);
    setPartner(existing.partner || "");
    setLocation(existing.recipient_location || "");
    setRecipient(existing.recipient_name);
    setOfficer(existing.receiving_officer);
    setProject(existing.project || "");
    setPurpose(existing.purpose);
    setWaybill(existing.waybill_number);
    setRows(existing.items.map((it) => ({ item: it.item, quantity: String(Number(it.quantity)), remark: it.remark })));
  }, [existing]);

  const stockOf = useMemo(() => Object.fromEntries(stock.map((s) => [s.item, s])), [stock]);
  const filled = rows.filter((r) => r.item);
  const overs = filled
    .filter((r) => Number(r.quantity) > (stockOf[r.item]?.available ?? 0))
    .map((r) => `${stockOf[r.item]?.name || "Item"}: only ${qty(stockOf[r.item]?.available ?? 0)} available in this store.`);
  const dupes = filled.length !== new Set(filled.map((r) => r.item)).size;

  const disabledReason = !store
    ? "Choose the store the items leave from."
    : !recipient.trim()
    ? "Enter who receives the items."
    : type === "PARTNER" && !partner && partners.length > 0
    ? "Choose the partner."
    : !purpose.trim()
    ? "Say what the items are for."
    : filled.length === 0
    ? "Add at least one item."
    : filled.some((r) => !(Number(r.quantity) > 0))
    ? "Enter a quantity for every item."
    : dupes
    ? "Each item should appear once."
    : overs.length
    ? "Some quantities are more than the store has available."
    : save.isPending
    ? "Saving..."
    : null;

  const submit = async () => {
    setProblems([]);
    try {
      const rec = await save.mutateAsync({
        id: editId || null,
        payload: {
          store,
          recipient_type: type,
          partner: type === "PARTNER" ? partner || null : null,
          recipient_location: type !== "PARTNER" ? location || null : null,
          recipient_name: recipient.trim(),
          receiving_officer: officer.trim(),
          project: project || null,
          purpose: purpose.trim(),
          waybill_number: waybill.trim(),
          items: filled.map((r) => ({ item: r.item, quantity: r.quantity, remark: r.remark })),
        },
      });
      toast.success(editId ? "Stock release updated." : `Stock release ${rec.release_number} raised.`);
      router.push(AdminRoutes.STOCK_RELEASE_DETAIL.replace(":id", rec.id));
    } catch (e) {
      setProblems(problemsOf(e));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const setRow = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={editId ? AdminRoutes.STOCK_RELEASE_DETAIL.replace(":id", editId) : AdminRoutes.STOCK_RELEASES}
        title={editId ? `Edit ${existing?.release_number || "stock release"}` : "New stock release"}
        subtitle="Items leaving a store for a partner, field office or site. Quantities cannot exceed what the store has available."
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />

      <SectionCard title="From and to">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Store" required>
            <select className={inputClass} value={store} disabled={!!editId} onChange={(e) => { setStore(e.target.value); setRows([{ item: "", quantity: "", remark: "" }]); }}>
              <option value="">Choose a store</option>
              {stores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {s.code ? `(${s.code})` : ""}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Recipient type" required>
            <select className={inputClass} value={type} onChange={(e) => setType(e.target.value)}>
              {RECIPIENT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>
                  {t.label}
                </option>
              ))}
            </select>
          </Field>
          {type === "PARTNER" ? (
            <Field label="Partner" required={partners.length > 0} help={partners.length === 0 ? "No partners are set up yet; name the recipient below." : undefined}>
              <select
                className={inputClass}
                value={partner}
                onChange={(e) => {
                  setPartner(e.target.value);
                  const p = partners.find((x) => x.id === e.target.value);
                  if (p && !recipient) setRecipient(p.name);
                }}
              >
                <option value="">Choose the partner</option>
                {partners.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <Field label="Location">
              <select
                className={inputClass}
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  const l = locations.find((x) => x.id === e.target.value);
                  if (l && !recipient) setRecipient(l.name);
                }}
              >
                <option value="">Choose a location (optional)</option>
                {locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </select>
            </Field>
          )}
          <Field label="Recipient" required help="Organisation, office or site receiving the items.">
            <input className={inputClass} value={recipient} onChange={(e) => setRecipient(e.target.value)} />
          </Field>
          <Field label="Receiving officer" help="The person who will sign for the items.">
            <input className={inputClass} value={officer} onChange={(e) => setOfficer(e.target.value)} />
          </Field>
          <Field label="Project">
            <select className={inputClass} value={project} onChange={(e) => setProject(e.target.value)}>
              <option value="">No project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Waybill number" help="Can also be entered when the items are released.">
            <input className={inputClass} value={waybill} onChange={(e) => setWaybill(e.target.value)} />
          </Field>
          <div className="md:col-span-2">
            <Field label="Purpose" required>
              <textarea className={`${inputClass} h-20`} value={purpose} onChange={(e) => setPurpose(e.target.value)} />
            </Field>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title="Items"
        subtitle={store ? "Only items the store holds are listed, with the quantity available now." : "Choose the store first."}
        actions={
          <Button size="sm" variant="outline" className="gap-1" disabled={!store} onClick={() => setRows((r) => [...r, { item: "", quantity: "", remark: "" }])}>
            <Plus size={14} /> Add item
          </Button>
        }
      >
        {store && stockLoading ? (
          <p className="text-sm text-gray-500">Loading the store's stock...</p>
        ) : (
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="py-2 pr-3">Item</th>
                <th className="py-2 pr-3 text-right">Available</th>
                <th className="py-2 pr-3">Quantity</th>
                <th className="py-2 pr-3">Remark</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const s = stockOf[r.item];
                const over = !!r.item && Number(r.quantity) > (s?.available ?? 0);
                return (
                  <tr key={i} className="border-t border-gray-100">
                    <td className="py-2 pr-3">
                      <select className={inputClass} value={r.item} disabled={!store} onChange={(e) => setRow(i, { item: e.target.value })} aria-label="Item">
                        <option value="">Choose an item</option>
                        {stock.map((st) => (
                          <option key={st.item} value={st.item} disabled={st.available <= 0}>
                            {st.name} {st.available <= 0 ? "(none available)" : ""}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2 pr-3 text-right tabular-nums">{s ? `${qty(s.available)} ${s.uom || ""}` : "-"}</td>
                    <td className="py-2 pr-3">
                      <input
                        type="number"
                        min={0}
                        className={`${inputClass} !w-28 ${over ? "border-red-400" : ""}`}
                        value={r.quantity}
                        onChange={(e) => setRow(i, { quantity: e.target.value })}
                        aria-label="Quantity"
                      />
                    </td>
                    <td className="py-2 pr-3">
                      <input className={inputClass} value={r.remark} onChange={(e) => setRow(i, { remark: e.target.value })} aria-label="Remark" />
                    </td>
                    <td className="py-2 text-right">
                      <Button size="icon" variant="ghost" aria-label="Remove item" disabled={rows.length === 1} onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>
                        <Trash2 size={14} />
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {overs.length > 0 && <ServerProblems title="Check the quantities" problems={overs} />}
      </SectionCard>

      <InfoNote>Someone other than you approves the release. The store then releases the items, and the stock leaves the store.</InfoNote>
      <div className="flex justify-end">
        <ReasonButton disabledReason={disabledReason} onClick={submit}>
          {editId ? "Save changes" : "Raise stock release"}
        </ReasonButton>
      </div>
    </div>
  );
}
