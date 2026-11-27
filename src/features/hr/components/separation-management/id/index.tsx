"use client";

import Card from "@/components/Card";
import GoBack from "@/components/GoBack";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import ExitSummary from "./ExitSummary";
import Severance from "./Severance";
import Feedback from "./Feedback";
import ExitChecklist from "./ExitChecklist";
import { useParams, useSearchParams } from "next/navigation";
import { useGetSeparationManagementById } from "@/features/hr/controllers/separationManagementController";
import { LoadingSpinner } from "@/components/Loading";

const SeparationManagementDetail = () => {
  const id = (useParams<{ id: string }>()?.id ?? "") as string;
  const tab = useSearchParams()?.get("tab") || "exit_summary";
  const { data, isLoading } = useGetSeparationManagementById(id);

  // API returns deeply nested structure: response.data.data.data
  const separationData = (data as any)?.data?.data || data?.data;

  const TABS = [
    {
      label: "Exit Summary",
      value: "exit_summary",
      children: <ExitSummary data={separationData} />,
    },
    {
      label: "Exit Checklist",
      value: "exit_checklist",
      children: <ExitChecklist id={id} />,
    },
    {
      label: "Severance and Benefit",
      value: "severance",
      children: <Severance data={separationData} />,
    },
    {
      label: "Evaluation & Feedback",
      value: "feedback",
      children: <Feedback data={separationData} />,
    },
  ];

  if (isLoading) {
    return (
      <div className='space-y-6'>
        <GoBack />
        <Card className='p-6'>
          <LoadingSpinner />
        </Card>
      </div>
    );
  }

  return (
    <div className='space-y-6'>
      <GoBack />

      <Tabs defaultValue={tab}>
        <TabsList>
          {TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value}>
              {tab.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {TABS.map((tab) => (
          <TabsContent key={tab.value} value={tab.value}>
            <Card className='px-6'>{tab.children}</Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};

export default SeparationManagementDetail;
