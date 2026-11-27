"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Axios from "@/constants/api_management/MyHttpHelper";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Loading } from "@/components/Loading";
import { PublicLoading, PublicMessage, PublicShell } from "@/components/public/PublicShell";
import { AlertCircle, CheckCircle2, Plus, Trash2 } from "lucide-react";
import TermsDocument, { TermsSummary } from "./TermsDocument";
import { toast } from "sonner";
import { downloadEmploymentTermsPdf } from "@/features/hr/utils/employmentTermsPdf";

type Row = Record<string, any>;
interface Form {
  personal: Row;
  bank: Row;
  pension: Row;
  emergency_contacts: Row[];
  beneficiaries: Row[];
  qualifications: Row[];
  it: Row;
}

const EMPTY: Form = {
  personal: {},
  bank: {},
  pension: {},
  emergency_contacts: [{}],
  beneficiaries: [{ percentage_of_benefit: 100 }],
  qualifications: [{}],
  it: { require_email_access: "YES" },
};

const msg = (e: any) => e?.response?.data?.message || e?.response?.data?.data?.message || "";

/**
 * Terms & conditions, then the onboarding form (opened from the new staff member's e-mail).
 * With `applicationId`, HR does it for them from the dashboard: HR records how the
 * candidate accepted the terms, then fills the same form (recorded as entered by HR).
 */
