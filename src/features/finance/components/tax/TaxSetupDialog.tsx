"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

// Add / edit a tax type or a tax authority. (Both pages had an Add button and an Edit menu item that did
// nothing, so no tax could be set up - and without a tax type and an authority, tax withheld on vouchers
// was never recorded for remittance.)
type Field = { name: string; label: string; type?: "text" | "number" | "email" | "textarea" | "select" | "checkbox";
  options?: { value: string; label: string }[]; required?: boolean; hint?: string };

const KINDS: Record<"type" | "authority", { url: string; title: string; fields: Field[]; blank: Record<string, any> }> = {
  type: {
    url: "finance/tax-types/",
    title: "tax type",
    fields: [
      { name: "name", label: "Name", required: true, hint: "e.g. WHT - Supply of goods" },
      { name: "code", label: "Code", required: true, hint: "e.g. WHT-GOODS" },
      { name: "tax_category", label: "Category", type: "select", required: true, options: [
        { value: "WHT", label: "Withholding Tax (WHT)" }, { value: "VAT", label: "Value Added Tax (VAT)" },
        { value: "PAYE", label: "Pay As You Earn (PAYE)" }, { value: "OTHER", label: "Other" }] },
      { name: "rate", label: "Rate (%)", type: "number", required: true, hint: "e.g. 5 for 5%" },
      { name: "description", label: "When it applies", type: "textarea" },
      { name: "is_active", label: "Active", type: "checkbox" },
    ],
    blank: { name: "", code: "", tax_category: "WHT", rate: "", description: "", is_active: true },
  },
  authority: {
    url: "finance/tax-authorities/",
    title: "tax authority",
    fields: [
      { name: "name", label: "Name", required: true, hint: "e.g. Federal Inland Revenue Service" },
      { name: "code", label: "Code", required: true, hint: "FIRS for federal taxes; e.g. FCT-IRS for a state's PAYE" },
      { name: "address", label: "Address", type: "textarea" },
      { name: "contact_email", label: "Email", type: "email" },
      { name: "contact_phone", label: "Phone" },
      { name: "bank_name", label: "Bank (for remittances)" },
      { name: "account_number", label: "Account number" },
      { name: "account_name", label: "Account name" },
      { name: "is_active", label: "Active", type: "checkbox" },
    ],
    blank: { name: "", code: "", address: "", contact_email: "", contact_phone: "", bank_name: "",
             account_number: "", account_name: "", is_active: true },
  },
};

export default function TaxSetupDialog({ kind, open, onOpenChange, record }: {
  kind: "type" | "authority"; open: boolean; onOpenChange: (v: boolean) => void; record?: any;
}) {
  const k = KINDS[kind];
  const qc = useQueryClient();
  const [form, setForm] = useState<Record<string, any>>(k.blank);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) setForm(record ? { ...k.blank, ...Object.fromEntries(Object.keys(k.blank).map((f) => [f, record[f] ?? k.blank[f]])) } : k.blank);
  }, [open, record]); // eslint-disable-line react-hooks/exhaustive-deps

  const save = async () => {
    const missing = k.fields.filter((f) => f.required && String(form[f.name] ?? "").trim() === "").map((f) => f.label);
    if (missing.length) return toast.error(`Enter ${missing.join(", ")}.`);
    setSaving(true);
    try {
      const body = { ...form };
      if (record?.id) await AxiosWithToken.patch(`${k.url}${record.id}/`, body);
      else await AxiosWithToken.post(k.url, body);
      toast.success(record?.id ? "Saved." : `The ${k.title} is added.`);
      qc.invalidateQueries();
      onOpenChange(false);
    } catch (e: any) {
      const d = e?.response?.data;
      const err = d?.errors || d?.data || d;
      const first = err && typeof err === "object"
        ? Object.entries(err).filter(([key]) => !["status", "message"].includes(key))
            .map(([key, v]) => `${key}: ${Array.isArray(v) ? v.join(" ") : v}`)[0]
        : null;
      toast.error(first || d?.message || d?.detail || "Could not save.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>{record?.id ? `Edit ${k.title}` : `Add a ${k.title}`}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          {k.fields.map((f) => (
            <div key={f.name}>
              {f.type === "checkbox" ? (
                <label className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={!!form[f.name]} onChange={(e) => setForm({ ...form, [f.name]: e.target.checked })} />
                  {f.label}
                </label>
              ) : (
                <>
                  <label className="text-sm font-medium">{f.label}{f.required ? " *" : ""}</label>
                  {f.type === "textarea" ? (
                    <Textarea name={f.name} value={form[f.name] ?? ""} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />
                  ) : f.type === "select" ? (
                    <select name={f.name} className="w-full rounded-md border px-3 py-2 text-sm" value={form[f.name]}
                            onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}>
                      {f.options!.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  ) : (
                    <Input name={f.name} type={f.type || "text"} step={f.type === "number" ? "0.01" : undefined}
                           value={form[f.name] ?? ""} onChange={(e) => setForm({ ...form, [f.name]: e.target.value })} />
                  )}
                  {f.hint && <p className="mt-1 text-xs text-gray-500">{f.hint}</p>}
                </>
              )}
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
