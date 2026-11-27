"use client";

import { Fragment, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  useGetAptitudeTests,
  usePublishTest,
  useDuplicateTest,
  unwrapApi,
} from "@/features/hr/controllers/aptitudeTestController";
import { Loading } from "@/components/Loading";
import { Plus, Users, BarChart3, Send, GraduationCap, Copy, PencilRuler, ChevronDown, ChevronRight } from "lucide-react";
import TestQuestionsSummary from "../../aptitude-tests/builder/TestQuestionsSummary";
import { AptitudeTest } from "@/features/hr/types";
import CreateTestDialog from "../../aptitude-tests/CreateTestDialog";
import AssignTestDialog from "../../aptitude-tests/AssignTestDialog";
import TestStatisticsDialog from "../../aptitude-tests/TestStatisticsDialog";
import TestResultsDialog from "../../aptitude-tests/TestResultsDialog";
import { confirmDialog } from "@/components/ConfirmDialogHost";

interface AptitudeTestsProps {
  id: string;
  title: string;
}

const AptitudeTests = ({ id, title }: AptitudeTestsProps) => {
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [selectedTest, setSelectedTest] = useState<AptitudeTest | null>(null);
  const [showAssignDialog, setShowAssignDialog] = useState(false);
  const [showStatsDialog, setShowStatsDialog] = useState(false);
  const [showResultsDialog, setShowResultsDialog] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);

  const { data: testsData, isLoading } = useGetAptitudeTests(id);
  const publishTest = usePublishTest(selectedTest?.id || "");
  const duplicateTest = useDuplicateTest();
  const router = useRouter();
  const builderHref = (testId: string) => `/dashboard/hr/advertisement/${id}/tests/${testId}`;

  const handleCopy = async (test: AptitudeTest) => {
    try {
      const copy = unwrapApi(await duplicateTest.mutateAsync({ testId: test.id }));
      if (copy?.id) router.push(builderHref(copy.id));
    } catch {
      /* toast shown */
    }
  };

  // List endpoints return paginated response directly (not wrapped in data key)
  const tests = Array.isArray(testsData?.results)
    ? testsData.results
    : Array.isArray(testsData?.data?.results)
    ? testsData.data.results
    : Array.isArray(testsData?.data)
    ? testsData.data
    : Array.isArray(testsData)
    ? testsData
    : [];

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "DRAFT":
        return <Badge className="bg-gray-100 text-gray-700">Draft</Badge>;
      case "PUBLISHED":
        return <Badge className="bg-green-100 text-green-700">Published</Badge>;
      case "CLOSED":
        return <Badge className="bg-red-100 text-red-700">Closed</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const handlePublish = async (test: AptitudeTest) => {
    if (await confirmDialog({
      title: `Publish "${test.title}"?`,
      description: "Once published, the test can be assigned to candidates and can no longer be edited.",
      confirmText: "Publish",
    })) {
      await publishTest.mutateAsync(test.id);
    }
  };

  const handleAssignTest = (test: AptitudeTest) => {
    setSelectedTest(test);
    setShowAssignDialog(true);
  };

  const handleViewStats = (test: AptitudeTest) => {
    setSelectedTest(test);
    setShowStatsDialog(true);
  };

  if (isLoading) {
    return <Loading />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Aptitude Tests</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Tests for {title}. Click a test to see its questions. Tests can also be built from{" "}
            <Link href="/dashboard/hr/question-bank" className="text-primary hover:underline">
              Question Bank
            </Link>
            .
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="w-4 h-4 mr-2" />
          Create Test
        </Button>
      </div>

      {/* Tests Table */}
      {tests.length === 0 ? (
        <div className="border rounded-lg p-12 text-center">
          <div className="text-muted-foreground">
            <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">No aptitude tests created yet</p>
            <p className="text-sm mb-4">
              Build the test here: write questions, import AHNi&apos;s question sheet, or copy an earlier test
            </p>
            <Button onClick={() => setShowCreateDialog(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create First Test
            </Button>
          </div>
        </div>
      ) : (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Test Title</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Questions</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Passing Score</TableHead>
                <TableHead>Total Marks</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tests.map((test: AptitudeTest) => (
                <Fragment key={test.id}>
                <TableRow>
                  <TableCell>
                    <button
                      type="button"
                      className="flex items-start gap-1 text-left"
                      onClick={() => setExpanded(expanded === test.id ? null : test.id)}
                      aria-expanded={expanded === test.id}
                    >
                      {expanded === test.id ? (
                        <ChevronDown className="mt-0.5 h-4 w-4 shrink-0" />
                      ) : (
                        <ChevronRight className="mt-0.5 h-4 w-4 shrink-0" />
                      )}
                    <div>
                      <p className="font-medium">{test.title}</p>
                      {test.description && (
                        <p className="text-sm text-muted-foreground line-clamp-1">
                          {test.description}
                        </p>
                      )}
                    </div>
                    </button>
                  </TableCell>
                  <TableCell>{getStatusBadge(test.status)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {test.question_count || 0} questions
                    </Badge>
                  </TableCell>
                  <TableCell>{test.duration_minutes} mins</TableCell>
                  <TableCell>{test.passing_score}%</TableCell>
                  <TableCell>{test.question_count ? test.total_marks : 0} marks</TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-2">
                      <Button size="sm" variant="outline" asChild>
                        <Link href={builderHref(test.id)}>
                          <PencilRuler className="w-4 h-4 mr-1" />
                          {test.status === "DRAFT" ? "Edit questions" : "Open"}
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Copy as a new draft"
                        aria-label="Copy as a new draft"
                        disabled={duplicateTest.isPending}
                        onClick={() => handleCopy(test)}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      {test.status === "DRAFT" && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={!test.question_count}
                          title={test.question_count ? undefined : "Add questions first"}
                          onClick={() => handlePublish(test)}
                        >
                          <Send className="w-4 h-4 mr-1" />
                          Publish
                        </Button>
                      )}
                      {test.status === "PUBLISHED" && (
                        <>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleAssignTest(test)}
                          >
                            <Users className="w-4 h-4 mr-1" />
                            Assign
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setSelectedTest(test);
                              setShowResultsDialog(true);
                            }}
                          >
                            <GraduationCap className="w-4 h-4 mr-1" />
                            Grade
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleViewStats(test)}
                          >
                            <BarChart3 className="w-4 h-4 mr-1" />
                            Statistics
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
                {expanded === test.id && (
                  <TableRow className="bg-muted/30 hover:bg-muted/30">
                    <TableCell colSpan={7} className="p-0">
                      <TestQuestionsSummary testId={test.id} />
                    </TableCell>
                  </TableRow>
                )}
                </Fragment>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Dialogs */}
      <CreateTestDialog
        open={showCreateDialog}
        onOpenChange={setShowCreateDialog}
        advertisementId={id}
      />

      {selectedTest && (
        <>
          <AssignTestDialog
            open={showAssignDialog}
            onOpenChange={setShowAssignDialog}
            test={selectedTest}
            advertisementId={id}
          />
          <TestStatisticsDialog
            open={showStatsDialog}
            onOpenChange={setShowStatsDialog}
            testId={selectedTest.id}
          />
          <TestResultsDialog
            open={showResultsDialog}
            onOpenChange={setShowResultsDialog}
            testId={selectedTest.id}
          />
        </>
      )}
    </div>
  );
};

export default AptitudeTests;
