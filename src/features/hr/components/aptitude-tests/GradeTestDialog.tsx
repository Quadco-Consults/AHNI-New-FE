"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { Card } from "@/components/ui/card";
import {
  useGetTestResult,
  useManualGradeTest,
} from "@/features/hr/controllers/aptitudeTestController";
import { Loading } from "@/components/Loading";
import { CheckCircle2, XCircle, AlertCircle, GraduationCap, FileText } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { formatLabel } from "@/utils/formatLabel";

interface GradeTestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  result: any;
}

const GradeTestDialog = ({
  open,
  onOpenChange,
  result,
}: GradeTestDialogProps) => {
  const [manualScores, setManualScores] = useState<Record<string, number>>({});

  const { data: detailedResult, isLoading } = useGetTestResult(result.id, open);
  const gradeTest = useManualGradeTest(result.id);

  const fullResult = detailedResult?.data || result;
  const testDetail = fullResult?.assignment_detail?.test_detail || {};
  const questions = testDetail?.questions || [];
  const answers = fullResult.answers || {};

  const form = useForm({
    defaultValues: {
      feedback: fullResult.feedback || "",
    },
  });

  useEffect(() => {
    // Initialise manual scores for essay/short-answer questions only. This used to
    // copy every answer's marks (incl. auto-marked MCQ/True-False) into the manual
    // total, so auto marks were counted twice and sent back as "manual" grades.
    if (answers && Object.keys(answers).length > 0) {
      const manualIds = new Set(
        (testDetail?.questions || [])
          .filter((qa: any) => ["SHORT_ANSWER", "ESSAY"].includes(qa.question_detail?.question_type))
          .map((qa: any) => String(qa.question_detail?.id))
      );
      const initialScores: Record<string, number> = {};
      Object.entries(answers).forEach(([questionId, answer]: [string, any]) => {
        if (manualIds.has(questionId) && answer.marks_awarded !== undefined && answer.marks_awarded !== null) {
          initialScores[questionId] = Number(answer.marks_awarded);
        }
      });
      setManualScores(initialScores);
    }
  }, [answers, testDetail?.questions]);

  const isAutoGraded = (questionType: string) => {
    return questionType === "MULTIPLE_CHOICE" || questionType === "TRUE_FALSE";
  };

  const needsManualGrading = (questionType: string) => {
    return questionType === "SHORT_ANSWER" || questionType === "ESSAY";
  };

  // Get questions that need manual grading
  const manualGradingQuestions = questions.filter((qAssignment: any) => {
    const question = qAssignment.question_detail;
    return needsManualGrading(question.question_type);
  });

  // Get auto-graded questions
  const autoGradedQuestions = questions.filter((qAssignment: any) => {
    const question = qAssignment.question_detail;
    return isAutoGraded(question.question_type);
  });

  const getTotalManualScore = () => {
    return Object.values(manualScores).reduce((sum, score) => sum + score, 0);
  };

  const getTotalPossibleManualMarks = () => {
    return manualGradingQuestions.reduce((sum: number, qAssignment: any) => {
      return sum + qAssignment.question_detail.marks;
    }, 0);
  };

  const getTotalAutoGradedScore = () => {
    return autoGradedQuestions.reduce((sum: number, qAssignment: any) => {
      const question = qAssignment.question_detail;
      const answer = answers[question.id];
      return sum + (answer?.marks_awarded || 0);
    }, 0);
  };

  const handleScoreChange = (questionId: string, score: number, maxMarks: number) => {
    const validScore = Math.min(Math.max(0, score), maxMarks);
    setManualScores((prev) => ({
      ...prev,
      [questionId]: validScore,
    }));
  };

  const handleQuickScore = (questionId: string, percentage: number, maxMarks: number) => {
    const score = (maxMarks * percentage) / 100;
    handleScoreChange(questionId, score, maxMarks);
  };

  const handleSubmitGrading = async (data: any) => {
    const gradingData = {
      question_grades: manualScores,
      feedback: data.feedback,
    };

    await gradeTest.mutateAsync(gradingData);
    onOpenChange(false);
  };

  const totalMarks = testDetail.total_marks || 100;
  const finalScore = getTotalAutoGradedScore() + getTotalManualScore();
  const finalPercentage = ((finalScore / totalMarks) * 100).toFixed(1);
  const passingScore = testDetail.passing_score || 70;
  const willPass = parseFloat(finalPercentage) >= passingScore;

  if (isLoading) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Loading Test Details</DialogTitle>
          </DialogHeader>
          <Loading />
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <GraduationCap className="w-5 h-5" />
            Grade Test - {fullResult.assignment_detail?.applicant_name || "Applicant"}
          </DialogTitle>
          <DialogDescription>
            Review and grade essay and short answer questions. Auto-graded questions (MCQ/True-False) are shown for reference.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Score Summary */}
          <Card className="p-4 bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200">
            <div className="grid grid-cols-5 gap-4">
              <div>
                <p className="text-xs text-muted-foreground mb-1">Auto-Graded</p>
                <p className="text-xl font-bold text-green-600">
                  {getTotalAutoGradedScore()}
                </p>
                <p className="text-xs text-muted-foreground">
                  {autoGradedQuestions.length} questions
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Manual Score</p>
                <p className="text-xl font-bold text-blue-600">
                  {getTotalManualScore()} / {getTotalPossibleManualMarks()}
                </p>
                <p className="text-xs text-muted-foreground">
                  {manualGradingQuestions.length} questions
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Total Score</p>
                <p className="text-xl font-bold">
                  {finalScore} / {totalMarks}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Percentage</p>
                <p className="text-2xl font-bold text-purple-600">{finalPercentage}%</p>
              </div>
              <div>
                <p className="text-xs text-muted-foreground mb-1">Result</p>
                <Badge
                  className={
                    willPass
                      ? "bg-green-100 text-green-700 text-sm"
                      : "bg-red-100 text-red-700 text-sm"
                  }
                >
                  {willPass ? (
                    <>
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      PASS
                    </>
                  ) : (
                    <>
                      <XCircle className="w-3 h-3 mr-1" />
                      FAIL
                    </>
                  )}
                </Badge>
                <p className="text-xs text-muted-foreground mt-1">
                  Pass: {passingScore}%
                </p>
              </div>
            </div>
          </Card>

          <Tabs defaultValue="manual" className="w-full">
            <TabsList>
              <TabsTrigger value="manual">
                Manual Grading ({manualGradingQuestions.length})
              </TabsTrigger>
              <TabsTrigger value="auto">
                Auto-Graded ({autoGradedQuestions.length})
              </TabsTrigger>
            </TabsList>

            {/* Manual Grading Questions */}
            <TabsContent value="manual" className="space-y-4 mt-4">
              {manualGradingQuestions.length === 0 ? (
                <div className="text-center p-12 text-muted-foreground">
                  <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p className="text-lg font-medium mb-2">No manual grading needed</p>
                  <p className="text-sm">
                    All questions in this test are auto-graded (Multiple Choice/True-False)
                  </p>
                </div>
              ) : (
                manualGradingQuestions.map((qAssignment: any, index: number) => {
                  const question = qAssignment.question_detail;
                  const answer = answers[question.id];
                  const currentScore = manualScores[question.id] || 0;

                  return (
                    <Card key={question.id} className="p-4 border-l-4 border-l-blue-500">
                      <div className="space-y-3">
                        {/* Question Header */}
                        <div className="flex items-start justify-between">
                          <div>
                            <div className="flex items-center gap-2 mb-2">
                              <Badge variant="outline" className="font-semibold">
                                Question {index + 1}
                              </Badge>
                              <Badge className="bg-blue-100 text-blue-700">
                                {formatLabel(question.question_type)}
                              </Badge>
                              <Badge variant="outline">
                                {formatLabel(question.category)}
                              </Badge>
                            </div>
                            <p className="text-base font-medium">{question.question_text}</p>
                          </div>
                        </div>

                        {/* Applicant's Answer */}
                        <div className="bg-gray-50 border border-gray-200 rounded-lg p-3">
                          <p className="text-xs font-semibold text-muted-foreground mb-2">
                            Applicant's Answer:
                          </p>
                          <p className="text-sm whitespace-pre-wrap">
                            {answer?.answer || "No answer provided"}
                          </p>
                        </div>

                        {/* Scoring Section */}
                        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label htmlFor={`score-${question.id}`} className="text-sm font-medium mb-2 block">
                                Assign Score (Max: {question.marks} marks)
                              </Label>
                              <div className="flex gap-2 items-center">
                                <Input
                                  id={`score-${question.id}`}
                                  type="number"
                                  min="0"
                                  max={question.marks}
                                  step="0.5"
                                  value={currentScore}
                                  onChange={(e) =>
                                    handleScoreChange(
                                      question.id,
                                      parseFloat(e.target.value) || 0,
                                      question.marks
                                    )
                                  }
                                  className="w-24"
                                />
                                <span className="text-sm text-muted-foreground">
                                  / {question.marks}
                                </span>
                                <Badge variant="outline" className="ml-auto">
                                  {question.marks > 0
                                    ? ((currentScore / question.marks) * 100).toFixed(0)
                                    : 0}
                                  %
                                </Badge>
                              </div>
                            </div>

                            <div>
                              <Label className="text-sm font-medium mb-2 block">
                                Quick Score
                              </Label>
                              <div className="flex gap-2 flex-wrap">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleQuickScore(question.id, 0, question.marks)}
                                  className="h-8 px-3"
                                >
                                  0%
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleQuickScore(question.id, 25, question.marks)}
                                  className="h-8 px-3"
                                >
                                  25%
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleQuickScore(question.id, 50, question.marks)}
                                  className="h-8 px-3"
                                >
                                  50%
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleQuickScore(question.id, 75, question.marks)}
                                  className="h-8 px-3"
                                >
                                  75%
                                </Button>
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleQuickScore(question.id, 100, question.marks)}
                                  className="h-8 px-3"
                                >
                                  100%
                                </Button>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })
              )}
            </TabsContent>

            {/* Auto-Graded Questions (Reference) */}
            <TabsContent value="auto" className="space-y-4 mt-4">
              {autoGradedQuestions.map((qAssignment: any, index: number) => {
                const question = qAssignment.question_detail;
                const answer = answers[question.id];

                return (
                  <Card key={question.id} className="p-4 border-l-4 border-l-green-500 bg-gray-50">
                    <div className="space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-2">
                            <Badge variant="outline" className="font-semibold">
                              Question {index + 1}
                            </Badge>
                            <Badge className="bg-green-100 text-green-700">
                              {formatLabel(question.question_type)}
                            </Badge>
                            <Badge
                              className={
                                answer?.is_correct
                                  ? "bg-green-100 text-green-700"
                                  : "bg-red-100 text-red-700"
                              }
                            >
                              {answer?.is_correct ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3 mr-1" />
                                  Correct
                                </>
                              ) : (
                                <>
                                  <XCircle className="w-3 h-3 mr-1" />
                                  Incorrect
                                </>
                              )}
                            </Badge>
                            <Badge variant="outline">
                              {answer?.marks_awarded || 0} / {question.marks}
                            </Badge>
                          </div>
                          <p className="text-base font-medium">{question.question_text}</p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div className="bg-white border border-gray-200 rounded p-3">
                          <p className="text-xs font-semibold text-muted-foreground mb-1">
                            Applicant's Answer:
                          </p>
                          <p className="text-sm font-medium">{answer?.answer || "No answer"}</p>
                        </div>
                        <div className="bg-white border border-green-200 rounded p-3">
                          <p className="text-xs font-semibold text-muted-foreground mb-1">
                            Correct Answer:
                          </p>
                          <p className="text-sm font-medium text-green-700">
                            {question.correct_answer}
                          </p>
                        </div>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </TabsContent>
          </Tabs>

          <Separator />

          {/* Overall Feedback */}
          <form onSubmit={form.handleSubmit(handleSubmitGrading)} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="feedback">Overall Feedback (Optional)</Label>
              <Textarea
                id="feedback"
                placeholder="Provide general feedback on the candidate's performance, areas of strength, and areas for improvement..."
                rows={4}
                {...form.register("feedback")}
              />
            </div>

            {/* Submit */}
            <div className="flex justify-end gap-3 pt-4 border-t">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={gradeTest.isPending} className="bg-green-600 hover:bg-green-700">
                <GraduationCap className="w-4 h-4 mr-2" />
                {gradeTest.isPending ? "Submitting Grades..." : "Submit Grading"}
              </Button>
            </div>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default GradeTestDialog;
