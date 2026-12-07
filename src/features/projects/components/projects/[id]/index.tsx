import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import GoBack from "@/components/GoBack";
import Card from "@/components/Card";
import Summary from "./Summary";
import Uploads from "./Upload";
import { LoadingSpinner } from "@/components/Loading";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Icon } from "@iconify/react";
import { RouteEnum } from "@/constants/RouterConstants";
import { useGetSingleProject } from "@/features/projects/controllers/projectController";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import Performance from "./Performance";
import ActivityReport from "./ActivityReport";
import ProjectOverview from "./ProjectOverview";
import ObligationHistory from "@/features/contracts-grants/components/grant/_components/ObligationHistory";
import DisbursementHistory from "@/features/contracts-grants/components/grant/_components/DisbursementHistory";

/**
 * A project: a header with what matters now (status, donor, manager, time left), then Overview (the
 * money line, budget lines, spending, sub-awards, indicators and the project's details), Funding
 * (obligations and disbursements), Performance, and Documents & reports. It had four header cards
 * that repeated the summary, a utilisation figure that was really the obligation, and six tabs.
 */

const day = (d?: string | null) => {
  if (!d) return "";
  const t = new Date(d);
  return isNaN(t.getTime()) ? "" : t.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};
const words = (v: any) => String(v || "").replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase());

export default function ProjectDetail() {
  const params = useParams();
  const id = params?.id as string | undefined;
  const [showDetails, setShowDetails] = useState(false);
  // the performance and upload tabs read the open project from here
  useEffect(() => {
    if (typeof window !== "undefined" && id) localStorage.setItem("projectDetailID", id);
  }, [id]);
  const { data: project, isLoading } = useGetSingleProject(id as string, !!id);
  const { data: overview } = useQuery<any>({
    queryKey: ["project-overview", id],
    enabled: !!id,
    queryFn: async () => {
      const r = await AxiosWithToken.get(`projects/${id}/overview/`);
      return r.data?.data ?? r.data;
    },
  });

  if (isLoading) return <LoadingSpinner />;
  const p: any = project?.data;
  const o = overview?.project || {};
  const t = overview?.time || {};
  const daysLeft = t.days_left;
  const ending = daysLeft != null && daysLeft <= 60;
  const status = String(p?.status || o.status || "");
  const tone = status === "IN_PROGRESS" ? "bg-green-100 text-green-800" : status === "COMPLETED" ? "bg-gray-100 text-gray-700" : "bg-amber-100 text-amber-800";

  return (
    <div className='space-y-5 relative min-h-screen'>
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href={RouteEnum.PROJECTS}>Projects</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <Icon icon='iconoir:slash' />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>{p?.project_id || "Project"}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      {p && (
        <div className='rounded-xl border bg-white p-5 shadow-sm'>
          <div className='flex flex-wrap items-start justify-between gap-4'>
            <div className='flex items-start gap-3'>
              <GoBack />
              <div>
                <div className='flex flex-wrap items-center gap-3'>
                  <h1 className='text-xl font-bold text-gray-900'>{p.title}</h1>
                  {status && <span className={`rounded-full px-3 py-1 text-xs font-medium ${tone}`}>{words(status)}</span>}
                </div>
                <div className='mt-1 text-sm text-gray-600'>
                  {[p.project_id, (o.donors || []).join(", "), o.ahni_role, o.fco].filter(Boolean).join(" · ")}
                </div>
                <div className='mt-1 text-sm text-gray-600'>
                  {(o.managers || []).length ? `Managed by ${o.managers.join(", ")} · ` : ""}
                  {day(p.start_date)} to {day(p.end_date)}
                </div>
              </div>
            </div>
            {daysLeft != null && (
              <div className={`rounded-lg px-4 py-2 text-right ${daysLeft < 0 ? "bg-gray-100" : ending ? "bg-red-50" : "bg-gray-50"}`}>
                <div className={`text-2xl font-bold ${daysLeft < 0 ? "text-gray-700" : ending ? "text-red-700" : "text-gray-900"}`}>
                  {daysLeft < 0 ? "Ended" : `${daysLeft} days`}
                </div>
                <div className='text-xs text-gray-600'>{daysLeft < 0 ? `on ${day(p.end_date)}` : `left · ${Number(t.percent_elapsed || 0).toFixed(0)}% of the period used`}</div>
              </div>
            )}
          </div>
        </div>
      )}

      <Tabs defaultValue='overview' className='space-y-5'>
        <TabsList>
          <TabsTrigger value='overview'>Overview</TabsTrigger>
          <TabsTrigger value='funding'>Funding</TabsTrigger>
          <TabsTrigger value='performance'>Performance</TabsTrigger>
          <TabsTrigger value='documents'>Documents &amp; reports</TabsTrigger>
        </TabsList>

        {p && (
          <>
            <TabsContent value='overview' className='space-y-5'>
              {overview ? <ProjectOverview data={overview} /> : <LoadingSpinner />}
              <div className='rounded-xl border bg-white shadow-sm'>
                <button className='flex w-full items-center justify-between p-5 text-left' onClick={() => setShowDetails(!showDetails)}>
                  <span className='font-semibold text-gray-900'>Project details</span>
                  <span className='text-sm text-blue-700'>{showDetails ? "Hide" : "Show goal, award, locations, partners and notes"}</span>
                </button>
                {showDetails && <div className='border-t'><Summary {...(p as any)} /></div>}
              </div>
            </TabsContent>

            <TabsContent value='funding' className='space-y-5'>
              <Card><ObligationHistory {...(p as any)} /></Card>
              <Card><DisbursementHistory {...(p as any)} /></Card>
            </TabsContent>

            <TabsContent value='performance'>
              <Card><Performance {...(p as any)} /></Card>
            </TabsContent>

            <TabsContent value='documents' className='space-y-5'>
              <Uploads />
              <Card><ActivityReport {...(p as any)} /></Card>
            </TabsContent>
          </>
        )}
      </Tabs>
    </div>
  );
}
