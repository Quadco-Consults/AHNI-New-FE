"use client";

import LongArrowRight from "@/components/icons/LongArrowRight";
import { Button } from "@/components/ui/button";
import { RouteEnum } from "@/constants/RouterConstants";
import {
  DocFields,
  DocSection,
  DocumentHeader,
  DocumentPage,
  docDate,
  docTable,
  docTd,
  docTh,
} from "@/components/documents/DocumentShell";

import Link from "next/link";
import { useGetActivityMemo } from "@/features/procurement/controllers/activityMemoController";
import { useMemo } from "react";
import { useGetSingleBudgetLine } from "@/features/modules/controllers/finance/budgetLineController";

// import { useGetSingleFCONumber } from "@/features/modules/controllers/finance/fcoNumberController";
import { useGetSingleInterventionArea } from "@/features/modules/controllers/program/interventionAreaController";
import { useGetSingleCostCategory } from "@/features/modules/controllers/finance/costCategoryController";
import { useGetSingleCostInput } from "@/features/modules/controllers/finance/costInputController";
import { useGetSingleFCONumber } from "@/features/modules/controllers/finance/fcoNumberController";
import { useSearchParams } from "next/navigation";
import { skipToken } from "@reduxjs/toolkit/query";

const Preview = () => {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const created = searchParams.get("created");
  const request = searchParams.get("request");

  const { data: requestsDetails } = useGetActivityMemo(id as string, !!id);

  // Extract data from nested structure - try both direct and data property
  const apiData = requestsDetails?.data || requestsDetails;

  const { data: budgetLine } = useGetSingleBudgetLine(
    apiData?.budget_line?.[0] ?? skipToken
  );

  const { data: interventionArea } = useGetSingleInterventionArea(
    apiData?.intervention_areas?.[0] ?? skipToken
  );

  const { data: costCategory } = useGetSingleCostCategory(
    apiData?.cost_categories?.[0] ?? skipToken
  );

  const { data: costInput } = useGetSingleCostInput(
    apiData?.cost_input?.[0] ?? skipToken
  );

  const { data: fcoNumber } = useGetSingleFCONumber(
    apiData?.fconumber?.[0] ?? skipToken
  );
  console.log({ requestsDetails, fcoNumber });

  return (
    <div className='bg-gray-50 p-6 print:bg-white print:p-0'>
      <DocumentPage>
        <DocumentHeader title='Internal Memo' date={(requestsDetails as any)?.requested_date} />

        <table className={docTable}>
          <tbody>
            <tr>
              <th className={`${docTh} w-28`}>To</th>
              <td className={docTd}>{requestsDetails?.approved_by_details?.name} ({requestsDetails?.approved_by_details?.position || 'N/A'})</td>
            </tr>
            <tr>
              <th className={docTh}>Through</th>
              <td className={docTd}>
                {(requestsDetails?.through_details || requestsDetails?.reviewed_by_details || [])?.map(({ name, position }, idx, arr) => {
                  return (
                    <span key={idx} className='mr-1'>
                      {name} ({position || 'N/A'})
                      {idx + 1 < arr.length ? ", " : ""}
                    </span>
                  );
                })}
              </td>
            </tr>
            <tr>
              <th className={docTh}>From</th>
              <td className={docTd}>{requestsDetails?.created_by_details?.name} ({requestsDetails?.created_by_details?.position || 'N/A'})</td>
            </tr>
          </tbody>
        </table>

        <DocSection title='Charged to'>
          <DocFields
            rows={[
              ['Budget line #', budgetLine && budgetLine?.data?.name],
              ['FCO #', fcoNumber && fcoNumber?.data?.name],
              ['Intervention', interventionArea && interventionArea?.data?.code],
              ['Cost category #', costCategory && costCategory?.data?.code],
              ['Cost input #', costCategory && costInput?.data?.name],
            ]}
          />
        </DocSection>

        <p className='mt-5'><span className='font-bold'>Date:</span> {docDate((requestsDetails as any)?.requested_date)}</p>
        <p className='mt-1'><span className='font-bold'>Subject:</span> {requestsDetails?.subject}</p>

        <div className='mt-4 space-y-3 text-justify leading-relaxed'>
          <p>{(requestsDetails as any)?.comment}</p>
          <p>Thank you</p>
        </div>
      </DocumentPage>

      <div className='mx-auto max-w-[800px] print:hidden'>
        <div className='w-full px-4 justify-end flex'>
          {created === "true" && (
            <Link
              className='w-fit'
              href={{
                pathname: RouteEnum.FINAL_PREVIEW,
                search: `?id=${id}&created=${"true"}`,
              }}
            >
              <Button
                type='submit'
                className='mt-4 px-4 py-2 bg-primary text-white rounded'
              >
                <LongArrowRight />
                Next
              </Button>
            </Link>
          )}
          {created !== "true" && (
            <Link
              className='w-fit'
              href={`/dashboard/procurement/purchase-request/${request}/details`}
            >
              <Button
                type='submit'
                className='mt-4 px-4 py-2 bg-primary text-white rounded'
              >
                <LongArrowRight />
                Next
              </Button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
};

export default Preview;
