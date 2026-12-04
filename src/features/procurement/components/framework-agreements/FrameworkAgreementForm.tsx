"use client";

/** Create or edit (draft / rejected) a framework agreement with its price list. */
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { RouteEnum } from "@/constants/RouterConstants";
import { problemsOf, unwrapList, useApiGet } from "@/lib/apiResource";
import { useVendorOptions } from "@/features/procurement/controllers/complianceController";
import { Field, InfoNote, PageHeader, ReasonButton, SectionCard, ServerProblems, StatusPill, inputClass, money } from "@/components/workflow/RecordUi";
import { FA_CATEGORIES, FA_TONES, frameworkAgreements } from "@/features/procurement/controllers/frameworkAgreementController";

type Row = { item: string; description: string; uom: string; unit_price: string };
const blank = (): Row => ({ item: "", description: "", uom: "", unit_price: "" });

const addYear = (d: string) => {
  if (!d) return "";
  const x = new Date(`${d}T12:00:00`);
  x.setFullYear(x.getFullYear() + 1);
  return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}-${String(x.getDate()).padStart(2, "0")}`;
};

export default function FrameworkAgreementForm() {
  const params = useParams() as { id?: string };
  const id = params?.id || "";
  const router = useRouter();
  const { data: fa, isLoading } = frameworkAgreements.useOne(id, !!id);
  const { data: vendors = [] } = useVendorOptions();
  const itemsQ = useApiGet<any>("config/items/", { page: 1, size: 1000 });
  const catalogue = unwrapList<any>(itemsQ.data);
  const save = frameworkAgreements.useSave();

  const [f, setF] = useState({
    vendor: "",
    title: "",
    category: "",
    scope_of_work: "",
    start_date: "",
    end_date: "",
    ceiling_amount: "",
    delivery_lead_time: "",
    delivery_locations: "",
    warranty: "",
    payment_terms: "",
    key_terms: "",
  });
  const [rows, setRows] = useState<Row[]>([blank()]);
  const [problems, setProblems] = useState<string[]>([]);

  useEffect(() => {
    if (!fa) return;
    setF({
      vendor: fa.vendor,
      title: fa.title,
      category: fa.category,
      scope_of_work: fa.scope_of_work,
      start_date: fa.start_date,
      end_date: fa.end_date,
      ceiling_amount: String(Number(fa.ceiling_amount)),
      delivery_lead_time: fa.delivery_lead_time,
      delivery_locations: fa.delivery_locations,
      warranty: fa.warranty,
      payment_terms: fa.payment_terms,
      key_terms: fa.key_terms,
    });
    setRows(fa.items.length ? fa.items.map((it) => ({ item: it.item || "", description: it.description, uom: it.uom, unit_price: String(Number(it.unit_price)) })) : [blank()]);
  }, [fa]);

  const set = (k: keyof typeof f, v: string) => setF((x) => ({ ...x, [k]: v }));
  const setRow = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const editable = !id || (fa ? fa.status === "DRAFT" || fa.status === "REJECTED" : false);
  const filled = rows.filter((r) => r.description.trim() || r.item);
  const tooLong = f.start_date && f.end_date && f.end_date > addYear(f.start_date);

  const disabledReason = !editable
    ? "A submitted or approved agreement can't be edited."
    : !f.vendor
    ? "Choose the supplier."
    : !f.title.trim()
    ? "Give the agreement a title."
    : !f.category
    ? "Choose the category."
    : !f.scope_of_work.trim()
    ? "Describe the scope of work."
    : !f.start_date || !f.end_date
    ? "Enter when the agreement starts and ends."
    : f.end_date < f.start_date
    ? "The agreement ends before it starts."
    : tooLong
    ? "A framework agreement runs for at most one year."
    : !(Number(f.ceiling_amount) > 0)
    ? "Enter the ceiling amount."
    : filled.length === 0
    ? "List the goods or services with their agreed unit prices."
    : filled.some((r) => !r.description.trim() || !(Number(r.unit_price) > 0))
    ? "Every price list line needs a description and a unit price."
    : save.isPending
    ? "Saving..."
    : null;

  const submit = async () => {
    setProblems([]);
    try {
      const rec = await save.mutateAsync({
        id: id || null,
        payload: {
          ...f,
          ceiling_amount: Number(f.ceiling_amount).toFixed(2),
          items: filled.map((r) => ({ item: r.item || null, description: r.description.trim(), uom: r.uom, unit_price: Number(r.unit_price).toFixed(2) })),
        },
      });
      toast.success(id ? "Agreement saved." : `Agreement ${rec.agreement_number} created as a draft.`);
      router.push(RouteEnum.FRAMEWORK_AGREEMENT_DETAILS.replace(":id", rec.id));
    } catch (e) {
      setProblems(problemsOf(e));
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  if (id && isLoading) return <p className="p-6 text-sm text-gray-500">Loading...</p>;

  return (
    <div className="space-y-5 p-4 md:p-6">
      <PageHeader
        backHref={id ? RouteEnum.FRAMEWORK_AGREEMENT_DETAILS.replace(":id", id) : RouteEnum.FRAMEWORK_AGREEMENTS}
        title={id ? `Edit ${fa?.agreement_number || "agreement"}` : "New framework agreement"}
        status={fa && <StatusPill status={fa.status} label={fa.status_display} tones={FA_TONES} />}
        subtitle="Record the agreement reached with the supplier after competition: scope, dates (at most one year), ceiling and the agreed price list. Submit it to the Managing Director for approval."
      />
      <ServerProblems problems={problems} onDismiss={() => setProblems([])} />
      {fa?.status === "REJECTED" && fa.decision_comment && <ServerProblems title="Rejected by the Managing Director" problems={[fa.decision_comment]} />}

      <SectionCard title="Agreement">
        <div className="grid gap-4 md:grid-cols-2">
          <Field label="Supplier" required>
            <select className={inputClass} value={f.vendor} disabled={!editable} onChange={(e) => set("vendor", e.target.value)}>
              <option value="">Choose the supplier</option>
              {vendors.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.company_name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Category" required>
            <select className={inputClass} value={f.category} disabled={!editable} onChange={(e) => set("category", e.target.value)}>
              <option value="">Choose the category</option>
              {FA_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </Field>
          <div className="md:col-span-2">
            <Field label="Title" required>
              <input className={inputClass} value={f.title} disabled={!editable} onChange={(e) => set("title", e.target.value)} />
            </Field>
          </div>
          <div className="md:col-span-2">
            <Field label="Scope of work" required>
              <textarea className={`${inputClass} h-24`} value={f.scope_of_work} disabled={!editable} onChange={(e) => set("scope_of_work", e.target.value)} />
            </Field>
          </div>
          <Field label="Start date" required>
            <input
              type="date"
              className={inputClass}
              value={f.start_date}
              disabled={!editable}
              onChange={(e) => setF((x) => ({ ...x, start_date: e.target.value, end_date: x.end_date || addYear(e.target.value) }))}
            />
          </Field>
          <Field label="End date" required help={f.start_date ? `At most one year: by ${addYear(f.start_date)}.` : "At most one year after the start."} error={tooLong ? "A framework agreement runs for at most one year." : null}>
            <input type="date" className={inputClass} value={f.end_date} max={addYear(f.start_date) || undefined} disabled={!editable} onChange={(e) => set("end_date", e.target.value)} />
          </Field>
          <Field label="Ceiling amount (NGN)" required help="The most AHNi will order under the agreement.">
            <input type="number" min={0} className={inputClass} value={f.ceiling_amount} disabled={!editable} onChange={(e) => set("ceiling_amount", e.target.value)} />
          </Field>
          <Field label="Delivery lead time">
            <input className={inputClass} value={f.delivery_lead_time} disabled={!editable} onChange={(e) => set("delivery_lead_time", e.target.value)} placeholder="e.g. 5 working days from the purchase order" />
          </Field>
          <Field label="Delivery locations">
            <textarea className={`${inputClass} h-20`} value={f.delivery_locations} disabled={!editable} onChange={(e) => set("delivery_locations", e.target.value)} />
          </Field>
          <Field label="Warranty">
            <textarea className={`${inputClass} h-20`} value={f.warranty} disabled={!editable} onChange={(e) => set("warranty", e.target.value)} />
          </Field>
          <Field label="Payment terms">
            <textarea className={`${inputClass} h-20`} value={f.payment_terms} disabled={!editable} onChange={(e) => set("payment_terms", e.target.value)} />
          </Field>
          <Field label="Key terms" help="Confidentiality, dispute resolution, intellectual property, liability, venue of law, work standards.">
            <textarea className={`${inputClass} h-20`} value={f.key_terms} disabled={!editable} onChange={(e) => set("key_terms", e.target.value)} />
          </Field>
        </div>
      </SectionCard>

      <SectionCard
        title="Price list"
        subtitle="Agreed unit prices. Purchase orders under the agreement may not exceed them."
        actions={
          editable && (
            <Button size="sm" variant="outline" className="gap-1" onClick={() => setRows((r) => [...r, blank()])}>
              <Plus size={14} /> Add line
            </Button>
          )
        }
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="text-left text-xs uppercase text-gray-500">
              <tr>
                <th className="py-2 pr-2">Catalogue item (optional)</th>
                <th className="py-2 pr-2">Description</th>
                <th className="py-2 pr-2">Unit</th>
                <th className="py-2 pr-2">Unit price (NGN)</th>
                <th className="py-2" />
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className="border-t border-gray-100">
                  <td className="py-2 pr-2">
                    <select
                      className={`${inputClass} !w-56`}
                      value={r.item}
                      disabled={!editable}
                      aria-label="Catalogue item"
                      onChange={(e) => {
                        const it = catalogue.find((c) => String(c.id) === e.target.value);
                        setRow(i, { item: e.target.value, description: r.description || it?.name || "", uom: r.uom || it?.uom || "" });
                      }}
                    >
                      <option value="">None (service or other)</option>
                      {catalogue.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 pr-2">
                    <input className={inputClass} value={r.description} disabled={!editable} onChange={(e) => setRow(i, { description: e.target.value })} aria-label="Description" />
                  </td>
                  <td className="py-2 pr-2">
                    <input className={`${inputClass} !w-28`} value={r.uom} disabled={!editable} onChange={(e) => setRow(i, { uom: e.target.value })} aria-label="Unit" />
                  </td>
                  <td className="py-2 pr-2">
                    <input type="number" min={0} className={`${inputClass} !w-36 text-right`} value={r.unit_price} disabled={!editable} onChange={(e) => setRow(i, { unit_price: e.target.value })} aria-label="Unit price" />
                    {r.unit_price && <div className="mt-0.5 text-right text-xs text-gray-500">{money(r.unit_price)}</div>}
                  </td>
                  <td className="py-2 text-right">
                    {editable && (
                      <Button size="icon" variant="ghost" aria-label="Remove line" disabled={rows.length === 1} onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>
                        <Trash2 size={14} />
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>

      <InfoNote>The agreement is saved as a draft. Submit it from its page; the Managing Director (not the requester) approves it.</InfoNote>
      <div className="flex justify-end">
        <ReasonButton disabledReason={disabledReason} onClick={submit}>
          {id ? "Save agreement" : "Create draft agreement"}
        </ReasonButton>
      </div>
    </div>
  );
}
