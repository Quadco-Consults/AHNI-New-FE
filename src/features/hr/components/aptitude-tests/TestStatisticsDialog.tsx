"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useGetTestStatistics } from "@/features/hr/controllers/aptitudeTestController";
import { Loading } from "@/components/Loading";
import {
  Users,
  CheckCircle2,
  Clock,
  XCircle,
  TrendingUp,
  Target,
  BarChart3,
  AlertTriangle,
} from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatLabel } from "@/utils/formatLabel";

interface TestStatisticsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  testId: string;
}

const TestStatisticsDialog = ({
  open,
  onOpenChange,
  testId,
}: TestStatisticsDialogProps) => {
  const { data: statsData, isLoading } = useGetTestStatistics(testId, open);

  const stats = statsData?.data || {};

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "PENDING":
        return (
          <Badge className="bg-yellow-100 text-yellow-700">
            <Clock className="w-3 h-3 mr-1" />
            Pending
          </Badge>
        );
      case "IN_PROGRESS":
        return (
          <Badge className="bg-blue-100 text-blue-700">
            <Clock className="w-3 h-3 mr-1" />
            In Progress
          </Badge>
        );
      case "SUBMITTED":
        return (
          <Badge className="bg-green-100 text-green-700">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Submitted
          </Badge>
        );
      case "GRADED":
        return (
          <Badge className="bg-purple-100 text-purple-700">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Graded
          </Badge>
        );
      case "EXPIRED":
        return (
          <Badge className="bg-red-100 text-red-700">
            <XCircle className="w-3 h-3 mr-1" />
            Expired
          </Badge>
        );
      default:
        return <Badge>{status}</Badge>;
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Test Statistics</DialogTitle>
          <DialogDescription>
            Overview of test performance and completion rates
          </DialogDescription>
        </DialogHeader>

        {isLoading ? (
          <Loading />
        ) : (
          <Tabs defaultValue="overview" className="w-full">
            <TabsList>
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="questions">
                <BarChart3 className="w-4 h-4 mr-1" />
                Question Analytics
              </TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="space-y-6 mt-4">
              {/* Summary Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Users className="w-4 h-4" />
                  <span className="text-sm">Total Assigned</span>
                </div>
                <p className="text-3xl font-bold">
                  {stats.total_assignments || 0}
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="text-sm">Completed</span>
                </div>
                <p className="text-3xl font-bold text-green-600">
                  {stats.completed_count || 0}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {stats.completion_rate || 0}% completion rate
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <TrendingUp className="w-4 h-4" />
                  <span className="text-sm">Average Score</span>
                </div>
                <p className="text-3xl font-bold">
                  {stats.average_score?.toFixed(1) || 0}%
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center gap-2 text-muted-foreground mb-2">
                  <Target className="w-4 h-4" />
                  <span className="text-sm">Pass Rate</span>
                </div>
                <p className="text-3xl font-bold text-blue-600">
                  {stats.pass_rate?.toFixed(1) || 0}%
                </p>
              </Card>
            </div>

            {/* Status Breakdown */}
            <div>
              <h3 className="font-semibold mb-3">Status Breakdown</h3>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                {stats.status_breakdown?.map((item: any) => (
                  <Card key={item.status} className="p-3">
                    <div className="text-center">
                      {getStatusBadge(item.status)}
                      <p className="text-2xl font-bold mt-2">{item.count}</p>
                    </div>
                  </Card>
                ))}
              </div>
            </div>

            {/* Top Performers */}
            {stats.top_performers && stats.top_performers.length > 0 && (
              <div>
                <h3 className="font-semibold mb-3">Top Performers</h3>
                <div className="border rounded-lg">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Rank</TableHead>
                        <TableHead>Candidate Name</TableHead>
                        <TableHead>Score</TableHead>
                        <TableHead>Time Taken</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {stats.top_performers.map((performer: any, index: number) => (
                        <TableRow key={performer.applicant_id}>
                          <TableCell>
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 font-bold">
                              {index + 1}
                            </div>
                          </TableCell>
                          <TableCell className="font-medium">
                            {performer.applicant_name}
                          </TableCell>
                          <TableCell>
                            <Badge
                              className={
                                performer.percentage_score >= 70
                                  ? "bg-green-100 text-green-700"
                                  : "bg-yellow-100 text-yellow-700"
                              }
                            >
                              {performer.percentage_score.toFixed(1)}%
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {Math.floor(performer.time_spent_seconds / 60)} mins
                          </TableCell>
                          <TableCell>{getStatusBadge(performer.status)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </div>
            )}

            {/* Score Distribution */}
            {stats.score_distribution && stats.score_distribution.length > 0 && (
              <div>
                <h3 className="font-semibold mb-3">Score Distribution</h3>
                <div className="grid grid-cols-5 gap-3">
                  {stats.score_distribution.map((range: any) => (
                    <Card key={range.range} className="p-3">
                      <p className="text-sm text-muted-foreground mb-1">
                        {range.range}
                      </p>
                      <p className="text-2xl font-bold">{range.count}</p>
                      <p className="text-xs text-muted-foreground">
                        {((range.count / stats.total_assignments) * 100).toFixed(
                          0
                        )}
                        %
                      </p>
                    </Card>
                  ))}
                </div>
              </div>
            )}
            </TabsContent>

            <TabsContent value="questions" className="space-y-6 mt-4">
              {/* Question-level Analytics */}
              {stats.question_analytics && stats.question_analytics.length > 0 ? (
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <BarChart3 className="w-5 h-5" />
                    <h3 className="font-semibold">
                      Question Performance Analysis
                    </h3>
                  </div>

                  {/* Summary Stats */}
                  <div className="grid grid-cols-3 gap-4 mb-6">
                    <Card className="p-4">
                      <p className="text-sm text-muted-foreground mb-1">
                        Easiest Question
                      </p>
                      <p className="text-2xl font-bold text-green-600">
                        {Math.max(
                          ...stats.question_analytics.map((q: any) => q.accuracy)
                        ).toFixed(1)}%
                      </p>
                    </Card>
                    <Card className="p-4">
                      <p className="text-sm text-muted-foreground mb-1">
                        Hardest Question
                      </p>
                      <p className="text-2xl font-bold text-red-600">
                        {Math.min(
                          ...stats.question_analytics.map((q: any) => q.accuracy)
                        ).toFixed(1)}%
                      </p>
                    </Card>
                    <Card className="p-4">
                      <p className="text-sm text-muted-foreground mb-1">
                        Average Accuracy
                      </p>
                      <p className="text-2xl font-bold">
                        {(
                          stats.question_analytics.reduce(
                            (sum: number, q: any) => sum + q.accuracy,
                            0
                          ) / stats.question_analytics.length
                        ).toFixed(1)}%
                      </p>
                    </Card>
                  </div>

                  {/* Question Table */}
                  <div className="border rounded-lg">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="w-12">#</TableHead>
                          <TableHead>Question</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Attempts</TableHead>
                          <TableHead>Correct</TableHead>
                          <TableHead>Accuracy</TableHead>
                          <TableHead>Difficulty</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {stats.question_analytics.map((q: any, index: number) => (
                          <TableRow key={q.question_id}>
                            <TableCell className="font-medium">
                              {index + 1}
                            </TableCell>
                            <TableCell className="max-w-md">
                              <p className="line-clamp-2 text-sm">
                                {q.question_text}
                              </p>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {formatLabel(q.question_type)}
                              </Badge>
                            </TableCell>
                            <TableCell>{q.total_attempts}</TableCell>
                            <TableCell>
                              <span className="text-green-600 font-medium">
                                {q.correct_count}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={
                                  q.accuracy >= 70
                                    ? "bg-green-100 text-green-700"
                                    : q.accuracy >= 40
                                    ? "bg-yellow-100 text-yellow-700"
                                    : "bg-red-100 text-red-700"
                                }
                              >
                                {q.accuracy.toFixed(1)}%
                              </Badge>
                            </TableCell>
                            <TableCell>
                              <Badge
                                className={
                                  q.difficulty === "Easy"
                                    ? "bg-green-100 text-green-700"
                                    : q.difficulty === "Medium"
                                    ? "bg-yellow-100 text-yellow-700"
                                    : "bg-red-100 text-red-700"
                                }
                              >
                                {q.difficulty === "Hard" && (
                                  <AlertTriangle className="w-3 h-3 mr-1" />
                                )}
                                {q.difficulty}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Insights */}
                  <Card className="p-4 bg-blue-50 border-blue-200 mt-4">
                    <h4 className="font-semibold mb-2 text-blue-900">
                      Insights
                    </h4>
                    <ul className="space-y-1 text-sm text-blue-800">
                      {stats.question_analytics.filter((q: any) => q.accuracy < 40)
                        .length > 0 && (
                        <li>
                          • {stats.question_analytics.filter((q: any) => q.accuracy < 40).length} question(s) have low accuracy (&lt;40%). Consider reviewing or replacing them.
                        </li>
                      )}
                      {stats.question_analytics.filter((q: any) => q.accuracy > 90)
                        .length > 0 && (
                        <li>
                          • {stats.question_analytics.filter((q: any) => q.accuracy > 90).length} question(s) are too easy (&gt;90% accuracy). Consider increasing difficulty.
                        </li>
                      )}
                      {stats.question_analytics.filter(
                        (q: any) => q.accuracy >= 40 && q.accuracy <= 70
                      ).length > 0 && (
                        <li>
                          • {stats.question_analytics.filter((q: any) => q.accuracy >= 40 && q.accuracy <= 70).length} question(s) have optimal difficulty (40-70% accuracy).
                        </li>
                      )}
                    </ul>
                  </Card>
                </div>
              ) : (
                <div className="border rounded-lg p-12 text-center">
                  <BarChart3 className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-muted-foreground">
                    No question analytics available yet. Question analytics are only available for auto-gradeable questions (MCQ/True-False).
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default TestStatisticsDialog;
