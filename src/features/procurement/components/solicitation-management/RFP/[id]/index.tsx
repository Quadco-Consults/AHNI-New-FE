"use client";
import { cbaBase, cbaRoute } from "@/features/procurement/utils/solicitationRoutes";

import SolicitationCompliancePanel from "@/features/procurement/components/compliance/solicitation/SolicitationCompliancePanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useParams, useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

import { LoadingSpinner } from "@/components/Loading";
// import { SolicitationResultsData } from "definitions/procurement-types/solicitation";
import DetailsContent from "./tab-contents/Details-content";
import VendorSubmission from "./tab-contents/Vendor-submission";
import ApprovalWorkflowContent from "./tab-contents/ApprovalWorkflow";
import CommitteeEvaluation from "./tab-contents/CommitteeEvaluation";
import BreadcrumbCard from "@/components/Breadcrumb";
import { useGetSingleSolicitation, useCloseSolicitation } from "@/features/procurement/controllers/solicitationController";
import { skipToken } from "@reduxjs/toolkit/query/react";
import GoBack from "@/components/GoBack";
import EOIVendorSubmission from "@/features/procurement/components/vendor-management/eoi/eoi-tabs-contents/EOIVendorSubmission";
import SummaryOfTechnicalPrequalification from "@/features/procurement/components/competitive-bid-analysis/[id]/SummaryOfTechnicalPrequalification";

const RFPDetails = () => {
  const { id } = useParams();
  const solicitationId = Array.isArray(id) ? id[0] : id;

  const breadcrumbs = [
    { name: "Procurement", icon: true },
    { name: "Solicitation Management", icon: true },
    { name: "RFP", icon: true },
    { name: "Detail", icon: false },
  ];

  const { data, isLoading, error } = useGetSingleSolicitation(solicitationId ?? skipToken);
  const router = useRouter();
  const queryClient = useQueryClient();
  // an RFP is closed once its response period ends; only then are the proposals evaluated and the
  // CBA can go to review (there was no way to close an RFP)
  const { closeSolicitation, isLoading: isClosing } = useCloseSolicitation(solicitationId as string);
  const handleClose = async () => {
    try {
      await closeSolicitation();
      toast.success("RFP closed. The committee can now evaluate the proposals.");
      queryClient.invalidateQueries({ queryKey: ["solicitations"] });
      queryClient.invalidateQueries({ queryKey: ["solicitation"] });
      queryClient.invalidateQueries({ queryKey: ["single-solicitation"] });
      router.refresh();
    } catch (e: any) {
      const msg = e?.response?.data?.detail || e?.response?.data?.message || e?.message;
      toast.error(msg || "The RFP could not be closed.");
    }
  };
  const openBidAnalysis = async () => {
    const r = await AxiosWithToken.get("/procurements/cbas/", { params: { solicitation: solicitationId } }).catch(() => null);
    const cba = (r?.data?.data?.results || r?.data?.results || [])[0];
    if (cba) router.push(`${cbaBase()}/${cba.id}`);
    else toast.error("Form the evaluation committee first (Committee Evaluation tab).");
  };

  if (isLoading) return <LoadingSpinner />;

  if (error) {
    return (
      <div className='space-y-5'>
        <BreadcrumbCard list={breadcrumbs} />
        <GoBack />
        <div className='text-center p-10'>
          <h3 className='text-lg font-semibold text-red-600 mb-2'>Error Loading RFP Details</h3>
          <p className='text-gray-600'>{error.message || 'Failed to load RFP advertisement details'}</p>
        </div>
      </div>
    );
  }

  if (!data?.data) {
    return (
      <div className='space-y-5'>
        <BreadcrumbCard list={breadcrumbs} />
        <GoBack />
        <div className='text-center p-10'>
          <h3 className='text-lg font-semibold text-yellow-600 mb-2'>No RFP Found</h3>
          <p className='text-gray-600'>The RFP advertisement with ID {solicitationId} was not found.</p>
        </div>
      </div>
    );
  }

  return (
    <div className='space-y-5'>
      <BreadcrumbCard list={breadcrumbs} />
      <GoBack />
      <div className='flex justify-between items-center'>
        <h4 className='text-lg font-bold'>{data?.data?.title}</h4>
        <div className='flex gap-2'>
          {String(data?.data?.status || "").toUpperCase() === "OPEN" && (
            <Button variant='outline' onClick={handleClose} disabled={isClosing}>
              {isClosing ? "Closing..." : "Close RFP"}
            </Button>
          )}
          <Button onClick={openBidAnalysis}>View bid analysis</Button>
        </div>
      </div>

      <Tabs defaultValue='rfp-details'>
        <TabsList>
          <TabsTrigger value='rfp-details'>RFP Details</TabsTrigger>
          {data?.data?.tender_type === "NATIONAL OPEN TENDER" && (
            <TabsTrigger value='vendor-evaluation'>
              Vender Evaluation
            </TabsTrigger>
          )}
          <TabsTrigger value='vendor-submission'>Vendor Submission</TabsTrigger>
          <TabsTrigger value='committee-evaluation'>
            Committee Evaluation
          </TabsTrigger>
          <TabsTrigger value='vendor-submission-evaluation'>
            Vendor Submission Evaluation
          </TabsTrigger>
          <TabsTrigger value='approval-workflow'>
            Approval Workflow
          </TabsTrigger>
        </TabsList>
        <TabsContent value='rfp-details'>
          {data && <DetailsContent {...data?.data} />}
          {data?.data && (
            <div className="mt-6">
              {/* Manual 4.22 band, locked criteria (4.7) and justifications */}
              <SolicitationCompliancePanel solicitation={data.data} />
            </div>
          )}
        </TabsContent>
        <TabsContent value='vendor-evaluation'>
          <EOIVendorSubmission status='Pending' />
        </TabsContent>
        <TabsContent value='vendor-submission'>
          {/* @ts-ignore */}
          {data && <VendorSubmission {...data?.data} />}
        </TabsContent>

        <TabsContent value='committee-evaluation'>
          <CommitteeEvaluation solicitationId={solicitationId} rfpData={data?.data} />
        </TabsContent>

        <TabsContent value='vendor-submission-evaluation'>
          <SummaryOfTechnicalPrequalification solicitationId={solicitationId} />
        </TabsContent>

        <TabsContent value='approval-workflow'>
          <ApprovalWorkflowContent solicitationId={solicitationId} />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default RFPDetails;
