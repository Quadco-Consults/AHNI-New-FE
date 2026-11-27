"use client";

/**
 * Public ad hoc advert + online application.
 * The application goes straight onto the advert's applicant list (same list HR adds e-mail
 * submissions and recommended candidates to) and the applicant gets an application number.
 */
export const dynamic = "force-dynamic";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Link from "next/link";
import { format, isValid } from "date-fns";
import { toast } from "sonner";
import { CalendarDays, FileText, MapPin, Upload, Users, X, Briefcase, Clock } from "lucide-react";
import { useGetPublicOpportunity } from "@/features/procurement/controllers/solicitationController";
import Axios from "@/constants/api_management/MyHttpHelper";
import FormInput from "@/components/FormInput";
import FormTextArea from "@/components/FormTextArea";
import FormSelect from "@/components/FormSelect";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { nigeriaStates } from "@/constants/nigeria-states";
import { PublicCard, PublicLoading, PublicMessage, PublicShell } from "@/components/public/PublicShell";

const MAX_MB = 10;

const Schema = z.object({
  surname: z.string().trim().min(1, "Surname is required"),
  other_names: z.string().trim().min(1, "Other names are required"),
  email: z.string().trim().email("Enter a valid e-mail address"),
  phone_number: z
    .string()
    .trim()
    .refine((v) => /^(\+?234|0)[7-9][01]\d{8}$/.test(v.replace(/[\s-]/g, "")), "Enter a valid Nigerian phone number, e.g. 08031234567"),
  gender: z.enum(["MALE", "FEMALE"], { required_error: "Select your gender" }),
  date_of_birth: z.string().min(1, "Date of birth is required"),
  state_of_origin: z.string().min(1, "State of origin is required"),
  lga_of_origin: z.string().optional(),
  address: z.string().trim().min(1, "Address is required"),
  qualification: z.string().trim().min(1, "Highest qualification is required"),
  years_of_experience: z.coerce.number({ invalid_type_error: "Enter a number" }).min(0, "Enter 0 or more"),
  cluster_ref: z.string().optional(),
  cover_letter: z.string().optional(),
});
type FormData = z.infer<typeof Schema>;

const fmt = (d?: string | null) => {
  if (!d) return "—";
  const x = new Date(d);
  return isValid(x) ? format(x, "d MMM yyyy") : "—";
};

function Fact({ icon: Icon, label, value }: { icon: typeof MapPin; label: string; value?: string | number | null }) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="flex items-start gap-3">
      <Icon className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
      <div>
        <p className="text-xs uppercase tracking-wide text-gray-500">{label}</p>
        <p className="font-medium text-gray-900">{value}</p>
      </div>
    </div>
  );
}

function Block({ title, text }: { title: string; text?: string | null }) {
  if (!text) return null;
  return (
    <div>
      <h2 className="mb-2 text-lg font-semibold text-gray-900">{title}</h2>
      <p className="whitespace-pre-wrap leading-relaxed text-gray-700">{text}</p>
    </div>
  );
}

type Done = { application_number: string; position: string; location?: string | null; cluster?: string | null; email: string };

