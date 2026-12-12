"use client";

import Link from "next/link";
import {
  VENDOR_SELECTION_COMMITTEE_MIN,
  cleanMessage,
  extractProblems,
  useProcurementRole,
  useVendorSelectionCommittees,
} from "@/features/procurement/controllers/complianceController";
import { InfoNote, PolicyProblems } from "@/features/procurement/components/compliance/ComplianceUi";
import Card from "@/components/Card";
import { LoadingSpinner } from "@/components/Loading";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, ChevronDown, ChevronUp } from "lucide-react";
import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  useGetAllVendorPrequalifications,
  useCreateVendorPrequalification,
} from "@/features/procurement/controllers/vendorPrequalificationController";
import { toast } from "sonner";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Icon } from "@iconify/react";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import { z } from "zod";
import { VendorPrequalificationSchema } from "@/features/procurement/types/vendor-prequalification";
import { zodResolver } from "@hookform/resolvers/zod";
import FormButton from "@/components/FormButton";
import { RouteEnum } from "@/constants/RouterConstants";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useGetCurrentUser } from "@/features/auth/controllers/userController";
import { Textarea } from "@/components/ui/textarea";

type FormData = {
  passed: boolean;  // Changed from 'score' to 'passed' to match backend
  criteria: string;
  remark: string;
  not_applicable?: boolean; // reviewer judged the point does not apply (left out of the score)
  evaluated?: boolean;      // Pass, Fail or N/A chosen (a note alone does not count)
};

/** Is a checklist point waived for this supplier? (AHNi: small businesses skip tax clearance and
 * audited accounts and give a TIN slip instead; large businesses skip the TIN slip.) */
const isWaived = (criteria: any, smallBusiness: boolean) =>
  (smallBusiness && criteria.exempted_for_small_business) || (!smallBusiness && criteria.required_for_small_business);

