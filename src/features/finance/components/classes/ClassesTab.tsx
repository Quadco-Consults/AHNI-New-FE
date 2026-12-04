"use client";

/** The project's classes grouped by office/component, with budget, spent and balance. Finance can
 *  edit a class's description, budget and cost category. */
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Pencil, Search } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { amount, apiMessage, ChargeClass, componentName, fetchClasses, listRows, unwrapAll } from "./classApi";

type Edit = { id: string; description: string; amount: string; cost_category: string };

export default function ClassesTab({ projectId, finance }: { projectId: string; finance: boolean }) {
  const [rows, setRows] = useState<ChargeClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState("");
  const [search, setSearch] = useState("");
  const [categories, setCategories] = useState<any[]>([]);
  const [edit, setEdit] = useState<Edit | null>(null);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    fetchClasses(projectId)
      .then((r) => { setRows(r); setFailed(""); })
      .catch((e) => { setRows([]); setFailed(apiMessage(e, "The classes could not be loaded.")); })
      .finally(() => setLoading(false));
  };
  useEffect(load, [projectId]);
  useEffect(() => {
    if (!finance) return;
    AxiosWithToken.get("finance/cost-categories/?size=1000")
      .then((r) => setCategories(listRows(unwrapAll(r.data)))).catch(() => setCategories([]));
  }, [finance]);

  const groups = useMemo(() => {
    const t = search.trim().toLowerCase();
    const hit = t ? rows.filter((r) => [r.code, r.label, r.description, r.component, r.cost_category_name]
      .some((v) => String(v || "").toLowerCase().includes(t))) : rows;
    const map = new Map<string, ChargeClass[]>();
    hit.forEach((r) => { const k = r.component || ""; map.set(k, [...(map.get(k) || []), r]); });
    // In code order within each group (ABJ/ODC/1.2 before ABJ/ODC/1.10), as in the QuickBooks class list
    const byCode = (a: ChargeClass, b: ChargeClass) => a.code.localeCompare(b.code, undefined, { numeric: true });
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([k, list]) => [k, [...list].sort(byCode)] as [string, ChargeClass[]]);
  }, [rows, search]);

  const shown = groups.reduce((n, [, g]) => n + g.length, 0);

  const save = async () => {
    if (!edit) return;
    if (edit.amount === "" || !(Number(edit.amount) >= 0)) return toast.error("Enter the budget amount (0 or more).");
    setSaving(true);
    try {
      await AxiosWithToken.patch(`projects/budget-lines/${edit.id}/`, {
        description: edit.description, amount: edit.amount, cost_category: edit.cost_category || null,
      });
      toast.success("Class updated.");
      setEdit(null);
      load();
    } catch (e) {
      toast.error(apiMessage(e, "The class could not be saved."));
    } finally {
      setSaving(false);
    }
  };

  if (loading && rows.length === 0) return <p className="p-6 text-sm text-gray-500">Loading classes...</p>;
  if (failed) return <p className="p-6 text-sm text-red-600">{failed}</p>;
  if (rows.length === 0) {
    return <p className="rounded-lg border p-6 text-sm text-gray-500">This project has no classes yet. Add them under Finance &gt; Project Budget Lines.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <Input className="pl-9" placeholder="Search by code, office, name or cost category" value={search}
                 onChange={(e) => setSearch(e.target.value)} />
        </div>
        <p className="text-sm text-gray-600">{shown === rows.length ? `${rows.length} classes` : `${shown} of ${rows.length} classes`}</p>
      </div>
      {shown === 0 && <p className="rounded-lg border p-6 text-sm text-gray-500">No class matches "{search}".</p>}
      {groups.map(([component, list]) => {
        const budget = list.reduce((t, r) => t + (Number(r.amount) || 0), 0);
        const spent = list.reduce((t, r) => t + (Number(r.spent) || 0), 0);
        return (
          <div key={component} className="overflow-x-auto rounded-lg border">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-gray-50 px-3 py-2">
              <h3 className="font-semibold">{componentName(component)}</h3>
              <span className="text-xs text-gray-600">{list.length} classes, budget {amount(budget)}, spent {amount(spent)}</span>
            </div>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-t text-left text-xs uppercase text-gray-500">
                  <th className="p-2">Code</th>
                  <th className="p-2">Full class name</th>
                  <th className="p-2">Cost category</th>
                  <th className="p-2 text-right">Budget</th>
                  <th className="p-2 text-right">Spent</th>
                  <th className="p-2 text-right">Balance</th>
                  {finance && <th className="p-2" />}
                </tr>
              </thead>
              <tbody>
                {list.map((r) => {
                  const balance = (Number(r.amount) || 0) - (Number(r.spent) || 0);
                  if (edit && edit.id === r.id) {
                    return (
                      <tr key={r.id} className="border-t bg-blue-50/40">
                        <td className="p-2 font-mono">{r.code}</td>
                        <td className="p-2">
                          <div className="text-xs text-gray-600">{r.label}</div>
                          <Input className="mt-1" placeholder="Description (what this line is for)" value={edit.description}
                                 onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
                        </td>
                        <td className="p-2">
                          <select className="h-10 w-full rounded-md border px-2 text-sm" value={edit.cost_category}
                                  onChange={(e) => setEdit({ ...edit, cost_category: e.target.value })}>
                            <option value="">Not set</option>
                            {categories.map((c: any) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
                          </select>
                        </td>
                        <td className="p-2" colSpan={3}>
                          <Input inputMode="decimal" aria-label="Budget amount" placeholder="Budget" value={edit.amount}
                                 onChange={(e) => setEdit({ ...edit, amount: e.target.value.replace(/[^\d.]/g, "") })} />
                        </td>
                        <td className="p-2">
                          <div className="flex justify-end gap-1">
                            <Button type="button" size="sm" variant="outline" onClick={() => setEdit(null)}>Cancel</Button>
                            <Button type="button" size="sm" onClick={save} disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
                          </div>
                        </td>
                      </tr>
                    );
                  }
                  return (
                    <tr key={r.id} className="border-t">
                      <td className="p-2 font-mono whitespace-nowrap">{r.code}</td>
                      <td className="p-2">
                        <div className="break-all">{r.label}</div>
                        {r.description && <div className="text-xs text-gray-500">{r.description}</div>}
                      </td>
                      <td className="p-2">{r.cost_category_name || <span className="text-amber-700">Not set</span>}</td>
                      <td className="p-2 text-right font-mono">{amount(r.amount)}</td>
                      <td className="p-2 text-right font-mono">{amount(r.spent)}</td>
                      <td className={`p-2 text-right font-mono ${balance < 0 ? "font-semibold text-red-600" : ""}`}>{amount(balance)}</td>
                      {finance && (
                        <td className="p-2 text-right">
                          <Button type="button" variant="ghost" size="icon" aria-label={`Edit class ${r.code}`}
                                  onClick={() => setEdit({ id: r.id, description: r.description || "", amount: String(r.amount ?? ""),
                                    cost_category: r.cost_category ? String(r.cost_category) : "" })}>
                            <Pencil className="h-4 w-4" />
                          </Button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}
