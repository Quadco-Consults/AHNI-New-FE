"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search } from "lucide-react";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useAddLibraryQuestions } from "@/features/hr/controllers/aptitudeTestController";
import { BuilderQuestion, BuilderQuestionType, TYPE_LABELS, findResults } from "./shared";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  testId: string;
  sections: string[];
  alreadyOnTest: string[];
}

const ALL = "__all__";
const NONE = "__none__";

/** Pick several questions written for earlier tests and add them in one go. */
const LibraryDialog = ({ open, onOpenChange, testId, sections, alreadyOnTest }: Props) => {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [type, setType] = useState<string>(ALL);
  const [selected, setSelected] = useState<string[]>([]);
  const [section, setSection] = useState<string>(NONE);
  const addQuestions = useAddLibraryQuestions(testId);

  useEffect(() => {
    const t = setTimeout(() => setDebounced(search.trim()), 300);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading } = useQuery({
    queryKey: ["test-questions", "library", debounced, type],
    queryFn: async () => {
      const params = new URLSearchParams({ size: "100" });
      if (debounced) params.append("search", debounced);
      if (type !== ALL) params.append("question_type", type);
      return (await AxiosWithToken.get(`/hr/jobs/test-questions/?${params.toString()}`)).data;
    },
    enabled: open,
  });

  const questions: BuilderQuestion[] = findResults(data);
  const onTest = new Set(alreadyOnTest);

  const toggle = (id: string) =>
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const close = (next: boolean) => {
    if (!next) {
      setSelected([]);
      setSearch("");
    }
    onOpenChange(next);
  };

  const add = async () => {
    try {
      await addQuestions.mutateAsync({
        question_ids: selected,
        section: section === NONE ? "" : section,
      });
      close(false);
    } catch {
      /* toast already shown */
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Add questions from the library</DialogTitle>
          <DialogDescription>
            Every question written for an AHNi test is kept here. Search by words in the question, or by the role
            or test it was written for.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9"
                placeholder="Search questions…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="sm:w-56">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL}>All question types</SelectItem>
                {(Object.keys(TYPE_LABELS) as BuilderQuestionType[]).map((t) => (
                  <SelectItem key={t} value={t}>
                    {TYPE_LABELS[t]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="max-h-[45vh] space-y-2 overflow-y-auto rounded-lg border p-2">
            {isLoading ? (
              <p className="p-4 text-center text-sm text-muted-foreground">Loading…</p>
            ) : questions.length === 0 ? (
              <p className="p-4 text-center text-sm text-muted-foreground">No questions found.</p>
            ) : (
              questions.map((q) => {
                const disabled = onTest.has(q.id);
                return (
                  <label
                    key={q.id}
                    className={`flex cursor-pointer gap-3 rounded-md p-2 hover:bg-muted/60 ${
                      disabled ? "cursor-not-allowed opacity-50" : ""
                    }`}
                  >
                    <Checkbox
                      checked={disabled || selected.includes(q.id)}
                      disabled={disabled}
                      onCheckedChange={() => toggle(q.id)}
                      className="mt-0.5"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm">{q.question_text}</p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        <Badge variant="outline">{TYPE_LABELS[q.question_type] ?? q.question_type}</Badge>
                        <Badge variant="outline">{q.marks} marks</Badge>
                        {disabled && <Badge className="bg-gray-100 text-gray-700">Already on this test</Badge>}
                        {(q.tags || []).slice(0, 2).map((t) => (
                          <Badge key={t} className="bg-blue-50 text-blue-700">
                            {t}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </label>
                );
              })
            )}
          </div>

          <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto]">
            <div className="space-y-1.5">
              <Label>Put them in section</Label>
              <Select value={section} onValueChange={setSection}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NONE}>No section</SelectItem>
                  {sections.filter(Boolean).map((s) => (
                    <SelectItem key={s} value={s}>
                      {s}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button onClick={add} disabled={selected.length === 0 || addQuestions.isPending}>
              {addQuestions.isPending ? "Adding…" : `Add ${selected.length} selected`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default LibraryDialog;