const StartPrequalification = () => {
  const [formData, setFormData] = useState<FormData[] | null>([]);
  const [smallBusiness, setSmallBusiness] = useState(false);
  const [decision, setDecision] = useState<"approve" | "return" | "reject" | "">("");
  const [decisionNote, setDecisionNote] = useState("");
  const [decisionProblems, setDecisionProblems] = useState<string[]>([]);
  // Manual 4.19: approval is reserved to members of a management-approved vendor selection committee
  const procurementRole = useProcurementRole();
  const { data: committees = [] } = useVendorSelectionCommittees({ status: "APPROVED" });
  const onApprovedCommittee = committees.some(
    (c) => !!procurementRole.userId && c.members?.includes(procurementRole.userId) && (c.members?.length || 0) >= VENDOR_SELECTION_COMMITTEE_MIN
  );
  const [missingDocs, setMissingDocs] = useState<string[]>([]);
  const [showVendorDetails, setShowVendorDetails] = useState(false);

  const { id } = useParams();
  const router = useRouter();
  const { data: userData } = useGetCurrentUser();

  const { data: vendors, isLoading, error: fetchError } = useGetAllVendorPrequalifications({
    page: 1,
    size: 20,
    vendor: id as string,
  });

  // A re-review (after a return) starts from the earlier answers: before, the radios showed them
  // but the score ignored them until each point was clicked again
  useEffect(() => {
    const cats: any[] = (vendors as any)?.categories || [];
    if (!cats.length) return;
    setFormData((prev) => {
      if (prev && prev.length) return prev;
      return cats.filter((c) => c.evaluated).map((c) => ({
        criteria: c.id, passed: !!c.score, remark: c.remark || "", not_applicable: !!c.not_applicable, evaluated: true,
      }));
    });
    if ((vendors as any)?.vendor?.is_small_business) setSmallBusiness(true);
  }, [vendors]);

  const { createVendorPrequalification, isLoading: loading } =
    useCreateVendorPrequalification();

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;  // Use 'name' instead of 'id' - name contains the criteria UUID
    // Convert value to boolean if it's a string representation of a boolean
    const booleanValue = value === "true" ? true : false;
    const notApplicable = value === "na";

    setFormData((prevData: FormData[] | null) => {
      // Ensure prevData is an array, fallback to an empty array if null
      const dataArray = prevData ?? [];

      // Check if the criteria already exists in the array
      const existingIndex = dataArray?.findIndex(
        (item) => item?.criteria === name
      );

      if (existingIndex !== -1) {
        // Update the passed status for the existing criteria
        const updatedData = [...dataArray];
        updatedData[existingIndex] = {
          ...updatedData[existingIndex],
          passed: booleanValue,
          not_applicable: notApplicable,
          evaluated: true,
        };
        return updatedData;
      } else {
        // Add a new entry for the criteria
        return [...dataArray, { passed: booleanValue, criteria: name, remark: "", not_applicable: notApplicable, evaluated: true }];
      }
    });
  };

  const handleRemarkChange = (criteriaId: string, remarkText: string) => {
    setFormData((prevData: FormData[] | null) => {
      const dataArray = prevData ?? [];
      const existingIndex = dataArray?.findIndex(
        (item) => item?.criteria === criteriaId
      );

      if (existingIndex !== -1) {
        // Update the remark for existing criteria
        const updatedData = [...dataArray];
        updatedData[existingIndex] = {
          ...updatedData[existingIndex],
          remark: remarkText,
        };
        return updatedData;
      } else {
        // Create new entry with remark (no passed status yet)
        return [...dataArray, { passed: false, criteria: criteriaId, remark: remarkText, evaluated: false }];
      }
    });
  };

  const form = useForm<z.infer<typeof VendorPrequalificationSchema>>({
    resolver: zodResolver(VendorPrequalificationSchema),
    defaultValues: {
      vendor: id,
      approved_categories: [],
    },
  });

  const onSubmit = async (
    data: z.infer<typeof VendorPrequalificationSchema>
  ) => {
    try {
      if (!vendors) {
        toast.error("Vendor data not loaded");
        return;
      }

      if (!decision) {
        toast.error("Choose a decision: approve, return for missing documents, or reject.");
        return;
      }
      if (decision === "approve" && !(data as any)?.approved_categories?.length) {
        toast.error("Tick the categories you approve this supplier for: a supplier approved for no category is never invited to quote.");
        return;
      }
      if (decision === "return" && !missingDocs.length && !decisionNote.trim()) {
        toast.error("Tick the documents the supplier must provide, or write a note for them.");
        return;
      }
      if (decision === "reject" && !decisionNote.trim()) {
        toast.error("Please give the reason for rejecting; it is sent to the supplier.");
        return;
      }
      // Every point that applies needs Pass, Fail or N/A before approving (waived points are filled in below)
      const toScore = (vendors.categories || []).filter((c: any) => !isWaived(c, smallBusiness));
      const missing = toScore.filter((c: any) => !formData?.find((f) => f.criteria === c.id && f.evaluated));
      if (decision === "approve" && missing.length) {
        toast.error(`Please evaluate every point. Still to do: ${missing.map((c: any) => c.display_order).join(", ")}`);
        return;
      }
      const results = (vendors.categories || []).map((c: any) => {
        const entry = formData?.find((f) => f.criteria === c.id);
        const waived = isWaived(c, smallBusiness);
        return {
          criteria: c.id,
          passed: waived ? false : !!entry?.passed,
          not_applicable: waived || !!entry?.not_applicable,
          remark: entry?.remark || (waived ? (smallBusiness ? "Waived: small business" : "Waived: not a small business") : ""),
        };
      });

      const finalData = {
        vendor: data.vendor,
        financial_year: vendors?.financial_year_id,
        prequalifications: results,
        approved_categories: data.approved_categories,
        is_small_business: smallBusiness,
        decision,
        note: decisionNote.trim(),
        missing_documents: decision === "return" ? missingDocs : [],
      };

      await createVendorPrequalification(finalData);
      toast.success(
        decision === "approve"
          ? "Supplier approved. Their vendor portal login has been emailed to them."
          : decision === "return"
          ? "Registration returned. The supplier has been emailed the list of documents to provide."
          : "Registration rejected. The supplier has been emailed the reason."
      );
      router.push(RouteEnum.VENDOR_MANAGEMENT);
    } catch (error: any) {
      console.error("Prequalification submission error:", error);

      // Show the server's reason (e.g. Manual 4.19: only members of an approved vendor selection
      // committee approve a supplier's prequalification)
      const reason = error?.response ? extractProblems(error).join(" ") : cleanMessage(String(error?.message || ""));
      setDecisionProblems(reason ? [reason] : ["Failed to submit prequalification. Please try again."]);
      toast.error(reason || "Failed to submit prequalification. Please try again.", { duration: 15000 });
    }
  };

  return (
    <div className='space-y-5'>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbPage>Procurement</BreadcrumbPage>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <Icon icon='iconoir:slash' />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>Prequalification</BreadcrumbPage>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <Icon icon='iconoir:slash' />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>Start Prequalification</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <Button
        onClick={() => router.back()}
        variant='outline'
        className='gap-2 text-primary border-primary'
      >
        <span>
          <ArrowLeft size={15} />
        </span>
        View Vendor info
      </Button>

      {/* Assignment Status Banners */}
      {vendors?.assignment_info?.is_assigned && vendors?.assignment_info?.assigned_to === userData?.data?.id && (
        <Alert className="bg-blue-50 border-blue-200">
          <Icon icon="mdi:account-check" className="h-4 w-4 text-blue-600" />
          <AlertDescription className="text-blue-800">
            This vendor is assigned to you. You can now complete the prequalification.
          </AlertDescription>
        </Alert>
      )}

      {vendors?.assignment_info?.is_assigned && vendors?.assignment_info?.assigned_to !== userData?.data?.id && (
        <Alert className="bg-red-50 border-red-200">
          <Icon icon="mdi:alert-circle" className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <strong>Vendor Already Assigned:</strong> This vendor is currently being prequalified by another procurement officer.
            {vendors?.assignment_info?.assigned_to_name && (
              <span> Assigned to: <strong>{vendors.assignment_info.assigned_to_name}</strong></span>
            )}
          </AlertDescription>
        </Alert>
      )}

      {/* Error Alert */}
      {fetchError && (
        <Alert className="bg-red-50 border-red-200">
          <Icon icon="mdi:alert-circle" className="h-4 w-4 text-red-600" />
          <AlertDescription className="text-red-800">
            <strong>Error:</strong> {fetchError.message}
          </AlertDescription>
        </Alert>
      )}

      {isLoading && <LoadingSpinner />}

      {/* Vendor Summary Card at Top */}
      {vendors?.vendor && (
        <div className='space-y-4'>
          <div className='bg-gradient-to-r from-blue-50 to-indigo-50 border-l-4 border-blue-600 rounded-lg p-5'>
            <div className='flex items-start justify-between'>
              <div className='flex-1'>
                <h2 className='text-2xl font-bold text-gray-900'>{vendors.vendor.company_name}</h2>
                <div className='mt-3 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm'>
                  <div>
                    <label className='text-gray-500 font-medium'>Registration #</label>
                    <p className='font-semibold'>{vendors.vendor.company_registration_number}</p>
                  </div>
                  <div>
                    <label className='text-gray-500 font-medium'>TIN</label>
                    <p className='font-semibold'>{vendors.vendor.tin}</p>
                  </div>
                  <div>
                    <label className='text-gray-500 font-medium'>Business Type</label>
                    <p className='font-semibold'>{vendors.vendor.type_of_business}</p>
                  </div>
                  <div>
                    <label className='text-gray-500 font-medium'>State</label>
                    <p className='font-semibold'>{vendors.vendor.state || 'N/A'}</p>
                  </div>
                </div>
              </div>
              <Button
                onClick={() => setShowVendorDetails(!showVendorDetails)}
                variant='outline'
                className='ml-4'
              >
                {showVendorDetails ? (
                  <>
                    <ChevronUp className="w-4 h-4 mr-2" />
                    Hide Full Details
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4 mr-2" />
                    View Full Details
                  </>
                )}
              </Button>
            </div>
          </div>

          {/* Collapsible Full Vendor Details */}
          {showVendorDetails && (
            <div className='space-y-4 animate-in slide-in-from-top-2'>
              {/* Company Information */}
              <div className='bg-white border shadow-sm rounded-xl'>
                <div className='p-4 bg-gray-50 border-b'>
                  <h3 className='font-bold text-lg flex items-center gap-2'>
                    <Icon icon="mdi:office-building" className="w-5 h-5 text-blue-600" />
                    Company Information
                  </h3>
                </div>
                <div className='p-4 grid grid-cols-1 md:grid-cols-3 gap-4'>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Company Name</label>
                    <p className='text-sm font-semibold mt-1'>{vendors.vendor.company_name}</p>
                  </div>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Registration Number</label>
                    <p className='text-sm mt-1'>{vendors.vendor.company_registration_number}</p>
                  </div>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Year of Incorporation</label>
                    <p className='text-sm mt-1'>{vendors.vendor.year_or_incorperation}</p>
                  </div>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Business Type</label>
                    <p className='text-sm mt-1'>{vendors.vendor.type_of_business}</p>
                  </div>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>TIN</label>
                    <p className='text-sm mt-1'>{vendors.vendor.tin}</p>
                  </div>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Chairman</label>
                    <p className='text-sm mt-1'>{vendors.vendor.company_chairman || 'N/A'}</p>
                  </div>
                  <div className='md:col-span-3'>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Nature of Business</label>
                    <p className='text-sm mt-1'>{vendors.vendor.nature_of_business || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* Contact Information */}
              <div className='bg-white border shadow-sm rounded-xl'>
                <div className='p-4 bg-gray-50 border-b'>
                  <h3 className='font-bold text-lg flex items-center gap-2'>
                    <Icon icon="mdi:contacts" className="w-5 h-5 text-blue-600" />
                    Contact Information
                  </h3>
                </div>
                <div className='p-4 grid grid-cols-1 md:grid-cols-3 gap-4'>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Email</label>
                    <p className='text-sm mt-1'>{vendors.vendor.email}</p>
                  </div>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Phone Numbers</label>
                    <p className='text-sm mt-1'>{vendors.vendor.phone_numbers || 'N/A'}</p>
                  </div>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Website</label>
                    <p className='text-sm mt-1'>{vendors.vendor.website || 'N/A'}</p>
                  </div>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>State</label>
                    <p className='text-sm mt-1'>{vendors.vendor.state || 'N/A'}</p>
                  </div>
                  <div className='md:col-span-2'>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Company Address</label>
                    <p className='text-sm mt-1'>{vendors.vendor.company_address}</p>
                  </div>
                </div>
              </div>

              {/* Banking Information */}
              <div className='bg-white border shadow-sm rounded-xl'>
                <div className='p-4 bg-gray-50 border-b'>
                  <h3 className='font-bold text-lg flex items-center gap-2'>
                    <Icon icon="mdi:bank" className="w-5 h-5 text-blue-600" />
                    Banking & Financial Information
                  </h3>
                </div>
                <div className='p-4 grid grid-cols-1 md:grid-cols-2 gap-4'>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Account Name</label>
                    <p className='text-sm mt-1'>{vendors.vendor.account_name || 'N/A'}</p>
                  </div>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Account Number</label>
                    <p className='text-sm mt-1'>{vendors.vendor.account_number || 'N/A'}</p>
                  </div>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Bank Name</label>
                    <p className='text-sm mt-1'>{vendors.vendor.bank_name || 'N/A'}</p>
                  </div>
                  <div>
                    <label className='text-xs font-medium text-gray-500 uppercase'>Bank Address</label>
                    <p className='text-sm mt-1'>{vendors.vendor.bank_address || 'N/A'}</p>
                  </div>
                </div>
              </div>

              {/* All Uploaded Documents */}
              {vendors.vendor.vendor_documents && vendors.vendor.vendor_documents.length > 0 && (
                <div className='bg-white border shadow-sm rounded-xl'>
                  <div className='p-4 bg-gray-50 border-b'>
                    <h3 className='font-bold text-lg flex items-center gap-2'>
                      <Icon icon="mdi:file-document-multiple" className="w-5 h-5 text-blue-600" />
                      All Uploaded Documents ({vendors.vendor.vendor_documents.length})
                    </h3>
                  </div>
                  <div className='p-4'>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
                      {vendors.vendor.vendor_documents.map((doc: any) => (
                        <div key={doc.id} className='border rounded-lg p-3 hover:bg-gray-50 transition'>
                          <div className='flex items-start justify-between'>
                            <div className='flex-1'>
                              <div className='flex items-center gap-2 mb-1'>
                                <Icon icon="mdi:file-pdf-box" className="w-4 h-4 text-red-500" />
                                <h4 className='font-semibold text-sm'>{doc.title}</h4>
                              </div>
                              <p className='text-xs text-gray-600 mb-1'>{doc.document_type}</p>
                              {doc.description && (
                                <p className='text-xs text-gray-500 mb-1'>{doc.description}</p>
                              )}
                              <p className='text-xs text-gray-400'>
                                {new Date(doc.uploaded_datetime).toLocaleDateString()}
                              </p>
                            </div>
                            <div className='flex flex-col gap-1 ml-3'>
                              {doc.files.map((file: any, idx: number) => (
                                <a
                                  key={file.id}
                                  href={file.file_url}
                                  target='_blank'
                                  rel='noopener noreferrer'
                                  className='flex items-center gap-1 px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600 transition text-xs whitespace-nowrap'
                                >
                                  <Icon icon="mdi:eye" className="w-3 h-3" />
                                  View
                                </a>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Key Clients */}
              {vendors.vendor.key_client && vendors.vendor.key_client.length > 0 && (
                <div className='bg-white border shadow-sm rounded-xl'>
                  <div className='p-4 bg-gray-50 border-b'>
                    <h3 className='font-bold text-lg flex items-center gap-2'>
                      <Icon icon="mdi:account-group" className="w-5 h-5 text-blue-600" />
                      Key Clients & References
                    </h3>
                  </div>
                  <div className='p-4 overflow-x-auto'>
                    <table className='min-w-full divide-y divide-gray-200'>
                      <thead className='bg-gray-50'>
                        <tr>
                          <th className='px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase'>Client Name</th>
                          <th className='px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase'>Contact</th>
                          <th className='px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase'>Projects</th>
                          <th className='px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase'>Value</th>
                        </tr>
                      </thead>
                      <tbody className='bg-white divide-y divide-gray-200'>
                        {vendors.vendor.key_client.map((client: any, idx: number) => (
                          <tr key={idx}>
                            <td className='px-3 py-2 text-sm'>{client.name}</td>
                            <td className='px-3 py-2 text-sm'>{client.contact || 'N/A'}</td>
                            <td className='px-3 py-2 text-sm'>{client.projects || 'N/A'}</td>
                            <td className='px-3 py-2 text-sm'>{client.value || 'N/A'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Shareholders */}
              {vendors.vendor.share_holders && vendors.vendor.share_holders.length > 0 && (
                <div className='bg-white border shadow-sm rounded-xl'>
                  <div className='p-4 bg-gray-50 border-b'>
                    <h3 className='font-bold text-lg flex items-center gap-2'>
                      <Icon icon="mdi:account-cash" className="w-5 h-5 text-blue-600" />
                      Shareholders
                    </h3>
                  </div>
                  <div className='p-4 overflow-x-auto'>
                    <table className='min-w-full divide-y divide-gray-200'>
                      <thead className='bg-gray-50'>
                        <tr>
                          <th className='px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase'>Name</th>
                          <th className='px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase'>Shares</th>
                          <th className='px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase'>Nationality</th>
                        </tr>
                      </thead>
                      <tbody className='bg-white divide-y divide-gray-200'>
                        {vendors.vendor.share_holders.map((shareholder: any, idx: number) => (
                          <tr key={idx}>
                            <td className='px-3 py-2 text-sm'>{shareholder.name}</td>
                            <td className='px-3 py-2 text-sm'>{shareholder.shares}</td>
                            <td className='px-3 py-2 text-sm'>{shareholder.nationality || 'N/A'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Key Staff */}
              {vendors.vendor.key_staff && vendors.vendor.key_staff.length > 0 && (
                <div className='bg-white border shadow-sm rounded-xl'>
                  <div className='p-4 bg-gray-50 border-b'>
                    <h3 className='font-bold text-lg flex items-center gap-2'>
                      <Icon icon="mdi:account-tie" className="w-5 h-5 text-blue-600" />
                      Key Staff
                    </h3>
                  </div>
                  <div className='p-4 overflow-x-auto'>
                    <table className='min-w-full divide-y divide-gray-200'>
                      <thead className='bg-gray-50'>
                        <tr>
                          <th className='px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase'>Name</th>
                          <th className='px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase'>Position</th>
                          <th className='px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase'>Qualification</th>
                          <th className='px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase'>Experience</th>
                        </tr>
                      </thead>
                      <tbody className='bg-white divide-y divide-gray-200'>
                        {vendors.vendor.key_staff.map((staff: any, idx: number) => (
                          <tr key={idx}>
                            <td className='px-3 py-2 text-sm'>{staff.name}</td>
                            <td className='px-3 py-2 text-sm'>{staff.position}</td>
                            <td className='px-3 py-2 text-sm'>{staff.qualification || 'N/A'}</td>
                            <td className='px-3 py-2 text-sm'>{staff.experience || 'N/A'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Branches */}
              {vendors.vendor.branches && vendors.vendor.branches.length > 0 && (
                <div className='bg-white border shadow-sm rounded-xl'>
                  <div className='p-4 bg-gray-50 border-b'>
                    <h3 className='font-bold text-lg flex items-center gap-2'>
                      <Icon icon="mdi:office-building-marker" className="w-5 h-5 text-blue-600" />
                      Branch Locations
                    </h3>
                  </div>
                  <div className='p-4'>
                    <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
                      {vendors.vendor.branches.map((branch: any, idx: number) => (
                        <div key={idx} className='border-l-4 border-blue-300 pl-3 py-2'>
                          <p className='font-semibold text-sm'>{branch.state}</p>
                          <p className='text-xs text-gray-600'>{branch.address}</p>
                          {branch.phone && (
                            <p className='text-xs text-gray-500 mt-1'>
                              <Icon icon="mdi:phone" className="w-3 h-3 inline mr-1" />
                              {branch.phone}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Technical Capacity */}
              {(vendors.vendor.installed_capacity || vendors.vendor.brief_of_quality_control || vendors.vendor.production_equipments?.length > 0) && (
                <div className='bg-white border shadow-sm rounded-xl'>
                  <div className='p-4 bg-gray-50 border-b'>
                    <h3 className='font-bold text-lg flex items-center gap-2'>
                      <Icon icon="mdi:factory" className="w-5 h-5 text-blue-600" />
                      Technical Capacity
                    </h3>
                  </div>
                  <div className='p-4 space-y-3'>
                    {vendors.vendor.installed_capacity && (
                      <div>
                        <label className='text-xs font-medium text-gray-500 uppercase'>Installed Capacity</label>
                        <p className='text-sm mt-1'>{vendors.vendor.installed_capacity}</p>
                      </div>
                    )}
                    {vendors.vendor.lagest_capacity_and_utilization && (
                      <div>
                        <label className='text-xs font-medium text-gray-500 uppercase'>Largest Capacity & Utilization</label>
                        <p className='text-sm mt-1'>{vendors.vendor.lagest_capacity_and_utilization}</p>
                      </div>
                    )}
                    {vendors.vendor.number_of_operational_work_shift && (
                      <div>
                        <label className='text-xs font-medium text-gray-500 uppercase'>Operational Work Shifts</label>
                        <p className='text-sm mt-1'>{vendors.vendor.number_of_operational_work_shift}</p>
                      </div>
                    )}
                    {vendors.vendor.brief_of_quality_control && (
                      <div>
                        <label className='text-xs font-medium text-gray-500 uppercase'>Quality Control</label>
                        <p className='text-sm mt-1'>{vendors.vendor.brief_of_quality_control}</p>
                      </div>
                    )}
                    {vendors.vendor.brief_of_sampling && (
                      <div>
                        <label className='text-xs font-medium text-gray-500 uppercase'>Sampling Procedures</label>
                        <p className='text-sm mt-1'>{vendors.vendor.brief_of_sampling}</p>
                      </div>
                    )}
                    {vendors.vendor.production_equipments && vendors.vendor.production_equipments.length > 0 && (
                      <div>
                        <label className='text-xs font-medium text-gray-500 uppercase'>Production Equipment</label>
                        <div className='mt-2 space-y-2'>
                          {vendors.vendor.production_equipments.map((equipment: any, idx: number) => (
                            <div key={idx} className='text-sm border-l-2 border-gray-300 pl-3'>
                              <p className='font-semibold'>{equipment.name}</p>
                              {equipment.quantity && <p className='text-xs text-gray-600'>Quantity: {equipment.quantity}</p>}
                              {equipment.capacity && <p className='text-xs text-gray-600'>Capacity: {equipment.capacity}</p>}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* EOI Criteria Evaluation Section */}
      <div className='bg-blue-50 border-l-4 border-blue-500 p-4 my-6'>
        <h2 className='font-bold text-xl flex items-center gap-2 text-blue-900'>
          <Icon icon="mdi:clipboard-check" className="w-6 h-6" />
          EOI Vendor Registration - 14-Point Checklist Evaluation
        </h2>
        <p className='text-sm text-blue-700 mt-1'>
          For each point, review what the supplier submitted and mark it Pass, Fail or N/A (does not apply to this supplier).
        </p>
        <p className='text-sm text-blue-700 mt-1'>
          To be approved, the supplier must pass the non-negotiable points and at least 80% of the points that apply.
        </p>
        <label className='mt-3 flex items-start gap-2 text-sm text-gray-800'>
          <input
            type='checkbox'
            className='mt-0.5 h-4 w-4 accent-red-600'
            checked={smallBusiness}
            onChange={(e) => setSmallBusiness(e.target.checked)}
          />
          <span>
            <strong>Small business.</strong> Tax clearance and audited accounts are waived; a TIN slip is required instead.
          </span>
        </label>
      </div>

      {vendors && !(vendors?.categories?.length) && (
        <div className='rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900'>
          The 14 prequalification points have not been set up in the system, so this supplier cannot be scored.
          Ask the system administrator to load AHNi's EOI registration checklist.
        </div>
      )}
      {vendors?.categories?.map((criteria: any, index: number) => {
        const currentRemark = formData?.find(item => item.criteria === criteria.id)?.remark || "";

        // Helper function to find related documents
        const getRelatedDocuments = (criteriaName: string) => {
          if (!vendors.vendor.vendor_documents) return [];
          // The checklist says which document types evidence each point
          if (Array.isArray(criteria.document_types) && criteria.document_types.length) {
            return vendors.vendor.vendor_documents.filter((doc: any) =>
              criteria.document_types.includes(doc.document_type)
            );
          }

          const nameUpper = criteriaName.toUpperCase();
          if (nameUpper.includes('TAX CLEARANCE') || nameUpper.includes('CRITERION 4')) {
            return vendors.vendor.vendor_documents.filter((doc: any) =>
              doc.document_type?.includes('Tax Clearance')
            );
          }
          if (nameUpper.includes('TIN') || nameUpper.includes('CRITERION 5')) {
            return vendors.vendor.vendor_documents.filter((doc: any) =>
              doc.document_type?.includes('Tin Slip')
            );
          }
          if (nameUpper.includes('CAC') || nameUpper.includes('REGISTRATION')) {
            return vendors.vendor.vendor_documents.filter((doc: any) =>
              doc.document_type?.includes('CAC')
            );
          }
          if (nameUpper.includes('AUDITED') || nameUpper.includes('FINANCIAL')) {
            return vendors.vendor.vendor_documents.filter((doc: any) =>
              doc.document_type?.includes('Audited Financial Account')
            );
          }
          if (nameUpper.includes('BANK REFERENCE')) {
            return vendors.vendor.vendor_documents.filter((doc: any) =>
              doc.document_type?.includes('Bank Reference Letter')
            );
          }
          if (nameUpper.includes('JOB') || nameUpper.includes('DELIVERY')) {
            return vendors.vendor.vendor_documents.filter((doc: any) =>
              doc.document_type?.includes('Job Orders') || doc.document_type?.includes('Job Delivery Receipt')
            );
          }
          return [];
        };

        const relatedDocs = getRelatedDocuments(criteria.name);

        return (
          <div
            key={criteria.id}
            className='bg-white border-2 border-gray-200 shadow-sm rounded-xl'
          >
            {/* Criterion Header */}
            <div className='bg-gray-50 p-5 border-b-2 border-gray-200'>
              <div className='flex items-start justify-between gap-4'>
                <div className='flex-1'>
                  <div className='flex items-center gap-3 mb-2'>
                    <span className='flex items-center justify-center w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-sm'>
                      {criteria.display_order}
                    </span>
                    <h4 className='font-bold text-lg text-gray-900'>{criteria.name}</h4>
                  </div>
                  <p className='text-sm text-gray-600 ml-11'>{criteria.description}</p>
                  <div className='flex flex-wrap gap-2 ml-11 mt-2'>
                    {criteria.is_mandatory && (
                      <span className='inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800'>
                        <Icon icon="mdi:alert-circle" className="w-3 h-3 mr-1" />
                        NON-NEGOTIABLE
                      </span>
                    )}
                    {criteria.exempted_for_small_business && (
                      <span className='inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800'>
                        <Icon icon="mdi:information" className="w-3 h-3 mr-1" />
                        Exempted for Small Businesses
                      </span>
                    )}
                    {criteria.required_for_small_business && (
                      <span className='inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-100 text-orange-800'>
                        <Icon icon="mdi:star" className="w-3 h-3 mr-1" />
                        Required for Small Businesses
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* What Vendor Submitted */}
            <div className='p-5 bg-yellow-50 border-b border-yellow-200'>
              <h3 className='font-semibold text-base text-gray-900 mb-3 flex items-center gap-2'>
                <Icon icon="mdi:file-document-check" className="w-5 h-5 text-yellow-600" />
                What Vendor Submitted:
              </h3>

              {relatedDocs.length > 0 ? (
                <div className='space-y-2'>
                  {relatedDocs.map((doc: any) => (
                    <div key={doc.id} className='bg-white border border-yellow-300 rounded-lg p-3'>
                      <div className='flex items-start justify-between'>
                        <div className='flex-1'>
                          <div className='flex items-center gap-2 mb-1'>
                            <Icon icon="mdi:file-pdf-box" className="w-5 h-5 text-red-500" />
                            <h4 className='font-semibold text-sm'>{doc.title}</h4>
                          </div>
                          <p className='text-xs text-gray-500'>{doc.document_type}</p>
                          {doc.description && (
                            <p className='text-xs text-gray-600 mt-1'>{doc.description}</p>
                          )}
                          <p className='text-xs text-gray-400 mt-1'>
                            Uploaded: {new Date(doc.uploaded_datetime).toLocaleDateString()}
                          </p>
                        </div>
                        <div className='flex flex-col gap-2 ml-4'>
                          {doc.files.map((file: any, idx: number) => (
                            <a
                              key={file.id}
                              href={file.file_url}
                              target='_blank'
                              rel='noopener noreferrer'
                              className='flex items-center gap-2 px-3 py-1.5 bg-blue-500 text-white rounded hover:bg-blue-600 transition text-xs whitespace-nowrap'
                            >
                              <Icon icon="mdi:eye" className="w-4 h-4" />
                              View
                            </a>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className='bg-white border border-yellow-300 rounded-lg p-4 text-center'>
                  <Icon icon="mdi:information-outline" className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                  <p className='text-sm text-gray-500'>
                    No specific documents found. Review general vendor information and other submitted documents.
                  </p>
                </div>
              )}

              {/* Show relevant vendor info for specific criteria */}
              {criteria.name.toLowerCase().includes('company profile') && (
                <div className='mt-3 bg-white border border-yellow-300 rounded-lg p-3'>
                  <div className='grid grid-cols-2 gap-3 text-sm'>
                    <div>
                      <label className='text-gray-500 font-medium'>Company Name:</label>
                      <p className='font-semibold'>{vendors.vendor.company_name}</p>
                    </div>
                    <div>
                      <label className='text-gray-500 font-medium'>Registration #:</label>
                      <p className='font-semibold'>{vendors.vendor.company_registration_number}</p>
                    </div>
                    <div>
                      <label className='text-gray-500 font-medium'>Year Incorporated:</label>
                      <p className='font-semibold'>{vendors.vendor.year_or_incorperation}</p>
                    </div>
                    <div>
                      <label className='text-gray-500 font-medium'>Business Type:</label>
                      <p className='font-semibold'>{vendors.vendor.type_of_business}</p>
                    </div>
                  </div>
                </div>
              )}

              {criteria.name.toLowerCase().includes('bank') && (
                <div className='mt-3 bg-white border border-yellow-300 rounded-lg p-3'>
                  <div className='grid grid-cols-2 gap-3 text-sm'>
                    <div>
                      <label className='text-gray-500 font-medium'>Account Name:</label>
                      <p className='font-semibold'>{vendors.vendor.account_name || 'N/A'}</p>
                    </div>
                    <div>
                      <label className='text-gray-500 font-medium'>Account Number:</label>
                      <p className='font-semibold'>{vendors.vendor.account_number || 'N/A'}</p>
                    </div>
                    <div>
                      <label className='text-gray-500 font-medium'>Bank Name:</label>
                      <p className='font-semibold'>{vendors.vendor.bank_name || 'N/A'}</p>
                    </div>
                  </div>
                </div>
              )}

              {criteria.name.toLowerCase().includes('reference') && vendors.vendor.key_client?.length > 0 && (
                <div className='mt-3 bg-white border border-yellow-300 rounded-lg p-3'>
                  <h4 className='font-semibold text-sm mb-2'>Key Client References:</h4>
                  <div className='space-y-2'>
                    {vendors.vendor.key_client.slice(0, 3).map((client: any, idx: number) => (
                      <div key={idx} className='text-sm border-l-2 border-blue-300 pl-3'>
                        <p className='font-semibold'>{client.name}</p>
                        <p className='text-xs text-gray-600'>{client.projects || 'Project details not provided'}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Evaluation Section */}
            <div className='p-5'>
              {isWaived(criteria, smallBusiness) ? (
              <Card className='border-2 border-gray-200 bg-gray-50 p-4 text-sm text-gray-700'>
                {smallBusiness
                  ? "Waived for small businesses. This point is left out of the score."
                  : "Only required for small businesses. This point is left out of the score."}
              </Card>
              ) : (
              <Card className='border-2 border-blue-200 bg-blue-50'>
                <div className='space-y-4'>
                  <div className='flex gap-5 items-center'>
                    <span className='text-sm font-semibold text-gray-900'>Your Evaluation:</span>
                    <div className='flex gap-5'>
                      <div className='flex items-center space-x-2'>
                        <input
                          type='radio'
                          id={`${criteria.id}-pass`}
                          value='true'
                          className='accent-green-500 w-5 h-5 cursor-pointer'
                          name={criteria.id}
                          onChange={handleInputChange}
                          checked={!!formData?.find((f) => f.criteria === criteria.id && f.evaluated && f.passed && !f.not_applicable)}
                        />
                        <label htmlFor={`${criteria.id}-pass`} className='text-base font-semibold text-green-700 cursor-pointer'>
                          ✓ Pass
                        </label>
                      </div>
                      <div className='flex items-center space-x-2'>
                        <input
                          type='radio'
                          id={`${criteria.id}-fail`}
                          value='false'
                          name={criteria.id}
                          className='accent-red-500 w-5 h-5 cursor-pointer'
                          onChange={handleInputChange}
                          checked={!!formData?.find((f) => f.criteria === criteria.id && f.evaluated && !f.passed && !f.not_applicable)}
                        />
                        <label htmlFor={`${criteria.id}-fail`} className='text-base font-semibold text-red-700 cursor-pointer'>
                          ✗ Fail
                        </label>
                      </div>
                      {!criteria.is_mandatory && !criteria.required_for_small_business && (
                        <div className='flex items-center space-x-2'>
                          <input
                            type='radio'
                            id={`${criteria.id}-na`}
                            value='na'
                            name={criteria.id}
                            className='accent-gray-500 w-5 h-5 cursor-pointer'
                            onChange={handleInputChange}
                            checked={!!formData?.find((f) => f.criteria === criteria.id && f.evaluated && f.not_applicable)}
                          />
                          <label htmlFor={`${criteria.id}-na`} className='text-base font-semibold text-gray-600 cursor-pointer' title='Does not apply to this supplier; left out of the score'>
                            N/A
                          </label>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className='space-y-2'>
                    <label htmlFor={`remark-${criteria.id}`} className='text-sm font-medium text-gray-700'>
                      Evaluation Notes (Optional)
                    </label>
                    <Textarea
                      id={`remark-${criteria.id}`}
                      placeholder="Add any notes or justification for your evaluation..."
                      className='min-h-[80px] bg-white'
                      value={currentRemark}
                      onChange={(e) => handleRemarkChange(criteria.id, e.target.value)}
                    />
                  </div>
                </div>
              </Card>
              )}
            </div>
          </div>
        );
      })}

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)}>
          <div className='bg-white border shadow-sm rounded-2xl dark:bg-[hsl(15,13%,6%)]'>
            <div className='p-5 '>
              <h4 className='font-bold text-lg'>Categories applied for</h4>
              <p className='text-sm text-gray-500'>Tick each category you approve this supplier for. They are invited to quote only in approved categories.</p>
            </div>

            <hr />

            <div className='p-5'>
              <Card className='space-y-5 border-yellow-darker'>
                <FormField
                  control={form.control}
                  name='approved_categories'
                  render={() => (
                    <FormItem className='space-y-6'>
                      {vendors?.vendor.submitted_categories.map((category) => (
                        <FormField
                          key={category?.id}
                          control={form.control}
                          name='approved_categories'
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={category?.id}
                                className='flex gap-2 justify-between'
                              >
                                <div className='space-y-2'>
                                  <h2 className='font-semibold'>
                                    {(category as any).name || category.code}
                                    {(category as any).name && <span className='ml-2 text-xs font-normal text-gray-500'>{category.code}</span>}
                                  </h2>
                                  <h6 className='font-light'>
                                    {category.description}
                                  </h6>
                                </div>
                                <FormControl>
                                  <Checkbox
                                    checked={field.value?.includes(
                                      category?.id
                                    )}
                                    onCheckedChange={(checked) => {
                                      return checked
                                        ? field.onChange([
                                            ...field.value,
                                            category?.id,
                                          ])
                                        : field.onChange(
                                            field.value?.filter(
                                              (value) => value !== category?.id
                                            )
                                          );
                                    }}
                                  />
                                </FormControl>
                              </FormItem>
                            );
                          }}
                        />
                      ))}
                    </FormItem>
                  )}
                />
              </Card>
            </div>
          </div>

          {(() => {
            // Live check of AHNi's rule, so the reviewer sees whether approval is possible
            const cats: any[] = vendors?.categories || [];
            let counted = 0, passed = 0;
            const blocking: string[] = [];
            cats.forEach((c: any) => {
              if (isWaived(c, smallBusiness)) return;
              const e = formData?.find((f) => f.criteria === c.id);
              const required = c.is_mandatory || (smallBusiness && c.required_for_small_business);
              if (e?.not_applicable) return;
              counted += 1;
              if (e?.evaluated && e.passed) passed += 1;
              else if (required) blocking.push(`${c.display_order}. ${c.name}`);
            });
            const rate = counted ? passed / counted : 0;
            const meetsRule = !blocking.length && rate >= 0.8;
            const docTypes: string[] = Array.from(new Set(cats.flatMap((c: any) => c.document_types || [])));
            const suggested = Array.from(new Set(cats
              .filter((c: any) => !isWaived(c, smallBusiness))
              .filter((c: any) => { const e = formData?.find((f) => f.criteria === c.id); return e?.evaluated && !e.passed && !e.not_applicable; })
              .flatMap((c: any) => c.document_types || [])));
            return (
              <div className='mt-10 rounded-lg border border-gray-200 bg-white p-5 space-y-5'>
                <div>
                  <h3 className='text-lg font-semibold text-gray-900'>Your decision</h3>
                  <p className={`mt-1 text-sm ${meetsRule ? "text-green-700" : "text-amber-700"}`}>
                    {meetsRule
                      ? `Meets AHNi's rule: ${passed} of ${counted} applicable points met.`
                      : `Does not yet meet AHNi's rule: ${passed} of ${counted} applicable points met (80% needed)${blocking.length ? `; not met: ${blocking.join("; ")}` : ""}.`}
                  </p>
                </div>
                <div className='grid gap-3 md:grid-cols-3'>
                  {[
                    { v: "approve", title: "Approve", text: "Prequalify the supplier. Their vendor portal login is emailed to them.", disabled: !meetsRule },
                    { v: "return", title: "Return for missing documents", text: "Email the supplier what to provide, with a link to upload it and resubmit." },
                    { v: "reject", title: "Reject", text: "Close the registration. The supplier is emailed your reason." },
                  ].map((o) => (
                    <label
                      key={o.v}
                      className={`flex cursor-pointer gap-3 rounded-md border p-3 ${decision === o.v ? "border-red-500 bg-red-50" : "border-gray-200"} ${o.disabled ? "cursor-not-allowed opacity-50" : ""}`}
                    >
                      <input
                        type='radio'
                        name='decision'
                        className='mt-1 accent-red-600'
                        disabled={o.disabled}
                        checked={decision === o.v}
                        onChange={() => {
                          setDecision(o.v as any);
                          if (o.v === "return" && !missingDocs.length) setMissingDocs(suggested);
                        }}
                      />
                      <span>
                        <span className='block font-semibold text-gray-900'>{o.title}</span>
                        <span className='block text-sm text-gray-600'>{o.text}</span>
                      </span>
                    </label>
                  ))}
                </div>
                {!onApprovedCommittee && (
                  <InfoNote>
                    Suppliers are prequalified by the vendor selection committee of at least {VENDOR_SELECTION_COMMITTEE_MIN} staff approved by
                    management (Manual 4.19). You do not appear on an approved committee
                    {committees.length === 0 ? " (none is visible to you)" : ""}; approving will be refused unless you are a member. You can
                    still return or reject the registration.{" "}
                    <Link className="underline" href="/dashboard/procurement/compliance/vendor-selection-committees">
                      Vendor selection committees
                    </Link>
                  </InfoNote>
                )}
                <PolicyProblems problems={decisionProblems} title="The decision was not recorded" onDismiss={() => setDecisionProblems([])} />
                {decision === "return" && (
                  <div>
                    <p className='text-sm font-semibold text-gray-900'>Documents the supplier must provide</p>
                    <p className='text-xs text-gray-500'>Pre-ticked from the points you marked Fail.</p>
                    <div className='mt-2 grid gap-2 md:grid-cols-2'>
                      {docTypes.map((d) => (
                        <label key={d} className='flex items-center gap-2 text-sm text-gray-800'>
                          <input
                            type='checkbox'
                            className='h-4 w-4 accent-red-600'
                            checked={missingDocs.includes(d)}
                            onChange={(e) => setMissingDocs((prev) => e.target.checked ? [...prev, d] : prev.filter((x) => x !== d))}
                          />
                          {d}
                        </label>
                      ))}
                    </div>
                  </div>
                )}
                {decision && (
                  <div>
                    <label htmlFor='decision-note' className='text-sm font-semibold text-gray-900'>
                      {decision === "reject" ? "Reason for rejecting (sent to the supplier)" : decision === "return" ? "Note to the supplier (optional)" : "Note (optional, kept on record)"}
                    </label>
                    <Textarea id='decision-note' className='mt-1 min-h-[80px]' value={decisionNote} onChange={(e) => setDecisionNote(e.target.value)} />
                  </div>
                )}
                <div className='flex justify-end'>
                  <FormButton loading={loading} disabled={loading || !decision} type='submit'>
                    {decision === "return" ? "Return to supplier" : decision === "reject" ? "Reject registration" : "Approve supplier"}
                  </FormButton>
                </div>
              </div>
            );
          })()}
        </form>
      </Form>
    </div>
  );
};

export default StartPrequalification;