export default function AdhocJobPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id ?? "";
  const { data, isLoading, error } = useGetPublicOpportunity(id);
  const [applying, setApplying] = useState(false);
  const [done, setDone] = useState<Done | null>(null);

  if (isLoading) return <PublicShell><PublicLoading /></PublicShell>;

  const ad = data?.data;
  if (error || !ad || ad.opportunity_type !== "ADHOC") {
    return (
      <PublicShell>
        <PublicMessage
          title="Position not found"
          message="This ad hoc position could not be found. It may have been withdrawn or the link may be incomplete."
        />
      </PublicShell>
    );
  }

  const title = ad.position_title || ad.name || "Ad hoc position";
  const open = !!ad.accepting_applications;
  const where = [ad.location, ad.cluster && `${ad.cluster} cluster`, ad.lga].filter(Boolean).join(" · ");
  const salary = ad.proposed_salary ? `${ad.currency === "USD" ? "$" : "₦"}${Number(ad.proposed_salary).toLocaleString()} / month` : null;
  const duration = ad.duration_months ? `${ad.duration_months} month${ad.duration_months === 1 ? "" : "s"}` : ad.start_date && ad.end_date ? `${fmt(ad.start_date)} – ${fmt(ad.end_date)}` : null;

  if (done) {
    return (
      <PublicShell>
        <PublicMessage
          tone="success"
          title="Application received"
          message={
            <>
              Thank you for applying for <b>{done.position}</b>
              {done.location ? ` (${done.location})` : ""}. A confirmation has been sent to <b>{done.email}</b>.
            </>
          }
        >
          <div className="mx-auto mt-5 max-w-sm rounded-lg border border-primary/30 bg-primary/5 p-4">
            <p className="text-xs uppercase tracking-wide text-gray-500">Your application number</p>
            <p className="mt-1 font-mono text-2xl font-bold text-gray-900">{done.application_number}</p>
            <p className="mt-1 text-xs text-gray-500">Please quote it if you contact AHNi HR.</p>
          </div>
          <p className="mt-4 text-sm text-gray-600">
            Your application will be reviewed. Only shortlisted candidates will be contacted, by phone or e-mail.
          </p>
        </PublicMessage>
      </PublicShell>
    );
  }

  return (
    <PublicShell>
      <div className="mb-4 text-sm">
        <Link href="/opportunities" className="text-primary hover:underline">
          ← All opportunities
        </Link>
      </div>

      <PublicCard>
        <div className="flex flex-wrap items-center gap-2">
          <Badge className="border-orange-200 bg-orange-100 text-orange-800">Ad hoc position</Badge>
          {ad.advertisement_number && <span className="text-sm text-gray-500">Ref: {ad.advertisement_number}</span>}
          {!open && <Badge variant="outline" className="border-gray-300 text-gray-600">Closed</Badge>}
        </div>
        <h1 className="mt-3 text-2xl font-bold text-gray-900 sm:text-3xl">{title}</h1>
        {ad.project && <p className="mt-1 text-gray-600">{ad.project}</p>}

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Fact icon={MapPin} label="Location" value={where || "To be confirmed"} />
          <Fact icon={CalendarDays} label="Apply by" value={fmt(ad.application_deadline || ad.closing_date)} />
          <Fact icon={Clock} label="Duration" value={duration} />
          <Fact icon={Users} label="Positions" value={ad.number_of_positions} />
          <Fact icon={Briefcase} label="Department" value={ad.department} />
          <Fact icon={FileText} label="Pay" value={salary} />
        </div>
      </PublicCard>

      {!applying ? (
        <>
          <PublicCard className="mt-6 space-y-6">
            <Block title="About the role" text={ad.job_description || ad.description} />
            <Block title="Key responsibilities" text={ad.key_responsibilities} />
            <Block title="Qualifications and experience" text={ad.qualifications_required} />
            <Block title="Additional requirements" text={ad.additional_requirements} />
          </PublicCard>

          <PublicCard className="mt-6">
            {open ? (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">How to apply</h2>
                  <p className="text-gray-600">
                    Apply online before {fmt(ad.application_deadline || ad.closing_date)}. Have your CV ready (PDF or Word, up to {MAX_MB} MB).
                  </p>
                </div>
                <Button size="lg" onClick={() => { setApplying(true); window.scrollTo({ top: 0 }); }}>
                  Apply now
                </Button>
              </div>
            ) : (
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Applications closed</h2>
                <p className="text-gray-600">This position is no longer accepting applications.</p>
              </div>
            )}
          </PublicCard>
        </>
      ) : (
        <ApplyForm ad={ad} title={title} onCancel={() => setApplying(false)} onDone={setDone} />
      )}
    </PublicShell>
  );
}

