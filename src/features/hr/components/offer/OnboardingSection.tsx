"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { CheckCircle2, ClipboardEdit, Copy, FileSignature, Mail, Send, Undo2, UserCheck } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import {
  PipelineCandidate,
  useApproveOnboarding,
  useConfigOptions,
  useReturnOnboarding,
  useSendOnboarding,
} from "@/features/hr/controllers/offerPipelineController";
import { formatDateTime } from "./stages";
import TermsDocument, { TermsSummary } from "./TermsDocument";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="space-y-3">
    <h3 className="border-b pb-1 font-semibold">{title}</h3>
    {children}
  </section>
);

const KV = ({ label, value }: { label: string; value?: React.ReactNode }) =>
  value ? (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  ) : null;

const yn = (v?: string) => (v === "YES" ? "Yes" : v === "NO" ? "No" : v);

/** Terms, onboarding form review, approval (staff record) and account status. */
const OnboardingSection = ({ c }: { c: PipelineCandidate }) => {
  const ob = c.onboarding;
  const send = useSendOnboarding();
  const sendBack = useReturnOnboarding();
  const approve = useApproveOnboarding();
  const [returning, setReturning] = useState(false);
  const [showTerms, setShowTerms] = useState(false);
  const [note, setNote] = useState("");
  const reviewing = c.status === "ONBOARDING_SUBMITTED";
  const positions = useConfigOptions("positions", reviewing);
  const departments = useConfigOptions("departments", reviewing);
  const locations = useConfigOptions("locations", reviewing);
  const grades = useConfigOptions("grade", reviewing);
  const levels = useConfigOptions("level", reviewing);
  const [job, setJob] = useState({ designation: "", department: "", location: "", grade: "", level: "", date_of_hire: "" });

  useEffect(() => {
    if (ob?.suggested_job) setJob((j) => ({ ...j, ...ob.suggested_job, department: j.department }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [c.id, c.status]);

  if (!ob) return null;
  const d = ob.onboarding_data || {};

  const select = (key: keyof typeof job, label: string, opts: { id: string; name: string }[], required = false) => (
    <div className="space-y-1.5">
      <Label htmlFor={`job-${key}`}>
        {label}
        {required && " *"}
      </Label>
      <select
        id={`job-${key}`}
        className="h-10 w-full rounded-md border bg-white px-2 text-sm"
        value={job[key]}
        onChange={(e) => setJob({ ...job, [key]: e.target.value })}
      >
        <option value="">{required ? "Choose…" : "—"}</option>
        {opts.map((o) => (
          <option key={o.id} value={o.id}>
            {o.name}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="space-y-6">
      {c.status === "OFFER_ACCEPTED" && (
        <Section title="Next step: terms & conditions and onboarding form">
          <p className="text-sm text-muted-foreground">
            The new staff member gets one link: they accept AHNi&apos;s terms and conditions, then fill the onboarding
            form (salary account, pension, emergency contacts, beneficiaries, qualifications, photo and signature).
          </p>
          <Button onClick={() => send.mutate({ id: c.id })} disabled={send.isPending}>
            <Send className="mr-2 h-4 w-4" /> {send.isPending ? "Sending…" : "Send terms & onboarding form"}
          </Button>
        </Section>
      )}

      {c.status === "ONBOARDING" && (
        <Section title="Waiting for the new staff member">
          <p className="text-sm text-muted-foreground">
            Sent {formatDateTime(ob.onboarding_sent_at)}.{" "}
            {ob.terms_accepted_at
              ? `Terms accepted ${formatDateTime(ob.terms_accepted_at)}; onboarding form not submitted yet.`
              : "Terms not accepted yet."}
          </p>
          {ob.onboarding_return_note && (
            <p className="rounded bg-amber-50 p-2 text-sm text-amber-900">Sent back: {ob.onboarding_return_note}</p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => send.mutate({ id: c.id })} disabled={send.isPending}>
              <Mail className="mr-2 h-4 w-4" /> Send the link again
            </Button>
            {ob.onboarding_link && (
              <Button
                variant="ghost"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(ob.onboarding_link || "");
                    toast.success("Link copied. Share it only with the new staff member.");
                  } catch {
                    toast.error("Couldn't copy the link");
                  }
                }}
              >
                <Copy className="mr-2 h-4 w-4" /> Copy link
              </Button>
            )}
            <Button variant="outline" asChild>
              <Link href={`/dashboard/hr/onboarding/fill/${c.id}/onboarding`}>
                <ClipboardEdit className="mr-2 h-4 w-4" />{" "}
                {ob.terms_accepted_at ? "Fill in the onboarding form for them" : "Record terms & fill in for them"}
              </Link>
            </Button>
          </div>
        </Section>
      )}

      {ob.terms_accepted_at && (
        <Section title="Terms and conditions">
          <p className="flex items-center gap-1 text-sm">
            <FileSignature className="h-4 w-4 text-green-700" />
            Accepted <b>{ob.terms_title} v{ob.terms_version}</b> by {ob.terms_accepted_name} on {formatDateTime(ob.terms_accepted_at)}
            {ob.terms_accepted_ip ? ` (from ${ob.terms_accepted_ip})` : ""}.
          </p>
          <Button variant="outline" size="sm" onClick={() => setShowTerms(true)}>
            View the terms accepted (v{ob.terms_version})
          </Button>
          <Dialog open={showTerms} onOpenChange={setShowTerms}>
            <DialogContent className="max-h-[90vh] max-w-5xl overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  Terms accepted by {c.applicant_name} on {formatDateTime(ob.terms_accepted_at)}
                </DialogTitle>
              </DialogHeader>
              {ob.terms_document ? (
                <>
                  <TermsSummary doc={ob.terms_document} />
                  <TermsDocument doc={ob.terms_document} />
                </>
              ) : (
                <ol className="list-decimal space-y-1 pl-5 text-sm">
                  {ob.terms_conditions.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ol>
              )}
              <p className="border-t pt-3 text-sm">
                Accepted by <b>{ob.terms_accepted_name}</b> · {formatDateTime(ob.terms_accepted_at)}
                {ob.terms_accepted_ip ? ` · ${ob.terms_accepted_ip}` : ""}
              </p>
            </DialogContent>
          </Dialog>
        </Section>
      )}

      {ob.onboarding_submitted_at && (
        <Section title={`Onboarding form (submitted ${formatDateTime(ob.onboarding_submitted_at)})`}>
          <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <KV label="Legal name" value={[d.personal?.legal_firstname, d.personal?.legal_middlename, d.personal?.legal_lastname].filter(Boolean).join(" ")} />
            <KV label="Date of birth" value={d.personal?.date_of_birth} />
            <KV label="Marital status" value={d.personal?.marital_status} />
            <KV label="Phone" value={[d.personal?.phone_number, d.personal?.other_number].filter(Boolean).join(" / ")} />
            <KV label="Address" value={d.personal?.address} />
            <KV label="Salary account" value={d.bank ? `${d.bank.bank_name}${d.bank.branch_name ? `, ${d.bank.branch_name}` : ""} · ${d.bank.account_number} · ${d.bank.account_name}` : ""} />
            <KV
              label="Pension"
              value={d.pension?.has_existing_retirement_savings === "YES" ? `${d.pension.pfa_name} · ${d.pension.rsa_number}` : "No RSA yet – HR to help open one"}
            />
            <KV label="Uses own computer" value={yn(d.it?.own_computer)} />
          </dl>
          <div className="grid gap-3 text-sm sm:grid-cols-3">
            <div>
              <p className="text-muted-foreground">Emergency contacts</p>
              {(d.emergency_contacts || []).map((x: any, i: number) => (
                <p key={i}>
                  {x.name} ({x.relationship}) {x.mobile_phone}
                </p>
              ))}
            </div>
            <div>
              <p className="text-muted-foreground">Beneficiaries</p>
              {(d.beneficiaries || []).map((x: any, i: number) => (
                <p key={i}>
                  {x.name} ({x.relationship}) – {x.percentage_of_benefit}%
                </p>
              ))}
            </div>
            <div>
              <p className="text-muted-foreground">Qualifications</p>
              {(d.qualifications || []).map((x: any, i: number) => (
                <p key={i}>
                  {x.certificate_name}
                  {x.institution_name ? `, ${x.institution_name}` : ""} {x.year}
                </p>
              ))}
            </div>
          </div>
        </Section>
      )}

      {reviewing && (
        <Section title="Approve and create the staff record">
          <p className="text-sm text-muted-foreground">
            Confirm the job details. This creates the staff record with the bank, pension, contacts, beneficiaries and
            qualifications above. The ERP login is <b>not</b> created yet: IT creates the work e-mail and then the
            account from <b>New Staff Accounts</b>.
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            {select("designation", "Position", positions.data || [], true)}
            {select("department", "Department", departments.data || [], true)}
            {select("location", "Duty location", locations.data || [], true)}
            {select("grade", "Grade", grades.data || [])}
            {select("level", "Level", levels.data || [])}
            <div className="space-y-1.5">
              <Label htmlFor="job-hire">Resumption date *</Label>
              <Input id="job-hire" type="date" value={job.date_of_hire} onChange={(e) => setJob({ ...job, date_of_hire: e.target.value })} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => approve.mutate({ id: c.id, body: job })}
              disabled={!job.designation || !job.department || !job.location || !job.date_of_hire || approve.isPending}
            >
              <UserCheck className="mr-2 h-4 w-4" /> {approve.isPending ? "Creating…" : "Approve & create staff record"}
            </Button>
            <Button variant="outline" onClick={() => setReturning(!returning)}>
              <Undo2 className="mr-2 h-4 w-4" /> Send back for correction
            </Button>
          </div>
          {returning && (
            <div className="space-y-2">
              <Textarea rows={2} placeholder="What should they correct? e.g. The account name doesn't match your legal name." value={note} onChange={(e) => setNote(e.target.value)} />
              <Button
                variant="secondary"
                disabled={!note.trim() || sendBack.isPending}
                onClick={() => sendBack.mutate({ id: c.id, body: { note } }, { onSuccess: () => setReturning(false) })}
              >
                Send back
              </Button>
            </div>
          )}
        </Section>
      )}

      {c.status === "HIRED" && ob.staff && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-900">
          <p className="flex items-center gap-1 font-medium">
            <CheckCircle2 className="h-4 w-4" /> Staff record {ob.staff.serial_id_code} · resumes {ob.staff.date_of_hire}
          </p>
          <p>
            {ob.staff.account_created
              ? `ERP account created on the work e-mail ${ob.staff.work_email}.`
              : "Waiting for IT to create the work e-mail and ERP account (New Staff Accounts)."}
          </p>
        </div>
      )}
    </div>
  );
};

export default OnboardingSection;
