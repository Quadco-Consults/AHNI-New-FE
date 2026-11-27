"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CheckCircle2, Circle, Plus, X } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  BuilderOption,
  BuilderQuestionType,
  TYPE_HINTS,
  TYPE_LABELS,
} from "./shared";
import type { BuilderQuestionInput } from "@/features/hr/controllers/aptitudeTestController";

const KEYS = "ABCDEF";
const NEW_SECTION = "__new__";
const NO_SECTION_VALUE = "__none__";

interface QuestionEditorProps {
  initial?: Partial<BuilderQuestionInput>;
  sections: string[];
  defaultSection?: string;
  saving?: boolean;
  submitLabel?: string;
  /** open with "+ New section" chosen (the "New section" button) */
  startNewSection?: boolean;
  onSave: (data: BuilderQuestionInput) => Promise<unknown> | void;
  onCancel: () => void;
}

/** Inline editor used to write or change a question inside a test. */
const QuestionEditor = ({
  initial,
  sections,
  defaultSection = "",
  saving,
  submitLabel = "Save question",
  startNewSection = false,
  onSave,
  onCancel,
}: QuestionEditorProps) => {
  const [type, setType] = useState<BuilderQuestionType>(
    (initial?.question_type as BuilderQuestionType) || "MULTIPLE_CHOICE"
  );
  const [text, setText] = useState(initial?.question_text || "");
  const [options, setOptions] = useState<BuilderOption[]>(() => {
    const given = (initial?.options || []).filter((o) => o && o.text);
    if (given.length && initial?.question_type === "MULTIPLE_CHOICE") return given;
    return ["A", "B", "C", "D"].map((key) => ({ key, text: "" }));
  });
  const [correct, setCorrect] = useState<string>((initial?.correct_answer || "").toUpperCase());
  const [marks, setMarks] = useState<string>(String(initial?.marks ?? (type === "ESSAY" ? 10 : 1)));
  const initialSection = initial?.section ?? defaultSection;
  const [sectionChoice, setSectionChoice] = useState<string>(
    startNewSection ? NEW_SECTION : initialSection ? initialSection : NO_SECTION_VALUE
  );
  const [newSection, setNewSection] = useState("");
  const [error, setError] = useState<string | null>(null);

  const changeType = (next: BuilderQuestionType) => {
    setType(next);
    setError(null);
    if (next === "TRUE_FALSE") setCorrect((c) => (c === "TRUE" || c === "FALSE" ? c : ""));
    else if (next === "MULTIPLE_CHOICE") setCorrect((c) => (KEYS.includes(c) && c.length === 1 ? c : ""));
    else setCorrect("");
    if (next === "ESSAY" && marks === "1") setMarks("10");
  };

  const setOptionText = (index: number, value: string) =>
    setOptions((prev) => prev.map((o, i) => (i === index ? { ...o, text: value } : o)));

  const addOption = () =>
    setOptions((prev) => (prev.length >= 6 ? prev : [...prev, { key: KEYS[prev.length], text: "" }]));

  const removeOption = (index: number) => {
    const removedKey = options[index].key;
    setOptions(options.filter((_, i) => i !== index).map((o, i) => ({ ...o, key: KEYS[i] })));
    // keep the tick on the same option after the letters shift
    const oldIndex = correct ? KEYS.indexOf(correct) : -1;
    if (correct === removedKey) setCorrect("");
    else if (oldIndex > index) setCorrect(KEYS[oldIndex - 1]);
  };

  const submit = async () => {
    setError(null);
    const questionText = text.trim();
    if (!questionText) return setError("Type the question.");
    const markValue = parseInt(marks, 10);
    if (!markValue || markValue < 1) return setError("Marks must be at least 1.");

    let payloadOptions: BuilderOption[] | null = null;
    let payloadCorrect: string | null = null;
    if (type === "MULTIPLE_CHOICE") {
      const filled = options.filter((o) => o.text.trim());
      if (filled.length < 2) return setError("Give at least two options.");
      const correctOption = filled.find((o) => o.key === correct);
      if (!correctOption) return setError("Tick the correct option.");
      // re-letter the filled options A, B, C... and keep the tick on the same one
      payloadOptions = filled.map((o, i) => ({ key: KEYS[i], text: o.text.trim() }));
      payloadCorrect = KEYS[filled.indexOf(correctOption)];
    } else if (type === "TRUE_FALSE") {
      if (correct !== "TRUE" && correct !== "FALSE") return setError("Choose whether the statement is True or False.");
      payloadOptions = [
        { key: "A", text: "True" },
        { key: "B", text: "False" },
      ];
      payloadCorrect = correct;
    }

    let section = "";
    if (sectionChoice === NEW_SECTION) {
      section = newSection.trim();
      if (!section) return setError("Name the new section, or pick an existing one.");
    } else if (sectionChoice !== NO_SECTION_VALUE) {
      section = sectionChoice;
    }

    await onSave({
      question_text: questionText,
      question_type: type,
      options: payloadOptions,
      correct_answer: payloadCorrect,
      marks: markValue,
      section,
    });
  };

  const namedSections = sections.filter(Boolean);

  return (
    <div className="rounded-lg border-2 border-primary/30 bg-muted/30 p-4 space-y-4">
      <div className="grid gap-4 sm:grid-cols-[1fr_120px]">
        <div className="space-y-1.5">
          <Label>Question type</Label>
          <Select value={type} onValueChange={(v) => changeType(v as BuilderQuestionType)}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(TYPE_LABELS) as BuilderQuestionType[]).map((t) => (
                <SelectItem key={t} value={t}>
                  {TYPE_LABELS[t]} <span className="text-muted-foreground">· {TYPE_HINTS[t]}</span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="q-marks">Marks</Label>
          <Input
            id="q-marks"
            type="number"
            min={1}
            value={marks}
            onChange={(e) => setMarks(e.target.value)}
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="q-text">{type === "TRUE_FALSE" ? "Statement" : "Question"}</Label>
        <Textarea
          id="q-text"
          rows={type === "ESSAY" ? 4 : 3}
          value={text}
          autoFocus
          placeholder={
            type === "TRUE_FALSE"
              ? "e.g. Antiretroviral therapy cures HIV."
              : type === "ESSAY"
              ? "e.g. Describe a project you managed and how you handled its main challenge."
              : "Type the question as the candidate will see it"
          }
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      {type === "MULTIPLE_CHOICE" && (
        <div className="space-y-2">
          <Label>Options — click the circle next to the correct answer</Label>
          {options.map((option, index) => {
            const isCorrect = correct === option.key;
            return (
              <div key={option.key} className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`Mark option ${option.key} as correct`}
                  onClick={() => setCorrect(option.key)}
                  className={cn("shrink-0", isCorrect ? "text-green-600" : "text-muted-foreground hover:text-foreground")}
                >
                  {isCorrect ? <CheckCircle2 className="h-5 w-5" /> : <Circle className="h-5 w-5" />}
                </button>
                <span className="w-5 text-sm font-medium">{option.key}.</span>
                <Input
                  value={option.text}
                  placeholder={`Option ${option.key}`}
                  onChange={(e) => setOptionText(index, e.target.value)}
                  className={cn(isCorrect && "border-green-500")}
                />
                {options.length > 2 && (
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Remove option ${option.key}`}
                    onClick={() => removeOption(index)}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            );
          })}
          {options.length < 6 && (
            <Button type="button" variant="ghost" size="sm" onClick={addOption}>
              <Plus className="mr-1 h-4 w-4" /> Add option
            </Button>
          )}
        </div>
      )}

      {type === "TRUE_FALSE" && (
        <div className="space-y-2">
          <Label>Correct answer</Label>
          <div className="flex gap-2">
            {(["TRUE", "FALSE"] as const).map((value) => (
              <Button
                key={value}
                type="button"
                variant={correct === value ? "default" : "outline"}
                onClick={() => setCorrect(value)}
              >
                {value === "TRUE" ? "True" : "False"}
              </Button>
            ))}
          </div>
        </div>
      )}

      {(type === "SHORT_ANSWER" || type === "ESSAY") && (
        <p className="text-sm text-muted-foreground">
          Candidates type their answer. HR marks it out of {marks || "?"} on the Grade screen.
        </p>
      )}

      <div className="grid gap-2 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Section</Label>
          <Select value={sectionChoice} onValueChange={setSectionChoice}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_SECTION_VALUE}>No section</SelectItem>
              {namedSections.map((s) => (
                <SelectItem key={s} value={s}>
                  {s}
                </SelectItem>
              ))}
              <SelectItem value={NEW_SECTION}>+ New section…</SelectItem>
            </SelectContent>
          </Select>
        </div>
        {sectionChoice === NEW_SECTION && (
          <div className="space-y-1.5">
            <Label htmlFor="q-new-section">New section name</Label>
            <Input
              id="q-new-section"
              value={newSection}
              placeholder="e.g. Section B - Subjective"
              onChange={(e) => setNewSection(e.target.value)}
            />
          </div>
        )}
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
          Cancel
        </Button>
        <Button type="button" onClick={submit} disabled={saving}>
          {saving ? "Saving…" : submitLabel}
        </Button>
      </div>
    </div>
  );
};

export default QuestionEditor;
