"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Loading } from "@/components/Loading";
import { confirmDialog } from "@/components/ConfirmDialogHost";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  Copy,
  Eye,
  FileSpreadsheet,
  Library,
  Lock,
  Pencil,
  Plus,
  Send,
  Trash2,
  Undo2,
} from "lucide-react";
import {
  unwrapApi,
  useCreateQuestionInTest,
  useDuplicateTest,
  useGetAptitudeTest,
  usePublishTest,
  useRemoveQuestionFromBuilder,
  useReorderTestQuestions,
  useUnpublishTest,
  useUpdateAptitudeTest,
  useUpdateQuestionInTest,
} from "@/features/hr/controllers/aptitudeTestController";
import QuestionEditor from "./QuestionEditor";
import ImportQuestionsDialog from "./ImportQuestionsDialog";
import LibraryDialog from "./LibraryDialog";
import CandidatePreviewDialog from "./CandidatePreviewDialog";
import {
  BuilderItem,
  TYPE_HINTS,
  TYPE_LABELS,
  flattenGroups,
  groupBySection,
  isAutoMarked,
  sectionMarks,
  HUB_PATH,
  hubBuilderPath,
  advertBuilderPath,
} from "./shared";

type Editing = { mode: "new"; section: string; newSection?: boolean } | { mode: "edit"; itemId: string } | null;

