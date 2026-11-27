"use client";

export const dynamic = "force-dynamic";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useForm, useFieldArray, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useGetPublicOpportunity } from "@/features/procurement/controllers/solicitationController";
import { useSubmitConsultantApplication, useUploadApplicationDocument } from "@/features/contracts-grants/controllers/publicApplicationController";
import Link from "next/link";
import FilePreview from "@/components/FilePreview";
import { PublicCard, PublicLoading, PublicMessage, PublicShell } from "@/components/public/PublicShell";
import { format, isValid } from "date-fns";
import {
  Calendar,
  Clock,
  MapPin,
  Users,
  Building2,
  Briefcase,
  Mail,
  AlertCircle,
  FileText,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import FormInput from "@/components/FormInput";
import FormSelect from "@/components/FormSelect";
import FormButton from "@/components/FormButton";
import { Label } from "@/components/ui/label";
import { countries } from "@/constants/countries";
import { toast } from "sonner";
import { PlusCircle, Upload, Trash2, X } from "lucide-react";
import { useState as useReactState } from "react";

// Application form schema
const ApplicationFormSchema = z.object({
  name: z.string().min(1, "Name is required"),
  email: z.string().email("Valid email is required"),
  phone_number: z.string().min(1, "Phone number is required"),
  position_under_contract: z.string().min(1, "Position is required"),
  place_of_birth: z.string().min(1, "Place of birth is required"),
  citizenship: z.string().min(1, "Citizenship is required"),
  date_of_birth: z.string().min(1, "Date of birth is required"),
  start_duration_date: z.string().min(1, "Start date is required"),
  end_duration_date: z.string().min(1, "End date is required"),
  education: z.array(z.object({
    name: z.string().min(1, "Institution name is required"),
    location: z.string().min(1, "Location is required"),
    major: z.string().min(1, "Major is required"),
    degree: z.string().min(1, "Degree is required"),
    date: z.string().min(1, "Date is required"),
  })).min(1, "At least one education entry is required"),
  language_proficiency: z.array(z.object({
    language: z.string().min(1, "Language is required"),
    proficiency_speaking: z.string().min(1, "Speaking proficiency is required"),
    proficiency_reading: z.string().min(1, "Reading proficiency is required"),
  })).min(1, "At least one language entry is required"),
  employment_history: z.array(z.object({
    position_title: z.string().min(1, "Position title is required"),
    employer_name: z.string().min(1, "Employer name is required"),
    employer_telephone: z.string().min(1, "Employer telephone is required"),
    from: z.string().min(1, "Start date is required"),
    to: z.string().min(1, "End date is required"),
  })).min(1, "At least one employment entry is required"),
  special_consultant_services: z.array(z.object({
    services_performed: z.string().min(1, "Services performed is required"),
    employer_name: z.string().min(1, "Employer name is required"),
    employer_telephone: z.string().min(1, "Employer telephone is required"),
    from: z.string().min(1, "Start date is required"),
    to: z.string().min(1, "End date is required"),
  })),
  referees: z.array(z.object({
    name: z.string().min(1, "Referee name is required"),
    email: z.string().email("Valid email is required"),
    phone_number: z.string().min(1, "Phone number is required"),
  })).min(1, "At least one referee is required"),
});

type ApplicationFormData = z.infer<typeof ApplicationFormSchema>;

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

export default function ConsultantJobDetailsPage() {
  const params = useParams();
  const id = Array.isArray(params?.id) ? params?.id[0] : params?.id;
  const [showApplicationForm, setShowApplicationForm] = useState(false);

  const { data, isLoading, error } = useGetPublicOpportunity(id as string);
  const submitApplication = useSubmitConsultantApplication(id as string);
  const uploadDocument = useUploadApplicationDocument();

  if (isLoading) {
    return (
      <PublicShell>
        <PublicLoading />
      </PublicShell>
    );
  }

  if (error || !data?.data) {
    return (
      <PublicShell>
        <PublicMessage
          title="Consultant position not found"
          message="The consultant position you are looking for could not be found. It may have been withdrawn or the link may be incomplete."
        />
      </PublicShell>
    );
  }

  const opportunity = data.data;

  // Format dates
  const formatDate = (dateString: string) => {
    if (!dateString) return "Not specified";
    const date = new Date(dateString);
    return isValid(date) ? format(date, "MMM dd, yyyy") : "Invalid date";
  };

  // Extract location info
  const getLocationDisplay = () => {
    if (opportunity.locations && Array.isArray(opportunity.locations) && opportunity.locations.length > 0) {
      return opportunity.locations.map((loc: any) => loc.name || loc.city || "Unknown").join(", ");
    }
    if (opportunity.location) {
      return opportunity.location;
    }
    return "Remote/Flexible";
  };

  // Get duration display
  const getDurationDisplay = () => {
    if (opportunity.duration) {
      return `${opportunity.duration} months with possibility of extension`;
    }
    if (opportunity.start_date && opportunity.end_date) {
      const start = new Date(opportunity.start_date);
      const end = new Date(opportunity.end_date);
      const months = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24 * 30));
      return `${months} months`;
    }
    return "Duration to be discussed";
  };

  // Application Form Component
  const ApplicationForm = () => {
    const form = useForm<ApplicationFormData>({
      resolver: zodResolver(ApplicationFormSchema),
      defaultValues: {
        name: "",
        email: "",
        phone_number: "",
        position_under_contract: opportunity.title || "",
        place_of_birth: "",
        citizenship: "",
        date_of_birth: "",
        start_duration_date: opportunity.start_date || opportunity.commencement_date || "",
        end_duration_date: opportunity.end_date || "",
        education: [{ name: "", location: "", major: "", degree: "", date: "" }],
        language_proficiency: [{ language: "", proficiency_speaking: "", proficiency_reading: "" }],
        employment_history: [{ position_title: "", employer_name: "", employer_telephone: "", from: "", to: "" }],
        special_consultant_services: [{ services_performed: "", employer_name: "", employer_telephone: "", from: "", to: "" }],
        referees: [{ name: "", email: "", phone_number: "" }],
      },
    });

    const {
      fields: educationFields,
      append: appendEducation,
      remove: removeEducation,
    } = useFieldArray({
      name: "education",
      control: form.control,
    });

    const {
      fields: languageFields,
      append: appendLanguage,
      remove: removeLanguage,
    } = useFieldArray({
      name: "language_proficiency",
      control: form.control,
    });

    const {
      fields: employmentFields,
      append: appendEmployment,
      remove: removeEmployment,
    } = useFieldArray({
      name: "employment_history",
      control: form.control,
    });

    const {
      fields: serviceFields,
      append: appendService,
      remove: removeService,
    } = useFieldArray({
      name: "special_consultant_services",
      control: form.control,
    });

    const {
      fields: refereeFields,
      append: appendReferee,
      remove: removeReferee,
    } = useFieldArray({
      name: "referees",
      control: form.control,
    });

    const [documents, setDocuments] = useReactState<File[]>([]);

    const countryOptions = countries.map(({ name }) => ({
      label: name,
      value: name,
    }));

    const onSubmit = async (data: ApplicationFormData) => {
      try {
        // Transform form data to match API expectations
        const applicationData = {
          name: data.name,
          email: data.email,
          phone_number: data.phone_number,
          type: "CONSULTANT" as const,
          place_of_birth: data.place_of_birth,
          citizenship: data.citizenship,
          start_duration_date: data.start_duration_date,
          end_duration_date: data.end_duration_date,
          education: data.education.map((edu) => ({
            institution: edu.name,
            degree: edu.degree,
            field_of_study: edu.major,
            year: edu.date,
          })),
          language_proficiency: data.language_proficiency.map((lang) => ({
            language: lang.language,
            proficiency: `Speaking: ${lang.proficiency_speaking}, Reading: ${lang.proficiency_reading}`,
          })),
          employment_history: data.employment_history.map((emp) => ({
            company: emp.employer_name,
            position: emp.position_title,
            start_date: emp.from,
            end_date: emp.to,
            description: "",
          })),
          special_consultant_services: data.special_consultant_services?.map((service) => ({
            service: service.services_performed,
            description: `Employer: ${service.employer_name}, Tel: ${service.employer_telephone}`,
          })) || [],
        };

        // Submit application via API
        const response = await submitApplication.mutateAsync(applicationData);

        if (response.status) {
          // Upload documents if any were selected
          if (documents.length > 0 && response.data?.id) {
            const applicantId = response.data.id;

            // Upload each document
            for (const file of documents) {
              try {
                await uploadDocument.mutateAsync({
                  applicantId,
                  document: file,
                  name: file.name,
                });
              } catch (docError) {
                console.error('Failed to upload document:', file.name, docError);
                // Continue with other documents even if one fails
              }
            }
          }

          toast.success(response.message || "Application submitted successfully! We will review your application and contact you soon.");
          setShowApplicationForm(false);
        } else {
          toast.error(response.message || "Failed to submit application. Please try again.");
        }
      } catch (error: any) {
        console.error("Application submission error:", error);
        const errorMessage = error?.response?.data?.message || error?.message || "Failed to submit application. Please try again.";
        toast.error(errorMessage);
      }
    };

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (e.target.files && e.target.files.length > 0) {
        const newFiles = Array.from(e.target.files);
        const maxSizeInMB = 5; // 5MB limit per file
        const maxSizeInBytes = maxSizeInMB * 1024 * 1024;

        // Validate each file size
        const validFiles: File[] = [];
        const invalidFiles: string[] = [];

        newFiles.forEach((file: any) => {
          if (file.size > maxSizeInBytes) {
            invalidFiles.push(`${file.name} (${(file.size / 1024 / 1024).toFixed(2)}MB)`);
          } else {
            validFiles.push(file);
          }
        });

        // Show error for invalid files
        if (invalidFiles.length > 0) {
          toast.error(`These files exceed the ${maxSizeInMB}MB limit: ${invalidFiles.join(', ')}`);
        }

        // Add only valid files
        if (validFiles.length > 0) {
          setDocuments(prev => [...prev, ...validFiles]);
        }

        // Clear the file input
        e.target.value = '';
      }
    };

    const removeDocument = (index: number) => {
      setDocuments(prev => prev.filter((_, i) => i !== index));
    };

    return (
      <div className="space-y-6">
        <div className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Apply: {opportunity.title || "Consultant position"}</h2>
            <p className="text-sm text-gray-600">Fields marked * are required.</p>
          </div>
          <Button
            variant="outline"
            onClick={() => setShowApplicationForm(false)}
          >
            Back to the advert
          </Button>
        </div>

        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            {/* Personal Information */}
            <section className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Personal Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput label="Full Name (Last, First, Middle)" name="name" required />
                <FormInput label="Email Address" name="email" type="email" required />
                <FormInput label="Phone Number" name="phone_number" type="tel" required />
                <FormInput label="Position Under Contract" name="position_under_contract" required />
                <FormInput label="Date of Birth" name="date_of_birth" type="date" required />
                <FormInput label="Place of Birth" name="place_of_birth" required />
                <FormSelect label="Citizenship" name="citizenship" options={countryOptions} required />
              </div>
            </section>

            {/* Duration of Assignment */}
            <section className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Duration of Assignment</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormInput label="Start Date" name="start_duration_date" type="date" required />
                <FormInput label="End Date" name="end_duration_date" type="date" required />
              </div>
            </section>

            {/* Education */}
            <section className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Education</h3>
              {educationFields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <FormInput label="Institution Name" name={`education.${index}.name`} required />
                  <FormInput label="Location" name={`education.${index}.location`} required />
                  <FormInput label="Major" name={`education.${index}.major`} required />
                  <FormInput label="Degree" name={`education.${index}.degree`} required />
                  <FormInput label="Date" name={`education.${index}.date`} type="date" required />
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeEducation(index)}
                      disabled={educationFields.length === 1}
                      className="flex items-center gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() => appendEducation({ name: "", location: "", major: "", degree: "", date: "" })}
                className="flex items-center gap-2"
              >
                <PlusCircle className="h-4 w-4" />
                Add Education
              </Button>
            </section>

            {/* Language Proficiency */}
            <section className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Language Proficiency</h3>
              {languageFields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-1 md:grid-cols-4 gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <FormInput label="Language" name={`language_proficiency.${index}.language`} required />
                  <FormInput label="Speaking Proficiency" name={`language_proficiency.${index}.proficiency_speaking`} required />
                  <FormInput label="Reading Proficiency" name={`language_proficiency.${index}.proficiency_reading`} required />
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeLanguage(index)}
                      disabled={languageFields.length === 1}
                      className="flex items-center gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() => appendLanguage({ language: "", proficiency_speaking: "", proficiency_reading: "" })}
                className="flex items-center gap-2"
              >
                <PlusCircle className="h-4 w-4" />
                Add Language
              </Button>
            </section>

            {/* Employment History */}
            <section className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Employment History</h3>
              {employmentFields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <FormInput label="Position Title" name={`employment_history.${index}.position_title`} required />
                  <FormInput label="Employer Name" name={`employment_history.${index}.employer_name`} required />
                  <FormInput label="Employer Telephone" name={`employment_history.${index}.employer_telephone`} required />
                  <FormInput label="From" name={`employment_history.${index}.from`} type="date" required />
                  <FormInput label="To" name={`employment_history.${index}.to`} type="date" required />
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeEmployment(index)}
                      disabled={employmentFields.length === 1}
                      className="flex items-center gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() => appendEmployment({ position_title: "", employer_name: "", employer_telephone: "", from: "", to: "" })}
                className="flex items-center gap-2"
              >
                <PlusCircle className="h-4 w-4" />
                Add Employment
              </Button>
            </section>

            {/* Consultant Services */}
            <section className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Specific Consultant Services</h3>
              {serviceFields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <FormInput label="Services Performed" name={`special_consultant_services.${index}.services_performed`} required />
                  <FormInput label="Employer Name" name={`special_consultant_services.${index}.employer_name`} required />
                  <FormInput label="Employer Telephone" name={`special_consultant_services.${index}.employer_telephone`} required />
                  <FormInput label="From" name={`special_consultant_services.${index}.from`} type="date" required />
                  <FormInput label="To" name={`special_consultant_services.${index}.to`} type="date" required />
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeService(index)}
                      className="flex items-center gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() => appendService({ services_performed: "", employer_name: "", employer_telephone: "", from: "", to: "" })}
                className="flex items-center gap-2"
              >
                <PlusCircle className="h-4 w-4" />
                Add Consultant Service
              </Button>
            </section>

            {/* Referees */}
            <section className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-900">Referees</h3>
              {refereeFields.map((field, index) => (
                <div key={field.id} className="grid grid-cols-1 md:grid-cols-3 gap-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                  <FormInput label="Name" name={`referees.${index}.name`} required />
                  <FormInput label="Email" name={`referees.${index}.email`} type="email" required />
                  <FormInput label="Phone Number" name={`referees.${index}.phone_number`} type="tel" required />
                  <div className="flex items-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => removeReferee(index)}
                      disabled={refereeFields.length === 1}
                      className="flex items-center gap-2"
                    >
                      <Trash2 className="h-4 w-4" />
                      Remove
                    </Button>
                  </div>
                </div>
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() => appendReferee({ name: "", email: "", phone_number: "" })}
                className="flex items-center gap-2"
              >
                <PlusCircle className="h-4 w-4" />
                Add Referee
              </Button>
            </section>

            {/* Document Uploads */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold text-gray-900">Supporting Documents (Optional)</h3>
                <p className="text-sm text-gray-600">Resume, cover letter, certificates, etc.</p>
              </div>

              <div className="space-y-3">
                {/* Upload Button */}
                <div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="cursor-pointer flex items-center gap-2"
                    onClick={() => {
                      const input = document.querySelector('input[data-file-type="documents"]') as HTMLInputElement;
                      input?.click();
                    }}
                  >
                    <Upload className="h-4 w-4" />
                    Add Documents
                  </Button>
                  <input
                    type="file"
                    className="hidden"
                    data-file-type="documents"
                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
                    multiple
                    onChange={handleFileSelect}
                  />
                  <p className="mt-2 text-xs text-gray-500">
                    Accepted formats: PDF, DOC, DOCX, JPG, PNG (Max 5MB per file)
                  </p>
                </div>

                {/* Document List */}
                {documents.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-gray-700">Selected Documents ({documents.length})</Label>
                    <div className="space-y-2">
                      {documents.map((file, index) => (
                        <div key={index} className="flex items-center justify-between gap-3 rounded-md border bg-gray-50 px-3 py-2">
                          <div className="flex min-w-0 items-center gap-2">
                            <FileText className="h-4 w-4 shrink-0 text-gray-500" />
                            <span className="truncate text-sm text-gray-800">{file.name}</span>
                            <span className="shrink-0 text-xs text-gray-500">
                              {(file.size / 1024 / 1024).toFixed(1)} MB
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => removeDocument(index)}
                            aria-label={`Remove ${file.name}`}
                            className="text-gray-400 hover:text-red-600"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Submit Button */}
            <p className="rounded-md bg-gray-50 p-3 text-xs text-gray-600">
              By submitting, you confirm the information is true. AHNi does not charge any fee at any stage of recruitment.
            </p>

            <div className="flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowApplicationForm(false)}
              >
                Back to the advert
              </Button>
              <FormButton size="lg">
                Submit Application
              </FormButton>
            </div>
          </form>
        </FormProvider>
      </div>
    );
  };

  // Job Details Content Component
  const JobDetailsContent = () => {
    const positions = opportunity.consultants_number || opportunity.number_of_positions || 1;
    return (
      <>
        <PublicCard>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary">Consultancy</Badge>
            {opportunity.advertisement_number && <span className="text-sm text-gray-500">Ref: {opportunity.advertisement_number}</span>}
          </div>
          <h1 className="mt-3 text-2xl font-bold text-gray-900 sm:text-3xl">{opportunity.title || "Consultant Position"}</h1>
          <p className="mt-1 text-gray-600">{opportunity.department || "Contracts & Grants"}</p>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <Fact icon={MapPin} label="Location" value={getLocationDisplay()} />
            <Fact icon={Calendar} label="Date" value={formatDate(opportunity.end_date || opportunity.commencement_date || opportunity.closing_date)} />
            <Fact icon={Clock} label="Duration" value={getDurationDisplay()} />
            <Fact icon={Users} label="Positions" value={`${positions} position${positions > 1 ? "s" : ""}`} />
            <Fact icon={Briefcase} label="Type" value="Consultant" />
            <Fact icon={Building2} label="Department" value={opportunity.department || "Contracts & Grants"} />
          </div>
        </PublicCard>

        <PublicCard className="mt-6 space-y-6">
          <Block
            title="Background and job description"
            text={
              opportunity.background ||
              opportunity.description ||
              opportunity.job_description ||
              opportunity.scope_of_work?.background ||
              "Background information will be provided during the application process."
            }
          />
          <Block title="Qualifications required" text={opportunity.qualifications_required || opportunity.requirements} />
          <Block title="Key responsibilities" text={opportunity.key_responsibilities} />
          <Block title="Additional requirements" text={opportunity.additional_requirements} />

          {opportunity.advertisement_document && (
            <div className="w-full">
              <FilePreview
                file={opportunity.advertisement_document}
                name='Job Advertisement Document'
                timestamp={opportunity.created_datetime || opportunity.publication_date}
              />
            </div>
          )}
        </PublicCard>

        <PublicCard className="mt-6 space-y-5">
          <h2 className="text-lg font-semibold text-gray-900">How to apply</h2>
          <p className="text-gray-700">
            Apply online using the Apply now button below, or send your CV and cover letter to:
          </p>
          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-center gap-2">
              <Mail className="h-4 w-4 shrink-0 text-primary" />
              <a href="mailto:consultants@ahnigeria.org" className="font-medium text-primary hover:underline">
                consultants@ahnigeria.org
              </a>
            </div>
          </div>
          <ul className="space-y-2 text-sm text-gray-700">
            {[
              "Submit documents as a single MS Word file",
              "Include the position title in the subject line",
              "Only shortlisted candidates will be contacted",
              `Application deadline: ${formatDate(opportunity.closing_date || opportunity.end_date)}`,
              "AHNi does not charge candidates any fees",
            ].map((t) => (
              <li key={t} className="flex gap-3">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
                <span>{t}</span>
              </li>
            ))}
          </ul>

          <div className="flex items-start gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <p>
              <strong>Important:</strong> AHNi has zero tolerance to sexual exploitation and abuse and is committed to
              safeguarding and child protection. We are an equal opportunity employer.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 border-t pt-5 sm:flex-row sm:justify-end">
            <Button variant="outline" asChild>
              <Link href="/opportunities">
                <Briefcase className="mr-2 h-4 w-4" />
                View all opportunities
              </Link>
            </Button>
            <Button size="lg" onClick={() => setShowApplicationForm(true)}>
              Apply now
            </Button>
          </div>
        </PublicCard>
      </>
    );
  };

  return (
    <PublicShell>
      <div className="mb-4 text-sm">
        <Link href="/opportunities" className="text-primary hover:underline">
          ← All opportunities
        </Link>
      </div>

      {showApplicationForm ? (
        <PublicCard>
          <ApplicationForm />
        </PublicCard>
      ) : (
        <JobDetailsContent />
      )}
    </PublicShell>
  );
}
