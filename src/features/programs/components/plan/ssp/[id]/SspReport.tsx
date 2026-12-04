"use client";

import { useParams, useRouter } from "next/navigation";
import { useGetSingleSupervisionPlan } from "@/features/programs/controllers/supervisionPlanController";
import { useGetAllSupervisionPlanReviews } from "@/features/programs/controllers/supervisionPlanReviewController";
import { LoadingSpinner } from "@/components/Loading";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { useRef } from "react";
import { useReactToPrint } from "react-to-print";
import Card from "@/components/Card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

import {
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  SignatureBlock,
  docDate,
} from "@/components/documents/DocumentShell";
const SspReport = () => {
  const { id } = useParams();
  const router = useRouter();
  const reportRef = useRef<HTMLDivElement>(null);

  const { data: supervisionPlan, isLoading: isPlanLoading } =
    useGetSingleSupervisionPlan(id as string, !!id);

  const { data: planReview, isLoading: isReviewLoading } =
    useGetAllSupervisionPlanReviews(
      id ? { planId: id as string } : { planId: "" }
    );

  const handlePrint = useReactToPrint({
    content: () => reportRef.current,
    documentTitle: `SSP_Report_${supervisionPlan?.data?.facility?.name}_${supervisionPlan?.data?.month}_${supervisionPlan?.data?.year}`,
  });

  const handleDownloadPDF = () => {
    handlePrint();
  };

  const goBack = () => {
    router.back();
  };

  if (isPlanLoading || isReviewLoading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  const plan = supervisionPlan?.data;
  const reviewSubmissions = planReview?.data?.results || [];
  const currentLevel = plan?.current_approval_level || 1;
  const approvals = plan?.approvals || [];

  // Get the latest review submission
  const latestReview = reviewSubmissions[0];
  const questionResponses = latestReview?.reviews || [];
  const documents = latestReview?.documents || [];
  const remediationPlan = latestReview?.remediation_plan;
  const isAgreeOnVisitPlan = latestReview?.is_agree_on_visit_plan;
  const submissionDateTime = latestReview?.submission_datetime;
  const submittedBy = latestReview?.user;

  const getApprovalStatusColor = (status: string) => {
    switch (status) {
      case "APPROVED":
        return "bg-green-100 text-green-800 border-green-200";
      case "REJECTED":
        return "bg-red-100 text-red-800 border-red-200";
      case "PENDING":
      default:
        return "bg-yellow-100 text-yellow-800 border-yellow-200";
    }
  };

  return (
    <div className="space-y-6">
      {/* Action Buttons - Not printed */}
      <div className="flex justify-between items-center print:hidden">
        <Button
          onClick={goBack}
          variant="outline"
          className="flex gap-2 items-center"
        >
          <ArrowLeft size={16} /> Back
        </Button>

        <div className="flex gap-3">
          <Button
            onClick={handlePrint}
            variant="outline"
            className="flex gap-2 items-center"
          >
            <Printer size={16} /> Print Report
          </Button>
          <Button
            onClick={handleDownloadPDF}
            className="flex gap-2 items-center"
          >
            <Download size={16} /> Download PDF
          </Button>
        </div>
      </div>

      {/* Printable Report */}
      <div ref={reportRef}>
       <DocumentPage>
        <DocumentHeader
          title="Integrated Facility Visit Checklist"
          subtitle="Supportive Supervision Plan"
          date={plan?.visit_date}
          dateLabel="Visit Date"
        />

        {/* Facility Information Table */}
        <table className="w-full border border-black text-sm">
          <tbody>
            <tr>
              <td className="border border-black px-3 py-2 font-semibold w-1/4">Facility:</td>
              <td className="border border-black px-3 py-2" colSpan={3}>{plan?.facility?.name}</td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-2 font-semibold">State:</td>
              <td className="border border-black px-3 py-2">{plan?.facility?.state}</td>
              <td className="border border-black px-3 py-2 font-semibold">LGA:</td>
              <td className="border border-black px-3 py-2">{plan?.facility?.lga}</td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-2 font-semibold">Month:</td>
              <td className="border border-black px-3 py-2">{plan?.month}</td>
              <td className="border border-black px-3 py-2 font-semibold">Year:</td>
              <td className="border border-black px-3 py-2">{plan?.year}</td>
            </tr>
            <tr>
              <td className="border border-black px-3 py-2 font-semibold">Visit Date:</td>
              <td className="border border-black px-3 py-2" colSpan={3}>
                {docDate(plan?.visit_date)}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Team Composition Table */}
        <div className="mt-6">
          <h3 className="font-bold text-sm mb-2 uppercase">Supervision Team Composition</h3>
          <table className="w-full border border-black text-sm">
            <thead>
              <tr>
                <th className="border border-black px-3 py-2 text-left">S/N</th>
                <th className="border border-black px-3 py-2 text-left">Name</th>
                <th className="border border-black px-3 py-2 text-left">Designation</th>
                <th className="border border-black px-3 py-2 text-left">Email</th>
              </tr>
            </thead>
            <tbody>
              {plan?.team_members?.map((member: any, index: number) => (
                <tr key={member.id}>
                  <td className="border border-black px-3 py-2">{index + 1}</td>
                  <td className="border border-black px-3 py-2">
                    {member.first_name} {member.last_name}
                  </td>
                  <td className="border border-black px-3 py-2">
                    {typeof member.department === "string"
                      ? member.department
                      : member.department?.name || "-"}
                  </td>
                  <td className="border border-black px-3 py-2 ">{member.email}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Evaluation Checklist */}
        {questionResponses && questionResponses.length > 0 && (
          <div className="mt-6">
            <h3 className="font-bold text-sm mb-2 uppercase">Facility Evaluation Checklist</h3>

            {(() => {
              // Group reviews by evaluation category
              const groupedReviews = questionResponses.reduce((acc: any, review: any) => {
                const category = review.objective?.evaluation_category?.name || "Uncategorized";
                if (!acc[category]) acc[category] = [];
                acc[category].push(review);
                return acc;
              }, {});

              let globalIndex = 1;

              return Object.entries(groupedReviews).map(([category, categoryReviews]: [string, any], catIdx: number) => (
                <div key={category} className="mb-6 page-break-inside-avoid">
                  {/* Category Header */}
                  <h4 className="font-bold text-sm px-2 py-1 border border-black mb-0">
                    {catIdx + 1}. {category.toUpperCase()}
                  </h4>

                  {/* Checklist Table */}
                  <table className="w-full border border-black border-t-0 text-sm">
                    <thead>
                      <tr>
                        <th className="border border-black px-2 py-2 text-left w-12">S/N</th>
                        <th className="border border-black px-2 py-2 text-left">Checklist Item</th>
                        <th className="border border-black px-2 py-2 text-center w-16">Yes</th>
                        <th className="border border-black px-2 py-2 text-center w-16">No</th>
                        <th className="border border-black px-2 py-2 text-left w-1/3">Comments</th>
                      </tr>
                    </thead>
                    <tbody>
                      {categoryReviews.map((review: any, idx: number) => {
                        const itemNumber = `${catIdx + 1}.${idx + 1}`;
                        return (
                          <tr key={review.id}>
                            <td className="border border-black px-2 py-2 font-medium">{itemNumber}</td>
                            <td className="border border-black px-2 py-2">
                              {review.objective?.name || review.objective}
                            </td>
                            <td className="border border-black px-2 py-2 text-center">
                              {review.is_selected ? "X" : ""}
                            </td>
                            <td className="border border-black px-2 py-2 text-center">
                              {!review.is_selected ? "X" : ""}
                            </td>
                            <td className="border border-black px-2 py-2 ">
                              {review.comment || "-"}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ));
            })()}

            {/* Remediation Plan Section */}
            {remediationPlan && (
              <div className="mt-6 page-break-inside-avoid">
                <h4 className="font-bold text-sm mb-2">REMEDIATION PLAN</h4>
                <div className="border border-black px-3 py-3 min-h-[80px] text-sm">
                  {remediationPlan}
                </div>
              </div>
            )}

            {/* Visit Plan Agreement */}
            {isAgreeOnVisitPlan !== undefined && (
              <div className="mt-4">
                <table className="w-full border border-black text-sm">
                  <tbody>
                    <tr>
                      <td className="border border-black px-3 py-2 font-semibold w-1/3">
                        Agreement on Visit Plan:
                      </td>
                      <td className="border border-black px-3 py-2">
                        {isAgreeOnVisitPlan ? "Yes" : "No"}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Approval Workflow */}
        <div className="mt-8">
          <h3 className="font-bold text-sm mb-2 uppercase">Approval Workflow</h3>
          <table className="w-full border border-black text-sm">
            <thead>
              <tr>
                <th className="border border-black px-3 py-2 text-left">Level</th>
                <th className="border border-black px-3 py-2 text-left">Approver</th>
                <th className="border border-black px-3 py-2 text-center">Status</th>
                <th className="border border-black px-3 py-2 text-left">Comments</th>
                <th className="border border-black px-3 py-2 text-left">Date</th>
              </tr>
            </thead>
            <tbody>
              {([1, 2, 3] as const).map((level) => {
                const approver = (plan as any)?.[`level${level}_approver`];
                if (!approver) return null;
                const approval = approvals.find((a) => a.level === level);
                return (
                  <tr key={level}>
                    <td className="border border-black px-3 py-2 font-semibold">Level {level}</td>
                    <td className="border border-black px-3 py-2">
                      {approver.first_name} {approver.last_name}
                    </td>
                    <td className="border border-black px-3 py-2 text-center">{approval?.status || "PENDING"}</td>
                    <td className="border border-black px-3 py-2">{approval?.comments || "-"}</td>
                    <td className="border border-black px-3 py-2">{approval?.approval_date ? docDate(approval.approval_date) : "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Certification */}
        <SignatureBlock
          title="Certification"
          signatories={[
            {
              label: "Assessor",
              name: submittedBy ? `${submittedBy.first_name} ${submittedBy.last_name}` : "",
              position: submittedBy?.department
                ? typeof submittedBy.department === "string"
                  ? submittedBy.department
                  : (submittedBy.department as any)?.name || ""
                : "",
              date: submissionDateTime,
              done: !!submissionDateTime,
              doneText: "Submitted in AHNi ERP",
            },
            {
              label: "Facility CQI Lead",
              name: plan?.facility?.contact_person || "",
              position: plan?.facility?.postion || "",
            },
          ]}
        />

        <DocumentFooter note="Supportive Supervision Plan Management System. Tel: +234-09-4615555 / +234-09-461500 | Email: info@ahnigeria.org.ng" />
       </DocumentPage>
      </div>
    </div>
  );
};

export default SspReport;
