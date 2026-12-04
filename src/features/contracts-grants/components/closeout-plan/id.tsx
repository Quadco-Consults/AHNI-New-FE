"use client";

import { skipToken } from "@reduxjs/toolkit/query";
import BackNavigation from "@/components/BackNavigation";
import Card from "@/components/Card";
import { LoadingSpinner } from "@/components/Loading";
import { useParams } from "next/navigation";
import { useGetSingleCloseOutPlan, useUpdateTaskStatus } from "@/features/contracts-grants/controllers/closeoutPlanController";
import { Button } from "@/components/ui/button";
import { Download } from 'lucide-react';
import { Icon } from "@iconify/react";
import { toast } from "sonner";
import { downloadDocumentPdf } from "@/components/documents/downloadDocumentPdf";
import { useState } from "react";

import {
  DocFields,
  DocSection,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  docDate,
  docTable,
  docTd,
  docTh,
} from "@/components/documents/DocumentShell";
export default function CloseOutPlan() {
    const { id } = useParams();

    const { data, isLoading, refetch } = useGetSingleCloseOutPlan(id ?? skipToken);
    const { updateTaskStatus } = useUpdateTaskStatus();
    const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

    // Handle status change
    const handleStatusChange = async (taskId: string, newStatus: string) => {
        try {
            setUpdatingTaskId(taskId);
            console.log('Updating task status:', { taskId, newStatus });

            const response = await updateTaskStatus(id as string, taskId, newStatus);
            console.log('Backend response:', response);

            // Check if the status was actually updated
            if (response?.data?.status === newStatus) {
                toast.success("Status updated successfully");
            } else {
                console.warn('Backend returned different status:', {
                    sent: newStatus,
                    received: response?.data?.status
                });
                toast.warning("Status update request sent, but backend returned old value");
            }

            // Refetch the data to show updated status
            await refetch();
        } catch (error: any) {
            console.error('Status update error:', error);
            toast.error(error?.message || "Failed to update status");
        } finally {
            setUpdatingTaskId(null);
        }
    };

    // Save as PDF function
    const handleDownloadPDF = async () => {
      try {
        await downloadDocumentPdf(document.getElementById('closeout-plan-content'), `closeout-plan-${data?.data?.project?.title || 'report'}.pdf`);
      } catch (error) {
        console.error('PDF generation error:', error);
        toast.error('Could not open the document for saving. Please try again.');
      }
    };

    if (isLoading) {
        return <LoadingSpinner />;
    }

    if (!data?.data) {
        return (
            <main className="space-y-5 p-6">
                <BackNavigation />
                <Card className="p-6">
                    <p className="text-center text-gray-500">No data found</p>
                </Card>
            </main>
        );
    }

    const closeoutPlan = data.data;
    const projectTitle = typeof closeoutPlan.project === 'object' ? closeoutPlan.project.title : closeoutPlan.project;
    const departmentName = typeof closeoutPlan.department === 'object' ? closeoutPlan.department.name : closeoutPlan.department;
    const locationName = typeof closeoutPlan.location === 'object' ? closeoutPlan.location.name : closeoutPlan.location;

    // Debug: Log the closeout plan data structure
    console.log('Closeout Plan Full Data:', closeoutPlan);
    console.log('Tasks:', closeoutPlan.tasks);
    if (closeoutPlan.tasks && closeoutPlan.tasks.length > 0) {
        console.log('First Task Fields:', Object.keys(closeoutPlan.tasks[0]));
        console.log('First Task Data:', closeoutPlan.tasks[0]);
    }

    return (
        <main className="space-y-5">
            <div className="flex justify-between items-center action-buttons">
                <BackNavigation />
                <Button
                    onClick={handleDownloadPDF}
                    className="flex items-center gap-2"
                >
                    <Download size={16} />
                    Save as PDF
                </Button>
            </div>

            <DocumentPage id="closeout-plan-content" wide>
                <DocumentHeader
                    title="Close-Out Plan"
                    subtitle="Pre Closeout and Close Out Activities"
                    date={closeoutPlan.created_datetime}
                    dateLabel="Created"
                />

                <DocFields
                    rows={[
                        ["Project", projectTitle || 'N/A'],
                        ["Location", locationName || 'N/A'],
                        ["Department", departmentName || 'N/A'],
                        ["Created Date", docDate(closeoutPlan.created_datetime) || 'N/A'],
                    ]}
                />

                <DocSection title={`Pre Closeout and Close Out Activities${closeoutPlan.key_task ? ` - Section: ${closeoutPlan.key_task}` : ''}`}>
                    <table className={docTable}>
                        <thead>
                            <tr>
                                <th className={`${docTh} w-16`}>Task No</th>
                                <th className={docTh}>Key Tasks</th>
                                <th className={`${docTh} w-36`}>Responsible (R) / Designation</th>
                                <th className={`${docTh} w-32`}>Start Date</th>
                                <th className={`${docTh} w-32`}>End Date</th>
                                <th className={`${docTh} w-32`}>Status</th>
                                <th className={`${docTh} w-44`}>Remarks</th>
                            </tr>
                        </thead>
                        <tbody>
                            {closeoutPlan.key_task && (
                                <tr>
                                    <td className={`${docTd} font-bold`} colSpan={7}>{closeoutPlan.key_task}</td>
                                </tr>
                            )}

                            {closeoutPlan.tasks && closeoutPlan.tasks.length > 0 ? (
                                closeoutPlan.tasks.map((task: any, index: number) => {
                                    // a section header has a description but no dates or designation
                                    const isSectionHeader = task.description && !task.start_date && !task.end_date && !task.designation;

                                    if (isSectionHeader) {
                                        return (
                                            <tr key={task.id || index}>
                                                <td className={docTd}></td>
                                                <td className={`${docTd} font-bold`} colSpan={6}>{task.description}</td>
                                            </tr>
                                        );
                                    }

                                    return (
                                        <tr key={task.id || index}>
                                            <td className={docTd}>{index + 1}</td>
                                            <td className={docTd}>{task.description || '-'}</td>
                                            <td className={docTd}>{task.designation || '-'}</td>
                                            <td className={docTd}>{task.start_date ? docDate(task.start_date) : '-'}</td>
                                            <td className={docTd}>{task.end_date ? docDate(task.end_date) : '-'}</td>
                                            <td className={docTd}>
                                                {/* dropdown on screen; plain text in print and in the PDF */}
                                                <select
                                                    data-html2canvas-ignore
                                                    value={task.status || "Pending"}
                                                    onChange={(e) => handleStatusChange(task.id, e.target.value)}
                                                    disabled={updatingTaskId === task.id}
                                                    className="w-full border border-gray-300 bg-white px-1 py-0.5 text-[13px] print:hidden disabled:opacity-50"
                                                >
                                                    <option value="Pending">Pending</option>
                                                    <option value="In Progress">In Progress</option>
                                                    <option value="Completed">Completed</option>
                                                    <option value="On Hold">On Hold</option>
                                                </select>
                                                <span className="doc-static hidden print:inline">{task.status || "Pending"}</span>
                                            </td>
                                            <td className={docTd}>{task.remarks || "-"}</td>
                                        </tr>
                                    );
                                })
                            ) : (
                                <tr>
                                    <td colSpan={7} className={`${docTd} py-6 text-center`}>No activities found</td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </DocSection>

                <DocumentFooter />
            </DocumentPage>
        </main>
    );
}