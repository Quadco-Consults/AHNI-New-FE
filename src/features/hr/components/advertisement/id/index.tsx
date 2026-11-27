"use client";

import Card from "@/components/Card";
import GoBack from "@/components/GoBack";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import JobDetail from "./JobDetail";
import SubmittedApplication from "./SubmittedApplication";
import LongList from "./LongList";
import Shortlist from "./Shortlist";
import AptitudeTests from "./AptitudeTests";
import TestResults from "./TestResults";
import InterviewAnalysis from "./InterviewAnalysis";
import Interviewed from "./Interviewed";
import MyInterviews from "./MyInterviews";
import FinalScores from "./FinalScores";
import OfferOnboardingTab from "../../offer/OfferOnboardingTab";
import  { useGetJobAdvertisement } from "@/features/hr/controllers/jobAdvertisementController";
import { Loading } from "@/components/Loading";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

const AdvertisementDetail = () => {
  const { id } = useParams();

  const { data, isLoading } = useGetJobAdvertisement(id as string);

  // ?tab=aptitude_tests opens a tab directly (used when returning from the test builder)
  const [tab, setTab] = useState("job_details");
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested) setTab(requested);
  }, []);

  const TABS = [
    {
      label: "Job Details",
      value: "job_details",
      // @ts-ignore
      children: data?.data ? <JobDetail {...data.data} /> : <div>Loading...</div>,
    },
    {
      label: "Submitted Applications",
      value: "submitted_applications",
      // @ts-ignore
      children: data?.data ? <SubmittedApplication {...data.data} /> : <div>Loading...</div>,
    },
    {
      label: "Long List (HR)",
      value: "longlist",
      // @ts-ignore
      children: data?.data ? <LongList {...data.data} /> : <div>Loading...</div>,
    },
    {
      label: "Shortlist (Hiring Manager)",
      value: "shortlist",
      // @ts-ignore
      children: data?.data ? <Shortlist {...data.data} /> : <div>Loading...</div>,
    },
    {
      label: "Aptitude Tests",
      value: "aptitude_tests",
      // @ts-ignore
      children: data?.data ? <AptitudeTests id={data.data.id} title={data.data.title} /> : <div>Loading...</div>,
    },
    {
      label: "Test Results",
      value: "test_results",
      // @ts-ignore
      children: data?.data ? <TestResults id={data.data.id} title={data.data.title} /> : <div>Loading...</div>,
    },
    {
      label: "My Interviews",
      value: "my_interviews",
      // @ts-ignore
      children: data?.data ? <MyInterviews {...data.data} /> : <div>Loading...</div>,
    },
    {
      label: "Interviewed",
      value: "interviewed",
      // @ts-ignore
      children: data?.data ? <Interviewed {...data.data} /> : <div>Loading...</div>,
    },
    {
      label: "Interview Analysis",
      value: "interview_analysis",
      // @ts-ignore
      children: data?.data ? <InterviewAnalysis {...data.data} /> : <div>Loading...</div>,
    },
    {
      label: "Final Scores",
      value: "final_scores",
      // @ts-ignore
      children: data?.data ? <FinalScores id={data.data.id} title={data.data.title} /> : <div>Loading...</div>,
    },
    {
      label: "Offer & Onboarding",
      value: "offer_onboarding",
      // @ts-ignore
      children: data?.data ? <OfferOnboardingTab id={data.data.id} /> : <div>Loading...</div>,
    },
  ];
  // Internal adverts may skip the aptitude test and/or interview: hide those tabs.
  // @ts-ignore
  const plan = data?.data?.assessment_plan as { test: boolean; interview: boolean } | undefined;
  const HIDDEN = new Set<string>([
    ...(plan && !plan.test ? ["aptitude_tests", "test_results"] : []),
    ...(plan && !plan.interview ? ["my_interviews", "interviewed", "interview_analysis"] : []),
    ...(plan && !plan.test && !plan.interview ? ["final_scores"] : []),
  ]);
  const VISIBLE_TABS = TABS.filter((t) => !HIDDEN.has(t.value));

  // Tabs grouped by recruitment phase: a step bar on top, that phase's tabs below.
  const PHASES = [
    { id: "recruitment", label: "Recruitment", tabs: ["job_details", "submitted_applications", "longlist", "shortlist"] },
    {
      id: "assessment",
      label: "Assessment & Selection",
      tabs: ["aptitude_tests", "test_results", "my_interviews", "interviewed", "interview_analysis", "final_scores"],
    },
    { id: "onboarding", label: "Pre-boarding & Onboarding", tabs: ["offer_onboarding"] },
  ]
    .map((p) => ({ ...p, tabs: p.tabs.filter((t) => VISIBLE_TABS.some((v) => v.value === t)) }))
    .filter((p) => p.tabs.length > 0);

  const activePhase = PHASES.find((p) => p.tabs.includes(tab)) || PHASES[0];
  const phaseTabs = VISIBLE_TABS.filter((t) => activePhase?.tabs.includes(t.value));
  const currentTab = phaseTabs.some((t) => t.value === tab) ? tab : phaseTabs[0]?.value;

  if (isLoading) {
    return <Loading />;
  }
  return (
    <div className='space-y-5'>
      <div className='flex flex-wrap items-center gap-4'>
        <GoBack />
        <nav aria-label='Recruitment phases' className='flex flex-wrap items-center gap-2 text-sm'>
          {PHASES.map((phase, i) => {
            const active = phase.id === activePhase?.id;
            return (
              <div key={phase.id} className='flex items-center gap-2'>
                {i > 0 && <span aria-hidden='true' className='text-gray-400'>›</span>}
                <button
                  type='button'
                  aria-current={active ? "step" : undefined}
                  onClick={() => setTab(phase.tabs[0])}
                  className={
                    active
                      ? "rounded-full bg-red-600 px-4 py-2 font-semibold text-white"
                      : "rounded-full border border-gray-300 bg-white px-4 py-2 text-gray-900 hover:bg-gray-50"
                  }
                >
                  {i + 1} {phase.label}
                </button>
              </div>
            );
          })}
        </nav>
      </div>

      <Tabs value={currentTab} onValueChange={setTab}>
        {phaseTabs.length > 1 && (
          <TabsList>
            {phaseTabs.map((t) => (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label}
              </TabsTrigger>
            ))}
          </TabsList>
        )}

        {phaseTabs.map((t) => (
          <TabsContent key={t.value} value={t.value}>
            <Card className='px-6'>{t.children}</Card>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
};

export default AdvertisementDetail;
