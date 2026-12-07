"use client";

import { ColumnDef } from "@tanstack/react-table";
import logoSvg from "@/assets/svgs/logo-bg.svg";
import Card from "@/components/Card";
import DataTable from "@/components/Table/DataTable";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { ChevronRight } from "lucide-react";
import TenderChecklist from "./TenderCheckList";
import { useForm } from "react-hook-form";
import GoBack from "@/components/GoBack";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { useGetSolicitationSubmission } from "@/features/procurement/controllers/vendorBidSubmissionsController";
import { useEffect } from "react";
import { RouteEnum } from "@/constants/RouterConstants";
import { toast } from "sonner";
import { Loading } from "@/components/Loading";
import { useGetSingleSolicitation } from "@/features/procurement/controllers/solicitationController";
import {
  useGetTechnicalPrequalificationSheet,
  useSaveTechnicalPrequalificationSheet,
} from "@/features/procurement/controllers/technicalPrequalificationController";
import { getCurrentUser } from "@/utils/auth";
import { TechnicalPrequalificationSheet } from "@/features/procurement/types/technical-prequalification";

type CriteriaStatus = { stage: number; status: "PASS" | "FAIL"; criteria: string };

const sameCriteria = (a?: string | null, b?: string | null) =>
  (a || "").trim().toLowerCase() === (b || "").trim().toLowerCase();

