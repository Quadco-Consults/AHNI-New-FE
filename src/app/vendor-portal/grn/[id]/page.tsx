"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Printer } from "lucide-react";
import VendorAxiosWithToken from "@/constants/api_management/VendorHttpHelper";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/Loading";
import GrnForm from "@/components/documents/GrnForm";

/** The supplier's copy of AHNi's Goods Received Note: proof of what AHNi received. */
export default function VendorGRNPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data, isLoading, error } = useQuery({
    queryKey: ["vendor-grn-form", id],
    queryFn: async () => (await VendorAxiosWithToken.get(`/procurements/vendor/goods-received-notes/${id}/form/`)).data,
    enabled: !!id,
  });
  const form = data?.data ?? data;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Button variant="outline" onClick={() => router.push("/vendor-portal/grn")}><ArrowLeft className="mr-2 h-4 w-4" />All goods received notes</Button>
        <Button variant="outline" onClick={() => window.print()} disabled={!form?.serial_number}><Printer className="mr-2 h-4 w-4" />Print or save as PDF</Button>
      </div>
      {isLoading ? (
        <div className="flex justify-center py-20"><LoadingSpinner /></div>
      ) : error || !form?.serial_number ? (
        <p className="text-gray-600">This goods received note could not be found.</p>
      ) : (
        <div className="ring-1 ring-gray-200 print:ring-0"><GrnForm data={form} /></div>
      )}
    </div>
  );
}
