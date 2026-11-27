"use client";

export const dynamic = "force-dynamic";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import Axios from "@/constants/api_management/MyHttpHelper";
import { AxiosError } from "axios";
import Link from "next/link";
import { format } from "date-fns";
import {
  CalendarDays,
  Mail,
  Upload,
  FileText,
  MapPin,
  Clock,
  Users,
  Briefcase,
  FolderKanban,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";
import { toast } from "sonner";
import { AHNI_NAME, PublicCard, PublicLoading, PublicMessage, PublicShell } from "@/components/public/PublicShell";
import { ApplicationFormFields } from "./ApplicationForm";

interface JobAdvertisement {
  id: string;
  title?: string;
  position?: { name: string; id: string } | string;
  contract_type?: string;
  position_type?: string;
  position_category?: string;
  project_tag?: string;
  number_of_positions?: number;
  locations?: Array<{ name: string }> | string;
  role_description?: string;
  education_requirements?: string;
  professional_certifications?: string;
  experience_years_min?: number;
  experience_requirements?: string;
  donor_experience?: string;
  technical_skills?: string;
  soft_skills?: string;
  location_context_requirement?: string;
  organization_name?: string;
  organization_background?: string;
  project_name?: string;
  project_duration?: string;
  project_location?: string;
  project_objectives?: string;
  project_scope?: string;
  donor_name?: string;
  application_deadline?: string;
  /** From the backend: published and not past the deadline */
  is_active?: boolean;
  application_email?: string;
  application_method?: string;
  application_instructions?: string;
  subject_line_format?: string;
  equal_opportunity_statement?: string;
  disclaimer?: string;
  shortlist_notification?: string;
  background?: string;
  is_published?: boolean;
  status?: string;
}

// Helper function to get position name
const getPositionName = (ad: JobAdvertisement): string => {
  if (ad.title) return ad.title;
  if (ad.position) {
    if (typeof ad.position === 'object' && ad.position.name) {
      return ad.position.name;
    }
    if (typeof ad.position === 'string') return ad.position;
  }
  return "Position Not Set";
};

// Helper function to get location name
const getLocationName = (ad: JobAdvertisement): string => {
  if (ad.locations) {
    if (Array.isArray(ad.locations) && ad.locations.length > 0) {
      return ad.locations.map(loc => loc.name || 'Unknown').join(', ');
    }
    if (typeof ad.locations === 'string') return ad.locations;
  }
  return "Not specified";
};

// Adverts store the old e-mail-only wording by default ("…as a single MS Word document",
// "Only applications sent electronically (i.e., by e-mail)… will be considered"),
// which contradicts the Apply Online button. Show wording that covers both routes;
// custom wording written by HR is shown as-is.
const isLegacyInstruction = (t?: string) =>
  !t || /^interested and qualified candidates should forward/i.test(t.trim());
const applicationInstructions = (t?: string) =>
  isLegacyInstruction(t)
    ? "Apply online using the Apply Online button below (attach your CV and a suitability statement), or e-mail your suitability statement and CV as a single document to:"
    : t;
const emailSubjectNote = (t?: string) =>
  !t || /^only applications sent electronically/i.test(t.trim())
    ? "If you apply by e-mail, put the JOB TITLE and LOCATION in the subject line. Only shortlisted candidates will be contacted."
    : t;

export default function JobAdvertisementPage() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;

  const [showApplicationForm, setShowApplicationForm] = useState(false);
  // Set once the application is in; holds the tracking reference the API returns (if any).
  const [applicationDone, setApplicationDone] = useState<{ reference?: string; email: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    // Applicant Information
    surname: "",
    firstName: "",
    middleName: "",
    homeAddress: "",
    phone: "",
    email: "",
    positionAppliedFor: "",
    positionLocation: "",
    currentPosition: "",
    currentEmployer: "",
    nigerianCitizen: "",
    authorizedToWork: "",
    workedForAhni: "",
    workedForAhniWhen: "",

    // Reference 1
    ref1Title: "",
    ref1Name: "",
    ref1Phone: "",
    ref1Email: "",
    ref1Position: "",
    ref1Employer: "",

    // Reference 2
    ref2Title: "",
    ref2Name: "",
    ref2Phone: "",
    ref2Email: "",
    ref2Position: "",
    ref2Employer: "",

    // Reference 3
    ref3Title: "",
    ref3Name: "",
    ref3Phone: "",
    ref3Email: "",
    ref3Position: "",
    ref3Employer: "",

    // HR Contact
    hrTitle: "",
    hrName: "",
    hrPhone: "",
    hrEmail: "",
    hrPosition: "",
    hrEmployer: "",

    // Files
    coverLetter: null as File | null,
    resume: null as File | null,
  });

  const { data, isLoading, error } = useQuery({
    queryKey: ["job-advertisement-public", id],
    queryFn: async () => {
      try {
        const response = await Axios.get(`hr/jobs/advertisements/public/${id}/`);
        // The response has nested structure: response.data.data.data
        // response.data = { status: "success", message: "...", data: { status: true, message: "...", data: {...} } }
        console.log("API Response:", response.data);
        return response.data;
      } catch (error) {
        const axiosError = error as AxiosError;
        console.error("API Error:", error);
        throw new Error("Sorry: " + (axiosError.response?.data as any)?.message);
      }
    },
    enabled: !!id,
    refetchOnWindowFocus: false,
  });

  console.log("Query data:", data);
  console.log("Query error:", error);

  const handleSubmitApplication = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validate required fields
    if (!formData.surname || !formData.firstName || !formData.email || !formData.phone ||
        !formData.homeAddress || !formData.nigerianCitizen) {
      toast.error("Please fill in all required fields");
      return;
    }

    // Validate at least one reference
    if (!formData.ref1Name || !formData.ref1Email || !formData.ref1Phone) {
      toast.error("Please provide at least one professional reference");
      return;
    }

    setIsSubmitting(true);

    try {
      const submitData = new FormData();

      // Required fields matching backend API
      submitData.append("job_id", id || "");
      submitData.append("applicant_first_name", formData.firstName);
      submitData.append("applicant_last_name", formData.surname);
      submitData.append("applicant_middle_name", formData.middleName);
      submitData.append("applicant_email", formData.email);
      submitData.append("position_applied", formData.positionAppliedFor || getPositionName(ad));
      submitData.append("employment_type", "EXTERNAL");

      // Consolidate all additional information into application_notes
      const additionalInfo = {
        contact_information: {
          phone: formData.phone,
          home_address: formData.homeAddress,
        },
        position_details: {
          position_location: formData.positionLocation,
          current_position: formData.currentPosition,
          current_employer: formData.currentEmployer,
        },
        eligibility: {
          nigerian_citizen: formData.nigerianCitizen,
          authorized_to_work: formData.authorizedToWork,
          worked_for_ahni_before: formData.workedForAhni,
          worked_for_ahni_when: formData.workedForAhniWhen,
        },
        professional_references: [
          {
            referee_number: 1,
            title: formData.ref1Title,
            name: formData.ref1Name,
            phone: formData.ref1Phone,
            email: formData.ref1Email,
            position: formData.ref1Position,
            employer: formData.ref1Employer,
          },
          formData.ref2Name && {
            referee_number: 2,
            title: formData.ref2Title,
            name: formData.ref2Name,
            phone: formData.ref2Phone,
            email: formData.ref2Email,
            position: formData.ref2Position,
            employer: formData.ref2Employer,
          },
          formData.ref3Name && {
            referee_number: 3,
            title: formData.ref3Title,
            name: formData.ref3Name,
            phone: formData.ref3Phone,
            email: formData.ref3Email,
            position: formData.ref3Position,
            employer: formData.ref3Employer,
          },
        ].filter(Boolean),
        hr_contact: formData.hrName ? {
          title: formData.hrTitle,
          name: formData.hrName,
          phone: formData.hrPhone,
          email: formData.hrEmail,
          position: formData.hrPosition,
          employer: formData.hrEmployer,
        } : null,
      };

      submitData.append("application_notes", JSON.stringify(additionalInfo, null, 2));

      // Files (optional - backend doesn't require them)
      if (formData.coverLetter) {
        submitData.append("cover_letter", formData.coverLetter);
      }
      if (formData.resume) {
        submitData.append("resume", formData.resume);
      }

      const response = await Axios.post("public/hr/jobs/apply/", submitData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
      });

      // The API answers 201 with {message, data} (no `status` key), so the old check
      // never matched: no confirmation was shown and the form stayed filled in.
      if (response.status >= 200 && response.status < 300) {
        toast.success("Application submitted successfully! We'll contact you soon.");
        setApplicationDone({ reference: response.data?.data?.reference, email: formData.email });
        window.scrollTo({ top: 0 });
        setFormData({
          surname: "",
          firstName: "",
          middleName: "",
          homeAddress: "",
          phone: "",
          email: "",
          positionAppliedFor: "",
          positionLocation: "",
          currentPosition: "",
          currentEmployer: "",
          nigerianCitizen: "",
          authorizedToWork: "",
          workedForAhni: "",
          workedForAhniWhen: "",
          ref1Title: "",
          ref1Name: "",
          ref1Phone: "",
          ref1Email: "",
          ref1Position: "",
          ref1Employer: "",
          ref2Title: "",
          ref2Name: "",
          ref2Phone: "",
          ref2Email: "",
          ref2Position: "",
          ref2Employer: "",
          ref3Title: "",
          ref3Name: "",
          ref3Phone: "",
          ref3Email: "",
          ref3Position: "",
          ref3Employer: "",
          hrTitle: "",
          hrName: "",
          hrPhone: "",
          hrEmail: "",
          hrPosition: "",
          hrEmployer: "",
          coverLetter: null,
          resume: null,
        });
        setShowApplicationForm(false);
      } else {
        toast.error(response.data.message || "Failed to submit application");
      }
    } catch (error) {
      console.error("Application submission error:", error);
      toast.error("Failed to submit application. Please try again or email us directly.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <PublicShell>
        <PublicLoading />
      </PublicShell>
    );
  }

  // The response is: { status: "success", data: { status: true, data: {...} } }
  // So we need to access: data.data.data
  if (error || !data?.data?.data) {
    return (
      <PublicShell>
        <PublicMessage
          title="Job advertisement not found"
          message="The position you are looking for could not be found. It may have been withdrawn or the link may be incomplete."
        />
      </PublicShell>
    );
  }

  const ad = data.data.data;

  // Default values
  const orgName = ad.organization_name || AHNI_NAME;
  const orgBackground = ad.organization_background || "Achieving Health Nigeria Initiative (AHNi) is an indigenous non-governmental organization that promotes socio-economic development by supporting a broad range of global health interventions, education, and economic initiatives in Nigeria. AHNi is an organization with robust interest in advancing the collective goals of the people and communities served. AHNi currently has its headquarters in Abuja, Nigeria.";
  const projectName = ad.project_name;
  const projectDuration = ad.project_duration;
  const projectLocation = ad.project_location;
  const projectObjectives = ad.project_objectives;
  const projectScope = ad.project_scope;
  const applicationDeadline = ad.application_deadline;
  const applicationEmail = ad.application_email || "careers@ahnigeria.org.ng";
  const equalOpportunity = ad.equal_opportunity_statement || "AHNi is an Equal Opportunity Employer.";
  const disclaimer = ad.disclaimer || "AHNi does not charge Candidates a fee for a test or interview";
  const positionName = getPositionName(ad);
  // Codes like FULL_TIME / STAFF read as words
  const words = (v?: string | null) =>
    v ? v.replace(/_/g, ' ').toLowerCase().replace(/^./, (c: string) => c.toUpperCase()) : '';
  const contractLabel = words(ad.contract_type) || 'Fixed term';
  const deadlineLabel = applicationDeadline ? format(new Date(applicationDeadline), "EEEE, d MMMM yyyy") : null;

  const requirements: string[] = [
    ad.education_requirements,
    ad.professional_certifications,
    Number(ad.experience_years_min) > 0
      ? `Minimum of ${ad.experience_years_min} years relevant experience${ad.experience_requirements ? ` ${ad.experience_requirements}` : ""}`
      : "",
    ad.donor_experience ? `Demonstrated experience working on ${ad.donor_experience}.` : "",
    ad.technical_skills,
    ad.soft_skills,
    ad.location_context_requirement,
  ].filter(Boolean) as string[];

  if (applicationDone) {
    return (
      <PublicShell>
        <PublicMessage
          tone="success"
          title="Thank you, your application has been received"
          message={
            <>
              Your application for <b>{positionName}</b> has been submitted
              {applicationDone.email ? <> and a confirmation will be sent to <b>{applicationDone.email}</b></> : null}.
            </>
          }
          action={applicationDone.reference ? { label: "Track your application", href: "/opportunities/track" } : undefined}
        >
          {applicationDone.reference && (
            <div className="mx-auto mt-5 max-w-sm rounded-lg border border-primary/30 bg-primary/5 p-4">
              <p className="text-xs uppercase tracking-wide text-gray-500">Your application reference</p>
              <p className="mt-1 font-mono text-2xl font-bold text-gray-900">{applicationDone.reference}</p>
              <p className="mt-1 text-xs text-gray-500">Please keep it and quote it if you contact AHNi HR.</p>
            </div>
          )}
          {applicationDone.reference && (
            <p className="mt-4 text-sm text-gray-600">
              You can check the progress of your application at{" "}
              <Link href="/opportunities/track" className="text-primary hover:underline">/opportunities/track</Link>{" "}
              using your e-mail address and this reference.
            </p>
          )}
          <p className="mt-4 text-sm text-gray-600">
            We&apos;ll review it and only shortlisted candidates will be contacted by e-mail. Please keep an eye on your
            inbox (and spam folder).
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

      {/* Job summary */}
      <PublicCard>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary">Job vacancy</Badge>
          {ad.is_active === false && <Badge variant="outline" className="border-gray-300 text-gray-600">Closed</Badge>}
        </div>
        <h1 className="mt-3 text-2xl font-bold text-gray-900 sm:text-3xl">{positionName}</h1>
        <p className="mt-1 text-gray-600">{orgName}</p>

        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <Fact icon={MapPin} label="Location(s)" value={getLocationName(ad)} />
          <Fact icon={CalendarDays} label="Apply by" value={deadlineLabel ?? "Rolling basis"} />
          <Fact icon={Clock} label="Contract" value={contractLabel} />
          <Fact icon={Users} label="Positions" value={ad.number_of_positions || 1} />
          <Fact icon={Briefcase} label="Type" value={[ad.position_type, ad.position_category].filter(Boolean).map((v: string) => words(v)).join(" · ")} />
          <Fact icon={FolderKanban} label="Project" value={ad.project_tag} />
        </div>
      </PublicCard>

      {/* Advert body */}
      <PublicCard className="mt-6 space-y-6">
        <div>
          <h2 className="mb-2 text-lg font-semibold text-gray-900">About {orgName}</h2>
          <p className="whitespace-pre-line leading-relaxed text-gray-700">{orgBackground}</p>
        </div>

        {projectName && (
          <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
            <h2 className="mb-2 text-lg font-semibold text-gray-900">Project context</h2>
            <p className="leading-relaxed text-gray-700">
              {orgName} is proposing to implement a {projectDuration} {projectName}
              {projectLocation && ` in ${projectLocation}`}.
              {projectObjectives && ` ${projectObjectives}`}
            </p>
            {projectScope && (
              <p className="mt-3 whitespace-pre-line leading-relaxed text-gray-700">{projectScope}</p>
            )}
          </div>
        )}

        {(ad.role_description || ad.background) && (
          <div>
            <h2 className="mb-2 text-lg font-semibold text-gray-900">Role description</h2>
            <p className="whitespace-pre-line leading-relaxed text-gray-700">{ad.role_description || ad.background}</p>
          </div>
        )}

        {/* Requirements (hidden when the advert lists none, instead of an empty heading) */}
        {requirements.length > 0 && (
          <div>
            <h2 className="mb-2 text-lg font-semibold text-gray-900">Minimum requirements</h2>
            <ul className="space-y-2">
              {requirements.map((r, i) => (
                <li key={i} className="flex gap-3">
                  <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                  <span className="text-gray-700">{r}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </PublicCard>

      {/* Application section */}
      <PublicCard className="mt-6">
        <div id="apply-section" />
        {!showApplicationForm ? (
          <div className="space-y-5">
            <h2 className="text-lg font-semibold text-gray-900">How to apply</h2>
            <p className="leading-relaxed text-gray-700">{applicationInstructions(ad.application_instructions)}</p>

            <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
              <p className="mb-1 font-medium text-gray-900">{positionName}</p>
              <div className="flex items-center gap-2">
                <Mail className="h-4 w-4 shrink-0 text-primary" />
                <a
                  href={`mailto:${applicationEmail}?subject=Application for ${positionName}`}
                  className="break-all font-medium text-primary hover:underline"
                >
                  {applicationEmail}
                </a>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <CalendarDays className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
              <div>
                <p className="text-xs uppercase tracking-wide text-gray-500">Application deadline</p>
                <p className="font-medium text-gray-900">
                  {deadlineLabel ?? "Applications will be received and reviewed on a rolling basis"}
                </p>
              </div>
            </div>

            <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm leading-relaxed text-gray-700">
              <strong>Important:</strong> {emailSubjectNote(ad.subject_line_format)}
            </div>

            {ad.shortlist_notification && !/short-?listed candidates will be contacted/i.test(ad.shortlist_notification) && (
              <p className="text-sm text-gray-600">{ad.shortlist_notification}</p>
            )}

            {ad.is_active === false ? (
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-5 text-center">
                <p className="font-semibold text-gray-900">Applications for this position are closed.</p>
                <p className="mt-1 text-sm text-gray-600">Thank you for your interest in AHNi. Please check back for future vacancies.</p>
              </div>
            ) : (
              <div className="flex flex-col gap-3 border-t pt-5 sm:flex-row sm:justify-end">
                <Button
                  size="lg"
                  variant="outline"
                  onClick={() => {
                    window.location.href = `mailto:${applicationEmail}?subject=Application for ${positionName}`;
                  }}
                >
                  <Mail className="mr-2 h-4 w-4" />
                  Apply by e-mail
                </Button>
                <Button size="lg" onClick={() => setShowApplicationForm(true)}>
                  <FileText className="mr-2 h-4 w-4" />
                  Apply online
                </Button>
              </div>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmitApplication}>
            <div className="mb-6 border-b pb-4">
              <h2 className="text-xl font-bold text-gray-900">Apply: {positionName}</h2>
              <p className="text-sm text-gray-600">Fields marked * are required.</p>
            </div>

            {/* Comprehensive Employment Application Form */}
            <ApplicationFormFields formData={formData} setFormData={setFormData} positionName={positionName} />

            <p className="mt-8 rounded-md bg-gray-50 p-3 text-xs text-gray-600">
              By submitting, you confirm the information is true. AHNi does not charge any fee at any stage of recruitment.
            </p>

            {/* Submit and Cancel Buttons */}
            <div className="mt-6 flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={() => setShowApplicationForm(false)} disabled={isSubmitting}>
                Back to the advert
              </Button>
              <Button type="submit" size="lg" disabled={isSubmitting}>
                {isSubmitting ? (
                  "Submitting…"
                ) : (
                  <>
                    <Upload className="mr-2 h-4 w-4" />
                    Submit application
                  </>
                )}
              </Button>
            </div>
          </form>
        )}
      </PublicCard>

      {/* Advert statements */}
      <div className="mt-6 space-y-1 text-center text-sm text-gray-600">
        <p className="font-medium text-gray-900">{equalOpportunity}</p>
        {disclaimer && !/fee/i.test(disclaimer) && (
          <p>
            <strong>Disclaimer:</strong> {disclaimer}
          </p>
        )}
      </div>
    </PublicShell>
  );
}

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