const TestBuilderPage = ({ from = "advert" }: { from?: "advert" | "hub" }) => {
  const params = useParams();
  const router = useRouter();
  const advertId = String(params?.id ?? "");
  const testId = String(params?.testId ?? "");
  const backHref = from === "hub" ? HUB_PATH : `/dashboard/hr/advertisement/${advertId}?tab=aptitude_tests`;
  const builderPath = (id: string) => (from === "hub" ? hubBuilderPath(id) : advertBuilderPath(advertId, id));

  const { data, isLoading, isError, refetch } = useGetAptitudeTest(testId);
  const test = useMemo(() => (data ? unwrapApi(data) : null), [data]);
  const items: BuilderItem[] = useMemo(() => test?.questions ?? [], [test]);
  const groups = useMemo(() => groupBySection(items), [items]);
  const sections = groups.map((g) => g.section);

  const [editing, setEditing] = useState<Editing>(null);
  const [showImport, setShowImport] = useState(false);
  const [showLibrary, setShowLibrary] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [renaming, setRenaming] = useState<{ from: string; to: string } | null>(null);

  const createQuestion = useCreateQuestionInTest(testId);
  const updateQuestion = useUpdateQuestionInTest(testId);
  const removeQuestion = useRemoveQuestionFromBuilder(testId);
  const reorder = useReorderTestQuestions(testId);
  const publish = usePublishTest(testId);
  const unpublish = useUnpublishTest(testId);
  const duplicate = useDuplicateTest();
  const updateTest = useUpdateAptitudeTest(testId);

  // ---- settings form ----
  const [settings, setSettings] = useState({
    title: "",
    description: "",
    duration_minutes: "60",
    passing_score: "70",
    randomize_questions: false,
  });
  useEffect(() => {
    if (!test) return;
    setSettings({
      title: test.title ?? "",
      description: test.description ?? "",
      duration_minutes: String(test.duration_minutes ?? 60),
      passing_score: String(Number(test.passing_score ?? 70)),
      randomize_questions: !!test.randomize_questions,
    });
  }, [test]);

  if (isLoading) return <Loading />;
  if (isError || !test?.id) {
    return (
      <div className="space-y-4 p-6">
        <p>This test couldn&apos;t be loaded.</p>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
          <Button variant="ghost" asChild>
            <Link href={backHref}>Back to the advert</Link>
          </Button>
        </div>
      </div>
    );
  }

  const locked: boolean = !!test.is_locked;
  const candidatesHaveIt = (test.assigned_count ?? 0) > 0;
  const totalMarks = sectionMarks(items);
  const passMarks = Math.ceil((Number(settings.passing_score) / 100) * totalMarks);
  const writtenCount = items.filter((i) => !isAutoMarked(i.question_detail.question_type)).length;

  const settingsDirty =
    settings.title !== (test.title ?? "") ||
    settings.description !== (test.description ?? "") ||
    settings.duration_minutes !== String(test.duration_minutes ?? 60) ||
    Number(settings.passing_score) !== Number(test.passing_score ?? 70) ||
    settings.randomize_questions !== !!test.randomize_questions;

  const saveSettings = async () => {
    const payload: Record<string, unknown> = {
      title: settings.title.trim(),
      description: settings.description,
    };
    if (!candidatesHaveIt) {
      payload.duration_minutes = Number(settings.duration_minutes);
      payload.passing_score = Number(settings.passing_score);
      payload.randomize_questions = settings.randomize_questions;
    }
    if (!payload.title) return;
    await updateTest.mutateAsync(payload as any);
  };

  // ---- ordering ----
  const saveGroups = (next: typeof groups) => reorder.mutate(flattenGroups(next));

  const moveItem = (groupIndex: number, index: number, dir: -1 | 1) => {
    const next = groups.map((g) => ({ ...g, items: [...g.items] }));
    const list = next[groupIndex].items;
    const target = index + dir;
    if (target < 0 || target >= list.length) return;
    [list[index], list[target]] = [list[target], list[index]];
    saveGroups(next);
  };

  const moveSection = (groupIndex: number, dir: -1 | 1) => {
    const target = groupIndex + dir;
    if (target < 0 || target >= groups.length) return;
    const next = [...groups];
    [next[groupIndex], next[target]] = [next[target], next[groupIndex]];
    saveGroups(next);
  };

  const saveRename = () => {
    if (!renaming) return;
    const to = renaming.to.trim();
    if (!to || to === renaming.from) return setRenaming(null);
    // renaming into an existing section merges them
    const next = groups.map((g) => (g.section === renaming.from ? { ...g, section: to } : g));
    saveGroups(next);
    setRenaming(null);
  };

  const remove = async (item: BuilderItem) => {
    const ok = await confirmDialog({
      title: "Remove this question from the test?",
      description: "It stays in the question library, so you can add it back later.",
      confirmText: "Remove",
      destructive: true,
    });
    if (ok) removeQuestion.mutate(item.question);
  };

  const handlePublish = async () => {
    const ok = await confirmDialog({
      title: `Publish "${test.title}"?`,
      description: (
        <>
          {items.length} questions, {totalMarks} marks, {test.duration_minutes} minutes. Pass mark{" "}
          {Number(test.passing_score)}% ({passMarks} marks). Once published you can send it to shortlisted
          candidates. Questions can&apos;t be changed after that.
        </>
      ),
      confirmText: "Publish",
    });
    if (ok) await publish.mutateAsync(testId);
  };

  const handleCopy = async () => {
    try {
      const body = await duplicate.mutateAsync({ testId });
      const copy = unwrapApi(body);
      if (copy?.id) router.push(builderPath(copy.id));
    } catch {
      /* toast shown */
    }
  };

  let questionNumber = 0;

  const renderItem = (item: BuilderItem, groupIndex: number, index: number, count: number) => {
    questionNumber += 1;
    const q = item.question_detail;
    if (editing?.mode === "edit" && editing.itemId === item.id) {
      return (
        <QuestionEditor
          key={item.id}
          initial={{ ...q, section: item.section }}
          sections={sections}
          saving={updateQuestion.isPending}
          onCancel={() => setEditing(null)}
          onSave={async (payload) => {
            await updateQuestion.mutateAsync({ itemId: item.id, data: payload });
            setEditing(null);
          }}
        />
      );
    }
    return (
      <div key={item.id} className="group rounded-lg border bg-white p-4">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold">
            {questionNumber}
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="whitespace-pre-line">{q.question_text}</p>
            {q.question_type === "MULTIPLE_CHOICE" && (
              <ul className="space-y-1 text-sm">
                {(q.options || []).map((o) => {
                  const right = o.key === q.correct_answer;
                  return (
                    <li key={o.key} className={right ? "flex items-center gap-1.5 font-medium text-green-700" : "pl-[22px] text-muted-foreground"}>
                      {right && <CheckCircle2 className="h-4 w-4" />}
                      {o.key}. {o.text}
                    </li>
                  );
                })}
              </ul>
            )}
            {q.question_type === "TRUE_FALSE" && (
              <p className="flex items-center gap-1.5 text-sm font-medium text-green-700">
                <CheckCircle2 className="h-4 w-4" /> Answer: {q.correct_answer === "TRUE" ? "True" : "False"}
              </p>
            )}
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline">{TYPE_LABELS[q.question_type] ?? q.question_type}</Badge>
              <Badge variant="outline">
                {q.marks} {q.marks === 1 ? "mark" : "marks"}
              </Badge>
              <Badge className={isAutoMarked(q.question_type) ? "bg-green-50 text-green-700" : "bg-amber-50 text-amber-700"}>
                {TYPE_HINTS[q.question_type]}
              </Badge>
            </div>
          </div>
          {!locked && (
            <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
              <Button size="icon" variant="ghost" aria-label="Move up" disabled={index === 0 || reorder.isPending} onClick={() => moveItem(groupIndex, index, -1)}>
                <ArrowUp className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" aria-label="Move down" disabled={index === count - 1 || reorder.isPending} onClick={() => moveItem(groupIndex, index, 1)}>
                <ArrowDown className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" aria-label="Edit question" onClick={() => setEditing({ mode: "edit", itemId: item.id })}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button size="icon" variant="ghost" aria-label="Remove question" onClick={() => remove(item)}>
                <Trash2 className="h-4 w-4 text-red-600" />
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const newEditor = (section: string, newSection = false) => (
    <QuestionEditor
      key={`new-${section}-${newSection}`}
      sections={sections}
      defaultSection={section}
      startNewSection={newSection}
      saving={createQuestion.isPending}
      submitLabel="Add question"
      onCancel={() => setEditing(null)}
      onSave={async (payload) => {
        await createQuestion.mutateAsync(payload);
        // stay in "add" mode for the section the question went into (fast entry of a paper)
        setEditing({ mode: "new", section: payload.section ?? "" });
      }}
    />
  );

  return (
    <div className="w-full space-y-6 pb-16">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <Link href={backHref} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="h-4 w-4" /> {from === "hub" ? "All tests" : test.advertisement_title || "Back to the advert"}
          </Link>
          {from === "hub" && test.advertisement_title && (
            <Link
              href={`/dashboard/hr/advertisement/${test.advertisement}?tab=aptitude_tests`}
              className="block text-xs text-primary hover:underline"
            >
              For advert: {test.advertisement_title}
            </Link>
          )}
          <h1 className="text-2xl font-semibold">{test.title}</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {test.status === "DRAFT" ? (
              <Badge className="bg-gray-100 text-gray-700">Draft</Badge>
            ) : test.status === "PUBLISHED" ? (
              <Badge className="bg-green-100 text-green-700">Published</Badge>
            ) : (
              <Badge className="bg-red-100 text-red-700">{test.status}</Badge>
            )}
            <span>
              {items.length} questions · {totalMarks} marks · {test.duration_minutes} min
            </span>
            {candidatesHaveIt && <span>· sent to {test.assigned_count} candidate(s)</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setShowPreview(true)} disabled={items.length === 0}>
            <Eye className="mr-2 h-4 w-4" /> Preview
          </Button>
          <Button variant="outline" onClick={handleCopy} disabled={duplicate.isPending}>
            <Copy className="mr-2 h-4 w-4" /> {duplicate.isPending ? "Copying…" : "Copy test"}
          </Button>
          {test.status === "DRAFT" && (
            <Button onClick={handlePublish} disabled={items.length === 0 || publish.isPending || settingsDirty}>
              <Send className="mr-2 h-4 w-4" /> Publish
            </Button>
          )}
          {test.status === "PUBLISHED" && !candidatesHaveIt && (
            <Button variant="outline" onClick={() => unpublish.mutate()} disabled={unpublish.isPending}>
              <Undo2 className="mr-2 h-4 w-4" /> Back to draft
            </Button>
          )}
        </div>
      </div>

      {locked && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          <Lock className="mt-0.5 h-4 w-4 shrink-0" />
          <p>
            {candidatesHaveIt
              ? "Candidates have been sent this test, so its questions are locked to keep marking fair. To change it, use Copy test and edit the copy."
              : "This test is published, so its questions are locked. Use “Back to draft” to make changes before sending it to candidates."}
          </p>
        </div>
      )}

      {/* Settings */}
      <div className="space-y-4 rounded-lg border bg-white p-5">
        <h2 className="font-semibold">Test details</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="t-title">Title</Label>
            <Input id="t-title" value={settings.title} onChange={(e) => setSettings({ ...settings, title: e.target.value })} />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="t-desc">Instructions to candidates</Label>
            <Textarea
              id="t-desc"
              rows={3}
              value={settings.description}
              placeholder="e.g. Answer all questions in Section A and B, and one question in Section C. Read each question carefully."
              onChange={(e) => setSettings({ ...settings, description: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="t-dur">Time limit (minutes)</Label>
            <Input
              id="t-dur"
              type="number"
              min={1}
              max={300}
              disabled={candidatesHaveIt}
              value={settings.duration_minutes}
              onChange={(e) => setSettings({ ...settings, duration_minutes: e.target.value })}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="t-pass">Pass mark (%)</Label>
            <Input
              id="t-pass"
              type="number"
              min={0}
              max={100}
              disabled={candidatesHaveIt}
              value={settings.passing_score}
              onChange={(e) => setSettings({ ...settings, passing_score: e.target.value })}
            />
            {totalMarks > 0 && (
              <p className="text-xs text-muted-foreground">
                = {passMarks} of {totalMarks} marks
              </p>
            )}
          </div>
          <div className="flex items-center justify-between gap-4 rounded-md border p-3 sm:col-span-2">
            <div>
              <p className="text-sm font-medium">Shuffle question order for each candidate</p>
              <p className="text-xs text-muted-foreground">Questions stay inside their sections.</p>
            </div>
            <Switch
              checked={settings.randomize_questions}
              disabled={candidatesHaveIt}
              onCheckedChange={(v) => setSettings({ ...settings, randomize_questions: !!v })}
            />
          </div>
        </div>
        {settingsDirty && (
          <div className="flex items-center justify-end gap-2">
            <span className="text-xs text-muted-foreground">Unsaved changes</span>
            <Button onClick={saveSettings} disabled={updateTest.isPending || !settings.title.trim()}>
              {updateTest.isPending ? "Saving…" : "Save details"}
            </Button>
          </div>
        )}
      </div>

      {/* Questions */}
      <div className="space-y-6">
        {items.length === 0 && editing === null && (
          <div className="rounded-lg border-2 border-dashed p-10 text-center">
            <p className="text-lg font-medium">No questions yet</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Write questions here, import AHNi&apos;s question sheet, or reuse questions from earlier tests.
            </p>
            {!locked && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                <Button onClick={() => setEditing({ mode: "new", section: "" })}>
                  <Plus className="mr-2 h-4 w-4" /> Write a question
                </Button>
                <Button variant="outline" onClick={() => setShowImport(true)}>
                  <FileSpreadsheet className="mr-2 h-4 w-4" /> Import from Excel
                </Button>
                <Button variant="outline" onClick={() => setShowLibrary(true)}>
                  <Library className="mr-2 h-4 w-4" /> Add from library
                </Button>
              </div>
            )}
          </div>
        )}

        {groups.map((group, groupIndex) => (
          <section key={group.section || "__none__"} className="space-y-3">
            {(group.section || groups.length > 1) && (
              <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-2">
                {renaming?.from === group.section ? (
                  <div className="flex flex-1 items-center gap-2">
                    <Input
                      autoFocus
                      value={renaming.to}
                      onChange={(e) => setRenaming({ ...renaming, to: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") saveRename();
                        if (e.key === "Escape") setRenaming(null);
                      }}
                    />
                    <Button size="sm" onClick={saveRename}>
                      Save
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setRenaming(null)}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <h2 className="text-lg font-semibold text-primary">{group.section || "Questions without a section"}</h2>
                )}
                <div className="flex items-center gap-1">
                  <span className="mr-2 text-sm text-muted-foreground">
                    {group.items.length} questions · {sectionMarks(group.items)} marks
                  </span>
                  {!locked && group.section && renaming?.from !== group.section && (
                    <Button size="icon" variant="ghost" aria-label="Rename section" onClick={() => setRenaming({ from: group.section, to: group.section })}>
                      <Pencil className="h-4 w-4" />
                    </Button>
                  )}
                  {!locked && groups.length > 1 && (
                    <>
                      <Button size="icon" variant="ghost" aria-label="Move section up" disabled={groupIndex === 0 || reorder.isPending} onClick={() => moveSection(groupIndex, -1)}>
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label="Move section down" disabled={groupIndex === groups.length - 1 || reorder.isPending} onClick={() => moveSection(groupIndex, 1)}>
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )}

            {group.items.map((item, index) => renderItem(item, groupIndex, index, group.items.length))}

            {!locked &&
              (editing?.mode === "new" && !editing.newSection && editing.section === group.section ? (
                newEditor(group.section)
              ) : (
                <Button variant="ghost" size="sm" onClick={() => setEditing({ mode: "new", section: group.section })}>
                  <Plus className="mr-1 h-4 w-4" /> Add question{group.section ? ` to ${group.section}` : ""}
                </Button>
              ))}
          </section>
        ))}

        {/* editor for a brand-new section, or the first question of an empty test */}
        {!locked && editing?.mode === "new" && (editing.newSection || (items.length === 0 && !groups.length)) &&
          newEditor(editing.section, !!editing.newSection)}

        {!locked && items.length > 0 && (
          <div className="flex flex-wrap gap-2 rounded-lg border bg-muted/30 p-3">
            <Button variant="outline" size="sm" onClick={() => setEditing({ mode: "new", section: "", newSection: true })}>
              <Plus className="mr-1 h-4 w-4" /> New section
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowImport(true)}>
              <FileSpreadsheet className="mr-1 h-4 w-4" /> Import from Excel
            </Button>
            <Button variant="outline" size="sm" onClick={() => setShowLibrary(true)}>
              <Library className="mr-1 h-4 w-4" /> Add from library
            </Button>
          </div>
        )}
      </div>

      {items.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {items.length - writtenCount} question(s) are marked automatically when the candidate submits.
          {writtenCount > 0 && ` ${writtenCount} written answer(s) are marked by HR on the Grade screen.`}
        </p>
      )}

      <ImportQuestionsDialog open={showImport} onOpenChange={setShowImport} testId={testId} />
      <LibraryDialog
        open={showLibrary}
        onOpenChange={setShowLibrary}
        testId={testId}
        sections={sections}
        alreadyOnTest={items.map((i) => i.question)}
      />
      <CandidatePreviewDialog
        open={showPreview}
        onOpenChange={setShowPreview}
        title={settings.title || test.title}
        description={settings.description}
        durationMinutes={Number(settings.duration_minutes) || test.duration_minutes}
        totalMarks={totalMarks}
        items={items}
      />
    </div>
  );
};

export default TestBuilderPage;
