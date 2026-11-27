"use client";

import { useState, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
  useGetTestResults,
} from "@/features/hr/controllers/aptitudeTestController";
import { Loading } from "@/components/Loading";
import { useBulkUpdateStatus } from "@/features/hr/controllers/hrJobApplicationsController";
import { useGetJobAdvertisement } from "@/features/hr/controllers/jobAdvertisementController";
import { Eye, FileText, TrendingUp, Users, CheckCircle2, XCircle, Filter, X, CheckCheck } from "lucide-react";

interface TestResultsProps {
  id: string;
  title: string;
}

const TestResults = ({ id, title }: TestResultsProps) => {
  const [selectedResult, setSelectedResult] = useState<any>(null);

  // Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [resultFilter, setResultFilter] = useState<string>("all");
  const [scoreFilter, setScoreFilter] = useState<string>("all");
  const [testFilter, setTestFilter] = useState<string>("all");

  // Get all tests for this advertisement
  const { data: testsData, isLoading: testsLoading } = useGetAptitudeTests(id);

  // Internal adverts without an interview: candidates who pass are selected from here.
  const { data: advertData } = useGetJobAdvertisement(id, !!id);
  // @ts-ignore
  const selectFromResults = advertData?.data?.assessment_plan?.interview === false;
  const { mutate: bulkUpdateStatus, isPending: isSelecting } = useBulkUpdateStatus();
  const selectCandidate = (applicationId: string) =>
    bulkUpdateStatus({
      application_ids: [applicationId],
      status: "ACCEPTED",
      notes: "Selected after the aptitude test (internal advert, no interview)",
    });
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

  // Get all test results (we'll filter by advertisement through assignments)
  const { data: resultsData, isLoading } = useGetTestResults();

  // List endpoints return paginated response directly (not wrapped in data key)
  const allResults = Array.isArray(resultsData?.results)
    ? resultsData.results
    : Array.isArray(resultsData?.data?.results)
    ? resultsData.data.results
    : Array.isArray(resultsData?.data)
    ? resultsData.data
    : Array.isArray(resultsData)
    ? resultsData
    : [];

  // Filter and search results
  const results = useMemo(() => {
    let filtered = allResults.filter((result: any) => {
      // Get test ID from assignment_detail.test (UUID) or test_detail.id
      const testId = result.assignment_detail?.test || result.assignment_detail?.test_detail?.id;
      return tests.some((test: any) => test.id === testId);
    });

    // Apply search filter
    if (searchQuery) {
      filtered = filtered.filter((result: any) => {
        const name = (result.assignment_detail?.applicant_name || "").toLowerCase();
        const email = (result.assignment_detail?.applicant_email || "").toLowerCase();
        const query = searchQuery.toLowerCase();
        return name.includes(query) || email.includes(query);
      });
    }

    // Apply status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(
        (result: any) => result.assignment_detail?.status === statusFilter
      );
    }

    // Apply result filter (passed/failed)
    if (resultFilter !== "all") {
      filtered = filtered.filter((result: any) => {
        if (resultFilter === "passed") return result.passed === true;
        if (resultFilter === "failed") return result.passed === false;
        return true;
      });
    }

    // Apply score range filter
    if (scoreFilter !== "all") {
      filtered = filtered.filter((result: any) => {
        const score = Number(result.final_score) || 0;
        switch (scoreFilter) {
          case "0-40":
            return score >= 0 && score < 40;
          case "40-60":
            return score >= 40 && score < 60;
          case "60-80":
            return score >= 60 && score < 80;
          case "80-100":
            return score >= 80 && score <= 100;
          default:
            return true;
        }
      });
    }

    // Apply test name filter
    if (testFilter !== "all") {
      filtered = filtered.filter((result: any) => {
        const resultTestId = result.assignment_detail?.test || result.assignment_detail?.test_detail?.id;
        return resultTestId === testFilter;
      });
    }

    return filtered;
  }, [allResults, tests, searchQuery, statusFilter, resultFilter, scoreFilter, testFilter]);

  // Check if any filters are active
  const hasActiveFilters = searchQuery || statusFilter !== "all" || resultFilter !== "all" || scoreFilter !== "all" || testFilter !== "all";

  // Clear all filters
  const clearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setResultFilter("all");
    setScoreFilter("all");
    setTestFilter("all");
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return <Badge className="bg-gray-100 text-gray-700">Pending</Badge>;
      case "IN_PROGRESS":
        return <Badge className="bg-blue-100 text-blue-700">In Progress</Badge>;
      case "SUBMITTED":
        return <Badge className="bg-yellow-100 text-yellow-700">Submitted</Badge>;
      case "GRADED":
        return <Badge className="bg-green-100 text-green-700">Graded</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getPassedBadge = (passed: boolean) => {
    return passed ? (
      <Badge className="bg-green-100 text-green-700">
        <CheckCircle2 className="w-3 h-3 mr-1" />
        Passed
      </Badge>
    ) : (
      <Badge className="bg-red-100 text-red-700">
        <XCircle className="w-3 h-3 mr-1" />
        Failed
      </Badge>
    );
  };

  // Calculate stats
  const totalCompleted = results.filter(
    (r: any) => r.assignment_detail?.status === "GRADED"
  ).length;
  const passedCount = results.filter(
    (r: any) => r.passed && r.assignment_detail?.status === "GRADED"
  ).length;
  const averageScore =
    totalCompleted > 0
      ? results
          .filter((r: any) => r.assignment_detail?.status === "GRADED")
          .reduce((sum: number, r: any) => sum + (Number(r.final_score) || 0), 0) / totalCompleted
      : 0;

  if (isLoading || testsLoading) {
    return <Loading />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold">Test Results</h2>
          <p className="text-sm text-muted-foreground mt-1">
            View all aptitude test results for {title}
          </p>
        </div>
      </div>

      {/* Filters */}
      <Card className="p-4">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5" />
          <h3 className="font-semibold">Filters</h3>
          {hasActiveFilters && (
            <Button
              size="sm"
              variant="ghost"
              onClick={clearFilters}
              className="ml-auto"
            >
              <X className="w-4 h-4 mr-1" />
              Clear All
            </Button>
          )}
        </div>

        <div className="grid grid-cols-5 gap-4">
          {/* Search */}
          <div className="space-y-2">
            <Label className="text-sm">Search Applicant</Label>
            <Input
              placeholder="Name or email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-9"
            />
          </div>

          {/* Test Filter */}
          <div className="space-y-2">
            <Label className="text-sm">Test</Label>
            <Select value={testFilter} onValueChange={setTestFilter}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="All tests" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All tests</SelectItem>
                {tests.map((test: any) => (
                  <SelectItem key={test.id} value={test.id}>
                    {test.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status Filter */}
          <div className="space-y-2">
            <Label className="text-sm">Status</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                <SelectItem value="SUBMITTED">Submitted</SelectItem>
                <SelectItem value="GRADED">Graded</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Result Filter */}
          <div className="space-y-2">
            <Label className="text-sm">Result</Label>
            <Select value={resultFilter} onValueChange={setResultFilter}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="All results" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All results</SelectItem>
                <SelectItem value="passed">Passed</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Score Range Filter */}
          <div className="space-y-2">
            <Label className="text-sm">Score Range</Label>
            <Select value={scoreFilter} onValueChange={setScoreFilter}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="All scores" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All scores</SelectItem>
                <SelectItem value="0-40">0-40%</SelectItem>
                <SelectItem value="40-60">40-60%</SelectItem>
                <SelectItem value="60-80">60-80%</SelectItem>
                <SelectItem value="80-100">80-100%</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Filter summary */}
        {hasActiveFilters && (
          <div className="mt-4 pt-4 border-t">
            <p className="text-sm text-muted-foreground">
              Showing <span className="font-semibold">{results.length}</span> results
              {searchQuery && <span> matching "{searchQuery}"</span>}
            </p>
          </div>
        )}
      </Card>

      {/* Stats Cards */}
      {results.length > 0 && (
        <div className="grid grid-cols-3 gap-4">
          <Card className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <Users className="w-4 h-4" />
              <span className="text-sm">Total Completed</span>
            </div>
            <p className="text-3xl font-bold">{totalCompleted}</p>
            <p className="text-xs text-muted-foreground mt-1">
              out of {results.length} assigned
            </p>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <CheckCircle2 className="w-4 h-4" />
              <span className="text-sm">Passed</span>
            </div>
            <p className="text-3xl font-bold text-green-600">{passedCount}</p>
            <p className="text-xs text-muted-foreground mt-1">
              {totalCompleted > 0
                ? ((passedCount / totalCompleted) * 100).toFixed(1)
                : 0}
              % pass rate
            </p>
          </Card>

          <Card className="p-4">
            <div className="flex items-center gap-2 text-muted-foreground mb-2">
              <TrendingUp className="w-4 h-4" />
              <span className="text-sm">Average Score</span>
            </div>
            <p className="text-3xl font-bold">{averageScore.toFixed(1)}%</p>
          </Card>
        </div>
      )}

      {/* Results Table */}
      {results.length === 0 ? (
        <div className="border rounded-lg p-12 text-center">
          <div className="text-muted-foreground">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p className="text-lg font-medium mb-2">
              No test results available yet
            </p>
            <p className="text-sm mb-4">
              Test results will appear here once applicants complete their assigned tests
            </p>
          </div>
        </div>
      ) : (
        <div className="border rounded-lg">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Applicant Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Test Name</TableHead>
                <TableHead>Assignment Status</TableHead>
                <TableHead>Auto-graded Score</TableHead>
                <TableHead>Final Score</TableHead>
                <TableHead>Result</TableHead>
                <TableHead>Submitted At</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {results.map((result: any) => (
                <TableRow key={result.id}>
                  <TableCell className="font-medium">
                    {result.assignment_detail?.applicant_name || "N/A"}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {result.assignment_detail?.applicant_email || "N/A"}
                  </TableCell>
                  <TableCell>
                    {(result.test_detail ?? result.assignment_detail?.test_detail)?.title || result.assignment_detail?.test_title || "N/A"}
                  </TableCell>
                  <TableCell>
                    {getStatusBadge(result.assignment_detail?.status || "PENDING")}
                  </TableCell>
                  <TableCell>
                    {result.auto_graded_score !== null && result.auto_graded_score !== undefined ? (
                      <div>
                        <Badge variant="outline">
                          {Number(result.auto_graded_score).toFixed(0)}/{(result.test_detail ?? result.assignment_detail?.test_detail)?.total_marks || 0}
                        </Badge>
                        <p className="text-xs text-muted-foreground mt-1">
                          {(result.test_detail ?? result.assignment_detail?.test_detail)?.total_marks
                            ? ((Number(result.auto_graded_score) / Number((result.test_detail ?? result.assignment_detail?.test_detail).total_marks)) * 100).toFixed(1)
                            : 0}%
                        </p>
                      </div>
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {result.final_score !== null && result.final_score !== undefined ? (
                      <Badge
                        className={
                          Number(result.final_score) >= 70
                            ? "bg-green-100 text-green-700"
                            : Number(result.final_score) >= 50
                            ? "bg-yellow-100 text-yellow-700"
                            : "bg-red-100 text-red-700"
                        }
                      >
                        {Number(result.final_score).toFixed(1)}%
                      </Badge>
                    ) : (
                      <span className="text-muted-foreground">Pending</span>
                    )}
                  </TableCell>
                  <TableCell>
                    {result.assignment_detail?.status === "GRADED" ? (
                      getPassedBadge(result.passed)
                    ) : (
                      <span className="text-muted-foreground">-</span>
                    )}
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {(result.submitted_at ?? result.assignment_detail?.submitted_at)
                      ? new Date((result.submitted_at ?? result.assignment_detail?.submitted_at)).toLocaleDateString("en-US", {
                          year: "numeric",
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "-"}
                    {result.assignment_detail?.auto_submitted && (
                      <span className="block text-xs text-amber-600">Time ran out: auto-submitted</span>
                    )}
                  </TableCell>
                  <TableCell className="text-right">
                    {selectFromResults &&
                      result.assignment_detail?.status === "GRADED" &&
                      result.passed &&
                      result.assignment_detail?.applicant_status === "TEST_PASSED" && (
                        <Button
                          size="sm"
                          className="mr-2 bg-green-600 hover:bg-green-700"
                          disabled={isSelecting}
                          onClick={() => selectCandidate(result.assignment_detail.applicant)}
                        >
                          <CheckCheck className="w-4 h-4 mr-1" />
                          Select
                        </Button>
                      )}
                    {result.assignment_detail?.status === "SUBMITTED" ||
                     result.assignment_detail?.status === "GRADED" ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          // Navigate to detailed view or open dialog
                          window.open(
                            `/dashboard/hr/test-results/${result.id}`,
                            "_blank"
                          );
                        }}
                      >
                        <Eye className="w-4 h-4 mr-1" />
                        View Details
                      </Button>
                    ) : (
                      <span className="text-xs text-muted-foreground">Not available</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
};

export default TestResults;
