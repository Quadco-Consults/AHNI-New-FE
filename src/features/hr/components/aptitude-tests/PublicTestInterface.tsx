"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import {
  useGetPublicTest,
  useSaveTestAnswers,
  useStartTest,
  useSubmitTest,
} from "@/features/hr/controllers/publicTestController";
import { PublicCard, PublicLoading, PublicMessage, PublicShell } from "@/components/public/PublicShell";
import {
  Clock,
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CloudOff,
  Cloud,
  Send,
} from "lucide-react";
import { confirmDialog } from "@/components/ConfirmDialogHost";

const TYPE_LABEL: Record<string, string> = {
  MULTIPLE_CHOICE: "Multiple choice",
  TRUE_FALSE: "True / False",
  SHORT_ANSWER: "Short answer",
  ESSAY: "Essay",
};

type SaveState = "idle" | "saving" | "saved" | "offline";

const PublicTestInterface = () => {
  const params = useParams();
  const router = useRouter();
  const token = params?.token as string;
  const draftKey = `aptitude-test-answers:${token}`;

  const { data: testData, isLoading, error } = useGetPublicTest(token);
  const startTest = useStartTest(token);
  const submitTest = useSubmitTest(token);
  const saveAnswers = useSaveTestAnswers(token);

  // The API returns a flat assignment record ({status, started_at, test_title,
  // duration_minutes, questions, ...}), wrapped by the response renderer.
  const test = useMemo(() => {
    let raw: any = testData?.data;
    if (raw && !raw.questions && raw.data) raw = raw.data;
    if (!raw) return undefined;
    return {
      ...raw,
      position_applied: raw.position_applied ?? "",
      test: {
        title: raw.test_title,
        description: raw.test_description,
        duration_minutes: raw.duration_minutes,
        total_marks: raw.total_marks,
      },
      assignment: {
        id: raw.id,
        status: raw.status,
        started_at: raw.started_at,
        submitted_at: raw.submitted_at,
        time_remaining_seconds: raw.time_remaining_seconds,
      },
    };
  }, [testData]);
  const assignment = test?.assignment;
  const questions: any[] = useMemo(() => test?.questions || [], [test]);

  // ---------- answers: saved on the server (and on this device as a backup) ----------
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [restored, setRestored] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const dirty = useRef(false);
  const answersRef = useRef(answers);
  answersRef.current = answers;

  // Restore once: server copy first, then anything newer kept on this device
  useEffect(() => {
    if (!test || restored) return;
    let local: Record<string, string> = {};
    try {
      local = JSON.parse(window.localStorage.getItem(draftKey) || "{}");
    } catch {
      local = {};
    }
    const server: Record<string, string> = test.draft_answers || {};
    const merged = { ...server, ...local };
    setAnswers(merged);
    if (test.draft_saved_at) setSavedAt(new Date(test.draft_saved_at));
    // something on this device the server doesn't have yet -> send it
    dirty.current = Object.keys(local).some((k) => local[k] !== server[k]);
    setRestored(true);
  }, [test, restored, draftKey]);

  useEffect(() => {
    if (!restored) return;
    try {
      window.localStorage.setItem(draftKey, JSON.stringify(answers));
    } catch {
      /* storage unavailable: the server copy still works */
    }
  }, [answers, draftKey, restored]);

  const inProgress = assignment?.status === "IN_PROGRESS";

  const pushToServer = useCallback(async () => {
    if (!dirty.current || !inProgress) return;
    dirty.current = false;
    setSaveState("saving");
    try {
      await saveAnswers.mutateAsync(answersRef.current);
      setSaveState("saved");
      setSavedAt(new Date());
    } catch {
      dirty.current = true; // try again on the next tick
      setSaveState("offline");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inProgress]);

  // Save a couple of seconds after the candidate stops typing/clicking, and retry every 15s
  useEffect(() => {
    if (!inProgress || !restored) return;
    const t = setTimeout(pushToServer, 2000);
    return () => clearTimeout(t);
  }, [answers, inProgress, restored, pushToServer]);
  useEffect(() => {
    if (!inProgress) return;
    const i = setInterval(pushToServer, 15000);
    return () => clearInterval(i);
  }, [inProgress, pushToServer]);

  const handleAnswerChange = (questionId: string, answer: string) => {
    dirty.current = true;
    setAnswers((prev) => ({ ...prev, [questionId]: answer }));
  };

  // ---------- timer: from the server's remaining time (not this computer's clock) ----------
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [timeRemaining, setTimeRemaining] = useState<number | null>(null);
  useEffect(() => {
    if (inProgress && typeof assignment?.time_remaining_seconds === "number") {
      setEndsAt(Date.now() + assignment.time_remaining_seconds * 1000);
    }
  }, [inProgress, assignment?.time_remaining_seconds]);
  useEffect(() => {
    if (!endsAt) return;
    const tick = () => setTimeRemaining(Math.max(0, Math.round((endsAt - Date.now()) / 1000)));
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, [endsAt]);

  const submittingRef = useRef(false);
  const [timeUp, setTimeUp] = useState(false);

  const doSubmit = useCallback(async () => {
    if (submittingRef.current) return;
    submittingRef.current = true;
    try {
      await submitTest.mutateAsync({ answers: answersRef.current });
      try {
        window.localStorage.removeItem(draftKey);
      } catch {}
      router.push("/test/submitted");
    } catch {
      submittingRef.current = false; // let them retry (message shown by the controller)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftKey, router]);

  // Time up: submit straight away (no confirmation - the candidate can't keep going)
  useEffect(() => {
    if (inProgress && timeRemaining === 0 && !timeUp) {
      setTimeUp(true);
      doSubmit();
    }
  }, [timeRemaining, inProgress, timeUp, doSubmit]);

  const handleSubmitClick = async () => {
    const unanswered = questions.filter((q) => !answers[q.id]?.trim()).length;
    const ok = await confirmDialog({
      title: "Submit your test?",
      description:
        (unanswered ? `You have ${unanswered} unanswered question${unanswered === 1 ? "" : "s"}. ` : "") +
        "You won't be able to change your answers after submitting.",
      confirmText: "Submit test",
    });
    if (ok) doSubmit();
  };

  // ---------- navigation ----------
  const [currentIndex, setCurrentIndex] = useState(0);
  const current = questions[currentIndex];
  const sectionOf = (q: any) => (q?.section || "").trim();
  const sections = useMemo(() => {
    const out: { name: string; start: number; indexes: number[] }[] = [];
    questions.forEach((q, i) => {
      const name = sectionOf(q);
      const last = out[out.length - 1];
      if (last && last.name === name) last.indexes.push(i);
      else out.push({ name, start: i, indexes: [i] });
    });
    return out;
  }, [questions]);
  const hasSections = sections.some((s) => s.name);

  const answeredCount = questions.filter((q) => answers[q.id]?.trim()).length;
  const progress = questions.length ? (answeredCount / questions.length) * 100 : 0;

  const formatTime = (seconds: number) => {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = seconds % 60;
    return `${h ? `${h}:` : ""}${String(m).padStart(h ? 2 : 1, "0")}:${String(s).padStart(2, "0")}`;
  };

  // ---------- screens ----------
  if (isLoading)
    return (
      <PublicShell nav={false}>
        <PublicLoading />
      </PublicShell>
    );

  if (error || !test) {
    const apiMsg: string =
      (error as any)?.response?.data?.message || (error as any)?.response?.data?.data?.message || "";
    const submitted = /already been submitted/i.test(apiMsg);
    const timedOut = /time ran out/i.test(apiMsg);
    const expired = /expired/i.test(apiMsg);
    return (
      <PublicShell nav={false}>
        <PublicMessage
          tone={submitted ? "success" : "error"}
          title={submitted ? "Test already submitted" : expired ? "This link has expired" : "This link is not valid"}
          message={
            timedOut
              ? "Your time ran out, so the answers you had saved were submitted for you. Thank you — HR will contact you about the next steps."
              : submitted
                ? "You have already completed this test. Thank you — HR will contact you about the next steps."
                : expired
                  ? "The deadline for this test has passed. Please contact HR if you need assistance."
                  : "This test link is not valid. Please check the link in your e-mail or contact HR for assistance."
          }
        />
      </PublicShell>
    );
  }

  if (assignment.status === "SUBMITTED" || assignment.status === "GRADED") {
    return (
      <PublicShell nav={false}>
        <PublicMessage
          tone="success"
          title="Test already submitted"
          message="Your answers have been received and are being reviewed."
        />
      </PublicShell>
    );
  }

  if (assignment.status === "EXPIRED") {
    return (
      <PublicShell nav={false}>
        <PublicMessage
          title="This link has expired"
          message="The deadline for this test has passed. Please contact HR for assistance."
        />
      </PublicShell>
    );
  }

  if (assignment.status === "PENDING") {
    const sectionSummary = sections.filter((s) => s.name);
    return (
      <PublicShell nav={false} width="max-w-3xl">
        <PublicCard>
          <p className="text-sm text-gray-600 mb-1">Achieving Health Nigeria Initiative (AHNi)</p>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">{test.test.title}</h1>
          {test.test.description && (
            <p className="mb-6 whitespace-pre-line text-gray-700">{test.test.description}</p>
          )}

          <div className="grid gap-3 sm:grid-cols-2 mb-6 text-sm">
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-gray-500">Candidate</p>
              <p className="font-medium">{test.applicant_name}</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-gray-500">Position</p>
              <p className="font-medium">{test.position_applied || "—"}</p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-gray-500">Questions</p>
              <p className="font-medium">
                {questions.length} ({test.test.total_marks} marks)
              </p>
            </div>
            <div className="p-3 bg-gray-50 rounded-lg">
              <p className="text-gray-500">Time allowed</p>
              <p className="font-medium">{test.test.duration_minutes} minutes</p>
            </div>
          </div>

          {sectionSummary.length > 0 && (
            <div className="mb-6 text-sm">
              <p className="font-medium mb-2">Sections</p>
              <ul className="space-y-1">
                {sectionSummary.map((s) => (
                  <li key={s.start} className="flex justify-between border-b pb-1">
                    <span>{s.name}</span>
                    <span className="text-muted-foreground">
                      {s.indexes.length} question{s.indexes.length === 1 ? "" : "s"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-lg border border-primary/20 bg-primary/5 p-4 mb-6">
            <h3 className="font-semibold text-gray-900 mb-2">Before you start</h3>
            <ul className="text-sm text-gray-700 space-y-1 list-disc pl-5">
              <li>The timer starts when you click Start and keeps running even if you close the page.</li>
              <li>Your answers are saved automatically as you go. If your connection drops or you reload the page, open the same link to continue.</li>
              <li>You can move between questions and change answers until you submit.</li>
              <li>When the time runs out, your saved answers are submitted automatically.</li>
              <li>Make sure you have a stable internet connection and enough battery.</li>
            </ul>
          </div>

          <Button onClick={() => startTest.mutate()} disabled={startTest.isPending} size="lg" className="w-full">
            {startTest.isPending ? "Starting…" : "Start test"}
          </Button>
        </PublicCard>
      </PublicShell>
    );
  }

  const lowTime = timeRemaining !== null && timeRemaining <= 300;
  const currentSection = sectionOf(current);
  const showSectionHeading =
    hasSections && currentSection && (currentIndex === 0 || sectionOf(questions[currentIndex - 1]) !== currentSection);

  return (
    <div className="min-h-screen bg-gray-50 pb-8">
      {/* Sticky header with timer and save status */}
      <div className="sticky top-0 z-10 border-b bg-white/95 backdrop-blur">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="flex min-w-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/imgs/logo.png" alt="AHNi" className="h-8 w-auto shrink-0" />
            <div className="min-w-0">
            <h1 className="font-bold text-gray-900 truncate">{test.test.title}</h1>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              {saveState === "offline" ? (
                <>
                  <CloudOff className="w-3.5 h-3.5 text-amber-600" />
                  <span className="text-amber-700">Not saved — check your connection. Your answers are kept on this device.</span>
                </>
              ) : saveState === "saving" ? (
                <>
                  <Cloud className="w-3.5 h-3.5" /> Saving…
                </>
              ) : savedAt ? (
                <>
                  <Cloud className="w-3.5 h-3.5 text-green-600" /> All answers saved {savedAt.toLocaleTimeString()}
                </>
              ) : (
                <>
                  <Cloud className="w-3.5 h-3.5" /> Answers save automatically
                </>
              )}
            </p>
            </div>
          </div>
          <div
            className={`flex items-center gap-2 rounded-lg px-3 py-1.5 font-mono text-xl font-bold ${
              lowTime ? "bg-red-50 text-red-600" : "bg-green-50 text-green-700"
            }`}
            aria-live="polite"
            title="Time remaining"
          >
            <Clock className="w-5 h-5" />
            {timeRemaining === null ? "--:--" : formatTime(timeRemaining)}
          </div>
        </div>
        {lowTime && !timeUp && (
          <div className="bg-red-600 text-white text-center text-sm py-1">
            Less than 5 minutes left. Your answers will be submitted automatically when time runs out.
          </div>
        )}
        {timeUp && (
          <div className="bg-red-600 text-white text-center text-sm py-1">Time is up — submitting your answers…</div>
        )}
      </div>

      <div className="max-w-5xl mx-auto px-4 mt-6 grid gap-6 lg:grid-cols-[1fr_260px]">
        {/* Question */}
        <div className="space-y-4 min-w-0">
          {showSectionHeading && (
            <h2 className="text-lg font-semibold text-primary border-b pb-1">{currentSection}</h2>
          )}
          {current && (
            <Card className="p-5 sm:p-8">
              <div className="flex items-start justify-between gap-3 mb-4">
                <div className="flex flex-wrap gap-2">
                  <Badge>
                    Question {currentIndex + 1} of {questions.length}
                  </Badge>
                  <Badge variant="outline">{TYPE_LABEL[current.question_type] ?? current.question_type}</Badge>
                  <Badge variant="outline">
                    {current.marks} mark{current.marks === 1 ? "" : "s"}
                  </Badge>
                  {hasSections && currentSection && !showSectionHeading && (
                    <Badge variant="outline" className="text-primary">
                      {currentSection}
                    </Badge>
                  )}
                </div>
                {answers[current.id]?.trim() && <CheckCircle2 className="w-6 h-6 text-green-500 shrink-0" />}
              </div>

              <h3 className="text-lg sm:text-xl font-semibold mb-6 whitespace-pre-line">{current.question_text}</h3>

              {current.question_type === "MULTIPLE_CHOICE" && (
                <RadioGroup
                  value={answers[current.id] || ""}
                  onValueChange={(value) => handleAnswerChange(current.id, value)}
                  disabled={timeUp}
                >
                  {current.options?.map((option: any, index: number) => {
                    const value = typeof option === "string" ? option : String(option?.key ?? index);
                    const label = typeof option === "string" ? option : `${option?.key}. ${option?.text ?? ""}`;
                    const id = `opt-${current.id}-${index}`;
                    return (
                      <div key={id} className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-gray-50">
                        <RadioGroupItem value={value} id={id} />
                        <Label htmlFor={id} className="flex-1 cursor-pointer font-normal">
                          {label}
                        </Label>
                      </div>
                    );
                  })}
                </RadioGroup>
              )}

              {current.question_type === "TRUE_FALSE" && (
                <RadioGroup
                  value={answers[current.id] || ""}
                  onValueChange={(value) => handleAnswerChange(current.id, value)}
                  disabled={timeUp}
                >
                  {["TRUE", "FALSE"].map((value) => {
                    const id = `tf-${current.id}-${value}`;
                    return (
                      <div key={id} className="flex items-center space-x-3 p-4 border rounded-lg hover:bg-gray-50">
                        <RadioGroupItem value={value} id={id} />
                        <Label htmlFor={id} className="flex-1 cursor-pointer font-normal">
                          {value === "TRUE" ? "True" : "False"}
                        </Label>
                      </div>
                    );
                  })}
                </RadioGroup>
              )}

              {(current.question_type === "SHORT_ANSWER" || current.question_type === "ESSAY") && (
                <div className="space-y-1">
                  <Textarea
                    value={answers[current.id] || ""}
                    onChange={(e) => handleAnswerChange(current.id, e.target.value)}
                    placeholder="Type your answer here…"
                    rows={current.question_type === "ESSAY" ? 12 : 5}
                    disabled={timeUp}
                    className="w-full"
                  />
                  <p className="text-xs text-muted-foreground text-right">
                    {(answers[current.id] || "").trim().split(/\s+/).filter(Boolean).length} words
                  </p>
                </div>
              )}
            </Card>
          )}

          <div className="flex items-center justify-between gap-2">
            <Button
              variant="outline"
              onClick={() => setCurrentIndex(Math.max(0, currentIndex - 1))}
              disabled={currentIndex === 0}
            >
              <ChevronLeft className="w-4 h-4 mr-1" /> Previous
            </Button>
            {currentIndex < questions.length - 1 ? (
              <Button onClick={() => setCurrentIndex(currentIndex + 1)}>
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            ) : (
              <Button
                onClick={handleSubmitClick}
                disabled={submitTest.isPending || timeUp}
              >
                <Send className="w-4 h-4 mr-2" /> {submitTest.isPending ? "Submitting…" : "Submit test"}
              </Button>
            )}
          </div>
        </div>

        {/* Question map */}
        <Card className="p-4 h-fit lg:sticky lg:top-24 space-y-4">
          <div className="space-y-1">
            <div className="flex justify-between text-sm">
              <span>
                {answeredCount} of {questions.length} answered
              </span>
              <span>{Math.round(progress)}%</span>
            </div>
            <Progress value={progress} />
          </div>
          {sections.map((s) => (
            <div key={s.start} className="space-y-2">
              {s.name && <p className="text-xs font-semibold text-muted-foreground">{s.name}</p>}
              <div className="grid grid-cols-6 gap-1.5">
                {s.indexes.map((i) => {
                  const q = questions[i];
                  const done = !!answers[q.id]?.trim();
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => setCurrentIndex(i)}
                      aria-label={`Question ${i + 1}${done ? " (answered)" : ""}`}
                      className={`h-8 rounded text-sm font-medium border ${
                        i === currentIndex
                          ? "bg-primary text-primary-foreground border-primary"
                          : done
                            ? "bg-green-50 border-green-500 text-green-800"
                            : "bg-white hover:border-gray-400"
                      }`}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
          <Separator />
          <Button
            onClick={handleSubmitClick}
            disabled={submitTest.isPending || timeUp}
            className="w-full"
          >
            <Send className="w-4 h-4 mr-2" /> {submitTest.isPending ? "Submitting…" : "Submit test"}
          </Button>
        </Card>
      </div>
    </div>
  );
};

export default PublicTestInterface;
