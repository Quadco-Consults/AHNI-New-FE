"use client";

import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery } from "@tanstack/react-query";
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
import { AlertCircle, CheckCircle2, FileUp, X } from "lucide-react";

type Field = { key: string; label: string; required: boolean };

const GROUPS: { title: string; note?: string; keys: string[] }[] = [
  {
    title: "Personal details",
    note: "Use your names exactly as they appear on your ID. They will be used on your contract.",
    keys: [
      "title", "last_name", "first_name", "middle_name", "gender", "date_of_birth", "marital_status",
      "nationality", "state_of_origin", "lga_of_origin", "nin",
    ],
  },
  { title: "Contact details", keys: ["residential_address", "phone", "alternative_phone", "email"] },
  {
    title: "Emergency contact / next of kin",
    keys: ["emergency_contact_name", "emergency_contact_relationship", "emergency_contact_phone", "emergency_contact_address"],
  },
  {
    title: "Education and employment",
    keys: [
      "highest_qualification", "institution", "year_obtained", "professional_certifications",
      "current_employer", "current_position", "notice_period", "earliest_start_date",
    ],
  },
];
const SELECTS: Record<string, string[]> = {
  title: ["Mr", "Mrs", "Miss", "Ms", "Dr", "Prof"],
  gender: ["Female", "Male"],
  marital_status: ["Single", "Married", "Divorced", "Widowed", "Separated"],
};
const DATES = new Set(["date_of_birth", "earliest_start_date"]);
const LONG = new Set(["residential_address", "emergency_contact_address", "professional_certifications"]);
const YES_NO = ["criminal_conviction", "dismissed_before", "conflict_of_interest"];

const apiMessage = (error: any) =>
  error?.response?.data?.message || error?.response?.data?.data?.message || "";

/**
 * The candidate's pre-boarding form (opened from the link in their e-mail).
 * With `applicationId`, HR fills it in for the candidate from the dashboard:
 * same form and checks, saved through the HR endpoint and recorded as entered by HR.
 */
