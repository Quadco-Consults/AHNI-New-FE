"use client";
import FormButton from "@/components/FormButton";
import { Button } from "@/components/ui/button";
import PaymentRequestLayout from "./Layout";
import { toast } from "sonner";
import { TPaymentRequestFormData } from "@/features/admin/types/payment-request";
import React, { useEffect, useState } from "react";
import { AdminRoutes } from "@/constants/RouterConstants";
// import { useLocation, useNavigate, useSearchParams } from ''
// import DocumentCard from "pages/protectedPages/projects/create/DocumentCard";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useQueryClient } from "@tanstack/react-query";
import {
  OnFileForOrder,
  PaymentRequestDocumentsCard,
  PendingFilesEditor,
  PendingFile,
  apiError,
  uploadPaymentRequestFiles,
  useOnFileCount,
} from "../SupportingDocuments";

export default function FileUploads() {
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [poId, setPoId] = useState<string>();
  const queryClient = useQueryClient();

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem("paymentRequestFormData") || "{}");
      if (saved?.payment_type === "PURCHASE_ORDER" && saved?.purchase_order) setPoId(saved.purchase_order);
    } catch {
      /* no saved form */
    }
  }, []);
  const onFileCount = useOnFileCount(poId);

  //   const { pathname } = useLocation();

  const router = useRouter();
  const pathname = usePathname();

  const searchParams = useSearchParams();
  const id = searchParams?.get("id");

  const goBack = () => {
    let path = pathname;

    if (path) {
      path = path.substring(0, path.lastIndexOf("/"));
      router.push(path);
    }
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      if (!id && pending.length === 0 && onFileCount === 0) {
        setError("Attach the supplier's invoice and the delivery note or job completion certificate.");
        return;
      }
      setError("");

      const {
        payment_type,
        payment_date,
        payment_reason,
        purchase_order,
        vendor_invoice_number,
        vendor_invoice_date,
        reviewer,
        authorizer,
        approver,
        payment_items,
      } = JSON.parse(
        sessionStorage.getItem("paymentRequestFormData") || "{}"
      ) as TPaymentRequestFormData;

      const formData = new FormData();

      // Main payment request fields
      formData.append("payment_type", payment_type || "OTHER");
      formData.append("payment_date", payment_date || "");
      formData.append("payment_reason", payment_reason || "");
      formData.append("reviewer", reviewer || "");
      formData.append("authorizer", authorizer || "");
      formData.append("approver", approver || "");
      // what it is charged to (asked on step 1)
      const chargeTo = JSON.parse(sessionStorage.getItem("paymentRequestFormData") || "{}");
      ["project", "fco", "budget_line"].forEach((k) => { if (chargeTo?.[k]) formData.append(k, chargeTo[k]); });

      if (vendor_invoice_number) formData.append("vendor_invoice_number", vendor_invoice_number);
      if (vendor_invoice_date) formData.append("vendor_invoice_date", vendor_invoice_date);

      // Optional purchase order for PURCHASE_ORDER type
      if (payment_type === "PURCHASE_ORDER" && purchase_order) {
        formData.append("purchase_order", purchase_order);
      }

      // Add payment items - try sending as JSON array first
      if (payment_items && payment_items.length > 0) {
        // Convert to the exact format expected by API
        const cleanedPaymentItems = payment_items.map((item) => {
          const baseItem: any = {
            payment_to: item.payment_to,
            account_number: item.account_number,
            bank_name: item.bank_name,
            amount_in_figures: item.amount_in_figures,
            amount_in_words: item.amount_in_words,
          };

          // Deductions worked out on the form (they were left out, so every item saved ₦0 deductions)
          (["wht_deduction", "pension_deduction", "nhis_deduction", "loan_deduction", "stamp_duty", "other_deductions"] as const).forEach((k) => {
            const v = (item as any)[k];
            if (v !== undefined && v !== null && v !== "" && Number(v) !== 0) baseItem[k] = String(v);
          });

          // Add optional fields only if they have values
          if (item.tax_identification_number) {
            baseItem.tax_identification_number = item.tax_identification_number;
          }
          if (item.phone_number) {
            baseItem.phone_number = item.phone_number;
          }
          if (item.email) {
            baseItem.email = item.email;
          }
          if (item.address) {
            baseItem.address = item.address;
          }

          // Only add reference fields based on payment_type
          if (payment_type === "CONSULTANT" && item.consultant) {
            // For consultants from HR applicants, use consultant_legacy_id field
            // since the backend expects User IDs in consultant field, not consultancy_applicants IDs
            baseItem.consultant_legacy_id = item.consultant;
            console.log("Setting consultant_legacy_id for consultant applicant:", item.consultant);
          }
          if (payment_type === "FACILITATOR" && item.facilitator) {
            // For facilitators from HR applicants, use facilitator_legacy_id field
            baseItem.facilitator_legacy_id = item.facilitator;
            console.log("Setting facilitator_legacy_id for facilitator applicant:", item.facilitator);
          }
          if (payment_type === "ADHOC_STAFF" && item.adhoc_staff) {
            // For adhoc staff from applicants, use staff_legacy_id field
            // since the backend might expect adhoc staff database IDs in adhoc_staff field
            baseItem.staff_legacy_id = item.adhoc_staff;
            console.log("Setting staff_legacy_id for adhoc applicant:", item.adhoc_staff);
          }

          return baseItem;
        });

        console.log("Cleaned payment items before FormData:", cleanedPaymentItems);

        // Try as FormData array format
        cleanedPaymentItems.forEach((item, index) => {
          Object.entries(item).forEach(([key, value]) => {
            // Skip the regular consultant/facilitator/adhoc_staff fields since we're using legacy_id fields
            // This prevents sending both consultant and consultant_legacy_id
            const skipFields = ['consultant', 'facilitator', 'adhoc_staff'];
            if (skipFields.includes(key)) {
              return; // Skip these fields as we're using the _legacy_id versions
            }

            if (value !== null && value !== undefined && value !== "") {
              formData.append(`payment_items[${index}][${key}]`, String(value));
            }
          });
        });
      }

      setSaving(true);
      // Saved directly so a failure is shown and the new request's id is known for the uploads
      const res = id
        ? await AxiosWithToken.patch(`/admins/payments/requests/${id}/`, formData, { headers: { "Content-Type": "multipart/form-data" } })
        : await AxiosWithToken.post("/admins/payments/requests/", formData, { headers: { "Content-Type": "multipart/form-data" } });
      const requestId = id || res?.data?.data?.id || res?.data?.id;
      if (requestId && pending.length) {
        try {
          await uploadPaymentRequestFiles(requestId, pending);
        } catch (e) {
          toast.error(apiError(e, "The payment request was saved, but the files could not be uploaded. Add them on the request."));
        }
      }
      await queryClient.invalidateQueries({ queryKey: ["paymentRequests"] });
      toast.success(id ? "Payment request updated." : "Payment request submitted.");
      sessionStorage.removeItem("paymentRequestFormData");
      router.push(AdminRoutes.INDEX_PAYMENT_REQUEST);
    } catch (error: any) {
      toast.error(apiError(error, "The payment request could not be saved."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <PaymentRequestLayout>
      <form onSubmit={onSubmit} className='space-y-3'>
        <h1 className='text-xl font-bold'>Supporting documents</h1>

        {id ? (
          <PaymentRequestDocumentsCard requestId={id} />
        ) : (
          <>
            <OnFileForOrder purchaseOrderId={poId} />
            <section className='space-y-2 pt-2'>
              <h2 className='text-sm font-semibold text-gray-900'>{poId ? "Add more files" : "Upload documents"}</h2>
              <p className='text-xs text-gray-500'>Invoice, delivery note or waybill, job completion certificate, or anything else that supports the payment.</p>
              <PendingFilesEditor value={pending} onChange={setPending} />
            </section>
          </>
        )}

        {error && (
          <div className='text-red-500 text-sm font-semibold'>{error}</div>
        )}

        <div className='flex items-center justify-end gap-x-4'>
          <Button variant='outline' type='button' size='lg' onClick={goBack}>
            Back
          </Button>

          <FormButton size='lg' loading={saving}>
            Finish
          </FormButton>
        </div>
      </form>
    </PaymentRequestLayout>
  );
}
