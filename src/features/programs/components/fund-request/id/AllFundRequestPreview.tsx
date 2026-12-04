"use client";

import { localISODate } from "@/utils/localDate";
import BackNavigation from "@/components/BackNavigation";
import { useParams } from "next/navigation";
import { useGetAllFundRequests } from "@/features/programs/controllers/fundRequestController";
import { useGetSingleProject, useGetAllProjects } from "@/features/projects/controllers/projectController";
import { useGetSingleUser } from "@/features/auth/controllers";
import { useMemo } from "react";
import { skipToken } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";

import {
  DocFields,
  DocSection,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  DocumentToolbar,
  SignatureBlock,
  docDate,
  docMoney,
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";
export default function AllFundRequestPreview() {
  const { id } = useParams();

  // Ensure id is a string and decode it
  const projectId = Array.isArray(id) ? id[0] : String(id || '');
  const decodedId = decodeURIComponent(projectId);

  // Helper function to check if string is a valid UUID
  const isValidUUID = (str: string) => {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    return uuidRegex.test(str);
  };

  const isUUID = isValidUUID(decodedId);

  // If it's a UUID, fetch project directly
  const { data: projectById } = useGetSingleProject(
    decodedId,
    isUUID
  );

  // If it's not a UUID, search projects by project_id
  const { data: projectsBySearch } = useGetAllProjects({
    page: 1,
    size: 10,
    search: decodedId,
    enabled: !isUUID && !!decodedId
  });

  // Determine which project to use
  // the single-project endpoint answers { data: project }
  const project: any = isUUID
    ? ((projectById as any)?.data ?? projectById)
    : projectsBySearch?.data?.results?.find(p => p.project_id === decodedId);

  // Use project UUID if we have it
  const projectUUID = project?.id || (isUUID ? decodedId : null);

  const fundRequestParams = projectUUID
    ? { project: projectUUID, size: 1000, enabled: true }
    : { search: decodedId, size: 1000, enabled: !!decodedId };

  const { data: fundRequest, isLoading } = useGetAllFundRequests(fundRequestParams);

  const fundRequestLength = fundRequest?.data?.results?.length || 0;

  // Helper function to get currency symbol
  const getCurrencySymbol = (fundReq: any) => {
    return fundReq?.currency_display?.symbol || fundReq?.currency || '$';
  };

  // Get the primary currency from the first fund request
  const primaryCurrency = fundRequest?.data?.results?.[0] ?
    getCurrencySymbol(fundRequest.data.results[0]) : '$';

  const totalFundRequest = fundRequest?.data?.results
    ?.map((fundReq: any) => fundReq?.total_disbursement_amount || 0)
    ?.reduce(
      (accumulator, value) =>
        Number(accumulator || 0) + Number(value || 0),
      0
    ) || 0;

  const availableBalance = fundRequest?.data?.results
    ?.map((fundReq: any) => fundReq?.available_balance || 0)
    ?.reduce(
      (accumulator, value) =>
        Number(accumulator || 0) + Number(value || 0),
      0
    ) || 0;

  // Get the first fund request to extract approval user IDs
  const firstFundRequest = fundRequest?.data?.results?.[0];

  // Only fetch user data if we have valid IDs
  const creatorId = firstFundRequest?.created_by;
  const locationReviewerId = firstFundRequest?.location_reviewer;
  const locationAuthorizerId = firstFundRequest?.location_authorizer;
  const hqApproverId = firstFundRequest?.hq_approver;

  const { data: creatorData } = useGetSingleUser(
    creatorId && typeof creatorId === 'string' ? creatorId : skipToken
  );
  const { data: locationReviewerData } = useGetSingleUser(
    locationReviewerId && typeof locationReviewerId === 'string' ? locationReviewerId : skipToken
  );
  const { data: locationAuthorizerData } = useGetSingleUser(
    locationAuthorizerId && typeof locationAuthorizerId === 'string' ? locationAuthorizerId : skipToken
  );
  const { data: hqApproverData } = useGetSingleUser(
    hqApproverId && typeof hqApproverId === 'string' ? hqApproverId : skipToken
  );

  // Generate signature information from approval_workflow data
  const signatureInfo = useMemo(() => {
    if (!firstFundRequest?.approval_workflow) return null;

    const formatDate = (dateString?: string) => {
      if (!dateString) return 'N/A';
      try {
        return docDate(dateString) || 'N/A';
      } catch {
        return String(dateString);
      }
    };

    // Find specific workflow steps
    const locationReview = firstFundRequest.approval_workflow.find(step => step.step === 'location_review');
    const locationAuth = firstFundRequest.approval_workflow.find(step => step.step === 'location_authorization');
    const hqReview = firstFundRequest.approval_workflow.find(step => step.step === 'hq_review');
    const hqApproval = firstFundRequest.approval_workflow.find(step => step.step === 'hq_approval');

    return {
      preparedBy: {
        name: firstFundRequest.created_by_details?.name || 'N/A',
        position: (firstFundRequest as any).created_by_details?.designation || '',
        date: formatDate(firstFundRequest.created_datetime)
      },
      reviewedBy: {
        name: locationReview?.approver_details?.name || firstFundRequest.location_reviewer_detail?.name || 'N/A',
        position: (locationReview as any)?.approver_details?.designation || (firstFundRequest as any).location_reviewer_detail?.designation || '',
        date: formatDate(locationReview?.date)
      },
      authorizedBy: {
        name: locationAuth?.approver_details?.name || firstFundRequest.location_authorizer_detail?.name || 'N/A',
        position: (locationAuth as any)?.approver_details?.designation || (firstFundRequest as any).location_authorizer_detail?.designation || '',
        date: formatDate(locationAuth?.date)
      },
      approvedBy: {
        name: hqApproval?.approver_details?.name || firstFundRequest.hq_approver_detail?.name || 'N/A',
        position: (hqApproval as any)?.approver_details?.designation || (firstFundRequest as any).hq_approver_detail?.designation || '',
        date: formatDate(hqApproval?.date)
      }
    };
  }, [firstFundRequest]);

  // Download functionality
  const handlePrint = () => {
    // Add print-friendly styles and trigger print
    const printStyles = `
      <style>
        @media print {
          body * { visibility: hidden; }
          .print-content, .print-content * { visibility: visible; }
          .print-content { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
          .page-break { page-break-before: always; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid #000; padding: 8px; text-align: left; }
          .signature-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
          .signature-box { border: 1px solid #ccc; padding: 15px; margin: 10px 0; }
        }
      </style>
    `;

    const head = document.head.innerHTML;
    document.head.innerHTML = head + printStyles;

    // Mark the content area for printing
    const contentElement = document.querySelector('.print-content');
    if (contentElement) {
      window.print();
    }
  };

  const handleDownloadReport = () => {
    if (!fundRequest?.data?.results || !project) return;

    const projectTitle = project.title || 'Project';
    const projectId = project.project_id || 'Unknown';
    const fileName = `fund-request-summary-${projectId.replace(/\s+/g, '-').toLowerCase()}-${localISODate()}.txt`;

    const content = `
ACHIEVING HEALTH NIGERIA INITIATIVE (AHNi)
FUND REQUEST SUMMARY

Project Title: ${projectTitle}
Project ID: ${projectId}
Project Start Date: ${project.start_date || 'N/A'}
Project End Date: ${project.end_date || 'N/A'}
Generated on: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}

=====================================
FUND REQUEST DETAILS
=====================================

${fundRequest.data.results.map((request, index) => `
${index + 1}. Location: ${typeof request.location === 'object' ? request.location?.name : request.location || 'N/A'}
   Amount: $${request.total_amount || 0}
   Unique ID: ${request.uuid_code || 'N/A'}
   Status: ${request.status || 'N/A'}
   Created: ${new Date(request.created_datetime).toLocaleDateString()}
   Month: ${request.month || 'N/A'}
   Currency: ${request.currency || 'USD'}
`).join('')}

=====================================
SUMMARY
=====================================

Total Fund Requests: ${fundRequestLength}
Total Amount Requested: $${totalFundRequest}
Balance on Hand: $${availableBalance}
Amount Due to ${project?.project_id ? `${project.project_id} ` : ''}Head Office: $${totalFundRequest - availableBalance}

=====================================
APPROVAL SIGNATURES
=====================================

Prepared by: ${signatureInfo?.preparedBy?.name || 'N/A'}
Position: ${signatureInfo?.preparedBy?.position || 'N/A'}
Date: ${signatureInfo?.preparedBy?.date || 'N/A'}

Reviewed by: ${signatureInfo?.reviewedBy?.name || 'N/A'}
Position: ${signatureInfo?.reviewedBy?.position || 'N/A'}
Date: ${signatureInfo?.reviewedBy?.date || 'N/A'}

Authorized by: ${signatureInfo?.authorizedBy?.name || 'N/A'}
Position: ${signatureInfo?.authorizedBy?.position || 'N/A'}
Date: ${signatureInfo?.authorizedBy?.date || 'N/A'}

Approved by: ${signatureInfo?.approvedBy?.name || 'N/A'}
Position: ${signatureInfo?.approvedBy?.position || 'N/A'}
Date: ${signatureInfo?.approvedBy?.date || 'N/A'}

=====================================
Report generated by AHNi Fund Request System
${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}
    `.trim();

    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleDownloadPDF = () => {
    if (!fundRequest?.data?.results || !project) return;

    const projectTitle = project.title || 'Project';

    // Print the document below in its own window, with the app's styles, so the PDF matches the screen
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;
    const documentElement = document.getElementById('fund-request-approval');
    if (!documentElement) return;

    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map((node) => node.outerHTML)
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Fund Request Summary - ${projectTitle}</title>
        ${styles}
        <style>body { margin: 0; background: #fff; } @page { size: A4; margin: 12mm; }</style>
      </head>
      <body>${documentElement.outerHTML}</body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => printWindow.print(), 300);
  };

  const rows = fundRequest?.data?.results || [];
  const locationName = (location: any) =>
    typeof location === 'string' ? location : location && typeof location === 'object' && 'name' in location ? String(location.name) || 'N/A' : 'N/A';

  return (
    <>
      <div className='print:hidden'>
        <BackNavigation />
      </div>

      <DocumentToolbar>
        <Button onClick={handleDownloadPDF} variant="outline">Print/Save as PDF</Button>
        <Button onClick={handleDownloadReport} variant="outline">Download Report</Button>
        <Button onClick={handlePrint} variant="outline">Print Page</Button>
      </DocumentToolbar>

      <div className='print-content'>
        <DocumentPage id='fund-request-approval'>
          <DocumentHeader title='Fund Request Approval' />

          <DocFields
            rows={[
              ['Award/Project Title', project?.title || ''],
              ['Project ID', project?.project_id || 'N/A'],
              ['Project Start Date', docDate(project?.start_date) || 'N/A'],
              ['Project End Date', docDate(project?.end_date) || 'N/A'],
            ]}
          />

          <DocSection title='Fund Request Details'>
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={`${docTh} w-16`}>S/N</th>
                  <th className={docTh}>Location</th>
                  <th className={docThRight}>Fund Request For This Period</th>
                  <th className={docTh}>Unique Identifier Code</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={4} className={`${docTd} text-center`}>Loading...</td></tr>
                ) : rows.length === 0 ? (
                  <tr><td colSpan={4} className={`${docTd} text-center`}>No fund requests</td></tr>
                ) : (
                  rows.map((row: any, index: number) => (
                    <tr key={row.id || index}>
                      <td className={docTd}>{(index + 1).toFixed(2)}</td>
                      <td className={docTd}>{locationName(row.location)}</td>
                      <td className={docTdRight}>{docMoney(row?.total_disbursement_amount || 0, primaryCurrency)}</td>
                      <td className={docTd}>{row?.uuid_code || 'N/A'}</td>
                    </tr>
                  ))
                )}
                <tr className='font-bold'>
                  <td className={docTd}></td>
                  <td className={docTd}>GRAND TOTAL</td>
                  <td className={docTdRight}>{docMoney(totalFundRequest, primaryCurrency)}</td>
                  <td className={docTd}></td>
                </tr>
              </tbody>
            </table>
          </DocSection>

          <DocSection title='Financial Summary'>
            <table className={docTable}>
              <tbody>
                <tr>
                  <td className={`${docTd} w-16`}>{(fundRequestLength + 1).toFixed(2)}</td>
                  <td className={`${docTd} font-bold`}>TOTAL FUND REQUEST</td>
                  <td className={`${docTdRight} font-bold`}>{docMoney(totalFundRequest, primaryCurrency)}</td>
                  <td rowSpan={3} className={`${docTd} w-56 text-center align-middle`}>General Comment and Recommendation</td>
                </tr>
                <tr>
                  <td className={docTd}>{(fundRequestLength + 2).toFixed(2)}</td>
                  <td className={`${docTd} font-bold`}>BALANCE ON HAND</td>
                  <td className={`${docTdRight} font-bold`}>{docMoney(availableBalance, primaryCurrency)}</td>
                </tr>
                <tr>
                  <td className={docTd}>{(fundRequestLength + 3).toFixed(2)}</td>
                  <td className={`${docTd} font-bold`}>AMOUNT DUE TO {project?.project_id ? `${project.project_id} ` : ''}HEAD OFFICE</td>
                  <td className={`${docTdRight} font-bold`}>{docMoney(totalFundRequest - availableBalance, primaryCurrency)}</td>
                </tr>
              </tbody>
            </table>
          </DocSection>

          <SignatureBlock
            title='Approvals'
            signatories={[
              {
                label: "Prepared by",
                name: signatureInfo?.preparedBy?.name !== 'N/A' ? signatureInfo?.preparedBy?.name : '',
                position: signatureInfo?.preparedBy?.position || '',
                date: signatureInfo?.preparedBy?.date !== 'N/A' ? signatureInfo?.preparedBy?.date : null,
                done: !!signatureInfo?.preparedBy?.date && signatureInfo?.preparedBy?.date !== 'N/A',
                doneText: "Submitted in AHNi ERP",
              },
              {
                label: "Reviewed by",
                name: signatureInfo?.reviewedBy?.name !== 'N/A' ? signatureInfo?.reviewedBy?.name : '',
                position: signatureInfo?.reviewedBy?.position || '',
                date: signatureInfo?.reviewedBy?.date !== 'N/A' ? signatureInfo?.reviewedBy?.date : null,
                done: !!signatureInfo?.reviewedBy?.date && signatureInfo?.reviewedBy?.date !== 'N/A',
              },
              {
                label: "Authorized by",
                name: signatureInfo?.authorizedBy?.name !== 'N/A' ? signatureInfo?.authorizedBy?.name : '',
                position: signatureInfo?.authorizedBy?.position || '',
                date: signatureInfo?.authorizedBy?.date !== 'N/A' ? signatureInfo?.authorizedBy?.date : null,
                done: !!signatureInfo?.authorizedBy?.date && signatureInfo?.authorizedBy?.date !== 'N/A',
              },
              {
                label: "Approved by",
                name: signatureInfo?.approvedBy?.name !== 'N/A' ? signatureInfo?.approvedBy?.name : '',
                position: signatureInfo?.approvedBy?.position || '',
                date: signatureInfo?.approvedBy?.date !== 'N/A' ? signatureInfo?.approvedBy?.date : null,
                done: !!signatureInfo?.approvedBy?.date && signatureInfo?.approvedBy?.date !== 'N/A',
              },
            ]}
          />

          <DocumentFooter note='Achieving Health Nigeria Initiative - Fund Request Management.' />
        </DocumentPage>
      </div>
    </>
  );
}