const NewStaffFormPage = ({ applicationId }: { applicationId?: string } = {}) => {
  const params = useParams();
  const staffMode = !!applicationId;
  const token = String(params?.token ?? "");
  const qc = useQueryClient();
  const key = ["new-staff-form", staffMode ? applicationId : token];
  const http = staffMode ? AxiosWithToken : Axios;
  const base = staffMode ? `hr/jobs/applications/${applicationId}` : `/public/hr/new-staff/${token}`;

  const { data, isLoading, error } = useQuery({
    queryKey: key,
    queryFn: async () => (await http.get(staffMode ? `${base}/onboarding-form/` : `${base}/`)).data,
    enabled: staffMode || !!token,
    retry: false,
  });
  const info = data?.data?.data ?? data?.data;

  // ---- step 1: terms ----
  const [ticked, setTicked] = useState<number[]>([]);
  const [agreed, setAgreed] = useState(false);
  // HR mode: how the candidate accepted (e.g. signed a paper copy) and the signed copy
  const [how, setHow] = useState("Signed a paper copy");
  const [signedCopy, setSignedCopy] = useState<File | null>(null);
  const accept = useMutation({
    mutationFn: async () => {
      if (staffMode) {
        const fd = new FormData();
        fd.append("how", how);
        if (signedCopy) fd.append("signed_copy", signedCopy);
        return (await http.post(`${base}/record-terms-acceptance/`, fd, {
          headers: { "Content-Type": "multipart/form-data" },
        })).data;
      }
      return (await Axios.post(`${base}/accept-terms/`, { agreed, ticked })).data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: key });
      window.scrollTo({ top: 0 });
    },
  });

  // ---- step 2: onboarding form ----
  const draftKey = `new-staff-draft:${staffMode ? `hr-${applicationId}` : token}`;
  const [form, setForm] = useState<Form>(EMPTY);
  const [loaded, setLoaded] = useState(false);
  const [photo, setPhoto] = useState<File | null>(null);
  const [signature, setSignature] = useState<File | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!info || loaded) return;
    let draft: Partial<Form> = {};
    try {
      draft = JSON.parse(window.localStorage.getItem(draftKey) || "{}");
    } catch {}
    const p = info.prefill || {};
    const merged: Form = { ...EMPTY };
    (Object.keys(EMPTY) as (keyof Form)[]).forEach((k) => {
      const v = (draft as any)[k] ?? p[k];
      if (Array.isArray(EMPTY[k])) (merged as any)[k] = Array.isArray(v) && v.length ? v : EMPTY[k];
      else (merged as any)[k] = { ...(EMPTY as any)[k], ...(v || {}) };
    });
    setForm(merged);
    setLoaded(true);
  }, [info, loaded, draftKey]);

  useEffect(() => {
    if (!loaded) return;
    try {
      window.localStorage.setItem(draftKey, JSON.stringify(form));
    } catch {}
  }, [form, loaded, draftKey]);

  const setSection = (section: keyof Form, field: string, value: any) =>
    setForm((f) => ({ ...f, [section]: { ...(f[section] as Row), [field]: value } }));
  const setRow = (section: keyof Form, i: number, field: string, value: any) =>
    setForm((f) => ({ ...f, [section]: (f[section] as Row[]).map((r, j) => (j === i ? { ...r, [field]: value } : r)) }));
  const addRow = (section: keyof Form) => setForm((f) => ({ ...f, [section]: [...(f[section] as Row[]), {}] }));
  const removeRow = (section: keyof Form, i: number) =>
    setForm((f) => ({ ...f, [section]: (f[section] as Row[]).filter((_, j) => j !== i) }));

  const submit = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append("data", JSON.stringify(form));
      if (photo) fd.append("passport_photo", photo);
      if (signature) fd.append("signature", signature);
      return (await http.post(staffMode ? `${base}/fill-onboarding/` : `${base}/submit/`, fd, {
        headers: { "Content-Type": "multipart/form-data" },
      })).data;
    },
    onSuccess: () => {
      try {
        window.localStorage.removeItem(draftKey);
      } catch {}
      setDone(true);
      window.scrollTo({ top: 0 });
    },
    onError: (e: any) => {
      const list: string[] = e?.response?.data?.errors || e?.response?.data?.data?.errors || [];
      setErrors(list.length ? list : [msg(e) || "The form could not be submitted. Please try again."]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const missing: string[] = [];
    const total = form.beneficiaries.reduce((s, b) => s + (Number(b.percentage_of_benefit) || 0), 0);
    if (total !== 100) missing.push(`Beneficiaries: the percentages add up to ${total}, they must add up to 100`);
    if (form.bank.account_number && !/^\d{10}$/.test(form.bank.account_number)) missing.push("Account number must be 10 digits");
    if (form.pension.has_existing_retirement_savings === "YES" && !/^PEN\d{12}$/i.test(form.pension.rsa_number || ""))
      missing.push("RSA PIN must be PEN followed by 12 digits");
    if (!photo && !info?.has_photo) missing.push("Passport photograph");
    if (!signature && !info?.has_signature) missing.push("Signature");
    setErrors(missing);
    if (missing.length) return window.scrollTo({ top: 0, behavior: "smooth" });
    submit.mutate();
  };

  const backLink = (
    <Link href="/dashboard/hr/onboarding" className="text-sm text-primary hover:underline">
      ← Back to Pre-boarding &amp; Onboarding
    </Link>
  );
  const shell = (children: React.ReactNode) =>
    staffMode ? (
      <div className="w-full space-y-6 px-3 pt-4">
        {children}
      </div>
    ) : (
      <PublicShell nav={false} width="max-w-3xl">
        <div className="space-y-6">{children}</div>
      </PublicShell>
    );
  const staffNote = staffMode && info && (
    <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" role="note">
      {backLink}
      <p>
        <strong>You are filling this in for {info.applicant_name}.</strong> It will be recorded as entered by you. Use
        what the new staff member gave you (for example a paper copy).
      </p>
    </div>
  );

  if (isLoading)
    return staffMode ? (
      <Loading />
    ) : (
      <PublicShell nav={false}>
        <PublicLoading />
      </PublicShell>
    );
  if (error || !info) {
    const m = msg(error);
    const submitted = /submitted/i.test(m);
    if (!staffMode) {
      return shell(
        <PublicMessage
          tone={submitted ? "success" : "error"}
          title={submitted ? "Onboarding form submitted" : /expired/i.test(m) ? "This link has expired" : "This link is not valid"}
          message={m || "This link is not valid. Please use the link in the latest e-mail from AHNi HR."}
        />
      );
    }
    return shell(
      <Card className="mx-auto max-w-md p-8 text-center">
        {submitted ? <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-green-600" /> : <AlertCircle className="mx-auto mb-4 h-12 w-12 text-red-500" />}
        <h1 className="mb-2 text-2xl font-bold">
          {staffMode ? "Form not open" : submitted ? "Onboarding form submitted" : "Link not available"}
        </h1>
        <p className="text-muted-foreground">{m || "This link is not valid. Please contact AHNi HR."}</p>
        {staffMode && <p className="mt-4">{backLink}</p>}
      </Card>
    );
  }
  if (done && !staffMode) {
    return shell(
      <PublicMessage
        tone="success"
        title="Thank you, your onboarding form has been received"
        message="AHNi HR will review it, and your AHNi work e-mail and system login will be sent to you before you resume."
      />
    );
  }
  if (done) {
    return shell(
      <Card className="mx-auto max-w-md p-8 text-center">
        <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-green-600" />
        <h1 className="mb-2 text-2xl font-bold">{staffMode ? "Onboarding form saved" : "Thank you"}</h1>
        <p className="text-muted-foreground">
          {staffMode
            ? `Saved for ${info.applicant_name}, recorded as entered by you. Next: review and approve it.`
            : "Your onboarding form has been received. AHNi HR will review it, and your AHNi work e-mail and system login will be sent to you before you resume."}
        </p>
        {staffMode && <p className="mt-4">{backLink}</p>}
      </Card>
    );
  }

  const header = (
    <Card className="rounded-xl p-6">
      <p className="text-sm text-gray-600">Achieving Health Nigeria Initiative (AHNi)</p>
      <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Welcome to AHNi, {info.applicant_name}</h1>
      <p className="mt-1 text-gray-700">{info.position}</p>
      <ol className="mt-4 flex gap-2 text-sm">
        <li className={`rounded-full px-3 py-1 ${info.terms_accepted_at ? "bg-green-100 text-green-800" : "bg-primary text-primary-foreground"}`}>
          1. Terms and conditions {info.terms_accepted_at ? "✓" : ""}
        </li>
        <li className={`rounded-full px-3 py-1 ${info.terms_accepted_at ? "bg-primary text-primary-foreground" : "bg-gray-100 text-gray-600"}`}>
          2. Onboarding form
        </li>
      </ol>
    </Card>
  );

  // ---------------- step 1: terms (one document, like the Purchase Order terms) ----------------
  if (!info.terms_accepted_at) {
    const terms = info.terms;
    const legacy = !(terms.sections && terms.sections.length) && (terms.conditions || []).length > 0;
    const all = (terms.conditions || []).length;
    const canAccept = legacy ? ticked.length === all : agreed;
    return shell(
      <>
        {staffNote}
        {header}
        <TermsSummary doc={terms} onViewFull={() => document.getElementById("full-terms")?.scrollIntoView({ behavior: "smooth" })} />
        <Card id="full-terms" className="rounded-xl p-6">
          <div className="mb-2 flex justify-end print:hidden">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() =>
                downloadEmploymentTermsPdf(terms, {
                  staff: { name: info.applicant_name, position: info.position },
                }).catch(() => toast.error("Could not create the PDF"))
              }
            >
              Download PDF
            </Button>
          </div>
          {legacy ? (
            <ol className="space-y-3">
              {terms.conditions.map((c: string, i: number) => (
                <li key={i}>
                  <label className="flex items-start gap-3 rounded-lg border p-3 text-sm">
                    <Checkbox
                      checked={ticked.includes(i)}
                      onCheckedChange={(v) => setTicked((t) => (v ? [...t, i] : t.filter((x) => x !== i)))}
                      className="mt-0.5"
                    />
                    <span>
                      <b>{i + 1}.</b> {c}
                    </span>
                  </label>
                </li>
              ))}
            </ol>
          ) : (
            <TermsDocument doc={{ ...terms, acceptance_statement: "" }} />
          )}
        </Card>
        {staffMode ? (
          <Card className="space-y-4 rounded-xl p-6 print:hidden">
            <h2 className="text-lg font-semibold text-gray-900">Record the candidate&apos;s acceptance</h2>
            <p className="text-sm text-gray-600">
              Only the candidate can accept the terms. Record how they accepted them (version v{terms.version}); it is
              saved with your name and the date.
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="how">How did the candidate accept?</Label>
              <select
                id="how"
                className="h-10 w-full rounded-md border bg-white px-3 text-sm"
                value={how}
                onChange={(e) => setHow(e.target.value)}
              >
                <option>Signed a paper copy</option>
                <option>Accepted by e-mail</option>
                <option>Accepted in person at AHNi</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="signed-copy">Signed copy (optional, PDF or image, up to 5 MB)</Label>
              <Input
                id="signed-copy"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setSignedCopy(e.target.files?.[0] ?? null)}
              />
            </div>
            {accept.isError && <p className="text-sm text-red-600">{msg(accept.error)}</p>}
            <Button className="w-full" size="lg" disabled={accept.isPending} onClick={() => accept.mutate()}>
              {accept.isPending ? "Saving…" : "Record acceptance and continue"}
            </Button>
          </Card>
        ) : (
        <Card className="space-y-4 rounded-xl p-6 print:hidden">
          <h2 className="text-lg font-semibold text-gray-900">Acceptance</h2>
          {!legacy && (
            <label className="flex items-start gap-3 rounded-lg border-2 border-primary/30 bg-primary/5 p-4 text-sm">
              <Checkbox checked={agreed} onCheckedChange={(v) => setAgreed(!!v)} className="mt-0.5" />
              <span>{terms.acceptance_statement || "I have read, understood and agree to be bound by these Terms and Conditions."}</span>
            </label>
          )}
          {accept.isError && <p className="text-sm text-red-600">{msg(accept.error)}</p>}
          <Button className="w-full" size="lg" disabled={!canAccept || accept.isPending} onClick={() => accept.mutate()}>
            {accept.isPending ? "Submitting…" : "Submit"}
          </Button>
          <p className="text-xs text-gray-500">
            Ticking the box and submitting is your acceptance. AHNi records the version (v{terms.version}) and the date
            and time.
          </p>
        </Card>
        )}
      </>
    );
  }

  // ---------------- step 2 ----------------
  const field = (section: keyof Form, name: string, label: string, opts: { type?: string; required?: boolean; long?: boolean; placeholder?: string } = {}) => {
    const id = `${section}-${name}`;
    const value = (form[section] as Row)[name] ?? "";
    return (
      <div className={`space-y-1.5 ${opts.long ? "sm:col-span-2" : ""}`}>
        <Label htmlFor={id}>
          {label}
          {opts.required && <span className="text-red-600"> *</span>}
        </Label>
        {opts.long ? (
          <Textarea id={id} rows={2} value={value} onChange={(e) => setSection(section, name, e.target.value)} />
        ) : (
          <Input id={id} type={opts.type || "text"} placeholder={opts.placeholder} value={value} onChange={(e) => setSection(section, name, e.target.value)} />
        )}
      </div>
    );
  };
  const yesNo = (section: keyof Form, name: string, label: string) => (
    <div className="space-y-1.5 sm:col-span-2">
      <p className="text-sm font-medium">
        {label} <span className="text-red-600">*</span>
      </p>
      <div className="flex gap-4 text-sm">
        {["YES", "NO"].map((o) => (
          <label key={o} className="flex items-center gap-2">
            <input type="radio" name={`${section}-${name}`} checked={(form[section] as Row)[name] === o} onChange={() => setSection(section, name, o)} />
            {o === "YES" ? "Yes" : "No"}
          </label>
        ))}
      </div>
    </div>
  );
  const rowInput = (section: keyof Form, i: number, name: string, label: string, type = "text") => (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input type={type} value={(form[section] as Row[])[i]?.[name] ?? ""} onChange={(e) => setRow(section, i, name, e.target.value)} />
    </div>
  );
  const benTotal = form.beneficiaries.reduce((s, b) => s + (Number(b.percentage_of_benefit) || 0), 0);

  return shell(
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {staffNote}
      {header}
      {info.return_note && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p className="font-medium">AHNi HR asked you to update:</p>
          <p className="whitespace-pre-line">{info.return_note}</p>
        </div>
      )}
      {errors.length > 0 && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800" role="alert">
          <p className="mb-1 font-medium">Please fix the following:</p>
          <ul className="list-disc space-y-0.5 pl-5">
            {errors.map((e) => (
              <li key={e}>{e}</li>
            ))}
          </ul>
        </div>
      )}

      <Card className="space-y-4 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-gray-900">1. Personal details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("personal", "legal_lastname", "Surname", { required: true })}
          {field("personal", "legal_firstname", "First name", { required: true })}
          {field("personal", "legal_middlename", "Middle name")}
          {field("personal", "date_of_birth", "Date of birth", { type: "date", required: true })}
          <div className="space-y-1.5">
            <Label htmlFor="personal-marital">
              Marital status<span className="text-red-600"> *</span>
            </Label>
            <select
              id="personal-marital"
              className="h-10 w-full rounded-md border bg-white px-3 text-sm"
              value={form.personal.marital_status || ""}
              onChange={(e) => setSection("personal", "marital_status", e.target.value)}
            >
              <option value="">Select…</option>
              {["Single", "Married", "Divorced", "Widowed", "Separated"].map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </div>
          {field("personal", "phone_number", "Phone number", { required: true })}
          {field("personal", "other_number", "Other phone number")}
          {field("personal", "address", "Residential address", { required: true, long: true })}
        </div>
        <p className="text-xs text-gray-500">Personal e-mail on file: {info.email}</p>
      </Card>

      <Card className="space-y-4 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-gray-900">2. Salary account</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field("bank", "bank_name", "Bank", { required: true })}
          {field("bank", "branch_name", "Branch")}
          {field("bank", "account_name", "Account name", { required: true })}
          {field("bank", "account_number", "Account number (10 digits)", { required: true })}
          {field("bank", "sort_code", "Sort code")}
        </div>
      </Card>

      <Card className="space-y-4 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-gray-900">3. Pension</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {yesNo("pension", "has_existing_retirement_savings", "Do you already have a Retirement Savings Account (RSA)?")}
          {form.pension.has_existing_retirement_savings === "YES" && (
            <>
              {field("pension", "pfa_name", "Pension Fund Administrator (PFA)", { required: true })}
              {field("pension", "rsa_number", "RSA PIN", { required: true, placeholder: "PEN123456789012" })}
            </>
          )}
          {form.pension.has_existing_retirement_savings === "NO" && (
            <p className="text-sm text-muted-foreground sm:col-span-2">AHNi HR will help you open one.</p>
          )}
        </div>
      </Card>

      <Card className="space-y-4 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-gray-900">4. Emergency contacts</h2>
        {form.emergency_contacts.map((_, i) => (
          <div key={i} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
            {rowInput("emergency_contacts", i, "name", "Name *")}
            {rowInput("emergency_contacts", i, "relationship", "Relationship *")}
            {rowInput("emergency_contacts", i, "mobile_phone", "Phone *")}
            {rowInput("emergency_contacts", i, "email_address", "E-mail", "email")}
            <div className="sm:col-span-2">{rowInput("emergency_contacts", i, "address", "Address")}</div>
            {form.emergency_contacts.length > 1 && (
              <Button type="button" variant="ghost" size="sm" className="w-fit text-red-600" onClick={() => removeRow("emergency_contacts", i)}>
                <Trash2 className="mr-1 h-4 w-4" /> Remove
              </Button>
            )}
          </div>
        ))}
        {form.emergency_contacts.length < 3 && (
          <Button type="button" variant="outline" size="sm" onClick={() => addRow("emergency_contacts")}>
            <Plus className="mr-1 h-4 w-4" /> Add another contact
          </Button>
        )}
      </Card>

      <Card className="space-y-4 rounded-xl p-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">5. Beneficiaries</h2>
          <p className="text-sm text-gray-600">
            Who should receive your benefits. The percentages must add up to 100 (now {benTotal}).
          </p>
        </div>
        {form.beneficiaries.map((_, i) => (
          <div key={i} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-4">
            {rowInput("beneficiaries", i, "name", "Name *")}
            {rowInput("beneficiaries", i, "relationship", "Relationship *")}
            {rowInput("beneficiaries", i, "phone_number", "Phone")}
            {rowInput("beneficiaries", i, "percentage_of_benefit", "Share % *", "number")}
            {form.beneficiaries.length > 1 && (
              <Button type="button" variant="ghost" size="sm" className="w-fit text-red-600" onClick={() => removeRow("beneficiaries", i)}>
                <Trash2 className="mr-1 h-4 w-4" /> Remove
              </Button>
            )}
          </div>
        ))}
        {form.beneficiaries.length < 4 && (
          <Button type="button" variant="outline" size="sm" onClick={() => addRow("beneficiaries")}>
            <Plus className="mr-1 h-4 w-4" /> Add beneficiary
          </Button>
        )}
      </Card>

      <Card className="space-y-4 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-gray-900">6. Qualifications</h2>
        {form.qualifications.map((_, i) => (
          <div key={i} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-3">
            {rowInput("qualifications", i, "certificate_name", "Qualification / certificate *")}
            {rowInput("qualifications", i, "institution_name", "Institution")}
            {rowInput("qualifications", i, "year", "Year")}
            {form.qualifications.length > 1 && (
              <Button type="button" variant="ghost" size="sm" className="w-fit text-red-600" onClick={() => removeRow("qualifications", i)}>
                <Trash2 className="mr-1 h-4 w-4" /> Remove
              </Button>
            )}
          </div>
        ))}
        {form.qualifications.length < 8 && (
          <Button type="button" variant="outline" size="sm" onClick={() => addRow("qualifications")}>
            <Plus className="mr-1 h-4 w-4" /> Add qualification
          </Button>
        )}
      </Card>

      <Card className="space-y-4 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-gray-900">7. ID card and IT</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="photo">
              Passport photograph (JPG/PNG){!info.has_photo && <span className="text-red-600"> *</span>}
            </Label>
            <Input id="photo" type="file" accept=".jpg,.jpeg,.png" onChange={(e) => setPhoto(e.target.files?.[0] || null)} />
            {info.has_photo && <p className="text-xs text-gray-500">Already received. Upload only to replace it.</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="signature">
              Your signature (photo or scan, JPG/PNG){!info.has_signature && <span className="text-red-600"> *</span>}
            </Label>
            <Input id="signature" type="file" accept=".jpg,.jpeg,.png" onChange={(e) => setSignature(e.target.files?.[0] || null)} />
            {info.has_signature && <p className="text-xs text-gray-500">Already received.</p>}
          </div>
          {yesNo("it", "own_computer", "Will you use your own computer for work?")}
        </div>
      </Card>

      <Button type="submit" size="lg" className="w-full" disabled={submit.isPending}>
        {submit.isPending ? "Submitting…" : "Submit onboarding form"}
      </Button>
    </form>
  );
};

export default NewStaffFormPage;
