"use client";

/**
 * A project's own budget lines, as in the donor budget: code (e.g. BL 297, ABJ/ODC/1.21), what it is
 * for, its cost category, the matching AHNi budget line and the approved amount. Spending is
 * reported under these lines; the donor financial report (SFR) groups them by cost category.
 */
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Line = {
  id?: string;
  code: string;
  description: string;
  cost_category: string | null;
  budget_line: string | null;
  amount: string;
  spent?: string;
  cost_category_name?: string | null;
  budget_line_name?: string | null;
};

const EMPTY: Line = { code: "", description: "", cost_category: null, budget_line: null, amount: "" };
const money = (v: any) => `₦${(Number(v) || 0).toLocaleString("en-NG", { maximumFractionDigits: 2 })}`;
const results = (r: any) => r?.data?.data?.results || r?.data?.results || r?.data?.data || [];

export default function ProjectBudgetLinesPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [ahniLines, setAhniLines] = useState<any[]>([]);
  const [projectId, setProjectId] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [editing, setEditing] = useState<Line | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    AxiosWithToken.get("projects/?size=1000").then((r) => setProjects(results(r))).catch(() => setProjects([]));
    AxiosWithToken.get("finance/cost-categories/?size=1000").then((r) => setCategories(results(r))).catch(() => setCategories([]));
    AxiosWithToken.get("finance/budget-lines/?size=1000").then((r) => setAhniLines(results(r))).catch(() => setAhniLines([]));
  }, []);

  const load = () => {
    if (!projectId) return setLines([]);
    AxiosWithToken.get(`projects/budget-lines/?project=${projectId}&size=1000`)
      .then((r) => setLines(results(r)))
      .catch(() => setLines([]));
  };
  useEffect(load, [projectId]);

  const totals = useMemo(() => {
    const budget = lines.reduce((t, l) => t + (Number(l.amount) || 0), 0);
    const spent = lines.reduce((t, l) => t + (Number(l.spent) || 0), 0);
    return { budget, spent, remaining: budget - spent };
  }, [lines]);

  const save = async () => {
    if (!editing) return;
    if (!editing.code.trim()) return toast.error("Enter the budget line code.");
    if (!(Number(editing.amount) >= 0) || editing.amount === "") return toast.error("Enter the budget amount.");
    setSaving(true);
    const body = {
      project: projectId,
      code: editing.code.trim(),
      description: editing.description,
      cost_category: editing.cost_category || null,
      budget_line: editing.budget_line || null,
      amount: editing.amount,
    };
    try {
      if (editing.id) await AxiosWithToken.patch(`projects/budget-lines/${editing.id}/`, body);
      else await AxiosWithToken.post("projects/budget-lines/", body);
      toast.success(editing.id ? "Budget line updated." : "Budget line added.");
      setEditing(null);
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "The budget line could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (l: Line) => {
    try {
      await AxiosWithToken.delete(`projects/budget-lines/${l.id}/`);
      toast.success("Budget line removed.");
      load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "The budget line could not be removed.");
    }
  };

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Project budget lines</h1>
        <p className="text-sm text-gray-600">
          The donor budget for each project: spending is reported under these lines, and the donor financial report groups them by cost category.
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="w-full max-w-md">
          <label className="text-sm font-medium">Project</label>
          <select className="mt-1 h-10 w-full rounded-md border px-3 text-sm" value={projectId}
                  onChange={(e) => { setProjectId(e.target.value); setEditing(null); }}>
            <option value="">Choose a project</option>
            {projects.map((p: any) => (
              <option key={p.id} value={String(p.id)}>{p.project_id} - {p.title}</option>
            ))}
          </select>
        </div>
        {projectId && (
          <Button type="button" onClick={() => setEditing({ ...EMPTY })}>
            <Plus className="mr-1 h-4 w-4" /> Add budget line
          </Button>
        )}
      </div>

      {editing && (
        <div className="grid gap-3 rounded-lg border p-4 md:grid-cols-6">
          <Input placeholder="Code (e.g. BL 297)" value={editing.code} onChange={(e) => setEditing({ ...editing, code: e.target.value })} />
          <Input className="md:col-span-2" placeholder="Description" value={editing.description}
                 onChange={(e) => setEditing({ ...editing, description: e.target.value })} />
          <select className="h-10 rounded-md border px-2 text-sm" value={editing.cost_category || ""}
                  onChange={(e) => setEditing({ ...editing, cost_category: e.target.value || null })}>
            <option value="">Cost category</option>
            {categories.map((c: any) => <option key={c.id} value={String(c.id)}>{c.name}</option>)}
          </select>
          <select className="h-10 rounded-md border px-2 text-sm" value={editing.budget_line || ""}
                  onChange={(e) => setEditing({ ...editing, budget_line: e.target.value || null })}>
            <option value="">AHNi budget line (optional)</option>
            {ahniLines.map((b: any) => <option key={b.id} value={String(b.id)}>{b.code ? `${b.code} - ` : ""}{b.name}</option>)}
          </select>
          <Input inputMode="decimal" placeholder="Budget (₦)" value={editing.amount}
                 onChange={(e) => setEditing({ ...editing, amount: e.target.value.replace(/[^\d.]/g, "") })} />
          <div className="flex gap-2 md:col-span-6 md:justify-end">
            <Button type="button" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="button" onClick={save} disabled={saving}>{saving ? "Saving…" : "Save"}</Button>
          </div>
        </div>
      )}

      {projectId && (
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr className="text-left">
                <th className="p-2">Code</th>
                <th className="p-2">Description</th>
                <th className="p-2">Cost category</th>
                <th className="p-2">AHNi budget line</th>
                <th className="p-2 text-right">Budget</th>
                <th className="p-2 text-right">Spent</th>
                <th className="p-2 text-right">Remaining</th>
                <th className="p-2" />
              </tr>
            </thead>
            <tbody>
              {lines.length === 0 && (
                <tr><td colSpan={8} className="p-4 text-center text-gray-500">No budget lines yet. Add the lines from the donor budget.</td></tr>
              )}
              {lines.map((l) => {
                const remaining = (Number(l.amount) || 0) - (Number(l.spent) || 0);
                return (
                  <tr key={l.id} className="border-t">
                    <td className="p-2 font-mono">{l.code}</td>
                    <td className="p-2">{l.description}</td>
                    <td className="p-2">{l.cost_category_name || <span className="text-amber-700">Not set</span>}</td>
                    <td className="p-2">{l.budget_line_name || "-"}</td>
                    <td className="p-2 text-right font-mono">{money(l.amount)}</td>
                    <td className="p-2 text-right font-mono">{money(l.spent)}</td>
                    <td className={`p-2 text-right font-mono ${remaining < 0 ? "text-red-600" : ""}`}>{money(remaining)}</td>
                    <td className="p-2">
                      <div className="flex justify-end gap-1">
                        <Button type="button" variant="ghost" size="icon" aria-label="Edit budget line"
                                onClick={() => setEditing({ ...l, amount: String(l.amount), cost_category: l.cost_category ? String(l.cost_category) : null, budget_line: l.budget_line ? String(l.budget_line) : null })}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button type="button" variant="ghost" size="icon" aria-label="Remove budget line" onClick={() => remove(l)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {lines.length > 0 && (
                <tr className="border-t bg-gray-50 font-semibold">
                  <td className="p-2" colSpan={4}>Total</td>
                  <td className="p-2 text-right font-mono">{money(totals.budget)}</td>
                  <td className="p-2 text-right font-mono">{money(totals.spent)}</td>
                  <td className="p-2 text-right font-mono">{money(totals.remaining)}</td>
                  <td />
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
