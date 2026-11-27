"use client";

import { useParams } from "next/navigation";
import { useGetJobApplication, usePatchJobApplicationShortlisted } from "@/features/hr/controllers/hrJobApplicationsController";
import { Loading } from "@/components/Loading";
import GoBack from "@/components/GoBack";
import Card from "@/components/Card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import PdfContent from "@/components/PdfContent";
import { toast } from "sonner";
import { useState } from "react";
import { CheckCheckIcon, ListChecks } from "lucide-react";
import useApiManager from "@/constants/mainController";
import ApplicationAssessmentCard from "@/features/hr/components/selection/ApplicationAssessmentCard";

const ApplicationDetail = () => {
  const params = useParams();
  const applicationId = params?.applicationId as string;
  const [isProcessing, setIsProcessing] = useState(false);

  const { data, isLoading, refetch } = useGetJobApplication(applicationId);
  const application = data?.data;
  const { patchJobApplicationShortlisted } = usePatchJobApplicationShortlisted(applicationId);

  // Parse application_notes JSON to get additional data
  // Public and internal applications store structured JSON here; older internal
  // applications stored plain text ("...Suitability statement:\n<text>").
  let additionalInfo: any = {};
  let plainNotes = "";
  if (application?.application_notes) {
    try {
      additionalInfo = JSON.parse(application.application_notes) || {};
    } catch {
      plainNotes = application.application_notes;
    }
  }
  const suitabilityStatement: string =
    additionalInfo?.suitability_statement ||
    (plainNotes.includes("Suitability statement:\n")
      ? plainNotes.split("Suitability statement:\n")[1].trim()
      : "");
  const internalInfo = additionalInfo?.internal_application || {};

  const contactInfo = additionalInfo?.contact_information || {};
  const positionDetails = additionalInfo?.position_details || {};
  const references = additionalInfo?.professional_references || [];
  const eligibility = additionalInfo?.eligibility || {};

  // Longlist hook
  const { callApi: longlistApi } = useApiManager({
    endpoint: `hr/jobs/applications/${applicationId}/longlist/`,
    queryKey: ["job-applications", "job-application"],
    isAuth: true,
    method: "PATCH",
  });

  const handleLonglist = async () => {
    setIsProcessing(true);
    try {
      await longlistApi({});
      toast.success("Applicant longlisted successfully");
      refetch();
    } catch (error) {
      toast.error("Failed to longlist applicant");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleShortlist = async () => {
    setIsProcessing(true);
    try {
      await patchJobApplicationShortlisted({
        status: "SHORTLISTED",
      });
      toast.success("Applicant shortlisted successfully");
      refetch();
    } catch (error) {
      toast.error("Failed to shortlist applicant");
    } finally {
      setIsProcessing(false);
    }
  };

  if (isLoading) {
    return <Loading />;
  }

  if (!application) {
    return (
      <div className="space-y-6">
        <GoBack />
        <Card className="p-6 text-center">
          <p className="text-gray-500">Application not found</p>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <GoBack />

      <Card className="p-6">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-semibold">
                {[
                  (application as any).applicant_first_name,
                  (application as any).applicant_middle_name,
                  (application as any).applicant_last_name,
                ]
                  .filter(Boolean)
                  .join(" ") ||
                  application.applicant_name ||
                  "Application Details"}
              </h1>
              <p className="text-sm text-muted-foreground">
                Application for {application.position_applied || "this advert"}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {/* Longlist button - for APPLIED status */}
              {application.status?.toLowerCase() === "applied" && (
                <Button
                  onClick={handleLonglist}
                  disabled={isProcessing}
                  className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700"
                >
                  <ListChecks className="w-4 h-4" />
                  {isProcessing ? "Processing..." : "Longlist"}
                </Button>
              )}

              {/* Shortlist button - for LONGLISTED status */}
              {application.status?.toLowerCase() === "longlisted" && (
                <Button
                  onClick={handleShortlist}
                  disabled={isProcessing}
                  className="flex items-center gap-2 bg-green-600 hover:bg-green-700"
                >
                  <CheckCheckIcon className="w-4 h-4" />
                  {isProcessing ? "Processing..." : "Shortlist"}
                </Button>
              )}

              <Badge
                className={cn(
                  "p-2 rounded-lg capitalize",
                  application.status?.toLowerCase() === "shortlisted"
                    ? "bg-green-50 text-green-500"
                    : application.status?.toLowerCase() === "longlisted"
                    ? "bg-blue-50 text-blue-500"
                    : application.status?.toLowerCase() === "applied"
                    ? "bg-yellow-50 text-yellow-500"
                    : application.status?.toLowerCase() === "accepted"
                    ? "bg-black text-white"
                    : "bg-gray-50 text-gray-500"
                )}
              >
                {((application as any).status_label || application.status || "")
                  .replace(/_/g, " ")
                  .toLowerCase()
                  .replace(/^./, (x: string) => x.toUpperCase())}
              </Badge>
            </div>
          </div>

          {/* Applicant Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h2 className="text-lg font-medium">Applicant Information</h2>
              {application.employment_type?.toUpperCase() === "INTERNAL" && internalInfo.has_employee_record === false && (
                <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  This internal application isn&apos;t linked to a staff record, so phone, address and current
                  position couldn&apos;t be filled in from HR records.
                </p>
              )}
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-500">Email</label>
                  <p className="text-sm">{application.applicant_email || <span className="text-gray-400">Not provided</span>}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Phone</label>
                  <p className="text-sm">{contactInfo.phone || <span className="text-gray-400">Not provided</span>}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Home Address</label>
                  <p className="text-sm">{contactInfo.home_address || <span className="text-gray-400">Not provided</span>}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Position Applied</label>
                  <p className="text-sm font-medium">{application.position_applied || <span className="text-gray-400">Not provided</span>}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Position Location</label>
                  <p className="text-sm">{positionDetails.position_location || <span className="text-gray-400">Not provided</span>}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Applicant Type</label>
                  <p className="text-sm">
                    <Badge variant="outline">
                      {application.employment_type?.toUpperCase() === "INTERNAL"
                        ? "Internal staff"
                        : application.employment_type
                        ? "External applicant"
                        : "N/A"}
                    </Badge>
                  </p>
                </div>
              </div>
            </div>

            {/* Current Employment & References */}
            <div className="space-y-4">
              <h2 className="text-lg font-medium">Current Employment</h2>
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-500">Current Position</label>
                  <p className="text-sm">{positionDetails.current_position || <span className="text-gray-400">Not provided</span>}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Current Employer</label>
                  <p className="text-sm">{positionDetails.current_employer || <span className="text-gray-400">Not provided</span>}</p>
                </div>
                {internalInfo.office_location && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Office Location</label>
                    <p className="text-sm">{internalInfo.office_location}</p>
                  </div>
                )}
              </div>

              {suitabilityStatement && (
                <div className="mt-6">
                  <h2 className="text-lg font-medium mb-3">Suitability Statement</h2>
                  <p className="text-sm whitespace-pre-line bg-gray-50 p-3 rounded-lg">{suitabilityStatement}</p>
                </div>
              )}

              {!suitabilityStatement && plainNotes && (
                <div className="mt-6">
                  <h2 className="text-lg font-medium mb-3">Notes</h2>
                  <p className="text-sm whitespace-pre-line bg-gray-50 p-3 rounded-lg">{plainNotes}</p>
                </div>
              )}

              {/* Eligibility Information */}
              {(eligibility.nigerian_citizen || eligibility.authorized_to_work || eligibility.worked_for_ahni_before) && (
                <div className="mt-6">
                  <h2 className="text-lg font-medium mb-3">Eligibility</h2>
                  <div className="space-y-2 bg-gray-50 p-3 rounded-lg">
                    {eligibility.nigerian_citizen && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Nigerian Citizen:</span>
                        <span className="text-sm font-medium">{eligibility.nigerian_citizen}</span>
                      </div>
                    )}
                    {eligibility.authorized_to_work && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Authorized to Work:</span>
                        <span className="text-sm font-medium">{eligibility.authorized_to_work}</span>
                      </div>
                    )}
                    {eligibility.worked_for_ahni_before && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Worked for AHNI Before:</span>
                        <span className="text-sm font-medium">{eligibility.worked_for_ahni_before}</span>
                      </div>
                    )}
                    {eligibility.worked_for_ahni_when && (
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">When:</span>
                        <span className="text-sm font-medium">{eligibility.worked_for_ahni_when}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="mt-6">
                <h2 className="text-lg font-medium mb-3">Professional References</h2>
                <div className="space-y-4">
                  {references && references.length > 0 ? (
                    references.map((ref: any, index: number) => (
                      <div key={index} className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                        <div className="flex items-start justify-between mb-2">
                          <label className="text-sm font-semibold text-gray-700">
                            Reference {ref.referee_number || index + 1}
                          </label>
                          {ref.title && (
                            <Badge variant="outline" className="text-xs">
                              {ref.title}
                            </Badge>
                          )}
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm font-medium">{ref.name}</p>
                          {ref.position && (
                            <p className="text-sm text-gray-600">{ref.position}</p>
                          )}
                          {ref.employer && (
                            <p className="text-sm text-gray-600">{ref.employer}</p>
                          )}
                          <div className="flex flex-col gap-1 mt-2">
                            {ref.email && (
                              <p className="text-sm text-gray-500">✉️ {ref.email}</p>
                            )}
                            {ref.phone && (
                              <p className="text-sm text-gray-500">📞 {ref.phone}</p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className="text-sm text-gray-400">No professional references provided</p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Cover Letter */}
          {application.cover_letter && (
            <div className="space-y-2">
              <h2 className="text-lg font-medium">Cover Letter</h2>
              {application.cover_letter.startsWith('http') ? (
                <PdfContent
                  pdf={{
                    name: "Cover Letter",
                    document: application.cover_letter
                  }}
                />
              ) : (
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm whitespace-pre-wrap">{application.cover_letter}</p>
                </div>
              )}
            </div>
          )}

          {/* Resume */}
          {application.resume && (
            <div className="space-y-2">
              <h2 className="text-lg font-medium">Resume</h2>
              <PdfContent
                pdf={{
                  name: "Resume",
                  document: application.resume
                }}
              />
            </div>
          )}

          {/* Interview Information */}
          {(application.interview_date || application.interviewer || application.interview_feedback) && (
            <div className="space-y-4">
              <h2 className="text-lg font-medium">Interview Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {application.interview_date && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Interview Date</label>
                    <p className="text-sm">{new Date(application.interview_date).toLocaleDateString()}</p>
                  </div>
                )}
                {application.interviewer && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Interviewer</label>
                    <p className="text-sm">{application.interviewer}</p>
                  </div>
                )}
              </div>
              {application.interview_feedback && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Interview Feedback</label>
                  <div className="bg-gray-50 p-4 rounded-lg mt-2">
                    <p className="text-sm whitespace-pre-wrap">{application.interview_feedback}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Decision Information */}
          {(application.decision_date || application.decision_made_by) && (
            <div className="space-y-4">
              <h2 className="text-lg font-medium">Decision Information</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {application.decision_date && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Decision Date</label>
                    <p className="text-sm">{new Date(application.decision_date).toLocaleDateString()}</p>
                  </div>
                )}
                {application.decision_made_by && (
                  <div>
                    <label className="text-sm font-medium text-gray-500">Decision Made By</label>
                    <p className="text-sm">{application.decision_made_by}</p>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </Card>

      <ApplicationAssessmentCard applicationId={applicationId} />
    </div>
  );
};

export default ApplicationDetail;