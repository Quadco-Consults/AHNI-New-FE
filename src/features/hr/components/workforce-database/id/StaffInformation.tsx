import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { pdfjs, Document, Page } from "react-pdf";

import DescriptionCard from "@/components/DescriptionCard";
import { Separator } from "@/components/ui/separator";
import { StatusPill, type PillTone } from "@/components/ui/status-pill";
import "react-pdf/dist/esm/Page/AnnotationLayer.css";
import "react-pdf/dist/esm/Page/TextLayer.css";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

import PdfIcon from "@/components/icons/PdfIcon";
import { EmployeeOnboarding } from "@/features/hr/types/employee-onboarding";
import { useGetEmployeeOnboardingQualificationsList } from "@/features/hr/controllers/hrEmployeeOnboardingQualificationsController";
import { useGetEmployeeOnboarding } from "@/features/hr/controllers/employeeOnboardingController";
import { useGetJobApplication } from "@/features/hr/controllers/hrJobApplicationsController";
import { useGetJobAdvertisement } from "@/features/hr/controllers/jobAdvertisementController";

pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString();

// Helper function to clean malformed Cloudinary URLs
const cleanImageUrl = (url: string | undefined | null): string | null => {
  if (!url) return null;

  // Check if it's a malformed Cloudinary URL wrapping another URL
  const cloudinaryPattern = /https:\/\/res\.cloudinary\.com\/[^/]+\/raw\/upload\/v\d+\/media\/(https?:\/\/.+)/;
  const match = url.match(cloudinaryPattern);

  if (match && match[1]) {
    // Extract and decode the inner URL
    const innerUrl = decodeURIComponent(match[1]);
    console.log('Cleaned malformed Cloudinary URL:', { original: url, cleaned: innerUrl });
    return innerUrl;
  }

  return url;
};

const PROBATION: Record<string, [string, PillTone]> = {
  on_probation: ["On probation", "amber"],
  extended: ["Probation extended", "orange"],
  confirmed: ["Confirmed", "green"],
  terminated: ["Not confirmed (terminated)", "red"],
};

