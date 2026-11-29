"use client";

import { formatLabel } from "@/utils/formatLabel";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import Card from "@/components/Card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useGetTestResult } from "@/features/hr/controllers/aptitudeTestController";
import { Loading } from "@/components/Loading";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  User,
  Calendar,
  Award,
} from "lucide-react";

interface TestResultDetailPageProps {
  resultId: string;
}

// Question Answer Card Component
const QuestionAnswerCard = ({
  questionNumber,
  question,
  answer,
}: {
  questionNumber: number;
  question: any;
  answer: any;
}) => {
  const getQuestionTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      MULTIPLE_CHOICE: "bg-blue-100 text-blue-700",
      TRUE_FALSE: "bg-green-100 text-green-700",
      SHORT_ANSWER: "bg-yellow-100 text-yellow-700",
      ESSAY: "bg-purple-100 text-purple-700",
    };
    return (
      <Badge className={colors[type] || "bg-gray-100 text-gray-700"}>
        {formatLabel(type)}
      </Badge>
    );
  };

  const getCategoryBadge = (category: string) => {
    const colors: Record<string, string> = {
      TECHNICAL: "bg-blue-100 text-blue-700",
      ANALYTICAL: "bg-purple-100 text-purple-700",
      COMMUNICATION: "bg-green-100 text-green-700",
      GENERAL_KNOWLEDGE: "bg-yellow-100 text-yellow-700",
      BEHAVIORAL: "bg-pink-100 text-pink-700",
    };
    return (
      <Badge className={colors[category] || "bg-gray-100 text-gray-700"}>
        {formatLabel(category)}
      </Badge>
    );
  };

  const getStatusIcon = () => {
    if (answer?.is_correct === true) {
      return <CheckCircle2 className="w-5 h-5 text-green-600" />;
    } else if (answer?.is_correct === false) {
      return <XCircle className="w-5 h-5 text-red-600" />;
    } else {
      return <Clock className="w-5 h-5 text-yellow-600" />;
    }
  };

  const getAnswerText = () => {
    if (!answer?.answer) return "No answer provided";

    if (question.question_type === "MULTIPLE_CHOICE") {
      const selectedOption = question.options?.find(
        (opt: any) => opt.key === answer.answer
      );
      return selectedOption
        ? `${answer.answer}. ${selectedOption.text}`
        : answer.answer;
    }

    return answer.answer;
  };

  const getCorrectAnswerText = () => {
    if (!question.correct_answer) return null;

    if (question.question_type === "MULTIPLE_CHOICE") {
      const correctOption = question.options?.find(
        (opt: any) => opt.key === question.correct_answer
      );
      return correctOption
        ? `${question.correct_answer}. ${correctOption.text}`
        : question.correct_answer;
    }

    return question.correct_answer;
  };

  return (
    <Card className="p-4 border-l-4 border-l-gray-300">
      <div className="space-y-3">
        {/* Question Header */}
        <div className="flex items-start justify-between">
          <div className="flex items-start gap-3 flex-1">
            <div className="flex items-center gap-2 min-w-fit">
              {getStatusIcon()}
              <span className="font-semibold text-lg">Q{questionNumber}</span>
            </div>
            <div className="flex-1">
              <p className="text-base font-medium">{question.question_text}</p>
              <div className="flex items-center gap-2 mt-2">
                {getQuestionTypeBadge(question.question_type)}
                {getCategoryBadge(question.category)}
                <Badge variant="outline">
                  {answer?.marks_awarded || 0} / {question.marks} marks
                </Badge>
              </div>
            </div>
          </div>
        </div>

        {/* Answer Section */}
        <div className="grid grid-cols-1 gap-3 mt-3">
          {/* Applicant's Answer */}
          <div
            className={`p-3 rounded-lg ${
              answer?.is_correct === true
                ? "bg-green-50 border border-green-200"
                : answer?.is_correct === false
                ? "bg-red-50 border border-red-200"
                : "bg-yellow-50 border border-yellow-200"
            }`}
          >
            <p className="text-xs font-semibold text-muted-foreground mb-1">
              Applicant's Answer:
            </p>
            <p
              className={`text-sm font-medium ${
                question.question_type === "ESSAY" ||
                question.question_type === "SHORT_ANSWER"
                  ? "whitespace-pre-wrap"
                  : ""
              }`}
            >
              {getAnswerText()}
            </p>
          </div>

          {/* Correct Answer (for auto-gradeable questions) */}
          {(question.question_type === "MULTIPLE_CHOICE" ||
            question.question_type === "TRUE_FALSE") &&
            question.correct_answer && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-xs font-semibold text-muted-foreground mb-1">
                  Correct Answer:
                </p>
                <p className="text-sm font-medium text-blue-900">
                  {getCorrectAnswerText()}
                </p>
              </div>
            )}
        </div>

        {/* MCQ Options Display */}
        {question.question_type === "MULTIPLE_CHOICE" &&
          question.options &&
          question.options.length > 0 && (
            <div className="mt-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
              <p className="text-xs font-semibold text-muted-foreground mb-2">
                All Options:
              </p>
              <div className="space-y-1">
                {question.options.map((option: any) => (
                  <div
                    key={option.key}
                    className={`text-sm px-2 py-1 rounded ${
                      option.key === answer?.answer
                        ? answer?.is_correct
                          ? "bg-green-100 text-green-900 font-medium"
                          : "bg-red-100 text-red-900 font-medium"
                        : option.key === question.correct_answer
                        ? "bg-blue-100 text-blue-900 font-medium"
                        : ""
                    }`}
                  >
                    {option.key}. {option.text}
                    {option.key === answer?.answer && " (Selected)"}
                    {option.key === question.correct_answer && " ✓ Correct"}
                  </div>
                ))}
              </div>
            </div>
          )}
      </div>
    </Card>
  );
};

