"use client";

import { Button } from "@/components/ui/button";
import { Plus, Briefcase } from 'lucide-react';
import eoiPng from "assets/imgs/eoi.png";
import Card from "@/components/Card";
import { Icon } from "@iconify/react";
import Link from "next/link";
import { RouteEnum } from "@/constants/RouterConstants";
import { Loading } from "@/components/Loading";
import { useGetAllSolicitations } from "@/features/procurement/controllers/solicitationController";
import Pagination from "@/components/Pagination";
import { useState } from "react";

const generatePath = (route: string, params?: Record<string, any>): string => {
  let path = route;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      // Replace both [id] and :id formats
      path = path.replace(`[${key}]`, String(value));
      path = path.replace(`:${key}`, String(value));
    });
  }
  return path;
};

const RFP = () => {
  const [page, setPage] = useState(1);

  const { data, isLoading } = useGetAllSolicitations({
    page,
    size: 10,
    request_type: "REQUEST FOR PROPOSAL",
  });

  if (isLoading) {
    return <Loading />;
  }

  return (
    <div className='space-y-10'>
      <div>
        <h4 className='text-lg font-bold'>Request For Proposal</h4>
        <h6>
          Procurement -{" "}
          <span className='font-medium text-black dark:text-grey-dark'>
            Request For Proposal
          </span>
        </h6>
      </div>

      <div className='space-y-10 p-10 bg-white shadow-sm rounded-2xl dark:bg-[hsl(15,13%,6%)]'>
        <div className='flex items-center justify-end'>
          <Link href={RouteEnum.RFP_CREATE_PROPOSAL}>
            <Button>
              <span>
                <Plus size={15} />
              </span>
              Create New
            </Button>
          </Link>
        </div>

        {data?.data?.results && data.data.results.length > 0 ? (
          <div className='grid grid-cols-2 gap-5'>
            {data.data.results.map((item: any) => (
              <Card key={item?.id} className='space-y-4'>
                <img src={typeof eoiPng === 'string' ? eoiPng : eoiPng.src} alt='rfp' />
                <h2 className='text-lg font-bold'>{item?.title}</h2>

                <div className='flex items-center gap-3'>
                  <Icon icon='ooui:reference' fontSize={18} />{" "}
                  <h6>{(item as any).rfq_id || ""}</h6>
                </div>
                <div className='flex items-center gap-3'>
                  <Icon icon='iconamoon:location-pin-duotone' fontSize={18} />
                  {/* the office whose thresholds apply (it always said HEAD OFFICE ABUJA) */}
                  <h6>{(item as any).procurement_band?.office === "HQ" ? "Head Office" : (item as any).procurement_band?.office ? "Field office" : ""}</h6>
                </div>
                <div className='flex items-center gap-3'>
                  <Icon
                    icon='solar:case-minimalistic-bold-duotone'
                    fontSize={18}
                  />
                  <h6>{item?.tender_type}</h6>
                </div>
                <div className='flex items-center gap-3'>
                  <Icon icon='mdi:document-text' fontSize={18} />
                  <h6 className='text-blue-600 font-medium'>{item?.request_type || "RFP"}</h6>
                </div>

                <h6 className='line-clamp-3'>{item?.background || item?.description || ""}</h6>

                <div className='flex justify-center'>
                  <Link href={generatePath(RouteEnum.RFP_DETAILS, { id: item?.id })}>
                    <Button variant='ghost' className='border text-primary'>
                      Tap to View
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <div className='p-8 text-center'>
            <Icon icon='mdi:document-text-outline' fontSize={48} className='mx-auto text-gray-400 mb-4' />
            <p className='text-gray-600 text-lg mb-2'>No RFP Solicitations Found</p>
            <p className='text-gray-500 text-sm'>
              No Request for Proposal (RFP) solicitations have been created yet.
              <br />
              Click "Create New" to create your first RFP.
            </p>

          </div>
        )}

        <Pagination
          total={data?.data?.pagination?.count ?? 0}
          itemsPerPage={data?.data?.pagination?.page_size ?? 0}
          onChange={(page: number) => setPage(page)}
        />
      </div>
    </div>
  );
};

export default RFP;
