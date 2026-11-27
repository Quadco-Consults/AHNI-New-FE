"use client";

import { Badge } from "@/components/ui/badge";
import { CheckCircle2 } from "lucide-react";
import { unwrapApi, useGetAptitudeTest } from "@/features/hr/controllers/aptitudeTestController";
import { BuilderItem, TYPE_HINTS, TYPE_LABELS, groupBySection, isAutoMarked, sectionMarks } from "./shared";

/** Read-only list of a test's questions by section, with answers (for HR on the advert page). */
const TestQuestionsSummary = ({ testId }: { testId: string }) => {
  const { data, isLoading, isError } = useGetAptitudeTest(testId);
  if (isLoading) return <p className="p-4 text-sm text-muted-foreground">Loading questions…</p>;
  if (isError) return <p className="p-4 text-sm text-red-600">Couldn&apos;t load the questions.</p>;
  const items: BuilderItem[] = unwrapApi(data)?.questions ?? [];
  if (!items.length) {
    return <p className="p-4 text-sm text-muted-foreground">No questions yet. Use “Edit questions” to add them.</p>;
  }
  let n = 0;
  return (
    <div className="space-y-4 p-4">
      {groupBySection(items).map((g) => (
        <div key={g.section || "none"} className="space-y-2">
          {g.section && (
            <div className="flex items-center justify-between border-b pb-1">
              <p className="font-semibold text-primary">{g.section}</p>
              <span className="text-xs text-muted-foreground">
                {g.items.length} questions · {sectionMarks(g.items)} marks
              </span>
            </div>
          )}
          {g.items.map((item) => {
            n += 1;
            const q = item.question_detail;
            const right = q.options?.find((o) => o.key === q.correct_answer);
            return (
              <div key={item.id} className="flex gap-3 text-sm">
                <span className="w-6 shrink-0 text-right font-medium">{n}.</span>
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="whitespace-pre-line">{q.question_text}</p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="outline">{TYPE_LABELS[q.question_type] ?? q.question_type}</Badge>
                    <Badge variant="outline">{q.marks} marks</Badge>
                    {isAutoMarked(q.question_type) ? (
                      <span className="flex items-center gap-1 text-xs text-green-700">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {q.question_type === "TRUE_FALSE"
                          ? q.correct_answer === "TRUE"
                            ? "True"
                            : "False"
                          : right
                          ? `${right.key}. ${right.text}`
                          : q.correct_answer}
                      </span>
                    ) : (
                      <span className="text-xs text-amber-700">{TYPE_HINTS[q.question_type]}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default TestQuestionsSummary;