const TestResultDetailPage = ({ resultId }: TestResultDetailPageProps) => {
  const router = useRouter();
  const { data: resultData, isLoading } = useGetTestResult(resultId);

  // Handle paginated or direct response
  const result = resultData?.data || resultData;

  if (isLoading) {
    return <Loading />;
  }

  if (!result) {
    return (
      <div className="p-12 text-center">
        <FileText className="w-12 h-12 mx-auto mb-4 opacity-50 text-muted-foreground" />
        <p className="text-lg font-medium mb-2">Test result not found</p>
        <Button onClick={() => router.back()}>Go Back</Button>
      </div>
    );
  }

  const assignment = result.assignment_detail || {};
  const testDetail = assignment.test_detail || {};
  const answers = result.answers || {};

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

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="w-5 h-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Test Result Details</h1>
            <p className="text-muted-foreground mt-1">
              {testDetail.title || "Aptitude Test"}
            </p>
          </div>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <User className="w-4 h-4" />
            <span className="text-sm">Applicant</span>
          </div>
          <p className="text-xl font-semibold">
            {assignment.applicant_name || "N/A"}
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <Award className="w-4 h-4" />
            <span className="text-sm">Final Score</span>
          </div>
          <p className="text-xl font-semibold">
            {Number(result.final_score || 0).toFixed(1)}%
          </p>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <CheckCircle2 className="w-4 h-4" />
            <span className="text-sm">Status</span>
          </div>
          <div>{getStatusBadge(assignment.status)}</div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center gap-2 text-muted-foreground mb-2">
            <FileText className="w-4 h-4" />
            <span className="text-sm">Result</span>
          </div>
          <div>{getPassedBadge(result.passed)}</div>
        </Card>
      </div>

      {/* Test Information */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Test Information</h2>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <p className="text-sm text-muted-foreground">Test Title</p>
            <p className="font-medium">{testDetail.title || "N/A"}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Duration</p>
            <p className="font-medium">
              {testDetail.duration_minutes || 0} minutes
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Total Marks</p>
            <p className="font-medium">{testDetail.total_marks || 0}</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Passing Score</p>
            <p className="font-medium">
              {Number(testDetail.passing_score || 0).toFixed(0)}%
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Submitted At</p>
            <p className="font-medium">
              {assignment.submitted_at
                ? new Date(assignment.submitted_at).toLocaleString()
                : "Not submitted"}
            </p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Time Spent</p>
            <p className="font-medium">
              {assignment.time_spent_seconds
                ? Math.floor(assignment.time_spent_seconds / 60)
                : 0}{" "}
              minutes
            </p>
          </div>
        </div>
      </Card>

      {/* Scores Breakdown */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Scores Breakdown</h2>
        <div className="grid grid-cols-3 gap-4">
          <div className="border rounded-lg p-4">
            <p className="text-sm text-muted-foreground mb-1">
              Auto-graded Score
            </p>
            <p className="text-2xl font-bold">
              {Number(result.auto_graded_score || 0).toFixed(1)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              From multiple choice & true/false questions
            </p>
          </div>
          <div className="border rounded-lg p-4">
            <p className="text-sm text-muted-foreground mb-1">
              Manual-graded Score
            </p>
            <p className="text-2xl font-bold">
              {Number(result.manual_graded_score || 0).toFixed(1)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              From essay & short answer questions
            </p>
          </div>
          <div className="border rounded-lg p-4 bg-blue-50">
            <p className="text-sm text-muted-foreground mb-1">
              Final Score (Total)
            </p>
            <p className="text-2xl font-bold text-blue-600">
              {Number(result.final_score || 0).toFixed(1)}%
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {result.passed ? "Passed the test" : "Did not pass"}
            </p>
          </div>
        </div>
      </Card>

      {/* Grading Information */}
      {assignment.status === "GRADED" && (
        <Card className="p-6">
          <h2 className="text-xl font-semibold mb-4">Grading Information</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm text-muted-foreground">Graded By</p>
              <p className="font-medium">{result.graded_by_name || "System"}</p>
            </div>
            <div>
              <p className="text-sm text-muted-foreground">Graded At</p>
              <p className="font-medium">
                {result.graded_at
                  ? new Date(result.graded_at).toLocaleString()
                  : "N/A"}
              </p>
            </div>
            {result.feedback && (
              <div className="col-span-2">
                <p className="text-sm text-muted-foreground mb-1">Feedback</p>
                <div className="border rounded-lg p-3 bg-gray-50">
                  <p className="text-sm">{result.feedback}</p>
                </div>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* Detailed Answers */}
      <Card className="p-6">
        <h2 className="text-xl font-semibold mb-4">Detailed Answers</h2>
        {Object.keys(answers).length === 0 ? (
          <div className="text-center p-8 text-muted-foreground">
            <FileText className="w-12 h-12 mx-auto mb-2 opacity-50" />
            <p>No answers recorded</p>
          </div>
        ) : (
          <Tabs defaultValue="all" className="w-full">
            <TabsList>
              <TabsTrigger value="all">
                All Questions ({testDetail.questions?.length || 0})
              </TabsTrigger>
              <TabsTrigger value="correct">
                Correct (
                {Object.values(answers).filter((a: any) => a.is_correct === true)
                  .length}
                )
              </TabsTrigger>
              <TabsTrigger value="incorrect">
                Incorrect (
                {Object.values(answers).filter((a: any) => a.is_correct === false)
                  .length}
                )
              </TabsTrigger>
              <TabsTrigger value="manual">
                Manual Grading (
                {Object.values(answers).filter((a: any) => a.is_correct === null)
                  .length}
                )
              </TabsTrigger>
            </TabsList>

            <TabsContent value="all" className="space-y-4 mt-4">
              {testDetail.questions?.map((qAssignment: any, index: number) => {
                const question = qAssignment.question_detail;
                const answer = answers[question.id];
                return (
                  <QuestionAnswerCard
                    key={question.id}
                    questionNumber={index + 1}
                    question={question}
                    answer={answer}
                  />
                );
              })}
            </TabsContent>

            <TabsContent value="correct" className="space-y-4 mt-4">
              {testDetail.questions
                ?.filter((qAssignment: any) => {
                  const question = qAssignment.question_detail;
                  return answers[question.id]?.is_correct === true;
                })
                .map((qAssignment: any, index: number) => {
                  const question = qAssignment.question_detail;
                  const answer = answers[question.id];
                  return (
                    <QuestionAnswerCard
                      key={question.id}
                      questionNumber={index + 1}
                      question={question}
                      answer={answer}
                    />
                  );
                })}
            </TabsContent>

            <TabsContent value="incorrect" className="space-y-4 mt-4">
              {testDetail.questions
                ?.filter((qAssignment: any) => {
                  const question = qAssignment.question_detail;
                  return answers[question.id]?.is_correct === false;
                })
                .map((qAssignment: any, index: number) => {
                  const question = qAssignment.question_detail;
                  const answer = answers[question.id];
                  return (
                    <QuestionAnswerCard
                      key={question.id}
                      questionNumber={index + 1}
                      question={question}
                      answer={answer}
                    />
                  );
                })}
            </TabsContent>

            <TabsContent value="manual" className="space-y-4 mt-4">
              {testDetail.questions
                ?.filter((qAssignment: any) => {
                  const question = qAssignment.question_detail;
                  return answers[question.id]?.is_correct === null;
                })
                .map((qAssignment: any, index: number) => {
                  const question = qAssignment.question_detail;
                  const answer = answers[question.id];
                  return (
                    <QuestionAnswerCard
                      key={question.id}
                      questionNumber={index + 1}
                      question={question}
                      answer={answer}
                    />
                  );
                })}
            </TabsContent>
          </Tabs>
        )}
      </Card>
    </div>
  );
};

export default TestResultDetailPage;
