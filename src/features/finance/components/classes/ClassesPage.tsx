"use client";

/**
 * Finance > Classes. A class is AHNi Finance's QuickBooks class (award : office/component : donor
 * budget line), kept in the ERP as a project budget line. Requesters never choose a class: it follows
 * the work plan activity, or the project's cost-type mapping. Finance links them here, and can
 * confirm or correct the class on any document.
 */
import { useEffect, useState } from "react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { isFinanceUser, listRows, unwrapAll } from "./classApi";
import ProjectPicker, { ProjectOption, projectName } from "./ProjectPicker";
import ClassesTab from "./ClassesTab";
import ActivitiesTab from "./ActivitiesTab";
import CostTypesTab from "./CostTypesTab";
import ReportTab from "./ReportTab";
import PettyCashRegisterTab from "./PettyCashRegisterTab";

const KEY = "finance-classes-project";

export default function ClassesPage() {
  const [projects, setProjects] = useState<ProjectOption[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [projectId, setProjectId] = useState("");
  const [tab, setTab] = useState("classes");
  const [finance, setFinance] = useState(false);

  useEffect(() => {
    setFinance(isFinanceUser());
    try { const saved = localStorage.getItem(KEY); if (saved) setProjectId(saved); } catch { /* storage unavailable */ }
    AxiosWithToken.get("projects/?size=1000")
      .then((r) => setProjects((listRows(unwrapAll(r.data)) as ProjectOption[])
        .sort((a, b) => String(a.title || "").localeCompare(String(b.title || "")))))
      .catch(() => setProjects([]))
      .finally(() => setLoadingProjects(false));
  }, []);

  useEffect(() => {
    if (!loadingProjects && projectId && !projects.some((p) => String(p.id) === projectId)) setProjectId("");
  }, [loadingProjects, projects, projectId]);

  const choose = (id: string) => {
    setProjectId(id);
    try { localStorage.setItem(KEY, id); } catch { /* storage unavailable */ }
  };

  const project = projects.find((p) => String(p.id) === projectId);

  return (
    <div className="space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold">Classes</h1>
        <p className="max-w-3xl text-sm text-gray-600">
          A class is the donor budget line spending is charged to, as in QuickBooks (award : office : budget line, for example
          1113.7206-ACE CLUSTER 5:ABJ/ODC/1.10). Requesters never choose one: it comes from the work plan activity or, for
          spending not tied to an activity, from the cost type. Link them here once.
        </p>
        {!finance && (
          <p className="mt-2 rounded-md bg-amber-50 p-2 text-sm text-amber-800">
            You can view classes. Only Finance can link activities, map cost types or edit classes.
          </p>
        )}
      </div>

      <div className="w-full max-w-xl">
        <label className="text-sm font-medium">Project (award)</label>
        <div className="mt-1"><ProjectPicker projects={projects} value={projectId} onChange={choose} loading={loadingProjects} /></div>
        {!loadingProjects && projects.length === 0 && <p className="mt-1 text-sm text-red-600">No projects could be loaded.</p>}
      </div>

      {!projectId ? (
        <div className="rounded-lg border border-dashed p-10 text-center text-sm text-gray-500">Choose a project to see its classes.</div>
      ) : (
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList className="flex h-auto flex-wrap justify-start">
            <TabsTrigger value="classes">Classes</TabsTrigger>
            <TabsTrigger value="activities">Activities</TabsTrigger>
            <TabsTrigger value="cost-types">Cost types</TabsTrigger>
            <TabsTrigger value="report">Budget vs spent</TabsTrigger>
            <TabsTrigger value="petty-cash">Petty cash register</TabsTrigger>
          </TabsList>
          <TabsContent value="classes" className="pt-4"><ClassesTab key={projectId} projectId={projectId} finance={finance} /></TabsContent>
          <TabsContent value="activities" className="pt-4"><ActivitiesTab key={projectId} projectId={projectId} finance={finance} /></TabsContent>
          <TabsContent value="cost-types" className="pt-4"><CostTypesTab key={projectId} projectId={projectId} finance={finance} /></TabsContent>
          <TabsContent value="report" className="pt-4"><ReportTab key={projectId} projectId={projectId} projectLabel={projectName(project) || projectId} /></TabsContent>
          <TabsContent value="petty-cash" className="pt-4"><PettyCashRegisterTab key={projectId} projectId={projectId} /></TabsContent>
        </Tabs>
      )}
    </div>
  );
}
