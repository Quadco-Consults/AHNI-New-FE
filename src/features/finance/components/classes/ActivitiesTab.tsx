"use client";

/** Link each work plan activity to its class once; requests on the activity then carry the class. */
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiMessage, ChargeClass, setDocumentClass, unwrapAll } from "./classApi";
import ClassPickerDialog from "./ClassPickerDialog";

type Activity = {
  id: string;
  activity_number: string | null;
  activity: string;
  budget_line: string | null;
  charge_class: string | null;
  charge_class_label: string | null;
  suggestions: { id: string; label: string }[];
};

export default function ActivitiesTab({ projectId, finance }: { projectId: string; finance: boolean }) {
  const [rows, setRows] = useState<Activity[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState("");
  const [filter, setFilter] = useState<"all" | "unlinked">("all");
  const [search, setSearch] = useState("");
  const [picking, setPicking] = useState<Activity | null>(null);
  const [busy, setBusy] = useState<string>("");

  const load = () => {
    setLoading(true);
    AxiosWithToken.get(`projects/classes/activities/?project=${projectId}`)
      .then((r) => { setRows((unwrapAll<any>(r.data)?.activities || []) as Activity[]); setFailed(""); })
      .catch((e) => { setRows([]); setFailed(apiMessage(e, "The activities could not be loaded.")); })
      .finally(() => setLoading(false));
  };
  useEffect(load, [projectId]);

  const unlinked = rows.filter((r) => !r.charge_class).length;
  const pending = rows.filter((r) => !r.charge_class && r.suggestions.length > 0);
  const shown = useMemo(() => {
    const t = search.trim().toLowerCase();
    return rows.filter((r) => (filter === "all" || !r.charge_class)
      && (!t || `${r.activity_number || ""} ${r.activity} ${r.charge_class_label || ""}`.toLowerCase().includes(t)));
  }, [rows, filter, search]);

  const apply = async (ids: string[], classId: string | null, key: string) => {
    setBusy(key);
    try {
      const r = await setDocumentClass("work_plan_activity", ids, classId);
      toast.success(r.message);
      load();
      return true;
    } catch (e) {
      toast.error(apiMessage(e, "The class could not be set."));
      return false;
    } finally {
      setBusy("");
    }
  };

  const applyAll = async () => {
    const byClass = new Map<string, string[]>();
    pending.forEach((a) => { const c = a.suggestions[0].id; byClass.set(c, [...(byClass.get(c) || []), a.id]); });
    setBusy("all");
    let done = 0;
    const problems: string[] = [];
    for (const [cls, ids] of Array.from(byClass.entries())) {
      try { await setDocumentClass("work_plan_activity", ids, cls); done += ids.length; }
      catch (e) { problems.push(apiMessage(e, "A class could not be set.")); }
    }
    setBusy("");
    if (done) toast.success(`Linked ${done} activit${done === 1 ? "y" : "ies"} to the suggested class.`);
    if (problems.length) toast.error(problems.join(" "));
    load();
  };

  const pick = async (cls: ChargeClass | null) => {
    if (!picking) return;
    if (await apply([picking.id], cls ? cls.id : null, picking.id)) setPicking(null);
  };

  if (loading && rows.length === 0) return <p className="p-6 text-sm text-gray-500">Loading activities...</p>;
  if (failed) return <p className="p-6 text-sm text-red-600">{failed}</p>;
  if (rows.length === 0) {
    return <p className="rounded-lg border p-6 text-sm text-gray-500">This project has no work plan activities yet. Once Programs add the work plan, link each activity to its class here.</p>;
  }

  const disabledReason = !finance ? "Only Finance links activities to classes." : "";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-gray-50 p-3">
        <p className="text-sm">
          <span className="font-semibold">{rows.length - unlinked} of {rows.length}</span> activities linked to a class.
          {unlinked > 0
            ? <span className="ml-1 text-amber-700">{unlinked} not linked: requests on them arrive without a class.</span>
            : <span className="ml-1 text-green-700">All activities are linked.</span>}
        </p>
        <Button type="button" size="sm" disabled={!finance || pending.length === 0 || busy !== ""}
                title={disabledReason || (pending.length === 0 ? "No unlinked activity has a suggested class." : "")}
                onClick={applyAll}>
          {busy === "all" ? "Applying..." : `Apply all suggestions${pending.length ? ` (${pending.length})` : ""}`}
        </Button>
      </div>
      {disabledReason && <p className="text-xs text-gray-500">{disabledReason} You can see the links but not change them.</p>}
      {!disabledReason && unlinked > 0 && pending.length === 0 && (
        <p className="text-xs text-gray-500">No class code matches these activity numbers, so there is nothing to suggest. Choose each class below.</p>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <Input className="max-w-sm" placeholder="Search activities" value={search} onChange={(e) => setSearch(e.target.value)} />
        <div className="flex rounded-md border text-sm">
          {(["all", "unlinked"] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)}
                    className={`px-3 py-1.5 ${filter === f ? "bg-gray-900 text-white" : "text-gray-700 hover:bg-gray-50"}`}>
              {f === "all" ? `All (${rows.length})` : `Not linked (${unlinked})`}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full text-sm">
          <thead className="bg-gray-50">
            <tr className="text-left text-xs uppercase text-gray-500">
              <th className="p-2">No.</th>
              <th className="p-2">Activity</th>
              <th className="p-2">Class</th>
              <th className="p-2" />
            </tr>
          </thead>
          <tbody>
            {shown.length === 0 && (
              <tr><td colSpan={4} className="p-4 text-center text-gray-500">{filter === "unlinked" ? "Every activity is linked." : "No activity matches."}</td></tr>
            )}
            {shown.map((a) => {
              const suggestion = a.suggestions[0];
              const showSuggestion = suggestion && suggestion.id !== a.charge_class;
              return (
                <tr key={a.id} className="border-t align-top">
                  <td className="p-2 font-mono whitespace-nowrap">{a.activity_number || "-"}</td>
                  <td className="p-2">
                    <div>{a.activity}</div>
                    {a.budget_line && <div className="text-xs text-gray-500">AHNi budget line: {a.budget_line}</div>}
                  </td>
                  <td className="p-2">
                    {a.charge_class_label
                      ? <span className="font-mono text-xs break-all">{a.charge_class_label}</span>
                      : <span className="italic text-amber-700">Not linked</span>}
                    {showSuggestion && (
                      <div className="mt-1 text-xs text-gray-600">Suggested: <span className="font-mono">{suggestion.label}</span>
                        {a.suggestions.length > 1 && ` (+${a.suggestions.length - 1} more)`}</div>
                    )}
                  </td>
                  <td className="p-2">
                    <div className="flex flex-wrap justify-end gap-2">
                      {showSuggestion && (
                        <Button type="button" size="sm" variant="secondary" disabled={!finance || busy !== ""} title={disabledReason}
                                onClick={() => apply([a.id], suggestion.id, a.id)}>
                          {busy === a.id ? "Saving..." : "Use suggestion"}
                        </Button>
                      )}
                      <Button type="button" size="sm" variant="outline" disabled={!finance || busy !== ""} title={disabledReason}
                              onClick={() => setPicking(a)}>
                        {a.charge_class ? "Change class" : "Choose class"}
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <ClassPickerDialog open={!!picking} onOpenChange={(o) => !o && setPicking(null)} projectId={projectId}
                         title={picking ? `Class for activity ${picking.activity_number || ""}`.trim() : "Choose the class"}
                         currentId={picking?.charge_class} saving={busy !== ""} onPick={pick} />
    </div>
  );
}
