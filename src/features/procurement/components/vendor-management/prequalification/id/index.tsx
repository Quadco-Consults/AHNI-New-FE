"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import VendorProfile from "./VendorProfile";
import Uploads from "./Uploads";
import VendorActivity from "./VendorActivity";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { useParams } from "next/navigation";
import { RouteEnum } from "@/constants/RouterConstants";
import VendorsAPI from "@/features/procurement/controllers/vendorsController";
import { LoadingSpinner } from "@/components/Loading";
import { VendorsResultsData } from "definitions/procurement-types/vendors";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Edit } from 'lucide-react';
import { Icon } from "@iconify/react";
import GoBack from "@/components/GoBack";

// Helper function to generate path with parameters
const generatePath = (route: string, params?: Record<string, any>): string => {
  if (!params) return route;
  return Object.entries(params).reduce((path, [key, value]) => {
    return path.replace(`:${key}`, value);
  }, route);
};

const PrequalificationDetails = () => {
  const { id } = useParams();

  const { data: vendorsData, isLoading } = VendorsAPI.useGetVendor(id as string);

  if (isLoading) {
    return <LoadingSpinner />;
  }
  const data = vendorsData?.data;

  const v: any = data;
  const status = String(v?.status || "");
  const tone = status === "Approved" ? "bg-green-100 text-green-800" : status === "Rejected" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800";
  const until = v?.qualification_valid_until ? new Date(v.qualification_valid_until).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "";
  const validity = v?.is_qualification_expired
    ? { text: `Qualification expired ${until}`, cls: "text-red-700" }
    : v?.is_expiring_soon
      ? { text: `Qualification expires ${until} (${v.days_until_expiry} days)`, cls: "text-amber-700" }
      : until ? { text: `Qualified until ${until}`, cls: "text-gray-600" } : null;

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
            <BreadcrumbPage>Suppliers</BreadcrumbPage>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <Icon icon='iconoir:slash' />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>{v?.company_name || "Supplier"}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {/* the supplier at a glance: name, standing, and what can be done */}
      <div className='rounded-xl border bg-white p-5 shadow-sm'>
        <div className='flex flex-wrap items-start justify-between gap-4'>
          <div className='flex items-start gap-3'>
            <GoBack />
            {/* initials as the supplier's mark */}
            <div className='flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-base font-bold text-primary'>
              {String(v?.company_name || "?").replace(/\(.*?\)/g, "").split(/\s+/).filter(Boolean).slice(0, 2).map((w: string) => w[0]?.toUpperCase()).join("")}
            </div>
            <div>
              <div className='flex flex-wrap items-center gap-3'>
                <h1 className='text-xl font-bold text-gray-900'>{v?.company_name}</h1>
                {status && <span className={`rounded-full px-3 py-1 text-xs font-medium ${tone}`}>{status}</span>}
                {v?.is_active === false && <span className='rounded-full bg-gray-100 px-3 py-1 text-xs text-gray-700'>Inactive</span>}
              </div>
              <div className='mt-1 text-sm text-gray-600'>
                {[v?.company_registration_number, v?.type_of_business, v?.state].filter(Boolean).join(" · ")}
              </div>
              {validity && <div className={`mt-1 text-sm ${validity.cls}`}>{validity.text}</div>}
            </div>
          </div>
          <div className='flex flex-wrap gap-2'>
            <Link href={`/dashboard/procurement/compliance/due-diligence/create?vendor=${id}`}>
              <Button variant='outline'>Record due diligence</Button>
            </Link>
            <Link href={`/dashboard/procurement/vendor-management/vendor-registration?id=${id}`}>
              <Button variant='outline'>
                <Edit size={16} />
                Edit
              </Button>
            </Link>
            {["Pending"].includes(status) && (
              <Link href={generatePath(RouteEnum.VENDOR_MANAGEMENT_START_PREQUALIFICATION, { id: id })}>
                <Button>Start prequalification</Button>
              </Link>
            )}
          </div>
        </div>
      </div>

      <Tabs defaultValue='profile'>
        <TabsList>
          <TabsTrigger value='profile'>Profile</TabsTrigger>
          <TabsTrigger value='uploads'>Documents</TabsTrigger>
          <TabsTrigger value='activity'>History</TabsTrigger>
        </TabsList>
        <TabsContent value='profile'>
          <VendorProfile vendor={v} />
        </TabsContent>
        <TabsContent value='uploads'>
          <Uploads {...(data as VendorsResultsData)} />
        </TabsContent>
        <TabsContent value='activity'>
          <VendorActivity />
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PrequalificationDetails;