const TPS = () => {
  const router = useRouter();
  const params = useParams();
  // :id is the vendor bid submission being evaluated, :appID the solicitation (RFQ/RFP)
  const id = params?.id as string;
  const appID = params?.appID as string;

  const { data: solicitationData, isLoading: isSolicitationLoading } = useGetSingleSolicitation(appID as string, !!appID);
  const { data: submissionData, isLoading: isSubmissionLoading } = useGetSolicitationSubmission(appID as string, !!appID);
  const { data: savedSheet, isLoading: isSheetLoading } = useGetTechnicalPrequalificationSheet(id, !!id);
  const { mutateAsync: saveSheet, isPending: isSaving } = useSaveTechnicalPrequalificationSheet();

  const vendorSubmissions: any[] =
    (submissionData as any)?.data?.data?.results ||
    (submissionData as any)?.data?.results ||
    (submissionData as any)?.results ||
    [];
  const vendorSubmission = vendorSubmissions.find((submission: any) => submission.id === id);
  const vendorData = vendorSubmission?.vendor;

  const currentUser = getCurrentUser();

  const solicitation = (solicitationData as any)?.data;
  const detailsUrl =
    solicitation?.request_type === "REQUEST FOR PROPOSAL"
      ? RouteEnum.RFP_DETAILS.replace(":id", appID)
      : RouteEnum.RFQ_DETAILS.replace(":id", appID);
  // The answers are kept on the solicitation's CBA; until one exists they cannot be saved
  const hasCba = !!savedSheet?.cba_id;

  const form = useForm<any>({
    defaultValues: {
      vendor_id: id,
      solicitation_id: appID,
      stage: "TECHNICAL",
      criteriaDataStatus: [] as CriteriaStatus[],
    },
  });

  const { handleSubmit, control, getValues, setValue } = form;

  // Load the saved evaluation for this vendor
  useEffect(() => {
    if (!savedSheet?.criteria?.length) return;
    const statuses: CriteriaStatus[] = [];
    criteriaData.forEach((row) => {
      const saved = savedSheet.criteria.find((c) => sameCriteria(c.criteria_name, row.criteria));
      if (!saved || saved.passed === null) return;
      const status = saved.passed ? "PASS" : "FAIL";
      setValue(`criteria_${row.stage}`, status);
      statuses.push({ stage: row.stage, status, criteria: row.criteria });
    });
    setValue("criteriaDataStatus", statuses);
  }, [savedSheet, setValue]);

  const onSubmit = async (data: any) => {
    if (!id || !appID) {
      toast.error("Vendor ID or Solicitation ID is missing.");
      return;
    }

    const statuses: CriteriaStatus[] = data.criteriaDataStatus || [];
    const results = criteriaData
      .map((row) => {
        const answer = statuses.find((s) => s.stage === row.stage);
        return answer
          ? { criteria_number: row.stage, criteria_name: row.criteria, passed: answer.status === "PASS" }
          : null;
      })
      .filter((r): r is NonNullable<typeof r> => r !== null);

    if (results.length < criteriaData.length) {
      toast.error("Tick PASS or FAIL for every criterion.");
      return;
    }

    try {
      const saved = await saveSheet({ bidSubmissionId: id, results });
      const failedCount = results.filter((r) => !r.passed).length;
      if (saved?.overall_status === "PASSED") {
        toast.success("Technical prequalification saved: passed.");
      } else {
        toast.warning(`Technical prequalification saved: ${failedCount} criteria failed.`);
      }
      router.push(detailsUrl);
    } catch (error) {
      toast.error((error as Error)?.message || "Failed to save evaluation. Please try again.");
    }
  };

  if (isSolicitationLoading || isSubmissionLoading || isSheetLoading) return <Loading />;

  return (
    <>
      <GoBack />
      <form onSubmit={handleSubmit(onSubmit)} className="mx-auto p-5">
        <div className="bg-white p-8 h-full flex flex-col gap-8">
          <div className="">
            <div className="flex justify-center items-center flex-col">
              <img src={logoSvg.src || logoSvg} alt="Company Logo" width={200} className="max-w-full h-auto" />
            </div>
            <div className="p-4 w-full h-[70px] flex justify-between items-center text-xl">
              <h3 className="w-[250px] whitespace-nowrap text-primary">
                VENDOR EVALUATION
              </h3>
              <div className="flex w-full items-center justify-start ml-6">
                <p className="font-semibold">
                  TECHNICAL PREQUALIFICATION ASSESSMENT
                </p>
              </div>
            </div>
            <Separator />
            <div className="p-4 w-full h-[70px] flex justify-between items-center">
              <h3 className="w-[250px] whitespace-nowrap">Project Title</h3>
              <div className="flex w-full items-center justify-start ml-6">
                <p>{solicitationData?.data?.title || "RFQ Evaluation"}</p>
              </div>
            </div>{" "}
            <Separator />
            <div className="p-4 w-full min-h-[100px] flex justify-between items-start">
              <h3 className="w-[250px] whitespace-nowrap">Company Being Evaluated:</h3>
              <div className="flex w-full items-start justify-start ml-6">
                <div className="w-full">
                  {vendorSubmission ? (
                    <>
                      <p className="font-medium text-lg">
                        {vendorData?.company_name ||
                         vendorSubmission?.vendor?.company_name ||
                         vendorSubmission?.company_name ||
                         ""}
                      </p>
                      <p className="text-sm text-gray-600 mt-1">
                        <span className="font-medium">Registration:</span> {
                          vendorData?.company_registration_number ||
                          vendorSubmission?.vendor?.company_registration_number ||
                          vendorSubmission?.company_registration_number ||
                          ""
                        }
                      </p>
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">Business Type:</span> {
                          vendorData?.type_of_business ||
                          vendorSubmission?.vendor?.type_of_business ||
                          vendorSubmission?.type_of_business ||
                          ""
                        }
                      </p>
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">Email:</span> {
                          vendorData?.email ||
                          vendorSubmission?.vendor?.email ||
                          vendorSubmission?.email ||
                          ""
                        }
                      </p>
                      <p className="text-sm text-gray-600">
                        <span className="font-medium">Submission ID:</span> {vendorSubmission?.id}
                      </p>
                      {(vendorData?.status || vendorSubmission?.vendor?.status) && (
                        <p className="text-sm text-gray-600">
                          <span className="font-medium">Status:</span> {vendorData?.status || vendorSubmission?.vendor?.status}
                        </p>
                      )}
                    </>
                  ) : (
                    <div className="text-red-600">
                      <p className="font-medium">Vendor data not found</p>
                      <p className="text-sm">Submission ID: {id}</p>
                      <p className="text-sm">Solicitation ID: {appID}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <TenderChecklist
              control={control}
              criteriaData={criteriaData}
              setValue={setValue}
              getValues={getValues}
            />
          </div>
          {savedSheet && !hasCba && (
            <Card className="border-red-300 bg-red-50 space-y-2">
              <p className="font-semibold text-red-700">
                This solicitation has no CBA yet.
              </p>
              <p className="text-sm text-red-700">
                The evaluation is saved on the solicitation&apos;s CBA. Create the CBA, then come back to evaluate this vendor.
              </p>
              <Link
                href={`/dashboard/procurement/solicitation-management/rfq/create/create-cba?rfq_id=${appID}`}
                className="text-sm font-medium text-primary underline"
              >
                Create CBA
              </Link>
            </Card>
          )}
          <div className="">
            <Card className="border-yellow-darker space-y-3">
              <p>
                <strong>Vendor Evaluation Note:</strong>
              </p>
              <p>
                This evaluation determines the vendor's
                <span className="text-primary mx-1">
                  TECHNICAL QUALIFICATION
                </span>
                to participate in the procurement process. The vendor must meet all
                essential criteria to be considered
                <span className="text-primary mx-1">QUALIFIED</span>
                for this solicitation. This assessment is conducted
                <span className="text-primary mx-1">BEFORE</span>
                any competitive bidding analysis.
              </p>
            </Card>
          </div>
          {/* <div className='  px-8 my-8'>
            <p className='mb-4'> STAGE 1 & 2 ASSESSMENT:</p>
            <div className='flex gap-5  w-full justify-between'>
              <Controller
                name={"stage_1_and_2"}
                control={control}
                defaultValue=''
                render={({ field }) => (
                  <>
                    <div className=''>
                      <div className='flex items-center space-x-2'>
                        <input
                          type='radio'
                          {...field}
                          value='PASS'
                          checked={field.value === "PASS"}
                          className='accent-purple-500'
                        />
                        <label>PASS</label>
                      </div>
                      (Met all the listed technical prequalification criteria)
                    </div>
                    <div>
                      <div className='flex items-center space-x-2'>
                        <input
                          type='radio'
                          {...field}
                          value='FAIL'
                          checked={field.value === "FAIL"}
                          className='accent-purple-500'
                        />
                        <label>FAIL</label>
                      </div>
                      (Did not meet some or all the listed technical
                      prequalification criteria)
                    </div>
                  </>
                )}
              />
            </div>
          </div> */}
          <div className=" flex-col justify-center  items-center w-full p-2">
            <h3 className="underline font-semibold">
              Review Conducted by Evaluator:
            </h3>
            <DataTable
              columns={columns}
              data={getCurrentUserEvaluationData(currentUser, savedSheet)}
            />
          </div>
          <div className="w-full">
            <Button
              type="submit"
              disabled={!hasCba || isSaving}
              className="w-full bg-alternate text-primary my-4 mt-10"
            >
              <ChevronRight size={20} />
              {isSaving ? "Saving..." : "Save evaluation"}
            </Button>
          </div>
        </div>
      </form>
    </>
  );
};