function ApplyForm({ ad, title, onCancel, onDone }: { ad: any; title: string; onCancel: () => void; onDone: (d: Done) => void }) {
  const [cv, setCv] = useState<File | null>(null);
  const [docs, setDocs] = useState<File[]>([]);
  const [cvError, setCvError] = useState("");
  const [saving, setSaving] = useState(false);
  const cvInput = useRef<HTMLInputElement>(null);
  const docInput = useRef<HTMLInputElement>(null);
  const clusters: { id: string; name: string }[] = ad.clusters ?? [];

  const form = useForm<FormData>({
    resolver: zodResolver(Schema),
    defaultValues: {
      surname: "", other_names: "", email: "", phone_number: "", date_of_birth: "", state_of_origin: "",
      lga_of_origin: "", address: "", qualification: "", years_of_experience: 0, cluster_ref: "", cover_letter: "",
    },
  });

  const tooBig = (f: File) => f.size > MAX_MB * 1024 * 1024;

  const submit = async (v: FormData) => {
    if (!cv) {
      setCvError("Please attach your CV.");
      return;
    }
    const fd = new FormData();
    Object.entries(v).forEach(([k, val]) => {
      if (val !== undefined && val !== null && String(val).trim() !== "") fd.append(k, String(val).trim());
    });
    fd.append("cv", cv);
    docs.forEach((d) => fd.append("documents", d));
    setSaving(true);
    try {
      const res = await Axios.post(`public/adhoc/${ad.id}/apply/`, fd, { headers: { "Content-Type": "multipart/form-data" } });
      onDone(res.data?.data);
      window.scrollTo({ top: 0 });
    } catch (e: any) {
      toast.error(e?.response?.data?.message || "Your application could not be submitted. Please try again.");
      setSaving(false);
    }
  };

  return (
    <PublicCard className="mt-6">
      <div className="mb-6 border-b pb-4">
        <h2 className="text-xl font-bold text-gray-900">Apply: {title}</h2>
        <p className="text-sm text-gray-600">Fields marked * are required.</p>
      </div>
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-8" noValidate>
          <fieldset className="space-y-4">
            <legend className="mb-2 text-base font-semibold text-gray-900">Personal details</legend>
            <div className="grid gap-4 md:grid-cols-2">
              <FormInput label="Surname" name="surname" required />
              <FormInput label="Other names" name="other_names" required />
              <FormInput label="E-mail address" name="email" type="email" required />
              <FormInput label="Phone number" name="phone_number" type="tel" placeholder="08031234567" required />
              <FormSelect label="Gender" name="gender" required options={[{ label: "Male", value: "MALE" }, { label: "Female", value: "FEMALE" }]} />
              <FormInput label="Date of birth" name="date_of_birth" type="date" required />
              <FormSelect label="State of origin" name="state_of_origin" required options={nigeriaStates.map((s) => ({ label: s, value: s }))} />
              <FormInput label="LGA of origin" name="lga_of_origin" />
            </div>
            <FormTextArea label="Residential address" name="address" rows={2} required />
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-2 text-base font-semibold text-gray-900">Qualification and experience</legend>
            <div className="grid gap-4 md:grid-cols-2">
              <FormInput label="Highest qualification" name="qualification" placeholder="e.g. B.Sc Public Health" required />
              <FormInput label="Years of relevant experience" name="years_of_experience" type="number" min={0} required />
            </div>
            {clusters.length > 0 && (
              <FormSelect
                label={`Preferred cluster (${ad.location})`}
                name="cluster_ref"
                placeholder="No preference"
                options={clusters.map((c) => ({ label: c.name, value: c.id }))}
              />
            )}
            <FormTextArea label="Why are you suitable for this role? (optional)" name="cover_letter" rows={4} />
          </fieldset>

          <fieldset className="space-y-4">
            <legend className="mb-2 text-base font-semibold text-gray-900">Documents</legend>
            <div>
              <p className="mb-2 text-sm font-medium text-gray-700">CV *</p>
              {cv ? (
                <FileRow file={cv} onRemove={() => setCv(null)} />
              ) : (
                <Button type="button" variant="outline" onClick={() => cvInput.current?.click()}>
                  <Upload className="mr-2 h-4 w-4" /> Attach CV
                </Button>
              )}
              <input
                ref={cvInput}
                type="file"
                hidden
                accept=".pdf,.doc,.docx"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  if (tooBig(f)) return setCvError(`The CV is larger than ${MAX_MB} MB.`);
                  setCvError("");
                  setCv(f);
                }}
              />
              {cvError && <p className="mt-1 text-sm text-red-600">{cvError}</p>}
            </div>
            <div>
              <p className="mb-2 text-sm font-medium text-gray-700">Certificates and other documents (optional)</p>
              <div className="space-y-2">
                {docs.map((d, i) => (
                  <FileRow key={`${d.name}-${i}`} file={d} onRemove={() => setDocs((x) => x.filter((_, j) => j !== i))} />
                ))}
              </div>
              <Button type="button" variant="outline" className="mt-2" onClick={() => docInput.current?.click()}>
                <Upload className="mr-2 h-4 w-4" /> Add documents
              </Button>
              <input
                ref={docInput}
                type="file"
                hidden
                multiple
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                onChange={(e) => {
                  const files = Array.from(e.target.files ?? []);
                  e.target.value = "";
                  const big = files.filter(tooBig);
                  if (big.length) toast.error(`${big.map((f) => f.name).join(", ")} is larger than ${MAX_MB} MB.`);
                  setDocs((x) => [...x, ...files.filter((f) => !tooBig(f))]);
                }}
              />
              <p className="mt-1 text-xs text-gray-500">PDF, Word, JPG or PNG, up to {MAX_MB} MB each.</p>
            </div>
          </fieldset>

          <p className="rounded-md bg-gray-50 p-3 text-xs text-gray-600">
            By submitting, you confirm the information is true. AHNi does not charge any fee at any stage of recruitment.
          </p>

          <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:justify-end">
            <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
              Back to the advert
            </Button>
            <Button type="submit" size="lg" disabled={saving}>
              {saving ? "Submitting…" : "Submit application"}
            </Button>
          </div>
        </form>
      </FormProvider>
    </PublicCard>
  );
}

function FileRow({ file, onRemove }: { file: File; onRemove: () => void }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-md border bg-gray-50 px-3 py-2">
      <div className="flex min-w-0 items-center gap-2">
        <FileText className="h-4 w-4 shrink-0 text-gray-500" />
        <span className="truncate text-sm text-gray-800">{file.name}</span>
        <span className="shrink-0 text-xs text-gray-500">{(file.size / 1024 / 1024).toFixed(1)} MB</span>
      </div>
      <button type="button" onClick={onRemove} aria-label={`Remove ${file.name}`} className="text-gray-400 hover:text-red-600">
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
