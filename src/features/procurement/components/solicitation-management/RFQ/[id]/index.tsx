"use client";
import { cbaBase, cbaRoute } from "@/features/procurement/utils/solicitationRoutes";
import { rfqRoutes } from "@/features/procurement/utils/solicitationRoutes";

import SolicitationCompliancePanel from "@/features/procurement/components/compliance/solicitation/SolicitationCompliancePanel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useParams, useRouter, usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { ClipboardCheck } from 'lucide-react';
import { Icon } from "@iconify/react";
import { LoadingSpinner } from "@/components/Loading";
// import { SolicitationResultsData } from "definitions/procurement-types/solicitation";
import DetailsContent from "./tab-contents/Details-content";
import VendorSubmission from "./tab-contents/Vendor-submission";
import BreadcrumbCard from "@/components/Breadcrumb";
import { useGetSingleSolicitation, useCloseSolicitation } from "@/features/procurement/controllers/solicitationController";
import { useQueryClient } from "@tanstack/react-query";
import GoBack from "@/components/GoBack";
import EOIVendorSubmission from "@/features/procurement/components/vendor-management/eoi/eoi-tabs-contents/EOIVendorSubmission";
import TechnicalEvaluationMatrix from "./tab-contents/TechnicalEvaluationMatrix";
import { useGetSolicitationSubmission } from "@/features/procurement/controllers/vendorBidSubmissionsController";
import CbaAPI from "@/features/procurement/controllers/cbaController";
import { toast } from "sonner";

const RFQDetails = () => {
  const { id } = useParams();
  const router = useRouter();
  const rfqPaths = rfqRoutes(usePathname());


  const { data, isLoading, error } = useGetSingleSolicitation(id as string, !!id);

  // Get vendor submissions for this RFQ
  const { data: submissionsData } = useGetSolicitationSubmission(id as string, !!id);

  // Check if there's an existing CBA for this solicitation
  const { data: cbaData } = CbaAPI.useGetAllCbas({ size: 500 });
  const { closeSolicitation, isLoading: isClosing } = useCloseSolicitation(id as string);
  const queryClient = useQueryClient();
  const cbaList: any[] = (cbaData as any)?.results ?? (cbaData as any)?.data?.results ?? (cbaData as any)?.data ?? [];
  const existingCba = (Array.isArray(cbaList) ? cbaList : []).find(
    (cba: any) => String(cba.solicitation?.id ?? cba.solicitation ?? cba.solicitation_id) === String(id)
  );


  if (isLoading) return <LoadingSpinner />;

  if (error) {
    return <div className="p-5">Could not load this solicitation: {error.message}</div>;
  }

  if (!data) {
    return <div className="p-5">Solicitation not found.</div>;
  }

  const kind = String(data?.data?.request_type || "").toUpperCase().includes("PROPOSAL") ? "RFP" : "RFQ";
  const breadcrumbs = [
    { name: rfqPaths.list.startsWith("/dashboard/admin") ? "Admin" : "Procurement", icon: true },
    { name: "Solicitation Management", icon: true },
    { name: kind, icon: true },
    { name: "Detail", icon: false },
  ];

  // Check if this RFQ came from EOI (checking multiple possible field names)
  const isFromEOI = (data?.data as any)?.eoi_tender || (data?.data as any)?.eoi_id || (data?.data as any)?.eoi;

  // Check if this is a National Open Tender RFQ (requires technical prequalification)
  const isNationalOpenTender = (data?.data as any)?.tender_type === 'NATIONAL OPEN TENDER';

  // Show technical evaluation for National Open Tender RFQs (whether from EOI or not)
  const showTechnicalEvaluation = isFromEOI || isNationalOpenTender;

  // Get vendor submissions for evaluation
  const submissions = (submissionsData as any)?.data?.data?.results || (submissionsData as any)?.data?.results || [];
  const hasSubmissions = submissions && submissions.length > 0;

  const handleClose = async () => {
    try {
      await closeSolicitation();
      toast.success("RFQ closed. The quotations can now be analysed.");
      queryClient.invalidateQueries({ queryKey: ["solicitations"] });
      queryClient.invalidateQueries({ queryKey: ["solicitation"] });
      queryClient.invalidateQueries({ queryKey: ["single-solicitation"] });
      router.refresh();
    } catch (e: any) {
      const msg = e?.response?.data?.detail || e?.response?.data?.message || e?.message;
      toast.error(msg || "The RFQ could not be closed.");
    }
  };

  const handleCreateEvaluation = () => {
    if (!hasSubmissions) {
      toast.error("No vendor submissions found for evaluation");
      return;
    }

    if (existingCba) {
      // Navigate to existing CBA
      router.push(`${cbaBase()}/${(existingCba as any).id}`);
    } else {
      // Navigate to create CBA
      const eoiId = (data?.data as any)?.eoi_id || (data?.data as any)?.eoi_tender || (data?.data as any)?.eoi;
      router.push(`${rfqPaths.createCba}?rfq_id=${id}${eoiId ? `&eoi_id=${eoiId}` : ""}`);
    }
  };


  return (
    <div className="space-y-5">
      <BreadcrumbCard list={breadcrumbs} />
      <GoBack />
      <div className="flex justify-between items-center">
        <h4 className="text-lg font-bold">{data?.data?.title}</h4>

        <div className="flex gap-2">
          {/* Close the RFQ once the response period is over (or every invited supplier has quoted) */}
          {String(data?.data?.status || "").toUpperCase() === "OPEN" && (
            <Button variant="outline" onClick={handleClose} disabled={isClosing}>
              {isClosing ? "Closing..." : `Close ${kind}`}
            </Button>
          )}
          {/* The committee's bid analysis, for every RFQ with quotations (it was only offered for EOI RFQs) */}
          {hasSubmissions && (
            <Button
              onClick={handleCreateEvaluation}
              className="bg-primary text-white hover:bg-primary/90"
            >
              <ClipboardCheck size={16} />
              {existingCba ? "View bid analysis" : "Create bid analysis"}
            </Button>
          )}
        </div>
      </div>

      <Tabs defaultValue="rfq-details">
        <TabsList>
          <TabsTrigger value="rfq-details">{kind} details</TabsTrigger>
          <TabsTrigger value="vendor-submission">{kind === "RFP" ? "Proposals" : "Quotations"}</TabsTrigger>
          {/* Show technical prequalification tab for National Open Tender RFQs */}
          {showTechnicalEvaluation && (
            <TabsTrigger value="technical-prequalification">
              Technical Prequalification
            </TabsTrigger>
          )}
        </TabsList>
        <TabsContent value="rfq-details">
          {data && <DetailsContent {...data?.data} />}
          {data?.data && (
            <div className="mt-6">
              {/* Manual 4.22 band, locked criteria (4.7) and justifications */}
              <SolicitationCompliancePanel solicitation={data.data} />
            </div>
          )}
        </TabsContent>
        <TabsContent value="vendor-submission">
          {/* @ts-ignore */}
          {data && <VendorSubmission {...data?.data} />}
        </TabsContent>

        {/* Technical Prequalification for National Open Tender RFQs */}
        {showTechnicalEvaluation && (
          <TabsContent value="technical-prequalification">
            <TechnicalEvaluationMatrix solicitationId={id as string} />
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
};

export default RFQDetails;