// The evaluator row: whoever saved the evaluation, otherwise the current user
const getCurrentUserEvaluationData = (
  currentUser: any,
  savedSheet?: TechnicalPrequalificationSheet
) => {
  const today = new Date().toLocaleDateString();

  if (savedSheet?.evaluator_name) {
    return [
      {
        name: savedSheet.evaluator_name,
        designation: "Evaluator",
        signature: "____________________",
        date: savedSheet.evaluated_at
          ? new Date(savedSheet.evaluated_at).toLocaleDateString()
          : "",
      },
    ];
  }

  // If we have current user data, use it
  if (currentUser) {
    // Handle role being an object or string
    let designation = 'Evaluator';
    if (currentUser.role) {
      if (typeof currentUser.role === 'string') {
        designation = currentUser.role;
      } else if (typeof currentUser.role === 'object' && currentUser.role.title) {
        designation = currentUser.role.title;
      }
    } else if (currentUser.position) {
      designation = typeof currentUser.position === 'string' ? currentUser.position : 'Evaluator';
    }

    return [
      {
        name: `${currentUser.first_name || ''} ${currentUser.last_name || ''}`.trim() || currentUser.username || 'Current User',
        designation: designation,
        signature: "____________________",
        date: today
      }
    ];
  }

  // Fallback if no user data available
  return [
    {
      name: "Procurement Officer",
      designation: "Evaluator",
      signature: "____________________",
      date: today
    }
  ];
};

