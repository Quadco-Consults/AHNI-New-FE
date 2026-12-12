"use client";

export const dynamic = "force-dynamic";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import dynamicImport from "next/dynamic";
import { CBAErrorBoundary } from "@/features/procurement/components/competitive-bid-analysis/ErrorBoundary";
import { DeclarationGate } from "@/features/procurement/components/compliance/cba/CbaDeclaration";
import { useParams, useSearchParams } from "next/navigation";

const VendorBidAnalysis = dynamicImport(
  () =>
    import(
      "@/features/procurement/components/competitive-bid-analysis/[id]/VendorBidAnalysis"
    ).catch(() => ({ default: () => <div>Failed to load Vendor Bid Analysis component</div> })),
  {
    ssr: false,
    loading: () => <Loading />,
  }
);

export default function VendorBidAnalysisPage() {
  const params = useParams();
  const search = useSearchParams();
  const cbaId = (search?.get("cba") || (params?.id as string)) as string;
  return (
    <CBAErrorBoundary>
      <Suspense fallback={<Loading />}>
        {/* a committee member signs the non-disclosure / conflict-of-interest declaration before the
            sheet opens (Manual 4.14); others go straight in */}
        <DeclarationGate cbaId={cbaId} className="p-6">
          <VendorBidAnalysis />
        </DeclarationGate>
      </Suspense>
    </CBAErrorBoundary>
  );
}