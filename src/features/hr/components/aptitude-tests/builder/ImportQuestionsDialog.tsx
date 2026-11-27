"use client";

import { useState } from "react";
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { AlertTriangle, Download, FileSpreadsheet } from "lucide-react";
import {
  unwrapApi,
  useImportQuestionsToTest,
} from "@/features/hr/controllers/aptitudeTestController";
import { BuilderQuestionType, TYPE_LABELS, downloadTemplate } from "./shared";

interface PreviewRow {
  row: number;
  section: string;
  question_text: string;
  question_type: BuilderQuestionType;
  options?: { key: string; text: string }[] | null;
  correct_answer?: string | null;
  marks: number;
}

interface PreviewData {
  valid: number;
  rejected: number;
  total_marks: number;
  errors: { row: number; question: string; error: string }[];
  questions: PreviewRow[];
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  testId: string;
}

/** Upload the AHNi question sheet into this test: check it first, then add. */
const ImportQuestionsDialog = ({ open, onOpenChange, testId }: Props) => {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const importQuestions = useImportQuestionsToTest(testId);

  const reset = () => {
    setFile(null);
    setPreview(null);
  };

  const close = (next: boolean) => {
    if (!next) reset();
    onOpenChange(next);
  };

  const check = async (chosen: File) => {
    setFile(chosen);
    setPreview(null);
    try {
      const body = await importQuestions.mutateAsync({ file: chosen, preview: true });
      setPreview(unwrapApi(body) as PreviewData);
    } catch {
      /* toast already shown */
    }
  };

  const confirm = async () => {
    if (!file) return;
    try {
      await importQuestions.mutateAsync({ file, preview: false });
      close(false);
    } catch {
      /* toast already shown */
    }
  };

  const answerText = (q: PreviewRow) => {
    if (q.question_type === "MULTIPLE_CHOICE") {
      const opt = q.options?.find((o) => o.key === q.correct_answer);
      return opt ? `${opt.key}. ${opt.text}` : q.correct_answer;
    }
    if (q.question_type === "TRUE_FALSE") return q.correct_answer === "TRUE" ? "True" : "False";
    return <span className="text-muted-foreground">Marked by HR</span>;
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Import questions from Excel</DialogTitle>
          <DialogDescription>
            Fill in the AHNi template (one row per question) and upload it. You&apos;ll see every question
            before anything is added to the test.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border bg-muted/40 p-4 text-sm space-y-2">
            <p className="font-medium">How to fill the template</p>
            <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
              <li>
                <b>question_type</b>: Multiple Choice, True/False, Short Answer (or Subjective), Essay.
              </li>
              <li>
                Multiple choice: put the options in <b>option_a … option_d</b> and the letter (or the text) of the
                right one in <b>correct_answer</b>.
              </li>
              <li>True/False: correct_answer is True or False. Short answer and essay: leave it blank.</li>
              <li>
                <b>section</b> (optional): write it on the first question of each section, e.g. &quot;Section B -
                Subjective&quot;. Following rows stay in that section.
              </li>
            </ul>
            <Button type="button" variant="outline" size="sm" onClick={downloadTemplate}>
              <Download className="mr-2 h-4 w-4" /> Download template
            </Button>
          </div>

          <div className="flex items-center gap-3">
            <FileSpreadsheet className="h-5 w-5 text-muted-foreground" />
            <Input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={(e) => {
                const chosen = e.target.files?.[0];
                if (chosen) check(chosen);
                e.target.value = "";
              }}
            />
          </div>
          {file && importQuestions.isPending && !preview && (
            <p className="text-sm text-muted-foreground">Checking {file.name}…</p>
          )}

          {preview && (
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 text-sm">
                <Badge className="bg-green-100 text-green-800">{preview.valid} ready to add</Badge>
                <Badge variant="outline">{preview.total_marks} marks</Badge>
                {preview.rejected > 0 && (
                  <Badge className="bg-red-100 text-red-800">{preview.rejected} with problems</Badge>
                )}
              </div>

              {preview.errors.length > 0 && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm">
                  <p className="mb-1 flex items-center gap-1 font-medium text-red-800">
                    <AlertTriangle className="h-4 w-4" /> These rows will be skipped. Fix them in the file and upload
                    again, or add them by hand.
                  </p>
                  <ul className="space-y-0.5 text-red-700">
                    {preview.errors.map((e) => (
                      <li key={e.row}>
                        Row {e.row}: {e.error}
                        {e.question ? <span className="text-red-500"> — “{e.question.slice(0, 60)}”</span> : null}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {preview.questions.length > 0 && (
                <div className="max-h-80 overflow-y-auto rounded-lg border">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-14">Row</TableHead>
                        <TableHead>Question</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Answer</TableHead>
                        <TableHead className="text-right">Marks</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {preview.questions.map((q) => (
                        <TableRow key={q.row}>
                          <TableCell className="text-muted-foreground">{q.row}</TableCell>
                          <TableCell>
                            {q.section && <p className="text-xs font-medium text-primary">{q.section}</p>}
                            <p className="line-clamp-2">{q.question_text}</p>
                          </TableCell>
                          <TableCell className="whitespace-nowrap">{TYPE_LABELS[q.question_type]}</TableCell>
                          <TableCell className="max-w-[180px] truncate">{answerText(q)}</TableCell>
                          <TableCell className="text-right">{q.marks}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => close(false)}>
              Cancel
            </Button>
            <Button onClick={confirm} disabled={!preview || preview.valid === 0 || importQuestions.isPending}>
              {importQuestions.isPending && preview
                ? "Adding…"
                : `Add ${preview?.valid ?? 0} question${preview?.valid === 1 ? "" : "s"} to the test`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default ImportQuestionsDialog;
