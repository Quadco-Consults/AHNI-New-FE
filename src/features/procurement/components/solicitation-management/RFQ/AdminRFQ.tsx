"use client";
import { rfqRoutes } from "@/features/procurement/utils/solicitationRoutes";

import { Button } from "@/components/ui/button";
import { Plus, Briefcase } from 'lucide-react';
import eoiPng from "assets/imgs/rfq.png";
import Card from "@/components/Card";
import { Icon } from "@iconify/react";
import Link from "next/link";
import { RouteEnum } from "@/constants/RouterConstants";
import { Loading } from "@/components/Loading";
import { useGetAllSolicitations } from "@/features/procurement/controllers/solicitationController";
import Pagination from "@/components/Pagination";
import { useState } from "react";

const AdminRFQ = () => {
  const [page, setPage] = useState(1);
  // Admin officers only handle Services RFQ
  const [activeTab] = useState<"SERVICES">("SERVICES");

  const { data, isLoading, isFetching } = useGetAllSolicitations({
    page,
    size: 10,
    request_type: "REQUEST FOR QUOTATION", // Filter for RFQ solicitations only
    job_category: activeTab, // Only Services for Admin officers
  });

  if (isLoading) {
    return <Loading />;
  }

  return (
    <div className='space-y-10'>
      <div>
        <h4 className='text-lg font-bold'>Request For Quotations</h4>
        <h6>
          Solicitation Management -{" "}
          <span className='font-medium text-black dark:text-grey-dark'>
            Request For Quotations (Services)
          </span>
        </h6>
      </div>

      {/* Services RFQ Content - No tabs needed for Admin officers */}
      <div className='space-y-10 p-10 bg-white shadow-sm rounded-2xl dark:bg-[hsl(15,13%,6%)]'>
        <div className='flex items-center justify-end'>
          <Link href={rfqRoutes("/dashboard/admin").create}>
            <Button>
              <span>
                <Plus size={15} />
              </span>
              Create New Service RFQ
            </Button>
          </Link>
        </div>

        {isFetching ? (
          <div className='flex justify-center items-center py-20'>
            <Loading />
          </div>
        ) : data?.data?.results && data.data.results.length > 0 ? (
          <div className='grid grid-cols-2 gap-5'>
            {data.data.results.map((item) => (
              <Card key={item?.id} className='space-y-4'>
                <img src={eoiPng.src} alt='Request For Quotation' />
                <h2 className='text-lg font-bold'>{item?.title}</h2>

                <div className='flex items-center gap-3'>
                  <Icon icon='ooui:reference' fontSize={18} />{" "}
                  <h6>{item.rfq_id || "N/A"}</h6>
                </div>
                <div className='flex items-center gap-3'>
                  <Icon icon='iconamoon:location-pin-duotone' fontSize={18} />
                  <h6>HEAD OFFICE ABUJA</h6>
                </div>
                <div className='flex items-center gap-3'>
                  <Icon
                    icon='solar:case-minimalistic-bold-duotone'
                    fontSize={18}
                  />
                  <h6>{item?.tender_type}</h6>
                </div>
                <div className='flex items-center gap-3'>
                  <Icon
                    icon='mdi:cog-outline'
                    fontSize={18}
                  />
                  <h6 className='text-blue-600 font-medium'>Services</h6>
                </div>

                <h6 className='line-clamp-3'>{/* {item?.description} */}</h6>

                <div className='flex justify-center'>
                  <Link
                    href={rfqRoutes("/dashboard/admin").details(item?.id as string)}
                  >
                    <Button variant='ghost' className='border text-primary'>
                      Tap to View
                    </Button>
                  </Link>
                </div>
              </Card>
            ))}
          </div>
        ) : (
          <p className='p-5 text-center'>No Service RFQs Found</p>
        )}

        <Pagination
          total={data?.data.pagination.count ?? 0}
          itemsPerPage={data?.data.pagination.page_size ?? 0}
          onChange={(page: number) => setPage(page)}
        />
      </div>
    </div>
  );
};

export default AdminRFQ;