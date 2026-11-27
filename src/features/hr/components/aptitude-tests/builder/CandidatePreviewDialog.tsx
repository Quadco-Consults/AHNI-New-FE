"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Clock } from "lucide-react";
import { BuilderItem, groupBySection } from "./shared";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  durationMinutes: number;
  totalMarks: number;
  items: BuilderItem[];
}

/** The test as a candidate will see it (answers not shown). */
const CandidatePreviewDialog = ({
  open,
  onOpenChange,
  title,
  description,
  durationMinutes,
  totalMarks,
  items,
}: Props) => {
  const groups = groupBySection(items);
  let number = 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Preview: what candidates see</DialogTitle>
          <DialogDescription>Correct answers are hidden from candidates. Nothing here is saved.</DialogDescription>
        </DialogHeader>

        <div className="space-y-6 rounded-lg border bg-white p-5">
          <div>
            <h2 className="text-xl font-semibold">{title}</h2>
            <div className="mt-2 flex flex-wrap gap-2 text-sm text-muted-foreground">
              <span className="flex items-center gap-1">
                <Clock className="h-4 w-4" /> {durationMinutes} minutes
              </span>
              <span>· {items.length} questions</span>
              <span>· {totalMarks} marks</span>
            </div>
            {description && <p className="mt-3 whitespace-pre-line text-sm">{description}</p>}
          </div>

          {groups.map((group) => (
            <div key={group.section || "none"} className="space-y-4">
              {group.section && (
                <h3 className="border-b pb-1 text-base font-semibold text-primary">{group.section}</h3>
              )}
              {group.items.map((item) => {
                number += 1;
                const q = item.question_detail;
                return (
                  <div key={item.id} className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <p className="font-medium">
                        {number}. <span className="whitespace-pre-line">{q.question_text}</span>
                      </p>
                      <Badge variant="outline" className="shrink-0">
                        {q.marks} {q.marks === 1 ? "mark" : "marks"}
                      </Badge>
                    </div>
                    {q.question_type === "MULTIPLE_CHOICE" || q.question_type === "TRUE_FALSE" ? (
                      <div className="space-y-1.5 pl-5">
                        {(q.options || []).map((o) => (
                          <label key={o.key} className="flex items-center gap-2 text-sm">
                            <input type="radio" disabled name={item.id} />
                            {q.question_type === "MULTIPLE_CHOICE" ? `${o.key}. ` : ""}
                            {o.text}
                          </label>
                        ))}
                      </div>
                    ) : (
                      <Textarea
                        disabled
                        rows={q.question_type === "ESSAY" ? 5 : 2}
                        placeholder="Candidate types their answer here"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default CandidatePreviewDialog;
