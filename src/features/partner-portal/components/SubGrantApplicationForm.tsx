"use client";

/**
 * The organisation's application for an advertised sub-grant: the same details C&G staff enter on the
 * internal "Organization Details" step, plus the documents. Used on the public advert page and in the
 * partner portal (prefilled from the organisation's last application).
 */
import { useState } from "react";
import { FileText, Plus, Trash2, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export interface ApplicationValues {
  organisation_name: string;
  organisation_type: string;
  principal_one_name: string;
  principal_one_designaation: string;
  principal_two_name: string;
  principal_two_designation: string;
  address: string;
  phone_number: string;
  fax: string;
  email: string;
  web_address: string;
  duns_number: string;
  has_conflict_of_interest: boolean;
  contact_name: string;
  contact_designation: string;
}

const EMPTY: ApplicationValues = {
  organisation_name: "",
  organisation_type: "",
  principal_one_name: "",
  principal_one_designaation: "",
  principal_two_name: "",
  principal_two_designation: "",
  address: "",
  phone_number: "",
  fax: "",
  email: "",
  web_address: "",
  duns_number: "",
  has_conflict_of_interest: false,
  contact_name: "",
  contact_designation: "",
};

const ACCEPT = ".pdf,.doc,.docx,.xls,.xlsx,.png,.jpg,.jpeg,.zip";
const MAX_MB = 10;

interface Doc {
  key: number;
  name: string;
  file: File | null;
}

export default function SubGrantApplicationForm({
  organisationTypes,
  suggestedDocuments,
  prefill,
  lockEmail,
  showContact,
  submitting,
  serverErrors = {},
  onSubmit,
}: {
  organisationTypes: { value: string; label: string }[];
  suggestedDocuments: string[];
  prefill?: Partial<ApplicationValues>;
  /** In the portal the e-mail is the signed-in account's and isn't asked again */
  lockEmail?: boolean;
  /** Public form: ask who AHNi should contact (the portal account holder) */
  showContact?: boolean;
  submitting: boolean;
  serverErrors?: Record<string, string>;
  onSubmit: (form: FormData) => void;
}) {
  const [v, setV] = useState<ApplicationValues>({ ...EMPTY, ...(prefill || {}) } as ApplicationValues);
  const [docs, setDocs] = useState<Doc[]>(() =>
    (suggestedDocuments.length ? suggestedDocuments : ["Technical proposal"]).map((name, i) => ({ key: i, name, file: null }))
  );
  const [declared, setDeclared] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const allErrors = { ...serverErrors, ...errors };

  const set = (k: keyof ApplicationValues, value: string | boolean) => {
    setV((s) => ({ ...s, [k]: value }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const validate = () => {
    const e: Record<string, string> = {};
    const need: [keyof ApplicationValues, string][] = [
      ["organisation_name", "Enter the organisation's registered name."],
      ["organisation_type", "Choose the type of organisation."],
      ["principal_one_name", "Enter the name of the organisation's head."],
      ["principal_one_designaation", "Enter their designation."],
      ["address", "Enter the organisation's address."],
      ["phone_number", "Enter a phone number."],
      ["email", "Enter the organisation's e-mail."],
    ];
    need.forEach(([k, m]) => {
      if (!String(v[k] ?? "").trim()) e[k] = m;
    });
    if (v.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) e.email = "Enter a valid e-mail address.";
    if (v.web_address && !/^https?:\/\/.+\..+/.test(v.web_address)) e.web_address = "Start the web address with http:// or https://";
    const attached = docs.filter((d) => d.file);
    if (!attached.length) e.documents = "Attach at least your technical proposal.";
    attached.forEach((d) => {
      if (d.file!.size > MAX_MB * 1024 * 1024) e.documents = `${d.file!.name} is larger than ${MAX_MB} MB.`;
    });
    if (!declared) e.declaration = "Confirm the declaration to submit.";
    setErrors(e);
    return Object.keys(e).filter((k) => e[k]).length === 0;
  };

  const submit = (ev: React.FormEvent) => {
    ev.preventDefault();
    if (!validate()) {
      setTimeout(() => document.querySelector("[data-error='true']")?.scrollIntoView({ behavior: "smooth", block: "center" }), 0);
      return;
    }
    const f = new FormData();
    (Object.keys(v) as (keyof ApplicationValues)[]).forEach((k) => {
      if (k === "has_conflict_of_interest") f.append(k, v[k] ? "true" : "false");
      else f.append(k, String(v[k] ?? "").trim());
    });
    f.append("declaration", "true");
    docs.filter((d) => d.file).forEach((d) => {
      f.append("documents", d.file!);
      f.append("document_names", d.name.trim() || d.file!.name);
    });
    onSubmit(f);
  };

  const field = (k: keyof ApplicationValues, label: string, opts: { required?: boolean; type?: string; placeholder?: string; hint?: string; disabled?: boolean } = {}) => (
    <div className="space-y-1.5" data-error={!!allErrors[k]}>
      <Label htmlFor={k}>
        {label}
        {opts.required && <span className="text-red-600"> *</span>}
      </Label>
      <Input
        id={k}
        type={opts.type || "text"}
        value={String(v[k] ?? "")}
        placeholder={opts.placeholder}
        disabled={opts.disabled}
        onChange={(e) => set(k, e.target.value)}
        aria-invalid={!!allErrors[k]}
      />
      {opts.hint && !allErrors[k] && <p className="text-xs text-gray-500">{opts.hint}</p>}
      {allErrors[k] && <p className="text-xs text-red-600">{allErrors[k]}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} className="space-y-8" noValidate>
      <section className="space-y-4">
        <h3 className="text-base font-semibold text-gray-900">Organisation</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("organisation_name", "Registered name", { required: true })}
          <div className="space-y-1.5" data-error={!!allErrors.organisation_type}>
            <Label>
              Type of organisation<span className="text-red-600"> *</span>
            </Label>
            <Select value={v.organisation_type} onValueChange={(x) => set("organisation_type", x)}>
              <SelectTrigger aria-invalid={!!allErrors.organisation_type}>
                <SelectValue placeholder="Choose" />
              </SelectTrigger>
              <SelectContent>
                {organisationTypes.map((t) => (
                  <SelectItem key={t.value} value={t.value}>
                    {t.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {allErrors.organisation_type && <p className="text-xs text-red-600">{allErrors.organisation_type}</p>}
          </div>
          <div className="space-y-1.5 sm:col-span-2" data-error={!!allErrors.address}>
            <Label htmlFor="address">
              Address<span className="text-red-600"> *</span>
            </Label>
            <Textarea id="address" rows={2} value={v.address} onChange={(e) => set("address", e.target.value)} />
            {allErrors.address && <p className="text-xs text-red-600">{allErrors.address}</p>}
          </div>
          {field("email", "Organisation e-mail", {
            required: true,
            type: "email",
            disabled: lockEmail,
            hint: showContact ? "You'll sign in to the partner portal with this e-mail." : undefined,
          })}
          {field("phone_number", "Phone number", { required: true })}
          {field("web_address", "Website", { placeholder: "https://" })}
          {field("fax", "Fax")}
          {field("duns_number", "UEI / DUNS number", { hint: "If your organisation has one." })}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-base font-semibold text-gray-900">Principal officers</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("principal_one_name", "Head of organisation", { required: true })}
          {field("principal_one_designaation", "Designation", { required: true, placeholder: "e.g. Executive Director" })}
          {field("principal_two_name", "Second principal officer")}
          {field("principal_two_designation", "Designation", { placeholder: "e.g. Finance Manager" })}
        </div>
      </section>

      {showContact && (
        <section className="space-y-4">
          <div>
            <h3 className="text-base font-semibold text-gray-900">Contact person</h3>
            <p className="text-sm text-gray-500">Who AHNi should contact about this application. Leave blank to use the head of organisation.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {field("contact_name", "Name")}
            {field("contact_designation", "Designation")}
          </div>
        </section>
      )}

      <section className="space-y-3" data-error={!!allErrors.documents}>
        <div>
          <h3 className="text-base font-semibold text-gray-900">
            Documents<span className="text-red-600"> *</span>
          </h3>
          <p className="text-sm text-gray-500">
            PDF, Word, Excel, image or ZIP, up to {MAX_MB} MB each. The technical proposal is required; attach the others if you
            have them. AHNi may ask for any that are missing during the pre-award assessment.
          </p>
        </div>
        <div className="divide-y rounded-lg border">
          {docs.map((d, i) => (
            <div key={d.key} className="flex flex-col gap-2 p-3 sm:flex-row sm:items-center">
              <FileText className="hidden h-4 w-4 shrink-0 text-gray-400 sm:block" />
              <Input
                className="sm:max-w-xs"
                value={d.name}
                aria-label="Document name"
                onChange={(e) => setDocs((s) => s.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
              />
              <label className="flex flex-1 cursor-pointer items-center gap-2 truncate rounded-md border border-dashed px-3 py-2 text-sm text-gray-600 hover:border-primary hover:text-primary">
                <Upload className="h-4 w-4 shrink-0" />
                <span className="truncate">{d.file ? d.file.name : "Choose file"}</span>
                <input
                  type="file"
                  accept={ACCEPT}
                  className="sr-only"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null;
                    setDocs((s) => s.map((x, j) => (j === i ? { ...x, file } : x)));
                    setErrors((er) => ({ ...er, documents: "" }));
                  }}
                />
              </label>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove"
                onClick={() => setDocs((s) => s.filter((_, j) => j !== i))}
                disabled={docs.length === 1}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setDocs((s) => [...s, { key: Date.now(), name: "", file: null }])}
          disabled={docs.length >= 15}
        >
          <Plus className="mr-1 h-4 w-4" /> Add another document
        </Button>
        {allErrors.documents && <p className="text-sm text-red-600">{allErrors.documents}</p>}
      </section>

      <section className="space-y-3 rounded-lg bg-gray-50 p-4">
        <label className="flex items-start gap-3 text-sm">
          <Checkbox checked={v.has_conflict_of_interest} onCheckedChange={(c) => set("has_conflict_of_interest", !!c)} className="mt-0.5" />
          <span>
            Our organisation, or someone in it, has a <strong>conflict of interest</strong> with AHNi or its staff (for example a
            family or business relationship). AHNi will ask for details.
          </span>
        </label>
        <label className="flex items-start gap-3 text-sm" data-error={!!allErrors.declaration}>
          <Checkbox checked={declared} onCheckedChange={(c) => { setDeclared(!!c); setErrors((e) => ({ ...e, declaration: "" })); }} className="mt-0.5" />
          <span>
            I confirm that I am authorised to apply for this organisation and that the information and documents are true and
            complete.<span className="text-red-600"> *</span>
          </span>
        </label>
        {allErrors.declaration && <p className="text-xs text-red-600">{allErrors.declaration}</p>}
      </section>

      <div className="flex justify-end">
        <Button type="submit" size="lg" disabled={submitting}>
          {submitting ? "Submitting…" : "Submit application"}
        </Button>
      </div>
    </form>
  );
}