const PreboardingFormPage = ({ applicationId }: { applicationId?: string } = {}) => {
  const params = useParams();
  const staffMode = !!applicationId;
  const token = String(params?.token ?? "");
  const http = staffMode ? AxiosWithToken : Axios;
  const formUrl = staffMode
    ? `hr/jobs/applications/${applicationId}/preboarding-form/`
    : `/public/hr/preboarding/${token}/`;
  const submitUrl = staffMode
    ? `hr/jobs/applications/${applicationId}/fill-preboarding/`
    : `/public/hr/preboarding/${token}/submit/`;

  const { data, isLoading, error } = useQuery({
    queryKey: ["preboarding-form", staffMode ? applicationId : token],
    queryFn: async () => (await http.get(formUrl)).data,
    enabled: staffMode || !!token,
    retry: false,
  });
  const form = data?.data?.data ?? data?.data;
  const fields: Field[] = form?.fields ?? [];
  const byKey = useMemo(() => Object.fromEntries(fields.map((f) => [f.key, f])), [fields]);

  const [values, setValues] = useState<Record<string, string>>({});
  const [consents, setConsents] = useState<Record<string, boolean>>({});
  const [idFiles, setIdFiles] = useState<File[]>([]);
  const [certFiles, setCertFiles] = useState<File[]>([]);
  const [photo, setPhoto] = useState<File | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [done, setDone] = useState(false);

  // prefill once from what the candidate gave on the application, plus any saved draft
  const draftKey = `preboarding-draft:${staffMode ? `hr-${applicationId}` : token}`;
  useEffect(() => {
    if (!form) return;
    let draft: Record<string, string> = {};
    try {
      draft = JSON.parse(window.localStorage.getItem(draftKey) || "{}");
    } catch {}
    setValues({ ...(form.prefill || {}), ...draft });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form]);
  useEffect(() => {
    if (!Object.keys(values).length) return;
    try {
      window.localStorage.setItem(draftKey, JSON.stringify(values));
    } catch {}
  }, [values, draftKey]);

  const set = (key: string, value: string) => setValues((v) => ({ ...v, [key]: value }));

  const submit = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      Object.entries(values).forEach(([k, v]) => fd.append(k, v ?? ""));
      Object.entries(consents).forEach(([k, v]) => fd.append(k, v ? "true" : "false"));
      idFiles.forEach((f) => fd.append("id_document", f));
      certFiles.forEach((f) => fd.append("certificates", f));
      if (photo) fd.append("passport_photo", photo);
      return (await http.post(submitUrl, fd, {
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
      setErrors(list.length ? list : [apiMessage(e) || "The form could not be submitted. Please try again."]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    },
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const missing: string[] = [];
    fields.forEach((f) => {
      if (f.required && !String(values[f.key] || "").trim()) missing.push(f.label);
    });
    YES_NO.forEach((k) => {
      if (values[k] === "Yes" && !String(values[`${k}_details`] || "").trim()) missing.push(`Details for: ${byKey[k]?.label}`);
    });
    if (values.nin && !/^\d{11}$/.test(values.nin.replace(/\s/g, ""))) missing.push("NIN must be 11 digits");
    (form?.consents || []).forEach((c: any) => {
      if (!consents[c.key]) missing.push(`Tick: ${c.label.slice(0, 60)}…`);
    });
    if (!idFiles.length) missing.push("Upload a means of identification");
    if (!certFiles.length) missing.push("Upload your certificates");
    const tooBig = [...idFiles, ...certFiles, ...(photo ? [photo] : [])].filter((f) => f.size > 5 * 1024 * 1024);
    tooBig.forEach((f) => missing.push(`${f.name} is larger than 5 MB`));
    setErrors(missing);
    if (missing.length) {
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }
    submit.mutate();
  };

  if (isLoading)
    return staffMode ? (
      <Loading />
    ) : (
      <PublicShell nav={false}>
        <PublicLoading />
      </PublicShell>
    );

  const shell = (children: React.ReactNode) =>
    staffMode ? (
      <div className="w-full space-y-4 px-3 pt-4">{children}</div>
    ) : (
      <PublicShell nav={false} width="max-w-3xl">
        {children}
      </PublicShell>
    );
  const backLink = (
    <Link href="/dashboard/hr/onboarding" className="text-sm text-primary hover:underline">
      ← Back to Pre-boarding &amp; Onboarding
    </Link>
  );

  if (error || !form) {
    const msg = apiMessage(error);
    const submitted = /already been submitted/i.test(msg);
    if (!staffMode) {
      return shell(
        <PublicMessage
          tone={submitted ? "success" : "error"}
          title={submitted ? "Form already submitted" : /expired/i.test(msg) ? "This link has expired" : "This link is not valid"}
          message={msg || "This pre-boarding link is not valid. Please use the link in the latest pre-boarding e-mail from AHNi HR."}
        />
      );
    }
    return shell(
      <Card className="mx-auto max-w-md p-8 text-center">
        {submitted ? (
          <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-green-600" />
        ) : (
          <AlertCircle className="mx-auto mb-4 h-12 w-12 text-red-500" />
        )}
        <h1 className="mb-2 text-2xl font-bold">
          {staffMode ? "Form not open" : submitted ? "Form already submitted" : "Link not valid"}
        </h1>
        <p className="text-muted-foreground">
          {msg || "This pre-boarding link is not valid. Please use the link in your e-mail or contact AHNi HR."}
        </p>
        {staffMode && <p className="mt-4">{backLink}</p>}
      </Card>
    );
  }

  if (done && !staffMode) {
    return shell(
      <PublicMessage
        tone="success"
        title="Thank you, your pre-boarding form has been received"
        message="Your pre-boarding form and documents have been received. AHNi HR will verify your details and contact your referees. Your offer will be sent to you by e-mail."
      />
    );
  }

  if (done) {
    return shell(
      <Card className="mx-auto max-w-md p-8 text-center">
        <CheckCircle2 className="mx-auto mb-4 h-12 w-12 text-green-600" />
        <h1 className="mb-2 text-2xl font-bold">{staffMode ? "Pre-boarding form saved" : "Thank you"}</h1>
        <p className="text-muted-foreground">
          {staffMode
            ? `Saved for ${form?.applicant_name}, recorded as entered by you. Next: due diligence.`
            : "Your pre-boarding form and documents have been received. AHNi HR will verify your details and contact your referees. Your offer will be sent to you by e-mail."}
        </p>
        {staffMode && <p className="mt-4">{backLink}</p>}
      </Card>
    );
  }

  const renderField = (key: string) => {
    const f = byKey[key];
    if (!f) return null;
    const id = `pb-${key}`;
    const label = (
      <Label htmlFor={id}>
        {f.label}
        {f.required && <span className="text-red-600"> *</span>}
      </Label>
    );
    let control: React.ReactNode;
    if (SELECTS[key]) {
      control = (
        <select
          id={id}
          className="h-10 w-full rounded-md border bg-white px-3 text-sm"
          value={values[key] || ""}
          onChange={(e) => set(key, e.target.value)}
        >
          <option value="">Select…</option>
          {SELECTS[key].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      );
    } else if (LONG.has(key)) {
      control = <Textarea id={id} rows={2} value={values[key] || ""} onChange={(e) => set(key, e.target.value)} />;
    } else {
      control = (
        <Input
          id={id}
          type={DATES.has(key) ? "date" : key === "email" ? "email" : "text"}
          inputMode={key === "nin" || key.includes("phone") ? "numeric" : undefined}
          maxLength={key === "nin" ? 11 : undefined}
          value={values[key] || ""}
          onChange={(e) => set(key, e.target.value)}
        />
      );
    }
    return (
      <div key={key} className={`space-y-1.5 ${LONG.has(key) ? "sm:col-span-2" : ""}`}>
        {label}
        {control}
      </div>
    );
  };

  const fileList = (files: File[], setFiles: (f: File[]) => void) =>
    files.length > 0 && (
      <ul className="mt-2 space-y-1 text-sm">
        {files.map((f, i) => (
          <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded-md border bg-gray-50 px-3 py-2">
            <span className="truncate text-gray-800">{f.name}</span>
            <button
              type="button"
              aria-label={`Remove ${f.name}`}
              onClick={() => setFiles(files.filter((_, j) => j !== i))}
              className="text-gray-400 hover:text-red-600"
            >
              <X className="h-4 w-4" />
            </button>
          </li>
        ))}
      </ul>
    );

  return shell(
    <form onSubmit={onSubmit} className="space-y-6" noValidate>
      {staffMode && (
        <div className="space-y-2 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900" role="note">
          {backLink}
          <p>
            <strong>You are filling this in for {form.applicant_name}.</strong> It will be recorded as entered by you.
            Use what the candidate gave you (for example a paper copy), and tick the declarations only if the candidate
            has agreed to them.
          </p>
        </div>
      )}
      <Card className="rounded-xl p-6">
        <p className="text-sm text-gray-600">Achieving Health Nigeria Initiative (AHNi)</p>
        <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Pre-boarding form</h1>
        <p className="mt-1 text-gray-700">
          {form.applicant_name} · {form.position}
        </p>
        <p className="mt-3 text-sm text-gray-600">
          Congratulations on being selected. AHNi uses this information to prepare your contract and to verify your
          details and references. Fields marked <span className="text-red-600">*</span> are required. Your answers are
          kept on this device until you submit, so you can come back to this link.
        </p>
      </Card>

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

      {GROUPS.map((g) => (
        <Card key={g.title} className="space-y-4 rounded-xl p-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">{g.title}</h2>
            {g.note && <p className="text-sm text-gray-600">{g.note}</p>}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">{g.keys.map(renderField)}</div>
        </Card>
      ))}

      <Card className="space-y-5 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-gray-900">Declarations</h2>
        {YES_NO.map((k) => (
          <div key={k} className="space-y-2">
            <p className="text-sm font-medium">
              {byKey[k]?.label} <span className="text-red-600">*</span>
            </p>
            <div className="flex gap-4">
              {["No", "Yes"].map((o) => (
                <label key={o} className="flex items-center gap-2 text-sm">
                  <input type="radio" name={k} checked={values[k] === o} onChange={() => set(k, o)} /> {o}
                </label>
              ))}
            </div>
            {values[k] === "Yes" && (
              <Textarea
                rows={2}
                placeholder="Please give details"
                value={values[`${k}_details`] || ""}
                onChange={(e) => set(`${k}_details`, e.target.value)}
              />
            )}
          </div>
        ))}
      </Card>

      <Card className="space-y-4 rounded-xl p-6">
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Documents</h2>
          <p className="text-sm text-gray-600">PDF, Word or a clear photo (JPG/PNG), up to 5 MB each.</p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pb-id">
            Means of identification (NIN slip, international passport, driver&apos;s licence or voter&apos;s card)
            <span className="text-red-600"> *</span>
          </Label>
          <Input
            id="pb-id"
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
            onChange={(e) => {
              setIdFiles([...idFiles, ...Array.from(e.target.files || [])]);
              e.target.value = "";
            }}
          />
          {fileList(idFiles, setIdFiles)}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pb-cert">
            Certificates (highest qualification and professional certificates — you can choose several)
            <span className="text-red-600"> *</span>
          </Label>
          <Input
            id="pb-cert"
            type="file"
            multiple
            accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
            onChange={(e) => {
              setCertFiles([...certFiles, ...Array.from(e.target.files || [])]);
              e.target.value = "";
            }}
          />
          {fileList(certFiles, setCertFiles)}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="pb-photo">Passport photograph (optional)</Label>
          <Input
            id="pb-photo"
            type="file"
            accept=".jpg,.jpeg,.png"
            onChange={(e) => setPhoto(e.target.files?.[0] || null)}
          />
        </div>
      </Card>

      <Card className="space-y-3 rounded-xl p-6">
        <h2 className="text-lg font-semibold text-gray-900">Consent and declaration</h2>
        {(form.consents || []).map((c: any) => (
          <label key={c.key} className="flex items-start gap-3 text-sm">
            <Checkbox
              checked={!!consents[c.key]}
              onCheckedChange={(v) => setConsents((s) => ({ ...s, [c.key]: !!v }))}
              className="mt-0.5"
            />
            <span>{c.label}</span>
          </label>
        ))}
      </Card>

      <Button type="submit" size="lg" className="w-full" disabled={submit.isPending}>
        <FileUp className="mr-2 h-4 w-4" />
        {submit.isPending ? "Submitting…" : "Submit pre-boarding form"}
      </Button>
    </form>
  );
};

export default PreboardingFormPage;
