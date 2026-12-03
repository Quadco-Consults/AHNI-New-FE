"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import VendorAxiosWithToken from "@/constants/api_management/VendorHttpHelper";
import { LoadingSpinner } from "@/components/Loading";
import PurchaseOrderDocument from "@/features/procurement/components/purchase-order/[id]";

/** The purchase order document for the supplier: the same document AHNi staff see, to print or download. */
export default function VendorPurchaseOrderDocumentPage() {
  const { id } = useParams() as { id: string };
  const { data, isLoading, error } = useQuery({
    queryKey: ["vendor-purchase-order-document", id],
    queryFn: async () => (await VendorAxiosWithToken.get(`/procurements/vendor/purchase-orders/${id}/document/`)).data,
    enabled: !!id,
  });

  if (isLoading) return <div className="flex justify-center py-20"><LoadingSpinner /></div>;
  if (error || !data?.data) return <p className="text-gray-600">This purchase order document is not available yet.</p>;
  return (
    <PurchaseOrderDocument
      poData={data}
      backHref={`/vendor-portal/purchase-orders/${id}`}
      backLabel="Back to the order"
      termsHref={`/vendor-portal/purchase-orders/${id}`}
    />
  );
}
