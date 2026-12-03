"use client";

import React, { useState } from "react";
import { Plus, Minus } from "lucide-react";
import { useForm } from "react-hook-form";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation"; 
import { Form } from "@/components/ui/form";
import Card from "@/components/Card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Upload as UploadFile } from "lucide-react";
import { motion } from "framer-motion";
import VendorRegistationLayout from "./VendorRegistationLayout";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import VendorsDocumentAPI from "@/features/procurement/controllers/vendorDocumentsController";
import VendorsAPI from "@/features/procurement/controllers/vendorsController";
import { useSelector, useDispatch } from "react-redux";
import { RootState } from "@/store/index";

import { Badge } from "@/components/ui/badge";
import { isPublicRegistration } from "@/features/procurement/controllers/publicVendorRegistration";


/**
 * The documents AHNi's 14-point prequalification checklist looks for. Each row is filed under
 * the document type the checklist matches on, so the reviewer sees it next to the right point.
 */
const DOCUMENT_FIELDS: { doc_type: string; label: string; multiple?: boolean; required?: boolean }[] = [
  { doc_type: "Cover Page", label: "Cover letter (the categories and lot numbers you are applying for)" },
  { doc_type: "Company Profile", label: "Company profile: registered address(es), official emails, telephone numbers, contact person and areas of business" },
  { doc_type: "CAC Registration Certificate", label: "CAC certificate of incorporation or business name registration (required)", required: true },
  { doc_type: "CAC Form 02", label: "CAC Form CO2 (allotment of shares), if a limited company" },
  { doc_type: "CAC Form 07", label: "CAC Form CO7 (particulars of directors), if a limited company" },
  { doc_type: "Tax Clearance Certificate", label: "Current tax clearance certificate (required for large businesses)" },
  { doc_type: "Tin Slip", label: "TIN slip (required for small businesses instead of a tax clearance certificate)" },
  { doc_type: "Audited Financial Account", label: "Audited financial accounts for the most recent financial year (not required for small businesses)" },
  { doc_type: "Bank Reference Letter", label: "Bank reference letter addressed to the AHNi Procurement Committee" },
  { doc_type: "Job Orders", label: "Job orders or contracts in the areas you are applying for (at least 5)", multiple: true },
  { doc_type: "Job Delivery Receipt", label: "Proof of delivery: delivery notes or job completion certificates for those orders", multiple: true },
  { doc_type: "Authorized Dealership", label: "Authorised dealership, distributorship or sole representation certificates, if any", multiple: true },
  { doc_type: "Reference Letter", label: "Reference letters from clients", multiple: true },
];

const UploadSchema = z.object({
  files: z
    .array(
      z.object({
        file: z.array(z.instanceof(File)).nullable().optional(), // Optional array of File objects
        description: z.string().optional(), // Optional description
        document_type: z.string().optional(), // Optional document_type
        title: z.string().optional(), // Optional title
      })
    )
    .length(DOCUMENT_FIELDS.length), // one row per document type in DOCUMENT_FIELDS
  supportingDocument: z
    .object({
      file: z.array(z.instanceof(File)).nullable().optional(), // Optional array of File objects
      description: z.string().optional(), // Optional description
      document_type: z.string().optional(), // Optional document_type
      title: z.string().optional(), // Optional title
    })
    .optional(), // Entire object is optional
});