const fmtDay = (d?: string | null) =>
  d ? new Date(`${d.slice(0, 10)}T00:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

/** Probation end, status and assessment due date (Manual 5.6.1.1). */
function ProbationDetails({ data }: { data: any }) {
  const end: string | null = data?.probation_end_date || null;
  const status: string | null = data?.probation_status || null;
  let due: string | null = data?.probation_assessment_due_date || null;
  if (!due && end) {
    const d = new Date(`${end.slice(0, 10)}T00:00:00`);
    d.setDate(d.getDate() + 14);
    due = d.toISOString().slice(0, 10);
  }
  const open = status === "on_probation" || status === "extended";
  const today = new Date().toISOString().slice(0, 10);
  const overdue = open && !!due && due < today;
  const p = status ? PROBATION[status] : undefined;
  return (
    <>
      <DescriptionCard
        label='Date of Hire'
        description={fmtDay(data?.date_of_hire) || "---"}
      />
      <DescriptionCard
        label='Probation End Date'
        description={
          end ? (
            <span>
              {fmtDay(end)}
              <span className='block text-xs text-gray-500'>3 months from the date of hire, moved if probation is extended (5.6.1.1).</span>
            </span>
          ) : (
            <span className='text-gray-500'>Not set. Enter the date of hire to work it out.</span>
          )
        }
      />
      <DescriptionCard
        label='Probation Status'
        description={p ? <StatusPill label={p[0]} tone={p[1]} /> : "---"}
      />
      <DescriptionCard
        label='Probation Assessment Due'
        description={
          due ? (
            <span>
              {fmtDay(due)}{" "}
              {overdue && <StatusPill label='Overdue' tone='red' className='ml-1' />}
              {!open && status && <span className='text-xs text-gray-500'>(assessment recorded)</span>}
              <span className='block text-xs text-gray-500'>Within two weeks after probation ends (5.6.1.1).</span>
            </span>
          ) : (
            "---"
          )
        }
      />
    </>
  );
}

const StaffInformation = ({ info }: { info: EmployeeOnboarding }) => {
  // const [data, setData] = useState<EmployeeOnboarding | {}>({});
  const data = info?.data || info;
  const [numPages, setNumPages] = useState<number>();
  const [pageNumber] = useState<number>(1);
  const { id } = useParams();

  // Clean image URLs
  const passportUrl = cleanImageUrl(data?.passport_file);
  const signatureUrl = cleanImageUrl(data?.signature_file);

  // Get employee onboarding data to find job application
  const { data: employeeOnboarding, isLoading: onboardingLoading } = useGetEmployeeOnboarding(id as string);

  // Extract the job application ID from the employee onboarding data
  const jobApplicationId = employeeOnboarding?.data?.application;

  // Get job application details using the application ID
  const { data: jobApplication, isLoading: jobLoading } = useGetJobApplication(
    jobApplicationId || "",
    !!jobApplicationId
  );

  // Extract the advertisement ID from the job application
  const advertisementId = jobApplication?.data?.advertisement;

  // Get the advertisement details to get the job title
  const { data: advertisement, isLoading: adLoading } = useGetJobAdvertisement(
    advertisementId || "",
    !!advertisementId
  );

  const { data: qualifications, isLoading: getLoading } =
    useGetEmployeeOnboardingQualificationsList({
      employee: id as string,
    });

  function onDocumentLoadSuccess({ numPages }: { numPages: number }): void {
    setNumPages(numPages);
  }

  console.log("StaffInformation - info prop:", info);
  console.log("StaffInformation - data:", data);
  console.log("StaffInformation - data structure:", JSON.stringify(data, null, 2));
  console.log("StaffInformation - qualifications:", qualifications);
  console.log("Workforce - Employee Onboarding:", {
    employeeOnboarding,
    onboardingLoading,
    applicationId: jobApplicationId
  });
  console.log("Workforce - Job Application:", {
    jobApplication,
    jobLoading,
    advertisementId
  });
  console.log("Workforce - Advertisement:", {
    advertisement,
    adLoading,
    jobTitle: advertisement?.data?.title
  });
  console.log("Workforce - Image Files:", {
    passport_file_raw: data?.passport_file,
    signature_file_raw: data?.signature_file,
    passport_file_cleaned: passportUrl,
    signature_file_cleaned: signatureUrl,
    passport_type: typeof data?.passport_file,
    signature_type: typeof data?.signature_file
  });

  // Use job title from the advertisement if available, otherwise fallback to existing data
  const displayDesignation = advertisement?.data?.title
    || (typeof data?.designation === 'object' && data?.designation?.name)
    || (typeof data?.designation === 'object' && data?.designation?.title)
    || (typeof data?.position === 'object' && data?.position?.name)
    || (typeof data?.position === 'object' && data?.position?.title)
    || (typeof data?.position === 'string' ? data?.position : null)
    || (typeof data?.designation === 'string' ? data?.designation : null)
    || "N/A";

  console.log("Workforce - Designation resolution:", {
    advertisementTitle: advertisement?.data?.title,
    designationObj: data?.designation,
    positionObj: data?.position,
    finalDisplay: displayDesignation
  });

  if (!data && !info) {
    return <div className="p-4">No employee information available</div>;
  }

  return (
    <div className='space-y-6'>
      <DescriptionCard
        label='Employee Legal Name'
        description={`${data?.legal_firstname || "N/A"} ${data?.legal_lastname || "N/A"}`}
      />

      <Separator />
      <div className='grid grid-cols-1 gap-8 md:grid-cols-2'>
        <DescriptionCard
          label='Designation'
          description={displayDesignation}
        />
        <DescriptionCard
          label='Address'
          description={data?.address || "---"}
        />
      </div>
      <Separator />
      <div className='grid grid-cols-1 gap-8 md:grid-cols-2'>
        <DescriptionCard
          label='Phone Number'
          description={data?.phone_number || data?.user?.phone || "---"}
        />
        <DescriptionCard
          label='Mobile/Other'
          description={data?.other_number || "---"}
        />
        <DescriptionCard
          label='Tax Identification Number (TIN)'
          description={data?.ss_number || data?.ssnumber || "---"}
        />
        <DescriptionCard
          label='Employee ID'
          description={data?.user?.staff_id || data?.serial_id_code || "---"}
        />
      </div>

      <Separator />

      <div className='grid grid-cols-1 items-center gap-5 md:grid-cols-2 lg:grid-cols-3'>
        <div className='border space-y-4 rounded-2xl p-5 w-full overflow-hidden h-fit'>
          <div className='flex items-center justify-between gap-2'>
            <div className='flex items-center gap-2'>
              <PdfIcon />
              <h2 className='line-clamp-1'>Passport</h2>
            </div>
          </div>

          {passportUrl?.endsWith("pdf") ? (
            <div className='bg-black/10 py-2 w-full h-56 rounded-2xl flex items-center justify-center overflow-hidden'>
              <Dialog>
                <DialogTrigger>
                  <Document
                    file={passportUrl}
                    onLoadSuccess={onDocumentLoadSuccess}
                  >
                    <Page pageNumber={pageNumber} width={200} height={100} />
                  </Document>
                </DialogTrigger>
                <DialogContent className='min-w-[60%]'>
                  <DialogHeader>
                    <DialogTitle>Passport</DialogTitle>
                    <div className='flex pt-5 justify-center'>
                      <Document
                        file={passportUrl}
                        onLoadSuccess={onDocumentLoadSuccess}
                      >
                        {Array.from(new Array(numPages), (_, index) => (
                          <Page
                            key={`page_${index + 1}`}
                            pageNumber={index + 1}
                            width={600}
                          />
                        ))}
                      </Document>
                    </div>
                  </DialogHeader>
                </DialogContent>
              </Dialog>
            </div>
          ) : passportUrl ? (
            <div className='h-56'>
              <img
                src={passportUrl}
                alt='passport'
                className='w-full h-full object-cover'
                onError={(e) => {
                  console.error('Passport image failed to load:', passportUrl);
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.parentElement!.innerHTML = '<div class="flex items-center justify-center h-full text-gray-500">No passport image available</div>';
                }}
              />
            </div>
          ) : (
            <div className='h-56 flex items-center justify-center text-gray-500 bg-gray-100 rounded-lg'>
              No passport image available
            </div>
          )}
        </div>

        <div className='border space-y-4 rounded-2xl p-5 w-full overflow-hidden h-fit'>
          <div className='flex items-center justify-between gap-2'>
            <div className='flex items-center gap-2'>
              <PdfIcon />
              <h2 className='line-clamp-1'>Signature</h2>
            </div>
          </div>

          {signatureUrl?.endsWith("pdf") ? (
            <div className='bg-black/10 py-2 w-full h-56 rounded-2xl flex items-center justify-center overflow-hidden'>
              <Dialog>
                <DialogTrigger>
                  <Document
                    file={signatureUrl}
                    onLoadSuccess={onDocumentLoadSuccess}
                  >
                    <Page pageNumber={pageNumber} width={200} height={100} />
                  </Document>
                </DialogTrigger>

                <DialogContent className='min-w-[60%]'>
                  <DialogHeader>
                    <DialogTitle>Signature</DialogTitle>
                    <div className='flex pt-5 justify-center'>
                      <Document
                        file={signatureUrl}
                        onLoadSuccess={onDocumentLoadSuccess}
                      >
                        {Array.from(new Array(numPages), (_, index) => (
                          <Page
                            key={`page_${index + 1}`}
                            pageNumber={index + 1}
                            width={600}
                          />
                        ))}
                      </Document>
                    </div>
                  </DialogHeader>
                </DialogContent>
              </Dialog>
            </div>
          ) : signatureUrl ? (
            <div className='h-56'>
              <img
                src={signatureUrl}
                alt='signature'
                className='w-full h-full object-cover'
                onError={(e) => {
                  console.error('Signature image failed to load:', signatureUrl);
                  e.currentTarget.style.display = 'none';
                  e.currentTarget.parentElement!.innerHTML = '<div class="flex items-center justify-center h-full text-gray-500">No signature image available</div>';
                }}
              />
            </div>
          ) : (
            <div className='h-56 flex items-center justify-center text-gray-500 bg-gray-100 rounded-lg'>
              No signature image available
            </div>
          )}
        </div>
      </div>

      <Separator />

      <div className='grid grid-cols-1 items-center gap-x-5 gap-y-8 md:grid-cols-2 lg:grid-cols-2'>
        <DescriptionCard
          label='Department/Unit'
          description={
            (typeof data?.department === 'object' && data?.department?.name) ||
            (typeof data?.department === 'string' ? data?.department : null) ||
            data?.group ||
            (data?.user?.department?.name) ||
            "---"
          }
        />
        <DescriptionCard
          label='Direct Supervisor'
          description={
            data?.user?.supervisor
              ? `${data.user.supervisor.first_name || ''} ${data.user.supervisor.last_name || ''}`.trim() || "---"
              : "---"
          }
        />
        <DescriptionCard
          label='Location'
          description={
            data?.location?.state ||
            data?.location?.name ||
            (typeof data?.location === 'string' ? data?.location : null) ||
            data?.user?.location?.name ||
            "---"
          }
        />
        <DescriptionCard
          label='Projects'
          description={
            (data as any)?.assigned_projects?.length ? (
              <div className='flex flex-wrap gap-2'>
                {(data as any).assigned_projects.map((p: { id: string; title: string; project_id?: string }) => (
                  <span key={p.id} className='rounded-md bg-gray-100 px-2 py-1 text-sm'>
                    {p.title}
                    {p.id === ((data as any)?.project?.id ?? (data as any)?.project) && (
                      <span className='ml-1 text-xs text-red-500'>(main)</span>
                    )}
                  </span>
                ))}
              </div>
            ) : (
              (data as any)?.project?.title || "---"
            )
          }
        />
        <DescriptionCard
          label='Employment Type'
          description={data?.employment_type || "---"}
        />
        <DescriptionCard
          label='Employment Status'
          description={
            data?.employment_status || data?.user?.employment_status ||
            // No stored status on the employee: derive it from the account and probation state.
            (data?.user?.is_active === false ? "Inactive"
              : data?.probation_status === "terminated" ? "Exited (not confirmed)"
              : data?.probation_status === "confirmed" ? "Active (confirmed)"
              : data?.probation_status === "on_probation" || data?.probation_status === "extended" ? "Active (on probation)"
              : "---")
          }
        />
        <ProbationDetails data={data} />
      </div>

      <div className='card-wrapper space-y-6'>
        <h4 className='text-red-500 text-lg font-medium'>Qualifications</h4>

        <Separator />

        {qualifications?.data && qualifications.data.results.length > 0 && (
          <div className='grid grid-cols-1 items-center gap-5 md:grid-cols-2 lg:grid-cols-2'>
            {qualifications.data.results.map((qualification, index) => (
              <section key={qualification.id || index}>
                <DescriptionCard
                  label={qualification.certificate_name}
                  description='2019'
                />
                <p className='font-medium mb-5'>
                  {qualification.institution_name}
                </p>

                <div
                  key={index}
                  className='border space-y-4 rounded-2xl p-5 w-full overflow-hidden h-fit'
                >
                  <div className='flex items-center justify-between gap-2'>
                    <div className='flex items-center gap-2'>
                      <PdfIcon />
                      <h2 className='line-clamp-1'>
                        {qualification?.certificate_file.split("/").pop()}
                      </h2>
                    </div>
                  </div>

                  {qualification.certificate_file?.endsWith("pdf") ? (
                    <div className='bg-black/10 py-2 w-full h-56 rounded-2xl flex items-center justify-center overflow-hidden'>
                      <Dialog>
                        <DialogTrigger>
                          <Document
                            file={qualification.certificate_file}
                            onLoadSuccess={onDocumentLoadSuccess}
                          >
                            <Page
                              pageNumber={pageNumber}
                              width={200}
                              height={100}
                            />
                          </Document>
                        </DialogTrigger>

                        <DialogContent className='min-w-[60%]'>
                          <DialogHeader>
                            <DialogTitle>
                              {qualification.certificate_name}
                            </DialogTitle>
                            <div className='flex pt-5 justify-center'>
                              <Document
                                file={qualification?.certificate_file}
                                onLoadSuccess={onDocumentLoadSuccess}
                              >
                                {Array.from(
                                  new Array(numPages),
                                  (el, index) => (
                                    <Page
                                      key={`page_${index + 1}`}
                                      pageNumber={index + 1}
                                      width={600}
                                      // height={100}
                                    />
                                  )
                                )}
                              </Document>
                            </div>
                          </DialogHeader>
                        </DialogContent>
                      </Dialog>
                    </div>
                  ) : (
                    <div className='h-85'>
                      <img
                        src={qualification.certificate_file}
                        alt={qualification.certificate_name}
                      />
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StaffInformation;
