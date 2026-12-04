"use client";

/** Which class each cost type (fuel, stationery ...) is charged to on this project. Used for spending
 *  not tied to a work plan activity, such as petty cash. */
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { apiMessage, ChargeClass, listRows, unwrapAll } from "./classApi";
import ClassPickerDialog from "./ClassPickerDialog";

type Mapping = { id: string; project: string; cost_input: string; cost_input_name: string; charge_class: string; charge_class_label: string };
type Draft = { id?: string; cost_input: string; charge_class: string; charge_class_label: string };

export default function CostTypesTab({ projectId, finance }: { projectId: string; finance: boolean }) {
  const [rows, setRows] = useState<Mapping[]>([]);
  const [costInputs, setCostInputs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [picking, setPicking] = useState(false);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    AxiosWithToken.get(`projects/cost-type-classes/?project=${projectId}&size=1000`)
      .then((r) => { setRows(listRows(unwrapAll(r.data)) as Mapping[]); setFailed(""); })
      .catch((e) => { setRows([]); setFailed(apiMessage(e, "The cost types could not be loaded.")); })
      .finally(() => setLoading(false));
  };
  useEffect(load, [projectId]);
  useEffect(() => {
    AxiosWithToken.get("finance/cost-inputs/?size=1000")
      .then((r) => setCostInputs(listRows(unwrapAll(r.data)))).catch(() => setCostInputs([]));
  }, []);

  const mapped = useMemo(() => new Set(rows.map((r) => String(r.cost_input))), [rows]);
  const available = costInputs.filter((c) => !mapped.has(String(c.id)) || (draft && String(c.id) === draft.cost_input));

  const save = async () => {
    if (!draft) return;
    if (!draft.cost_input) return toast.error("Choose the cost type.");
    if (!draft.charge_class) return toast.error("Choose the class.");
    setSaving(true);
    const body = { project: projectId, cost_input: draft.cost_input, charge_class: draft.charge_class };
    try {
      if (draft.id) await AxiosWithToken.patch(`projects/cost-type-classes/${draft.id}/`, body);
      else await AxiosWithToken.post("projects/cost-type-classes/", body);
      toast.success(draft.id ? "Cost type updated." : "Cost type mapped.");
      setDraft(null);
      load();
    } catch (e) {
      toast.error(apiMessage(e, "The cost type could not be saved."));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (m: Mapping) => {
    if (!window.confirm(`Stop charging ${m.cost_input_name} to ${m.charge_class_label}? Documents already classified keep their class.`)) return;
    try {
      await AxiosWithToken.delete(`projects/cost-type-classes/${m.id}/`);
      toast.success("Cost type mapping removed.");
      load();
    } catch (e) {
      toast.error(apiMessage(e, "The mapping could not be removed."));
    }
  };

  const onPick = (c: ChargeClass | null) => {
    if (draft && c) setDraft({ ...draft, charge_class: c.id, charge_class_label: c.label });
    setPicking(false);
  };

  const noFinance = !finance ? "Only Finance maps cost types to classes." : "";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-gray-600">
          For spending not tied to a work plan activity (for example petty cash for fuel), the requester picks the cost type
          and the document is charged to the class mapped here.
        </p>
        <Button type="button" disabled={!finance || !!draft || available.length === 0}
                title={noFinance || (available.length === 0 ? "Every cost type is already mapped." : "")}
                onClick={() => setDraft({ cost_input: "", charge_class: "", charge_class_label: "" })}>
          <Plus className="mr-1 h-4 w-4" /> Map a cost type
        </Button>
      </div>
      {noFinance && <p className="text-xs text-gray-500">{noFinance}</p>}

      {draft && (
        <div className="grid gap-3 rounded-lg border bg-blue-50/30 p-4 md:grid-cols-[1fr_2fr_auto]">
          <label className="text-sm">
            <span className="font-medium">Cost type</span>
            <select className="mt-1 h-10 w-full rounded-md border bg-white px-2 text-sm" value={draft.cost_input}
                    onChange={(e) => setDraft({ ...draft, cost_input: e.target.value })}>
              <option value="">Choose the cost type</option>
              {available.map((c: any) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
            </select>
          </label>
          <div className="text-sm">
            <span className="font-medium">Class</span>
            <div className="mt-1 flex items-center gap-2">
              <span className={`flex-1 truncate rounded-md border bg-white px-3 py-2 font-mono text-xs ${draft.charge_class ? "" : "text-gray-400"}`}>
                {draft.charge_class_label || "No class chosen"}
              </span>
              <Button type="button" variant="outline" size="sm" onClick={() => setPicking(true)}>Choose</Button>
            </div>
          </div>
          <div className="flex items-end gap-2">
            <Button type="button" variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
            <Button type="button" disabled={saving} onClick={save}>{saving ? "Saving..." : "Save"}</Button>
          </div>
        </div>
      )}

      {loading && rows.length === 0 ? <p className="p-4 text-sm text-gray-500">Loading cost types...</p>
        : failed ? <p className="p-4 text-sm text-red-600">{failed}</p>
        : (
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr className="text-left text-xs uppercase text-gray-500">
                  <th className="p-2">Cost type</th>
                  <th className="p-2">Charged to class</th>
                  <th className="p-2" />
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr><td colSpan={3} className="p-4 text-center text-gray-500">No cost type is mapped on this project yet. Petty cash on this project arrives without a class until one is.</td></tr>
                )}
                {rows.map((m) => (
                  <tr key={m.id} className="border-t">
                    <td className="p-2">{m.cost_input_name}</td>
                    <td className="p-2 font-mono text-xs break-all">{m.charge_class_label}</td>
                    <td className="p-2">
                      <div className="flex justify-end gap-1">
                        <Button type="button" variant="ghost" size="icon" aria-label={`Edit ${m.cost_input_name}`}
                                disabled={!finance || !!draft} title={noFinance}
                                onClick={() => setDraft({ id: m.id, cost_input: String(m.cost_input), charge_class: String(m.charge_class), charge_class_label: m.charge_class_label })}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" aria-label={`Remove ${m.cost_input_name}`}
                                disabled={!finance} title={noFinance} onClick={() => remove(m)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      <ClassPickerDialog open={picking} onOpenChange={setPicking} projectId={projectId} allowClear={false}
                         title="Class for this cost type" currentId={draft?.charge_class} onPick={onPick} />
    </div>
  );
}
