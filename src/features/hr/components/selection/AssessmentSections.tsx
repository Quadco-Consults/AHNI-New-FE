"use client";

import { useState } from "react";
import { recommendationText } from '@/utils/interviewRecommendation';
import { ChevronDown, Download, FileText, Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { downloadAllScoreSheets, downloadInterviewerScoreSheet } from "@/features/hr/utils/interviewScoreSheet";
import { SelectionDetail } from "@/features/hr/controllers/selectionController";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

export const TYPE_LABEL: Record<string, string> = { Internal: "Internal", Both: "Internal & Public", External: "Public" };

const pill = (v: number | null) =>
  v == null
    ? "bg-gray-50 text-gray-500"
    : v >= 70
    ? "bg-green-50 text-green-500"
    : v >= 50
    ? "bg-yellow-50 text-yellow-600"
    : "bg-red-50 text-red-500";

export const formatDate = (d?: string | null) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }) : "";

export const Section = ({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) => (
  <section className='rounded-lg border bg-card p-4 shadow-sm'>
    <div className='mb-3 flex flex-wrap items-center justify-between gap-2'>
      <h3 className='font-semibold'>{title}</h3>
      {aside}
    </div>
    {children}
  </section>
);

export const Field = ({ label, value }: { label: string; value?: React.ReactNode }) => (
  <div>
    <p className='text-xs text-muted-foreground'>{label}</p>
    <p className='text-sm'>{value || "—"}</p>
  </div>
);

export const ScorePill = ({ value }: { value: number | null }) => (
  <Badge className={cn("p-1 rounded-lg", pill(value))}>{value == null ? "N/A" : `${value}%`}</Badge>
);

/** Button that builds a score-sheet PDF. */
const ScoreSheetButton = ({ label, make }: { label: string; make: () => Promise<void> }) => {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      type='button'
      size='sm'
      variant='outline'
      disabled={busy}
      onClick={async (e) => {
        e.stopPropagation();
        setBusy(true);
        try {
          await make();
        } catch (err: any) {
          toast.error(err?.message || "The score sheet couldn't be created.");
        } finally {
          setBusy(false);
        }
      }}
    >
      {busy ? <Loader2 className='mr-1 h-4 w-4 animate-spin' /> : <Download className='mr-1 h-4 w-4' />}
      {label}
    </Button>
  );
};

