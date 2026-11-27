"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Loading } from "@/components/Loading";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { unwrapApi, useDuplicateTest } from "@/features/hr/controllers/aptitudeTestController";
import { Copy, PencilRuler, Plus, Search } from "lucide-react";
import CreateTestDialog from "./CreateTestDialog";
import QuestionBankPage from "./QuestionBankPage";
import { findResults, hubBuilderPath } from "./builder/shared";

const statusBadge = (status: string) =>
  status === "DRAFT" ? (
    <Badge className="bg-gray-100 text-gray-700">Draft</Badge>
  ) : status === "PUBLISHED" ? (
    <Badge className="bg-green-100 text-green-700">Published</Badge>
  ) : (
    <Badge className="bg-red-100 text-red-700">{status}</Badge>
  );

/** HR's "LMS": build aptitude tests (questions written in the test) and keep the question library. */
const TestsHubPage = () => {
  const router = useRouter();
  const [tab, setTab] = useState("tests");
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const duplicate = useDuplicateTest();

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested) setTab(requested);
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ["aptitude-tests", "hub"],
    queryFn: async () => (await AxiosWithToken.get(`/hr/jobs/aptitude-tests/?size=500`)).data,
  });
  const tests: any[] = findResults(data);

  const shown = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return tests;
    return tests.filter((t) =>
      [t.title, t.advertisement_title, t.description].some((v) => String(v || "").toLowerCase().includes(term))
    );
  }, [tests, search]);

  const copy = async (testId: string) => {
    try {
      const created = unwrapApi(await duplicate.mutateAsync({ testId }));
      if (created?.id) router.push(hubBuilderPath(created.id));
    } catch {
      /* toast shown */
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Aptitude Tests &amp; Question Bank</h1>
        <p className="text-muted-foreground mt-1">
          Build recruitment tests here: write questions (multiple choice, true/false, short answer, essay), import
          AHNi&apos;s question sheets, and reuse questions from earlier tests. Each test belongs to a job advert and
          is sent to that advert&apos;s shortlisted candidates.
        </p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger value="tests">Tests</TabsTrigger>
          <TabsTrigger value="library">Question library</TabsTrigger>
        </TabsList>

        <TabsContent value="tests" className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative sm:w-80">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search tests or adverts…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Button onClick={() => setShowCreate(true)}>
              <Plus className="mr-2 h-4 w-4" /> Create test
            </Button>
          </div>

          {isLoading ? (
            <Loading />
          ) : shown.length === 0 ? (
            <div className="rounded-lg border-2 border-dashed p-10 text-center">
              <p className="text-lg font-medium">{tests.length ? "No tests match your search" : "No tests yet"}</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Create a test for a job advert, then write or import its questions.
              </p>
            </div>
          ) : (
            <div className="rounded-lg border bg-white">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Test</TableHead>
                    <TableHead>Job advert</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Questions</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Pass mark</TableHead>
                    <TableHead>Sent to</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {shown.map((t) => (
                    <TableRow key={t.id}>
                      <TableCell>
                        <Link href={hubBuilderPath(t.id)} className="font-medium hover:underline">
                          {t.title}
                        </Link>
                      </TableCell>
                      <TableCell>
                        <Link
                          href={`/dashboard/hr/advertisement/${t.advertisement}?tab=aptitude_tests`}
                          className="text-sm text-primary hover:underline"
                        >
                          {t.advertisement_title || "View advert"}
                        </Link>
                      </TableCell>
                      <TableCell>{statusBadge(t.status)}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {t.question_count ?? 0} · {t.question_count ? t.total_marks : 0} marks
                      </TableCell>
                      <TableCell className="whitespace-nowrap">{t.duration_minutes} min</TableCell>
                      <TableCell>{Number(t.passing_score)}%</TableCell>
                      <TableCell>{t.assigned_count ? `${t.assigned_count} candidate(s)` : "—"}</TableCell>
                      <TableCell>
                        <div className="flex justify-end gap-2">
                          <Button size="sm" variant="outline" asChild>
                            <Link href={hubBuilderPath(t.id)}>
                              <PencilRuler className="mr-1 h-4 w-4" />
                              {t.status === "DRAFT" ? "Edit questions" : "Open"}
                            </Link>
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            title="Copy as a new draft"
                            aria-label="Copy as a new draft"
                            disabled={duplicate.isPending}
                            onClick={() => copy(t.id)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="library">
          <QuestionBankPage embedded />
        </TabsContent>
      </Tabs>

      <CreateTestDialog open={showCreate} onOpenChange={setShowCreate} />
    </div>
  );
};

export default TestsHubPage;
