"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Download, Printer } from "lucide-react";
import { toast } from "sonner";
import { useDownloadGoodReceiveNote } from "@/features/admin/controllers/goodReceiveNoteController";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Button } from "@/components/ui/button";
import { LoadingSpinner } from "@/components/Loading";
import GrnForm from "@/components/documents/GrnForm";

/** AHNi Goods Received Note form for one note: view, print or save as PDF. */
export default function GrnFormPage() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const { data, isLoading, error } = useQuery({
    queryKey: ["grn-form", id],
    queryFn: async () => (await AxiosWithToken.get(`/admins/inventory/good-receive-notes/${id}/form/`)).data,
    enabled: !!id,
  });
  const form = data?.data ?? data;
  const { downloadGoodReceiveNote } = useDownloadGoodReceiveNote(id);
  const download = async () => {
    try {
      await downloadGoodReceiveNote("pdf", form?.serial_number);
    } catch {
      toast.error("Could not download the goods received note. Please try again.");
    }
  };
  return (
    <div className="space-y-4 bg-gray-50 p-4 print:bg-white print:p-0">
      <div className="mx-auto flex max-w-[760px] items-center justify-between print:hidden">
        <Button variant="outline" onClick={() => router.back()}><ArrowLeft className="mr-2 h-4 w-4" />Back</Button>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()} disabled={!form?.serial_number}><Printer className="mr-2 h-4 w-4" />Print</Button>
          <Button onClick={download} disabled={!form?.serial_number}><Download className="mr-2 h-4 w-4" />Download PDF</Button>
        </div>
      </div>
      {isLoading ? (
        <div className="flex justify-center py-20"><LoadingSpinner /></div>
      ) : error || !form?.serial_number ? (
        <p className="text-center text-gray-600">This goods received note could not be loaded.</p>
      ) : (
        <div className="shadow-sm ring-1 ring-gray-200 print:shadow-none print:ring-0"><GrnForm data={form} /></div>
      )}
    </div>
  );
}
