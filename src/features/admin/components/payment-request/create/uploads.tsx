"use client";
import FormButton from "@/components/FormButton";
import { Button } from "@/components/ui/button";
import PaymentRequestLayout from "./Layout";
import { toast } from "sonner";
import { TPaymentRequestFormData } from "@/features/admin/types/payment-request";
import {
  useCreatePaymentRequest,
  useGetSinglePaymentRequest,
  useGetSinglePaymentRequestQuery,
  useModifyPaymentRequest,
} from "@/features/admin/controllers/paymentRequestController";
import AddSquareIcon from "@/components/icons/AddSquareIcon";
import React, { useEffect, useState } from "react";
import Upload from "@/components/Upload";
import { AdminRoutes } from "@/constants/RouterConstants";
// import { useLocation, useNavigate, useSearchParams } from ''
// import DocumentCard from "pages/protectedPages/projects/create/DocumentCard";
import { useSearchParams, useRouter, usePathname } from "next/navigation";
import DocumentCard from "@/features/projects/components/projects/create/DocumentCard";

export default function FileUploads() {
  const [file, setFile] = useState<File>();
  const [error, setError] = useState("");

  const [document, setDocument] = useState("");
  const [pageNumber] = useState<number>(1);

  function onDocumentLoadSuccess(_: { numPages: number }): void {
    // Document loaded successfully
  }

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

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    console.log("File input changed:", e.target.files);
    if (e.target.files && e.target.files.length > 0) {
      console.log("Setting file:", e.target.files[0]);
      setFile(e.target.files[0]);
    } else {
      console.log("No files selected or files array is empty");
    }
  };

  const { createPaymentRequest, isLoading: isCreateLoading } =
    useCreatePaymentRequest();

  const { modifyPaymentRequest, isLoading: isModifyLoading } =
    useModifyPaymentRequest(id || "");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      console.log("File state at submit:", file);
      console.log("Document state at submit:", document);

      if (!file && !document) {
        setError("Please select a file");
        return;
      }

      const {
        payment_type,
        payment_date,
        payment_reason,
        purchase_order,
        reviewer,
        authorizer,
        approver,
        payment_items,
      } = JSON.parse(
        sessionStorage.getItem("paymentRequestFormData") || "{}"
      ) as TPaymentRequestFormData;

      const formData = new FormData();
      console.log("File being appended to FormData:", file);

      // Main payment request fields
      formData.append("payment_type", payment_type || "OTHER");
      formData.append("payment_date", payment_date || "");
      formData.append("payment_reason", payment_reason || "");
      formData.append("reviewer", reviewer || "");
      formData.append("authorizer", authorizer || "");
      formData.append("approver", approver || "");

      // Only append document if a new file was uploaded
      if (file && file instanceof File) {
        formData.append("document", file);
      }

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

      if (id) {
        await modifyPaymentRequest(formData as any);
      } else {
        await createPaymentRequest(formData as any);
      }

      router.push(AdminRoutes.INDEX_PAYMENT_REQUEST);
      sessionStorage.removeItem("paymentRequestFormData");
    } catch (error: any) {
      toast.error(error.data.message ?? "Something went wrong");
    }
  };

  const { data: paymentRequest } = useGetSinglePaymentRequest(id || "", !!id);
  console.log({ paymentRequest: paymentRequest?.data?.document });

  useEffect(() => {
    if (paymentRequest) {
      setDocument(paymentRequest?.data?.document);
      // Don't set file to document URL - file should only be set when user uploads a new file
    }
  }, [paymentRequest]);

  return (
    <PaymentRequestLayout>
      <form onSubmit={onSubmit} className='space-y-3'>
        <h1 className='text-xl font-bold'>File Uploads</h1>

        {document ? (
          <DocumentCard
            id={document}
            title='Payment Request Document'
            file={document}
            onLoadSuccess={onDocumentLoadSuccess}
            pageNumber={pageNumber}
            uploadedDateTime={paymentRequest?.data.created_datetime ?? ""}
            onDeleteDocument={() => setDocument("")}
          />
        ) : (
          <Upload onChange={handleChange}>
            <Button
              className='flex gap-2 py-6 bg-brand-light text-red-500 dark:bg-primary dark:text-white'
              type='button'
            >
              <AddSquareIcon />
              Upload Document
            </Button>
          </Upload>
        )}

        {file && <span>{file.name}</span>}

        {error && (
          <div className='text-red-500 text-sm font-semibold'>{error}</div>
        )}

        <div className='relative w-full h-48'></div>
        <div className='flex items-center justify-end gap-x-4'>
          <Button variant='outline' type='button' size='lg' onClick={goBack}>
            Back
          </Button>

          <FormButton size='lg' loading={isCreateLoading || isModifyLoading}>
            Finish
          </FormButton>
        </div>
      </form>
    </PaymentRequestLayout>
  );
}
