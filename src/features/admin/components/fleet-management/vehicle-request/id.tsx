"use client";

import BackNavigation from "@/components/BackNavigation";
import FormButton from "@/components/FormButton";
import FormSelect from "@/components/FormSelect";
import FormTextArea from "@/components/FormTextArea";
import DeleteIcon from "@/components/icons/DeleteIcon";
import DescriptionCard from "@/components/DescriptionCard";
import { LoadingSpinner } from "@/components/Loading";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { PlusIcon, Download } from "lucide-react";
import { useMemo, useEffect, useState, type ReactNode } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import {
  DocFields,
  DocSection,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  SignatureBlock,
  docDate,
  docDateTime,
  docTable,
  docTd,
  docTh,
} from "@/components/documents/DocumentShell";
import { FormProvider, useForm, useFieldArray } from "react-hook-form";
import { useParams, useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import {
  useGetSingleVehicleRequestQuery,
  useApproveVehicleRequestMutation,
  useRejectVehicleRequestMutation,
} from "@/features/admin/controllers/vehicleRequestController";
import { useGetAllUsersQuery } from "@/features/auth/controllers/userController";
import {
  VehicleRequestApprovalSchema,
  TVehicleRequestApprovalFormValues,
} from "@/features/admin/types/fleet-management/vehicle-request";
import { useGetAllItemsQuery } from "@/features/modules/controllers";
import { usePermissions } from "@/hooks/usePermissions";

const staffName = (p?: any) =>
  `${p?.first_name || ""} ${p?.last_name || ""}`.trim();

export default function VehicleRequestDetails() {
  const params = useParams();
  const id = params?.id as string;
  const router = useRouter();
  const [rejectComment, setRejectComment] = useState("");

  // Get current user permissions to determine access level
  const { user: currentUser, isAdmin, canApprove, canAuthorize } = usePermissions();

  // Helper function to safely render object or string values
  const renderValue = (value: any, fallback: string = "N/A"): string => {
    if (!value) return fallback;
    if (typeof value === 'object') {
      return value?.name || value?.title || fallback;
    }
    return String(value);
  };

  const { data, isLoading } = useGetSingleVehicleRequestQuery(
    id as string,
    !!id
  );

  const {
    approveVehicleRequest,
    isLoading: isApproving,
    isSuccess,
  } = useApproveVehicleRequestMutation(id as string);

  const {
    rejectVehicleRequest,
    isLoading: isRejecting,
    isSuccess: isRejectSuccess,
  } = useRejectVehicleRequestMutation(id as string);

  const form = useForm<TVehicleRequestApprovalFormValues>({
    resolver: zodResolver(VehicleRequestApprovalSchema),
    defaultValues: {
      vehicles: [{ vehicle: "", driver: "" }],
      comment: "",
    },
  });

  // Auto-populate form when data loads
  useEffect(() => {
    if (data?.data?.vehicle_assignments && data.data.vehicle_assignments.length > 0) {
      // Map existing vehicle assignments to form format
      const existingAssignments = data.data.vehicle_assignments.map((assignment: any) => ({
        vehicle: assignment.vehicle,
        driver: assignment.assigned_driver,
      }));

      form.reset({
        vehicles: existingAssignments,
        comment: "",
      });
    }
  }, [data, form]);

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "vehicles",
  });

  // Get the officer's location for vehicle filtering
  const officerLocation = currentUser?.employee?.location?.id ||
                         currentUser?.location?.id ||
                         data?.data?.requesting_staff?.location?.id;

  // Fetch vehicles from the officer's office location only
  const { data: vehicleData } = useGetAllItemsQuery({
    page: 1,
    size: 2000000,
    category: "b0983944-f926-4141-8e28-093960d75246", // Vehicle category
    // Filter by location if we have officer's location
    ...(officerLocation && { location: officerLocation }),
  });

  // Calculate number of travelers for smart vehicle suggestions
  const numberOfTravelers = data?.data?.travel_team_members?.length || 0;

  const vehicleOptions = useMemo(() => {
    if (!vehicleData?.data?.results) return [];

    return vehicleData.data.results
      .map((item: any) => {
        // Extract passenger capacity from vehicle data
        const passengerCapacity = item.passenger_capacity || item.capacity || 4; // Default to 4 if not specified
        const suitableForGroup = passengerCapacity >= numberOfTravelers;

        return {
          label: `${item.name} (${passengerCapacity} seats)${suitableForGroup ? ' ✓' : ''}`,
          value: item.id,
          passengerCapacity,
          suitableForGroup,
          plateNumber: item.plate_number || item.registration_number,
          locationName: item.location?.name
        };
      })
      // Sort by suitability first, then by capacity
      .sort((a, b) => {
        if (a.suitableForGroup && !b.suitableForGroup) return -1;
        if (!a.suitableForGroup && b.suitableForGroup) return 1;
        return a.passengerCapacity - b.passengerCapacity;
      });
  }, [vehicleData, numberOfTravelers]);

  // Suggested vehicles based on group size
  const suggestedVehicles = useMemo(() => {
    if (numberOfTravelers <= 0) return [];

    const suitable = vehicleOptions.filter(v => v.suitableForGroup);
    if (suitable.length === 0) {
      // No single vehicle can accommodate everyone - suggest multiple vehicles
      const allVehicles = vehicleOptions.sort((a, b) => b.passengerCapacity - a.passengerCapacity);
      const suggestions = [];
      let remainingTravelers = numberOfTravelers;

      for (const vehicle of allVehicles) {
        if (remainingTravelers <= 0) break;
        suggestions.push(vehicle);
        remainingTravelers -= vehicle.passengerCapacity;
      }

      return suggestions;
    }

    return [suitable[0]]; // Return the smallest suitable vehicle
  }, [vehicleOptions, numberOfTravelers]);

  // Fetch drivers (users)
  const { data: driverData } = useGetAllUsersQuery({ page: 1, size: 2000000 });

  const driverOptions = useMemo(
    () =>
      driverData?.data?.results?.map((user: any) => ({
        label: `${user.first_name} ${user.last_name}`,
        value: user.id,
      })) || [],
    [driverData]
  );

  const onSubmit = async (formData: TVehicleRequestApprovalFormValues) => {
    try {
      // Send vehicle-driver pairs directly as expected by backend
      const payload = {
        vehicles: formData.vehicles, // Array of {vehicle: "id", driver: "id"} objects
        comment: formData.comment,
      };

      await approveVehicleRequest(payload);
    } catch (error) {
      console.error("Approval failed:", error);
      toast.error("Failed to approve vehicle request. Please try again.");
    }
  };

  const addVehicle = () => {
    append({ vehicle: "", driver: "" });
  };

  const removeVehicle = (index: number) => {
    if (fields.length > 1) {
      remove(index);
    }
  };

  const onReject = async () => {
    try {
      await rejectVehicleRequest(rejectComment);
    } catch (error) {
      console.error("Rejection failed:", error);
      toast.error("Failed to reject vehicle request. Please try again.");
    }
  };

  // PDF Download function
  const handleDownloadPDF = async () => {
    try {
      toast.info('Generating PDF...');

      const element = document.getElementById('vehicle-request-content');
      if (!element) {
        toast.error('Vehicle request content not found');
        return;
      }

      // Hide all action buttons during capture
      const actionButtons = document.querySelectorAll('.action-buttons') as NodeListOf<HTMLElement>;
      const originalDisplays: string[] = [];

      actionButtons.forEach((element, index) => {
        originalDisplays[index] = element.style.display;
        element.style.display = 'none';
      });

      // Allow DOM to update
      await new Promise(resolve => setTimeout(resolve, 100));

      // Convert HTML to canvas
      const canvas = await html2canvas(element, {
        scale: 2,
        useCORS: true,
        allowTaint: true,
        backgroundColor: '#ffffff',
        logging: false,
      });

      // Restore all action buttons
      actionButtons.forEach((element, index) => {
        element.style.display = originalDisplays[index] || '';
      });

      if (!canvas || canvas.width === 0 || canvas.height === 0) {
        toast.error('Failed to capture content for PDF');
        return;
      }

      // Create PDF with A4 dimensions
      const imgWidth = 210; // A4 width in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
        compress: true
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.95);
      const pageHeight = 297; // A4 height in mm

      // Handle multi-page PDFs
      if (imgHeight <= pageHeight) {
        pdf.addImage(imgData, 'JPEG', 0, 0, imgWidth, imgHeight);
      } else {
        let sourceHeight = canvas.height;
        let position = 0;
        let pageNumber = 1;

        while (sourceHeight > 0) {
          const pageCanvas = document.createElement('canvas');
          const pageContext = pageCanvas.getContext('2d');

          pageCanvas.width = canvas.width;
          pageCanvas.height = Math.min(canvas.height * pageHeight / imgHeight, sourceHeight);

          if (pageContext) {
            pageContext.drawImage(
              canvas,
              0, position,
              canvas.width, pageCanvas.height,
              0, 0,
              pageCanvas.width, pageCanvas.height
            );

            const pageImgData = pageCanvas.toDataURL('image/jpeg', 0.95);

            if (pageNumber > 1) {
              pdf.addPage();
            }

            pdf.addImage(pageImgData, 'JPEG', 0, 0, imgWidth, pageHeight);
          }

          sourceHeight -= pageCanvas.height;
          position += pageCanvas.height;
          pageNumber++;
        }
      }

      // Generate filename with vehicle request ID and date
      const requestId = id.slice(0, 8); // Short ID for filename
      const fileName = `Vehicle-Request-${requestId}-${format(new Date(), 'yyyy-MM-dd')}.pdf`;

      // Use blob URL method for better compatibility
      const pdfBlob = pdf.output('blob');
      const url = URL.createObjectURL(pdfBlob);

      // Create download link
      const link = document.createElement('a');
      link.href = url;
      link.download = fileName;
      link.style.display = 'none';

      // Append to body, click, and remove
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      // Clean up URL
      URL.revokeObjectURL(url);

      toast.success('PDF downloaded successfully');
    } catch (error) {
      console.error('PDF generation error:', error);
      toast.error('Failed to generate PDF. Please try again.');
    }
  };

  // Handle success
  useEffect(() => {
    if (isSuccess) {
      toast.success("Vehicle request approved successfully!");
      router.push("/dashboard/admin/fleet-management/vehicle-request");
    }
  }, [isSuccess, router]);

  // Handle reject success
  useEffect(() => {
    if (isRejectSuccess) {
      toast.success("Vehicle request rejected successfully!");
      router.push("/dashboard/admin/fleet-management/vehicle-request");
    }
  }, [isRejectSuccess, router]);

  // Check if request is already processed (approved or rejected)
  const isRequestProcessed = data?.data?.status?.toLowerCase() === 'approved' ||
                             data?.data?.status?.toLowerCase() === 'rejected';

  // Determine if current user can approve/manage vehicle assignments
  const isRequestOwner = currentUser?.id === data?.data?.requesting_staff?.id;
  const canManageVehicleAssignments = (isAdmin || canApprove || canAuthorize) && !isRequestOwner;

  return (
    <div className='space-y-4'>
      <div className="flex items-center justify-between">
        <BackNavigation extraText='View Vehicle Request' />

        {/* PDF Download Button - Show for all users when data is loaded */}
        {data && (
          <Button
            onClick={handleDownloadPDF}
            variant="outline"
            className="flex items-center gap-2 action-buttons"
          >
            <Download size={16} />
            Download PDF
          </Button>
        )}
      </div>

      <div className='mx-auto space-y-5' id="vehicle-request-content">
        {isLoading ? (
          <LoadingSpinner />
        ) : (
          data && (
            <>
              {/* Printable vehicle request form */}
              <DocumentPage>
                <DocumentHeader title='Vehicle Request Form' reference={`VR/${id.slice(0, 8).toUpperCase()}`} date={new Date()} />

                <DocFields
                  rows={[
                    ["Request date", docDate(data?.data.created_datetime)],
                    ["Status", data?.data?.status?.toUpperCase() || "PENDING"],
                    ["Requesting staff", <>{staffName(data?.data?.requesting_staff)}<br />{renderValue(data?.data?.requesting_staff?.position) || renderValue(data?.data?.requesting_staff?.designation)}<br />{renderValue(data?.data?.requesting_staff?.department)}</>],
                    ["Supervisor", <>{staffName(data?.data?.supervisor)}<br />{renderValue(data?.data?.supervisor?.position) || renderValue(data?.data?.supervisor?.designation)}<br />{renderValue(data?.data?.supervisor?.department)}</>],
                    ["Location", data?.data.location.name],
                    ["Purpose of travel", data?.data.purpose_of_travel || "General travel"],
                  ]}
                />

                <DocSection title='Travel details'>
                  <DocFields
                    rows={[
                      ["Travel destination", data?.data.travel_destination],
                      ["Departure point", data?.data.departure_point],
                      ["Departure date and time", docDateTime(data?.data.departure_datetime)],
                      ["Return date and time", docDateTime(data?.data.return_datetime)],
                      ...(data?.data.recommendations ? ([["Recommendations", data?.data.recommendations]] as [ReactNode, ReactNode][]) : []),
                    ]}
                  />
                </DocSection>

                <DocSection title={`Travel team members (${data?.data.travel_team_members.length} travellers)`}>
                  <table className={docTable}>
                    <thead>
                      <tr>
                        <th className={`${docTh} w-10`}>S/N</th>
                        <th className={docTh}>Name</th>
                        <th className={docTh}>Position</th>
                        <th className={docTh}>Department</th>
                        <th className={docTh}>Contact</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data?.data.travel_team_members.map((member, index) => {
                        const memberName = member.full_name ||
                                          (member.first_name && member.last_name ? `${member.first_name} ${member.last_name}` : "") ||
                                          member.name ||
                                          member.username ||
                                          "N/A";
                        return (
                          <tr key={member.id}>
                            <td className={docTd}>{index + 1}</td>
                            <td className={docTd}>{memberName}<br />{member.email || "N/A"}</td>
                            <td className={docTd}>{renderValue(member.position) || renderValue(member.designation) || renderValue(member.job_title)}</td>
                            <td className={docTd}>{renderValue(member.department)}</td>
                            <td className={docTd}>
                              {member.mobile_number || member.phone || member.mobile || "N/A"}
                              {member.location && <><br />{renderValue(member.location)}</>}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </DocSection>

                {data?.data?.vehicle_assignments && data.data.vehicle_assignments.length > 0 && (
                  <DocSection title='Vehicle assignments (approved)'>
                    <table className={docTable}>
                      <thead>
                        <tr>
                          <th className={`${docTh} w-10`}>S/N</th>
                          <th className={docTh}>Vehicle</th>
                          <th className={docTh}>Assigned driver</th>
                          <th className={docTh}>Assignment date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.data.vehicle_assignments.map((assignment: any, index: number) => (
                          <tr key={index}>
                            <td className={docTd}>{index + 1}</td>
                            <td className={docTd}>{assignment.vehicle_name || "N/A"}</td>
                            <td className={docTd}>{assignment.driver_name || "N/A"}</td>
                            <td className={docTd}>{docDate(data?.data?.approved_datetime) || "N/A"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </DocSection>
                )}

                <SignatureBlock
                  columns={3}
                  title='Approvals'
                  signatories={[
                    { label: "Requested by", name: staffName(data?.data?.requesting_staff), position: renderValue(data?.data?.requesting_staff?.position) || renderValue(data?.data?.requesting_staff?.designation), date: data?.data?.created_datetime, done: true, doneText: "Submitted in AHNi ERP" },
                    { label: "Reviewed by (Supervisor)", name: staffName(data?.data?.supervisor), position: renderValue(data?.data?.supervisor?.position) || renderValue(data?.data?.supervisor?.designation), date: data?.data?.updated_datetime },
                    { label: "Approved by", name: data?.data?.approved_by ? "Fleet Manager" : "Pending Approval", position: "Fleet Management Unit", date: data?.data?.approved_datetime, done: !!data?.data?.approved_by },
                  ]}
                />

                <DocumentFooter note='Tel: +234-09-4615555 / +234-09-461500 | Fax: +234-09-4615511 | Email: info@ahnigeria.org.ng. Computer-generated document.' />
              </DocumentPage>

              {/* Vehicle Assignment Section - Only for Approvers (Hidden in PDF) */}
              <div className="action-buttons">
                {canManageVehicleAssignments && (
                  <>
                    {/* Smart Vehicle Suggestions */}
                    {suggestedVehicles.length > 0 && (
                      <div className="mb-6 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 rounded-lg">
                        <h3 className="text-lg font-bold text-blue-800 mb-3">
                          Smart Vehicle Suggestions ({numberOfTravelers} travelers)
                        </h3>
                        {suggestedVehicles.length === 1 ? (
                          <div className="p-3 bg-white border border-blue-300 rounded-lg">
                            <p className="text-sm text-blue-700">
                              <strong>Recommended:</strong> {suggestedVehicles[0].label}
                            </p>
                            {suggestedVehicles[0].plateNumber && (
                              <p className="text-xs text-gray-600">
                                Plate: {suggestedVehicles[0].plateNumber} | Location: {suggestedVehicles[0].locationName}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <p className="text-sm text-blue-700 font-medium">
                              Multiple vehicles needed for {numberOfTravelers} travelers:
                            </p>
                            {suggestedVehicles.map((vehicle, index) => (
                              <div key={vehicle.value} className="p-2 bg-white border border-blue-300 rounded">
                                <p className="text-sm">
                                  <strong>Vehicle {index + 1}:</strong> {vehicle.label}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    <FormProvider {...form}>
                      <form
                        onSubmit={form.handleSubmit(onSubmit)}
                        className='space-y-5'
                      >
                        <h3 className='mb-2 text-lg font-bold'>
                          {data?.data?.vehicle_assignments?.length ? 'Update Vehicle Assignments' : 'Assign Vehicles & Drivers'}
                        </h3>

                        {(data?.data?.vehicle_assignments?.length ?? 0) > 0 && (
                          <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
                            <p className="text-sm text-blue-700 font-medium">
                              ℹ Existing assignments have been loaded. You can modify or add new assignments below.
                            </p>
                          </div>
                        )}

                        {fields.map((field, index) => {
                          // Find the corresponding vehicle assignment for display name
                          const currentVehicleId = form.watch(`vehicles.${index}.vehicle`);
                          const vehicleAssignment = data?.data?.vehicle_assignments?.find(
                            (assignment: any) => assignment.vehicle === currentVehicleId
                          );

                          return (
                            <div key={field.id} className='flex items-center gap-5'>
                              <div className="flex-1">
                                <FormSelect
                                  name={`vehicles.${index}.vehicle`}
                                  className='w-full'
                                  placeholder='Select Vehicle'
                                  options={vehicleOptions}
                                  label={index === 0 ? "Vehicle" : ""}
                                />
                                {vehicleAssignment && (
                                  <p className="text-xs text-gray-600 mt-1">
                                    Current: {vehicleAssignment.vehicle_name}
                                  </p>
                                )}
                              </div>

                              <div className="flex-1">
                                <FormSelect
                                  name={`vehicles.${index}.driver`}
                                  className='w-full'
                                  placeholder='Select Driver'
                                  options={driverOptions}
                                  label={index === 0 ? "Driver" : ""}
                                />
                                {vehicleAssignment && (
                                  <p className="text-xs text-gray-600 mt-1">
                                    Current: {vehicleAssignment.driver_name}
                                  </p>
                                )}
                              </div>

                              <Button
                                type='button'
                                variant='ghost'
                                onClick={() => removeVehicle(index)}
                                disabled={fields.length === 1}
                                className='mt-6'
                              >
                                <DeleteIcon />
                              </Button>
                            </div>
                          );
                        })}

                        <Button type='button' onClick={addVehicle}>
                          Add Vehicle <PlusIcon />
                        </Button>

                        <FormTextArea
                          label='Comment'
                          name='comment'
                          placeholder='Enter Comment (Optional)'
                        />

                        {/* Action Buttons Section */}
                        <div className="space-y-4 pt-4 border-t">
                          <div className="flex items-center justify-between mb-2">
                            <h4 className="text-lg font-semibold text-gray-800">Request Actions</h4>
                            <div className="px-3 py-1 rounded-full text-sm font-medium" style={{
                              backgroundColor: data?.data?.status?.toLowerCase() === 'approved' ? '#dcfce7' :
                                             data?.data?.status?.toLowerCase() === 'rejected' ? '#fee2e2' : '#fef3c7',
                              color: data?.data?.status?.toLowerCase() === 'approved' ? '#166534' :
                                     data?.data?.status?.toLowerCase() === 'rejected' ? '#991b1b' : '#92400e'
                            }}>
                              Status: {data?.data?.status || 'Pending'}
                            </div>
                          </div>

                          {isRequestProcessed && (
                            <div className="mb-4 p-3 bg-gray-50 border border-gray-300 rounded">
                              <p className="text-sm text-gray-700 font-medium">
                                ℹ This request has already been {data?.data?.status?.toLowerCase()}. No further action can be taken.
                              </p>
                            </div>
                          )}

                          <div className="flex gap-4">
                            <FormButton
                              size='lg'
                              className='bg-green-500 hover:bg-green-600'
                              loading={isApproving}
                              disabled={isApproving || isRejecting || isRequestProcessed}
                            >
                              {isApproving ? "Approving..." : "Approve Request"}
                            </FormButton>

                            <Button
                              type="button"
                              size='lg'
                              className='bg-red-500 hover:bg-red-600 text-white'
                              disabled={isApproving || isRejecting || isRequestProcessed}
                              onClick={onReject}
                            >
                              {isRejecting ? "Rejecting..." : "Reject Request"}
                            </Button>
                          </div>

                          {/* Reject Comment Field */}
                          <div className="bg-red-50 p-4 rounded-lg border border-red-200">
                            <label htmlFor="rejectComment" className="block text-sm font-medium text-red-800 mb-2">
                              Rejection Comment (Optional)
                            </label>
                            <textarea
                              id="rejectComment"
                              value={rejectComment}
                              onChange={(e) => setRejectComment(e.target.value)}
                              placeholder="Enter reason for rejection (optional)"
                              className="w-full px-3 py-2 border border-red-300 rounded-md focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                              rows={3}
                            />
                            <p className="text-xs text-red-600 mt-1">
                              This comment will be visible to the requesting staff if provided.
                            </p>
                          </div>
                        </div>
                      </form>
                    </FormProvider>
                  </>
                )}
              </div>

              {/* Request Status for Non-Approvers (Hidden in PDF) */}
              <div className="action-buttons">
                {!canManageVehicleAssignments && (
                  <div className="mt-6 p-4 bg-gray-50 border border-gray-200 rounded-lg">
                    <h3 className="text-lg font-bold text-gray-800 mb-2">Request Status</h3>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700">Current Status:</span>
                      <div className="px-3 py-1 rounded-full text-sm font-medium" style={{
                        backgroundColor: data?.data?.status?.toLowerCase() === 'approved' ? '#dcfce7' :
                                       data?.data?.status?.toLowerCase() === 'rejected' ? '#fee2e2' : '#fef3c7',
                        color: data?.data?.status?.toLowerCase() === 'approved' ? '#166534' :
                               data?.data?.status?.toLowerCase() === 'rejected' ? '#991b1b' : '#92400e'
                      }}>
                        {data?.data?.status || 'Pending'}
                      </div>
                    </div>
                    {isRequestOwner && (
                      <p className="text-sm text-gray-600 mt-2">
                        Your request is being reviewed. You will be notified once a decision is made.
                      </p>
                    )}

                    {/* Show assigned vehicles if any */}
                    {data?.data?.vehicle_assignments && data.data.vehicle_assignments.length > 0 && (
                      <div className="mt-4">
                        <h4 className="font-semibold text-gray-700 mb-2">Assigned Vehicles:</h4>
                        <div className="space-y-2">
                          {data.data.vehicle_assignments.map((assignment: any, index: number) => (
                            <div key={index} className="p-2 bg-white border border-gray-300 rounded">
                              <p className="text-sm">
                                <strong>Vehicle:</strong> {assignment.vehicle_name || 'N/A'}
                              </p>
                              <p className="text-sm">
                                <strong>Driver:</strong> {assignment.driver_name || 'N/A'}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </>
          )
        )}
      </div>

      {/* Print Styles for Professional PDF Output */}
      <style jsx global>{`
        @media print {
          body {
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
          @page {
            size: A4;
            margin: 0.5cm;
          }
        }
      `}</style>
    </div>
  );
}