const Interviewer = ({
  i,
  c,
  index,
}: {
  i: NonNullable<SelectionDetail["interview"]>["interviewers"][number];
  c: SelectionDetail;
  index: number;
}) => {
  const [open, setOpen] = useState(false);
  return (
    <div className='rounded-md border'>
      <button
        type='button'
        onClick={() => setOpen((o) => !o)}
        disabled={!i.submitted}
        className='flex w-full items-center justify-between gap-3 px-3 py-2 text-left disabled:cursor-default'
        aria-expanded={open}
      >
        <span className='flex items-center gap-2'>
          <span className='text-sm font-medium'>{i.name || "Interviewer"}</span>
          {i.preferred && (
            <span className='inline-flex items-center gap-1 rounded-full bg-purple-50 px-2 py-0.5 text-xs text-purple-700'>
              <Star className='h-3 w-3' /> Preferred
            </span>
          )}
        </span>
        <span className='flex items-center gap-2'>
          {i.submitted ? (
            <>
              <ScorePill value={i.score} />
              <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
            </>
          ) : (
            <span className='text-xs text-muted-foreground'>Not submitted yet</span>
          )}
        </span>
      </button>
      {open && i.submitted && (
        <div className='space-y-3 border-t px-3 py-3'>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className='font-semibold text-black dark:text-gray-300'>Category</TableHead>
                <TableHead className='font-semibold text-black dark:text-gray-300'>Rating</TableHead>
                <TableHead className='font-semibold text-black dark:text-gray-300'>Comment</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {i.ratings.map((r) => (
                <TableRow key={r.category} className='text-gray-text text-sm'>
                  <TableCell>{r.category}</TableCell>
                  <TableCell className='whitespace-nowrap'>
                    {r.rating}/5 <span className='text-xs'>{r.rating_label}</span>
                  </TableCell>
                  <TableCell>{r.comment || "N/A"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          {i.recommendation_choice && (
            <p className='text-sm'>
              <span className='text-muted-foreground'>Recommendation: </span>
              <span className='font-medium'>{recommendationText(i as any)}</span>
            </p>
          )}
          {i.recommendation && (
            <p className='text-sm'>
              <span className='text-muted-foreground'>{i.recommendation_choice ? "Comments: " : "Recommendation: "}</span>
              {i.recommendation}
            </p>
          )}
          <div className='flex justify-end'>
            <ScoreSheetButton label='Download score sheet' make={() => downloadInterviewerScoreSheet(c, index)} />
          </div>
        </div>
      )}
    </div>
  );
};

/** Candidate documents as link chips. */
export const DocumentLinks = ({ c }: { c: SelectionDetail }) => (
  <div className='flex flex-wrap gap-2'>
    {c.documents.length ? (
      c.documents.map((d) => (
        <a
          key={d.url}
          href={d.url}
          target='_blank'
          rel='noreferrer'
          className='inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-sm hover:bg-gray-50'
        >
          <FileText className='h-4 w-4' /> {d.label}
        </a>
      ))
    ) : (
      <span className='text-sm text-muted-foreground'>No CV or documents uploaded</span>
    )}
  </div>
);

/** Aptitude test, interview (per interviewer) and final score: shared by the
 * Selection "View" pop-up and the full application page. */
export const AssessmentSections = ({ c }: { c: SelectionDetail }) => (
  <>
            {c.uses_test && (
              <Section title='Aptitude test' aside={c.test?.score != null && <ScorePill value={c.test.score} />}>
                {!c.test ? (
                  <p className='text-sm text-muted-foreground'>No test was assigned to this candidate.</p>
                ) : (
                  <div className='grid grid-cols-2 gap-3 sm:grid-cols-4'>
                    <Field label='Test' value={c.test.title} />
                    <Field
                      label='Result'
                      value={
                        c.test.passed == null ? (
                          c.test.status_label
                        ) : c.test.passed ? (
                          <span className='font-medium text-green-700'>Passed</span>
                        ) : (
                          <span className='font-medium text-red-700'>Failed</span>
                        )
                      }
                    />
                    <Field label='Pass mark' value={c.test.passing_score != null ? `${c.test.passing_score}%` : ""} />
                    <Field label='Graded' value={formatDate(c.test.graded_at)} />
                    {c.test.feedback && (
                      <div className='col-span-full'>
                        <Field label='Feedback' value={c.test.feedback} />
                      </div>
                    )}
                  </div>
                )}
              </Section>
            )}

            {c.uses_interview && (
              <Section
                title='Interview'
                aside={c.interview?.score != null && <ScorePill value={c.interview.score} />}
              >
                {!c.interview ? (
                  <p className='text-sm text-muted-foreground'>No interview was scheduled for this candidate.</p>
                ) : (
                  <div className='space-y-3'>
                    <p className='text-sm text-muted-foreground'>
                      {c.interview.type}
                      {c.interview.date ? ` · ${formatDate(c.interview.date)}` : ""} · {c.interview.submitted_count} of{" "}
                      {c.interview.interviewer_count} interviewer
                      {c.interview.interviewer_count === 1 ? "" : "s"} submitted scores. Open an interviewer to see
                      their ratings.
                    </p>
                    {c.interview_status_behind && (
                      <p className='rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800'>
                        The interview was scored but the status still says &ldquo;{c.status_label}&rdquo;. Selecting
                        records it as Interviewed first.
                      </p>
                    )}
                    {c.interview.interviewers.map((i, n) => (
                      <Interviewer key={`${i.name}-${n}`} i={i} c={c} index={n} />
                    ))}
                    {c.interview.submitted_count > 0 && (
                      <div className='flex justify-end'>
                        <ScoreSheetButton
                          label={c.interview.interviewer_count > 1 ? "Download all score sheets" : "Download score sheet"}
                          make={() => downloadAllScoreSheets(c)}
                        />
                      </div>
                    )}
                    {c.interview.recommendation && (
                      <Field label='Panel recommendation' value={c.interview.recommendation} />
                    )}
                  </div>
                )}
              </Section>
            )}

            <Section title='Final score' aside={c.final && <ScorePill value={c.final.final_score} />}>
              {!c.final ? (
                <p className='text-sm text-muted-foreground'>
                  Not calculated yet. It&apos;s worked out on the advert&apos;s Final Scores tab once the test and
                  interview are scored.
                </p>
              ) : (
                <div className='space-y-3'>
                  <p className='text-sm'>
                    {[
                      c.final.test_weight ? `Test ${c.final.test_score ?? "—"}% × ${c.final.test_weight}%` : "",
                      c.final.interview_weight
                        ? `Interview ${c.final.interview_score ?? "—"}% × ${c.final.interview_weight}%`
                        : "",
                    ]
                      .filter(Boolean)
                      .join(" + ")}{" "}
                    = <span className='font-semibold'>{c.final.final_score}%</span>
                  </p>
                  <div className='grid grid-cols-2 gap-3'>
                    <Field label='HR recommendation' value={c.final.recommendation} />
                    <Field
                      label='Calculated'
                      value={[c.final.calculated_by, formatDate(c.final.calculated_at)].filter(Boolean).join(" · ")}
                    />
                    {c.final.recommendation_notes && (
                      <div className='col-span-full'>
                        <Field label='Notes' value={c.final.recommendation_notes} />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </Section>

  </>
);