export default TPS;

const columns: ColumnDef<any>[] = [
  {
    header: "Name",
    accessorKey: "name",
    cell: ({ row }) => (
      <div>
        <div className="font-medium">{row.original.name}</div>
        {row.original.designation && (
          <div className="text-sm text-gray-500">{row.original.designation}</div>
        )}
      </div>
    ),
  },
  {
    header: "Signature",
    accessorKey: "signature",
    cell: ({ row }) => (
      <div className="text-center py-4">
        {row.original.signature}
      </div>
    ),
  },
  {
    header: "Date",
    accessorKey: "date",
    cell: ({ row }) => (
      <div className="text-center py-4">
        {row.original.date}
      </div>
    ),
  },
];

const criteriaData = [
  {
    stage: 1,
    criteria: "COMPLETENESS AND CONFORMITY TO TENDER REQUIREMENT",
    description_1:
      "If Tender submission CONFORMS to tender requirement, this includes submission of Technical Documentation, Financial Quotation as well as Tender Registration (Tick PASS)",
    description_2:
      "If Tender submission DO NOT CONFIRM to tender requirement, this includes submission of Technical Documentations, Financial Quotation as well as Tender Registration (Tick FAIL)",
  },
  {
    stage: 2,
    criteria: "ESSENTIAL AND LEGAL REGISTRATION DOCUMENT",
    description_1:
      "If provided with Company Profile, CAC or Business Name Registration, FORM C02, FORM C07,Office Address, Functional Telephone and Emails (Tick PASS)",
    description_2:
      "If this important legal registration information is not provided (Tick FAIL)",
  },
  {
    stage: 3,
    criteria: "TAX CLEARANCE",
    description_1:
      "If provided with Company Profile, CAC or Business Name Registration, FORM C02, FORM C07,Office Address, Functional Telephone and Emails (Tick PASS)",
    description_2:
      "If this important legal registration information is not provided (Tick FAIL)",
  },
  {
    stage: 4,
    criteria: "GOOD FINANCIAL BUSINESS PRACTICE",
    description_1:
      "If provided with Company Profile, CAC or Business Name Registration, FORM C02, FORM C07,Office Address, Functional Telephone and Emails (Tick PASS)",
    description_2:
      "If this important legal registration information is not provided (Tick FAIL)",
  },
  {
    stage: 5,
    criteria: "BANK REFERENCE",
    description_1:
      "If provided with Company Profile, CAC or Business Name Registration, FORM C02, FORM C07,Office Address, Functional Telephone and Emails (Tick PASS)",
    description_2:
      "If this important legal registration information is not provided (Tick FAIL)",
  },
  {
    stage: 6,
    criteria: "ORIGINAL EQUIPMENT MANUFACTURER(OEM) AUTHORIZATION TO DEAL",
    description_1:
      "If provided with Company Profile, CAC or Business Name Registration, FORM C02, FORM C07,Office Address, Functional Telephone and Emails (Tick PASS)",
    description_2:
      "If this important legal registration information is not provided (Tick FAIL)",
  },

  {
    stage: 7,
    criteria: "PREVIOUS JOB EXPERIENCE",
    description_1:
      "If provided with Company Profile, CAC or Business Name Registration, FORM C02, FORM C07,Office Address, Functional Telephone and Emails (Tick PASS)",
    description_2:
      "If this important legal registration information is not provided (Tick FAIL)",
  },
];