const Upload = () => {
  const router = useRouter();
  const dispatch = useDispatch();

  const pathname = usePathname();
  const { createVendorDocument: createVendorDocumentMutation } =
    VendorsDocumentAPI.useCreateVendorDocument();
  const { createVendor: createVendorMutation } = VendorsAPI.useCreateVendor();
  // the supplier's record (documents already on file; what procurement asked for if returned)
  const [urlVendorId] = useState(() =>
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("id") || "" : "");
  const { data: existingVendor } = VendorsAPI.useGetVendor(urlVendorId, !!urlVendorId);

  const currentVendor = useSelector((state: RootState) => state.vendors.currentVendor);

  const form = useForm({
    resolver: zodResolver(UploadSchema),
    defaultValues: {
      files: Array(DOCUMENT_FIELDS.length).fill({
        file: null,
        description: "",
        document_type: "",
        title: "",
      }),
      supportingDocument: {
        file: null,
        description: "",
        document_type: "",
        title: "",
      },
    },
  });

  const handleInputChange = (
    field: string,
    index: number,
    event: React.ChangeEvent<HTMLInputElement>
  ) => {
    const { value } = event.target;
    const currentValues = form.getValues();

    // @ts-ignore
    if (Array.isArray(currentValues[field])) {
      // For arrays like "files" or "references"
      // @ts-ignore
      const updatedFiles = [...currentValues[field]];

      updatedFiles[index] = { ...updatedFiles[index], description: value };

      // @ts-ignore
      form.setValue(field, updatedFiles);
    } else {
      // For objects like "supportingDocument"

      // @ts-ignore
      form.setValue(field, { ...currentValues[field], description: value });
    }
  };
  const { handleSubmit } = form;

  const currentValues = form.getValues();

  const handleFileChange = (
    field: string,
    index: number,
    e: React.ChangeEvent<HTMLInputElement>,
    document_type?: string
    // eslint-disable-next-line no-unused-vars
  ) => {
    const fileArray = Array.from(e?.target.files || []);
    const file = e?.target.files?.[0]!;

    // @ts-ignore
    if (Array.isArray(currentValues[field])) {
      // For arrays like "files" or "references"
      // @ts-ignore
      const updatedFiles = [...currentValues[field]];
      updatedFiles[index] = {
        ...updatedFiles[index],
        file: fileArray,
        document_type,
        title: file?.name || "",
      };

      // @ts-ignore
      form.setValue(field, updatedFiles);
      // Update uploadedFiles state for UI display
    } else {
      // For objects like "supportingDocument"

      // @ts-ignore
      form.setValue(field, {
        // @ts-ignore
        ...currentValues[field],
        file: fileArray,
        document_type,
        title: file?.name || "",
      });
    }
  };

  const goBack = () => router.back();

  const [fileStatuses, setFileStatuses] = useState<
    Record<string, Record<number, boolean>>
  >({});
  const [fileErrors, setFileErrors] = useState<
    Record<string, Record<number, boolean>>
  >({});

  // State for dynamic Professional Organizations fields
  const [professionalOrgFields, setProfessionalOrgFields] = useState([
    { id: 0, file: null, description: "", title: "" }
  ]);

  const setLoader = (field: string, index: number, status: boolean) => {
    setFileStatuses((prev) => ({
      ...prev,
      [field]: {
        ...prev[field],
        [index]: status,
      },
    }));
  };

  const setError = (field: string, index: number, status: boolean) => {
    setFileErrors((prev) => ({
      ...prev,
      [field]: {
        ...prev[field],
        [index]: status,
      },
    }));
  };

  // Get vendor ID and EOI ID from URL query parameters
  const getQueryParamsFromUrl = () => {
    if (typeof window === 'undefined') return { vendorId: "", eoiId: "" };
    const query = new URLSearchParams(window.location.search);
    return {
      vendorId: query.get("id") || "",
      eoiId: query.get("eoi_id") || "",
    };
  };

  const [vendorId, setVendorId] = useState<string>("");
  const [eoiId, setEoiId] = useState<string>(""); // Preserve EOI ID through registration flow

  // Set vendor ID and EOI ID on mount
  React.useEffect(() => {
    const { vendorId: urlVendorId, eoiId: urlEoiId } = getQueryParamsFromUrl();
    if (urlVendorId) {
      setVendorId(urlVendorId);
      setEoiId(urlEoiId);
    } else {
      // Show error if no vendor ID is found
      toast.error("No vendor ID found. Please start registration from the beginning.");
      // Redirect to registration page after 2 seconds
      setTimeout(() => {
        router.push(isPublicRegistration() ? "/eoi" : "/dashboard/procurement/vendor-management/vendor-registration");
      }, 2000);
    }
  }, [router]);

  // Functions for handling Professional Organizations dynamic fields
  const addProfessionalOrgField = () => {
    const newId = professionalOrgFields.length;
    setProfessionalOrgFields([
      ...professionalOrgFields,
      { id: newId, file: null, description: "", title: "" }
    ]);
  };

  const removeProfessionalOrgField = (idToRemove: number) => {
    if (professionalOrgFields.length > 1) {
      setProfessionalOrgFields(professionalOrgFields.filter(field => field.id !== idToRemove));
    }
  };

  const handleProfessionalOrgFileChange = (id: number, files: FileList | null) => {
    if (files && files.length > 0) {
      const file = files[0];
      setProfessionalOrgFields(prev =>
        prev.map(field =>
          field.id === id
            ? { ...field, file: Array.from(files), title: file.name }
            : field
        )
      );
    }
  };

  const handleProfessionalOrgDescriptionChange = (id: number, description: string) => {
    setProfessionalOrgFields(prev =>
      prev.map(field =>
        field.id === id
          ? { ...field, description }
          : field
      )
    );
  };

  const onSubmit = async (data: {
    files: any[];
    supportingDocument: { file: any };
  }) => {
    try {
      if (!vendorId) {
        toast.error("No vendor ID found. Please start registration from the beginning.");
        return;
      }

      console.log("Uploading documents for vendor ID:", vendorId);

      // The non-negotiable documents: CAC registration, and a tax clearance certificate
      // (large businesses) or a TIN slip (small businesses)
      const onFile: string[] = (existingVendor as any)?.data?.uploaded_document_types || [];
      const hasDoc = (type: string) =>
        onFile.includes(type) ||
        data.files.some((f: any, i: number) => DOCUMENT_FIELDS[i]?.doc_type === type && f?.file && (!Array.isArray(f.file) || f.file.length));
      if (!hasDoc("CAC Registration Certificate")) {
        toast.error("Please upload your CAC registration document. AHNi cannot prequalify a supplier without it.");
        return;
      }
      if (!hasDoc("Tax Clearance Certificate") && !hasDoc("Tin Slip")) {
        toast.error("Please upload a tax clearance certificate, or a TIN slip if you are a small business.");
        return;
      }

      // Use the vendor ID from state
      const createdVendorId = String(vendorId);

      // Upload documents for the existing vendor
      // Prepare all files and add them to FormData
      const allFiles = [
        ...data.files.map((file, index) => ({ field: "files", index, file })),
        // Add professional organizations files
        ...professionalOrgFields
          .filter(field => field.file && field.file.length > 0)
          .map((field, index) => ({
            field: "professional_organizations",
            index,
            file: {
              file: field.file,
              description: field.description,
              title: field.title,
              document_type: "Professional Membership"
            }
          })),
        ...(data.supportingDocument?.file
          ? [
              {
                field: "supportingDocument",
                index: 0,
                file: data.supportingDocument,
              },
            ]
          : []),
      ];

    // For each file, append it to FormData and handle loading/error states
    for (let { field, index, file } of allFiles) {
      if (!file.file) continue; // Skip if no file uploaded

      const clonedFile = file?.file;

      try {
        setLoader(field, index, true); // Set loader for the current file

        // Prepare FormData object
        const formData = new FormData();

        // Append all files
        clonedFile.forEach((file: string | Blob) => {
          formData.append("files", file); // The key "files" must match what the backend expects
        });

        // const newArray = ["hello"];
        // Append file and additional data to FormData
        // @ts-ignore
        // formData.append(`files`, file?.file);
        // formData.append(`files`, clonedFile);
        formData.append(`document_type`, file?.document_type || "");
        formData.append(`title`, file?.title || "");
        formData.append(`description`, file.description || "");
        formData.append(`vendor`, createdVendorId || "");

        // Send the request
        await createVendorDocumentMutation(formData);
        toast.success(`Successfully uploaded file`);
        setError(field, index, false); // Mark the file as failed
      } catch (error) {
        console.error(`Error uploading file`, error);
        setError(field, index, true); // Mark the file as failed
        toast.error(`Failed to upload file`);
      } finally {
        setLoader(field, index, false); // Clear loader for the current file
      }
    }

    // Navigate to attestation (final step)
    toast.success("Documents uploaded successfully! Please complete the attestation.");
    let path = pathname;
    path = path.substring(0, path.lastIndexOf("/"));
    path += `/attestation?id=${vendorId}${eoiId ? `&eoi_id=${eoiId}` : ''}`;
    router.push(path);

    } catch (error) {
      console.error("Error creating vendor:", error);
      toast.error("Failed to complete vendor registration");
    }
  };

  const documentFields = DOCUMENT_FIELDS;

  const renderFileUploadRow = (
    // fileName: any,
    field: string,
    label: string,
    index: number,
    placeholder?: string,
    title?: string,
    document_type?: string,
    multiple?: boolean
  ) => {
    const isLoading = fileStatuses[field]?.[index] || false;
    const hasError = fileErrors[field]?.[index] || false;
    // const currentValues = formx.getValues();

    // const fileName = currentValues[field]?.[index] || ""; // Get the file name for display

    // @ts-ignore
    const files = form.watch(field);

    // @ts-ignore
    const fileName = files?.[index]?.title || files?.title || "";
    const fileNamex =
      files?.[index]?.file?.map(
        (
          file: {
            name:
              | string
              | number
              | boolean
              | React.ReactElement<
                  any,
                  string | React.JSXElementConstructor<any>
                >
              | Iterable<React.ReactNode>
              | React.ReactPortal
              | null
              | undefined;
          },
          i: React.Key | null | undefined
        ) => {
          return (
            <Badge key={i} className='py-2 rounded-lg bg-[#EBE8E1] text-black'>
              {file.name}
            </Badge>
          );
        }
      ) ||
      // @ts-ignore
      files?.title ||
      "";

    return (
      <div key={index} className='mb-4 w-full'>
        <h5 className='font-bold text-[12px] mb-2'>{label}</h5>
        <div className='flex items-center w-full gap-2 h-[50px]'>
          <div className='w-full max-w-[142px] h-[52px] rounded-[8px] border flex justify-center items-center text-gray-800'>
            <>
              <input
                // id={`fileInput-${index}`}
                id={`fileInput-${field}-${index}`}
                type='file'
                multiple={multiple}
                onChange={(e) =>
                  handleFileChange(field, index, e || null, document_type)
                }
                className='hidden'
                name={`fileInput-${field}-${index}`}
              />
              <motion.label
                htmlFor={`fileInput-${field}-${index}`}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.9 }}
                className='cursor-pointer flex gap-4 text-sm px-1 py-2 rounded'
              >
                {fileName ? (
                  <div className='overflow-hidden max-w-[120px]  w-full'>
                    <span className=' ml-2 text-sm text-gray-500 whitespace-nowrap'>
                      {fileName}
                    </span>
                  </div>
                ) : (
                  <div className='px-3 flex gap-4 w-full '>
                    <UploadFile size={20} />
                    Select File
                  </div>
                )}
              </motion.label>
            </>
          </div>

          <Input
            type='text'
            name={`${field}-${index}-description`}
            // {...register(`${field}.${index}.description`)}
            placeholder={placeholder || "Enter description (if any)"}
            className='h-[52px] rounded-[8px] bg-white relative top-[1px]'
            onChange={(e) => handleInputChange(field, index, e)}
          />

          {isLoading && <span className='loader'>Uploading...</span>}
          {hasError && !isLoading && <span className='error'>Failed</span>}
        </div>
        {fileNamex && multiple && (
          <div className='  w-full'>
            {/* <span className=' ml-2 text-sm text-gray-500 whitespace-nowrap'> */}
            <div className='flex items-center gap-2 flex-wrap mt-2'>
              {fileNamex}
            </div>
            {/* </span> */}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className='space-y-6 min-h-screen'>
      <VendorRegistationLayout>
        <Form {...form}>
          <form onSubmit={handleSubmit(onSubmit)}>
            <Card className='space-y-6 py-5'>
              <h4 className='text-lg font-semibold'>Uploads</h4>
              {(existingVendor as any)?.data?.status === "Returned" && (
                <div role='alert' className='rounded-md border-l-4 border-[#FD4A36] bg-[#fff4f2] p-4 text-sm text-[#0C2957]'>
                  <p className='font-semibold'>AHNi Procurement has asked for more documents</p>
                  {((existingVendor as any)?.data?.missing_documents || []).length > 0 && (
                    <ul className='mt-2 list-disc pl-5'>
                      {(existingVendor as any).data.missing_documents.map((d: string) => (
                        <li key={d}>{DOCUMENT_FIELDS.find((f) => f.doc_type === d)?.label || d}</li>
                      ))}
                    </ul>
                  )}
                  {(existingVendor as any)?.data?.review_note && (
                    <p className='mt-2 whitespace-pre-line'>{(existingVendor as any).data.review_note}</p>
                  )}
                  <p className='mt-2'>Upload them below, then complete the attestation to resubmit. Documents you sent before are kept.</p>
                </div>
              )}
              {documentFields.map(({ label, doc_type, multiple }, index) => {
                return renderFileUploadRow(
                  // fileName,
                  "files",
                  label,
                  index,
                  "",
                  label,
                  doc_type,
                  multiple
                );
              })}

              <Separator />

              {/* Professional Organizations Section */}
              <h5 className='font-bold text-[12px] mb-2'>
                Evidence of Registration with Professional Organizations, Regulatory Bodies, Manufacturers and/or Certificate of Authorized Dealership and Distributorship with Makes, Brands, Equipment, Machine and/or accessories as it relates to field of business endevour
              </h5>

              {professionalOrgFields.map((field, index) => (
                <div key={field.id} className='mb-4 w-full'>
                  <div className='flex items-center w-full gap-2 h-[50px]'>
                    <div className='w-full max-w-[142px] h-[52px] rounded-[8px] border flex justify-center items-center text-gray-800'>
                      <input
                        id={`professional-org-${field.id}`}
                        type='file'
                        onChange={(e) => handleProfessionalOrgFileChange(field.id, e.target.files)}
                        className='hidden'
                        accept='.pdf,.doc,.docx,.jpg,.jpeg,.png'
                      />
                      <motion.label
                        htmlFor={`professional-org-${field.id}`}
                        whileHover={{ scale: 1.1 }}
                        whileTap={{ scale: 0.9 }}
                        className='cursor-pointer flex gap-4 text-sm px-1 py-2 rounded'
                      >
                        {field.title ? (
                          <div className='overflow-hidden max-w-[120px] w-full'>
                            <span className='ml-2 text-sm text-gray-500 whitespace-nowrap'>
                              {field.title}
                            </span>
                          </div>
                        ) : (
                          <div className='px-3 flex gap-4 w-full'>
                            <UploadFile size={20} />
                            Select File
                          </div>
                        )}
                      </motion.label>
                    </div>

                    <Input
                      type='text'
                      placeholder='Enter description (if any)'
                      className='h-[52px] rounded-[8px] bg-white relative top-[1px]'
                      value={field.description}
                      onChange={(e) => handleProfessionalOrgDescriptionChange(field.id, e.target.value)}
                    />

                    {professionalOrgFields.length > 1 && (
                      <Button
                        type='button'
                        variant='outline'
                        size='sm'
                        onClick={() => removeProfessionalOrgField(field.id)}
                        className='h-[52px] px-3 border-red-300 text-red-600 hover:bg-red-50'
                      >
                        <Minus size={16} />
                      </Button>
                    )}
                  </div>
                </div>
              ))}

              <div className='flex justify-end mb-4'>
                <Button
                  type='button'
                  variant='outline'
                  size='sm'
                  onClick={addProfessionalOrgField}
                  className='flex items-center gap-2 text-blue-600 border-blue-300 hover:bg-blue-50'
                >
                  <Plus size={16} />
                  Add More Professional Organizations
                </Button>
              </div>

              <Separator />

              {/* Supporting Documents Section */}
              <h5 className='font-bold text-[12px] mb-2'>
                Any other relevant supporting document(s) that could aid your
                expression of interest.
              </h5>
              {renderFileUploadRow(
                // form,
                "supportingDocument",
                "",
                0,
                "",
                "label",
                "Other Documents"
              )}
            </Card>

            {/* Navigation Buttons */}
            <div className='flex justify-between gap-5 mt-10'>
              <Button
                onClick={goBack}
                type='button'
                className='bg-brand-light text-primary dark:text-gray-500'
              >
                Previous
              </Button>
              <Button type='submit' className='bg-primary text-white'>
                Proceed
              </Button>
            </div>
          </form>
        </Form>
      </VendorRegistationLayout>
    </div>
  );
};

export default Upload;
