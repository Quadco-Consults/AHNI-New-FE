"use client";

/**
 * Internal vacancy details + staff application.
 * Staff apply with an up-to-date CV and a short suitability statement; their name and
 * email come from their account. The application is recorded as INTERNAL and their
 * supervisor gets an in-app notification.
 */

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, CalendarClock, CheckCircle2, FileText, MapPin, Users } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loading } from "@/components/Loading";
import { useApplyInternalVacancy, usePublishedJobAdvertisements } from "@/hooks/useJobAdvertisements";
import { AudienceBadge, DeadlineText, vacancyTitle } from "@/features/hr/components/vacancies/shared";

const MAX_MB = 5;
const ACCEPT = ".pdf,.doc,.docx";

function Section({ title, text }: { title: string; text?: string | null }) {
  if (!text || !String(text).trim()) return null;
  return (
    <section className="space-y-1.5">
      <h3 className="text-sm font-semibold text-gray-900">{title}</h3>
      <p className="whitespace-pre-line text-sm leading-relaxed text-gray-700">{text}</p>
    </section>
  );
}

function fileError(f: File | null, required: boolean) {
  if (!f) return required ? "Attach your CV." : null;
  if (!/\.(pdf|docx?)$/i.test(f.name)) return "Use a PDF or Word document.";
  if (f.size > MAX_MB * 1024 * 1024) return `File is larger than ${MAX_MB} MB.`;
  return null;
}

export default function VacancyDetailPage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const { data, isLoading } = usePublishedJobAdvertisements();
  const ad = useMemo(() => data?.data?.find(a => a.id === id), [data, id]);
  const apply = useApplyInternalVacancy();

  const [resume, setResume] = useState<File | null>(null);
  const [coverLetter, setCoverLetter] = useState<File | null>(null);
  const [statement, setStatement] = useState("");
  const [touched, setTouched] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const resumeRef = useRef<HTMLInputElement>(null);

  if (isLoading) return <Loading />;

  if (!ad) {
    return (
      <Card>
        <CardContent className="py-12 text-center">
          <p className="font-medium text-gray-900">This vacancy isn&apos;t available</p>
          <p className="mt-1 text-sm text-gray-500">It may have been withdrawn or isn&apos;t published yet.</p>
          <Button asChild variant="outline" className="mt-4">
            <Link href="/dashboard/global-hub/vacancies">Back to vacancies</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const alreadyApplied = ad.has_applied || submitted;
  const resumeErr = fileError(resume, true);
  const coverErr = fileError(coverLetter, false);
  const canSubmit = !resumeErr && !coverErr && statement.trim().length >= 20;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTouched(true);
    if (!canSubmit || !resume) return;
    try {
      await apply.mutateAsync({
        advertisementId: ad.id,
        resume,
        coverLetter,
        suitabilityStatement: statement.trim(),
      });
      setSubmitted(true);
      toast.success("Application submitted. HR will contact you about the next steps.");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data?.message ||
        "Couldn't submit your application. Please try again.";
      toast.error(msg);
    }
  };

  return (
    <div className="space-y-5">
      <Link href="/dashboard/global-hub/vacancies" className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-gray-900">
        <ArrowLeft className="h-4 w-4" aria-hidden /> All vacancies
      </Link>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{vacancyTitle(ad)}</h1>
          {ad.project_tag && <p className="text-sm text-gray-500">{ad.project_tag} project</p>}
        </div>
        <AudienceBadge ad={ad} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Job details */}
        <Card className="lg:col-span-2">
          <CardContent className="space-y-5 p-6">
            <ul className="grid gap-2 text-sm text-gray-700 sm:grid-cols-3">
              <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-gray-400" aria-hidden />{(ad.locations ?? []).map(l => l.name).join(", ") || "Location to be confirmed"}</li>
              <li className="flex items-center gap-2"><Users className="h-4 w-4 text-gray-400" aria-hidden />{ad.number_of_positions} position{ad.number_of_positions === 1 ? "" : "s"}</li>
              <li className="flex items-center gap-2"><CalendarClock className="h-4 w-4 text-gray-400" aria-hidden /><span><DeadlineText ad={ad} /></span></li>
            </ul>
            <Section title="About the role" text={ad.role_description || ad.background} />
            <Section title="Education" text={ad.education_requirements} />
            <Section title="Professional certifications" text={ad.professional_certifications} />
            <Section title="Experience" text={ad.experience_requirements} />
            <Section title="Technical skills" text={ad.technical_skills} />
            <Section title="Other skills" text={ad.soft_skills} />
            <Section title="Additional information" text={ad.any_other_info} />
          </CardContent>
        </Card>

        {/* Apply */}
        <Card className="h-fit">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Apply as a staff member</CardTitle>
          </CardHeader>
          <CardContent>
            {alreadyApplied ? (
              <div className="flex items-start gap-2 rounded-md bg-green-50 p-3 text-sm text-green-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                <span>You&apos;ve applied for this vacancy. HR will contact you about the next steps.</span>
              </div>
            ) : !ad.is_active ? (
              <p className="text-sm text-gray-600">Applications for this vacancy are closed.</p>
            ) : (
              <form onSubmit={submit} className="space-y-4" noValidate>
                <p className="text-xs text-gray-500">
                  Your name and email come from your AHNi account. Your supervisor will be informed that you applied.
                </p>

                <div className="space-y-1.5">
                  <Label htmlFor="resume">Up-to-date CV <span className="text-red-500">*</span></Label>
                  <input
                    ref={resumeRef}
                    id="resume"
                    type="file"
                    accept={ACCEPT}
                    onChange={e => setResume(e.target.files?.[0] ?? null)}
                    className="block h-auto min-h-10 w-full cursor-pointer rounded-md border border-gray-200 bg-white p-1.5 text-sm text-gray-700 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-1.5 file:text-sm hover:file:bg-gray-200"
                    aria-invalid={touched && !!resumeErr}
                    aria-describedby="resume-help"
                  />
                  <p id="resume-help" className={`text-xs ${touched && resumeErr ? "text-red-600" : "text-gray-500"}`}>
                    {touched && resumeErr ? resumeErr : `PDF or Word, up to ${MAX_MB} MB.`}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="statement">Suitability statement <span className="text-red-500">*</span></Label>
                  <Textarea
                    id="statement"
                    rows={6}
                    value={statement}
                    onChange={e => setStatement(e.target.value)}
                    placeholder="Why you're a good fit for this role — relevant experience, skills and results."
                    aria-invalid={touched && statement.trim().length < 20}
                  />
                  {touched && statement.trim().length < 20 && (
                    <p className="text-xs text-red-600">Write at least a few sentences (20+ characters).</p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="cover">Cover letter <span className="text-gray-400">(optional)</span></Label>
                  <input
                    id="cover"
                    type="file"
                    accept={ACCEPT}
                    onChange={e => setCoverLetter(e.target.files?.[0] ?? null)}
                    className="block h-auto min-h-10 w-full cursor-pointer rounded-md border border-gray-200 bg-white p-1.5 text-sm text-gray-700 file:mr-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-gray-100 file:px-3 file:py-1.5 file:text-sm hover:file:bg-gray-200"
                  />
                  {coverErr && <p className="text-xs text-red-600">{coverErr}</p>}
                </div>

                <Button type="submit" className="w-full" disabled={apply.isPending}>
                  <FileText className="mr-2 h-4 w-4" aria-hidden />
                  {apply.isPending ? "Submitting…" : "Submit application"}
                </Button>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
