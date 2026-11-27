'use client';

import { Fragment, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, Download, Mail, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

import Card from '@/components/Card';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import { Loading } from '@/components/Loading';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import {
  ANSWERED_LABEL,
  answers,
  fmtDate,
  fmtRating,
  perfError,
  periodLabel,
  useAppraisal,
  useAppraisalAction,
  type Appraisal,
  type Evaluator,
  type Line,
  type Section,
} from '../api';
import { PartBadge, PerformanceNav, StatusBadge } from '../components';
import { downloadReviewPdf } from '../reviewPdf';

type Draft = Record<string, { rating: string; comment: string }>;

const Field = ({ label, value }: { label: string; value: React.ReactNode }) => (
  <div>
    <p className="text-xs text-gray-500">{label}</p>
    <div className="text-sm font-medium text-gray-900">{value || '—'}</div>
  </div>
);

const steps = (lo: number, hi: number) => {
  const out: string[] = [];
  for (let v = lo; v <= hi + 1e-9; v += 0.5) out.push(String(v));
  return out;
};

/** The current user's own evaluation form. */
function MyEvaluation({ a, me, onBehalf, onClose }: { a: Appraisal; me: Evaluator; onBehalf?: boolean; onClose?: () => void }) {
  const act = useAppraisalAction();
  const mySections = useMemo(() => (a.sections ?? []).filter(s => answers(s.answered_by, me.type)), [a, me]);
  const [draft, setDraft] = useState<Draft>({});
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    const d: Draft = {};
    mySections.forEach(s =>
      s.lines.forEach(l => {
        const r = l.responses[me.id];
        d[l.id] = { rating: r?.rating == null ? '' : String(r.rating), comment: r?.comment ?? '' };
      })
    );
    setDraft(d);
  }, [mySections, me.id]);

  const set = (id: string, patch: Partial<Draft[string]>) => setDraft(p => ({ ...p, [id]: { ...p[id], ...patch } }));

  const save = async (complete: boolean) => {
    try {
      await act.mutateAsync({
        id: a.id,
        action: 'evaluate',
        body: {
          complete,
          ...(onBehalf ? { evaluator: me.id } : {}),
          responses: mySections.flatMap(s =>
            s.lines.map(l => ({ line: l.id, rating: draft[l.id]?.rating ?? '', comment: draft[l.id]?.comment ?? '' }))
          ),
        },
      });
      toast.success(complete ? 'Evaluation completed' : 'Saved. You can come back and finish later.');
      if (complete) onClose?.();
    } catch (e) {
      toast.error(perfError(e, 'Could not save'));
    } finally {
      setConfirm(false);
    }
  };

  return (
    <Card className="space-y-5">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold text-gray-900">
            {onBehalf
              ? `Entering ${me.person.name}'s evaluation (${me.type_label})`
              : me.type === 'self'
              ? 'My self evaluation'
              : `My evaluation (${me.type_label})`}{' '}
            · {me.code}
          </h2>
          {onBehalf && onClose && (
            <Button size="sm" variant="ghost" onClick={onClose}>
              Close
            </Button>
          )}
        </div>
        {onBehalf && (
          <p className="mt-1 rounded-md bg-yellow-50 px-3 py-2 text-sm text-yellow-800">
            You are typing in this evaluation for {me.person.name} (e.g. from their paper form). It is recorded as entered by you.
          </p>
        )}
        <p className="text-sm text-gray-500">
          Rate each item {me.type === 'self' ? 'for yourself' : `for ${a.employee.name}`} in steps of 0.5 and add a comment. Save to come back
          later; Complete when you are done — you can&apos;t change it after that.
        </p>
      </div>
      {mySections.map(s => (
        <div key={s.title} className="space-y-2">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-gray-700">
            {s.title} {s.kind !== 'questions' && s.kind !== 'potential' && <span className="font-normal text-gray-500">(Weight: {s.weight})</span>}
          </h3>
          <div className="divide-y border rounded-lg">
            {s.lines.map(l => (
              <div key={l.id} className="p-3 grid gap-3 md:grid-cols-[1fr_140px_1.2fr] items-start">
                <div>
                  <p className="text-sm font-medium text-gray-900">{l.title}</p>
                  <p className="text-xs text-gray-500">
                    {l.group}
                    {s.kind === 'competencies' || s.kind === 'goals' ? `${l.group ? ' · ' : ''}Weight ${l.weight}` : ''}
                  </p>
                </div>
                {s.kind === 'questions' ? (
                  <Textarea
                    className="md:col-span-2"
                    rows={3}
                    value={draft[l.id]?.comment ?? ''}
                    onChange={e => set(l.id, { comment: e.target.value })}
                    aria-label={l.title}
                  />
                ) : s.kind === 'potential' ? (
                  <div className="md:col-span-2 space-y-1.5">
                    {l.options.map(o => (
                      <label key={o.value} className="flex items-start gap-2 text-sm cursor-pointer">
                        <input
                          type="radio"
                          name={l.id}
                          className="mt-1"
                          checked={draft[l.id]?.rating === String(o.value)}
                          onChange={() => set(l.id, { rating: String(o.value) })}
                        />
                        <span>
                          {o.label} <span className="text-gray-500">({o.value})</span>
                        </span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <>
                    <Select value={draft[l.id]?.rating || undefined} onValueChange={v => set(l.id, { rating: v })}>
                      <SelectTrigger aria-label={`Rating for ${l.title}`}>
                        <SelectValue placeholder={`${l.min_rating}–${l.max_rating}`} />
                      </SelectTrigger>
                      <SelectContent>
                        {steps(l.min_rating, l.max_rating).map(v => (
                          <SelectItem key={v} value={v}>
                            {v}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Textarea
                      rows={2}
                      placeholder="Comment"
                      value={draft[l.id]?.comment ?? ''}
                      onChange={e => set(l.id, { comment: e.target.value })}
                      aria-label={`Comment for ${l.title}`}
                    />
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      ))}
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="outline" onClick={() => save(false)} disabled={act.isPending}>
          Save
        </Button>
        <Button onClick={() => setConfirm(true)} disabled={act.isPending}>
          Complete
        </Button>
      </div>
      <ConfirmationDialog
        open={confirm}
        title="Complete your evaluation?"
        description="Every item must be answered. You can't change it afterwards."
        loading={act.isPending}
        onCancel={() => setConfirm(false)}
        onOk={() => save(true)}
      />
    </Card>
  );
}

/** Reviews matrix: each item against each visible evaluator's rating (as on the AHNI form). */
function ReviewsMatrix({ a }: { a: Appraisal }) {
  const evs = a.evaluators.filter(e => e.visible);
  const [showComments, setShowComments] = useState(false);
  const rated = (a.sections ?? []).filter(s => s.kind !== 'questions');
  const questions = (a.sections ?? []).filter(s => s.kind === 'questions');
  if (!evs.length) return null;

  const cell = (s: Section, l: Line, e: Evaluator) => {
    if (!answers(s.answered_by, e.type)) return <span className="text-gray-300">n/a</span>;
    const r = l.responses[e.id];
    if (!r) return '—';
    const opt = s.kind === 'potential' ? l.options.find(o => o.value === r.rating) : null;
    return (
      <div>
        <span className="font-semibold">{r.rating ?? '—'}</span>
        {opt && <p className="text-xs text-gray-600">{opt.label}</p>}
        {showComments && r.comment && <p className="text-xs text-gray-600 whitespace-pre-line">{r.comment}</p>}
      </div>
    );
  };

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold text-gray-900">Reviews</h2>
        <label className="flex items-center gap-2 text-sm text-gray-600">
          <input type="checkbox" checked={showComments} onChange={e => setShowComments(e.target.checked)} /> Show comments
        </label>
      </div>
      <div className="overflow-x-auto border rounded-lg">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              <th className="text-left font-medium p-3 min-w-[220px]">Item</th>
              <th className="text-right font-medium p-3">Weight</th>
              {evs.map(e => (
                <th key={e.id} className="text-left font-medium p-3 min-w-[110px]">
                  {e.code}
                  <p className="text-xs font-normal text-gray-500">{e.person.name}</p>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rated.map(s => (
              <Fragment key={s.title}>
                <tr className="bg-gray-100">
                  <td colSpan={2 + evs.length} className="p-2 px-3 font-semibold text-gray-800">
                    {s.title} {s.kind !== 'potential' && <span className="font-normal">(Weight: {s.weight})</span>}
                    {s.answered_by !== 'all' && <span className="ml-2 text-xs font-normal text-gray-500">{ANSWERED_LABEL[s.answered_by]}</span>}
                  </td>
                </tr>
                {s.lines.map(l => (
                  <tr key={l.id} className="border-t align-top">
                    <td className="p-3">
                      {l.title}
                      {l.group && <p className="text-xs text-gray-500">{l.group}</p>}
                    </td>
                    <td className="p-3 text-right tabular-nums">{s.kind === 'potential' ? '' : l.weight}</td>
                    {evs.map(e => (
                      <td key={e.id} className="p-3">
                        {cell(s, l, e)}
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="border-t text-gray-600">
                  <td className="p-2 px-3 text-xs" colSpan={2}>
                    {s.title} score
                  </td>
                  {evs.map(e => (
                    <td key={e.id} className="p-2 px-3 text-xs font-semibold">
                      {fmtRating(s.scores[e.id])}
                    </td>
                  ))}
                </tr>
              </Fragment>
            ))}
            <tr className="border-t bg-blue-50 font-semibold">
              <td className="p-3" colSpan={2}>
                Overall Rating
              </td>
              {evs.map(e => (
                <td key={e.id} className="p-3">
                  {fmtRating(e.overall_rating)}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      {questions.map(s => (
        <div key={s.title} className="space-y-2">
          <h3 className="text-sm font-semibold text-gray-800">{s.title}</h3>
          {s.lines.map(l => (
            <div key={l.id} className="border rounded-lg p-3">
              <p className="text-sm font-medium">{l.title}</p>
              {evs
                .filter(e => answers(s.answered_by, e.type) && l.responses[e.id]?.comment)
                .map(e => (
                  <p key={e.id} className="mt-1 text-sm text-gray-700 whitespace-pre-line">
                    <span className="text-xs text-gray-500">{e.code} · {e.person.name}: </span>
                    {l.responses[e.id].comment}
                  </p>
                ))}
            </div>
          ))}
        </div>
      ))}
    </Card>
  );
}

export default function ReviewDetailPage({ id }: { id: string }) {
  const { data: a, isLoading, error } = useAppraisal(id);
  const act = useAppraisalAction();
  const [finalRating, setFinalRating] = useState('');
  const [finalComment, setFinalComment] = useState('');
  const [confirm, setConfirm] = useState<'finalize' | { reopen: Evaluator } | null>(null);
  const [enterFor, setEnterFor] = useState<string | null>(null);
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailTo, setEmailTo] = useState('');

  useEffect(() => {
    if (a?.can.finalize && a.calculated_rating != null && !finalRating) setFinalRating(String(a.calculated_rating));
  }, [a, finalRating]);

  if (isLoading) return <Loading />;
  if (error || !a)
    return (
      <div className="space-y-6">
        <PerformanceNav />
        <Card>
          <p className="text-sm text-gray-600">This appraisal was not found, or you don&apos;t have access to it.</p>
        </Card>
      </div>
    );

  const me = a.evaluators.find(e => e.is_me);
  const back = a.my_role === 'employee' ? '/dashboard/performance/my-reviews' : a.my_role === 'hr' ? '/dashboard/performance/reviews' : '/dashboard/performance/evaluations';
  const overridden = a.calculated_rating != null && finalRating !== '' && Number(finalRating).toFixed(2) !== Number(a.calculated_rating).toFixed(2);

  const runConfirm = async () => {
    try {
      if (confirm === 'finalize') {
        await act.mutateAsync({ id: a.id, action: 'finalize', body: { final_rating: finalRating, final_comment: finalComment } });
        toast.success('Appraisal completed');
      } else if (confirm) {
        await act.mutateAsync({ id: a.id, action: 'reopen-evaluator', body: { evaluator: confirm.reopen.id } });
        toast.success('Evaluation reopened');
      }
    } catch (e) {
      toast.error(perfError(e));
    } finally {
      setConfirm(null);
    }
  };

  return (
    <div className="space-y-6">
      <PerformanceNav />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Link href={back} className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-800 mb-1">
            <ArrowLeft className="h-4 w-4" /> Back
          </Link>
          <h1 className="text-2xl font-bold text-gray-900">
            {a.cycle_name} · {a.employee.name}
          </h1>
          <p className="text-sm text-gray-600">
            {a.appraisal_type_label} · {periodLabel(a)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <StatusBadge status={a.status} label={a.status_label} />
          {a.can.email && (
            <Button variant="outline" onClick={() => setEmailOpen(true)}>
              <Mail className="h-4 w-4 mr-1" /> Email
            </Button>
          )}
          {a.status !== 'inactive' && (
            <Button variant="outline" onClick={() => downloadReviewPdf(a).catch(e => toast.error(perfError(e, 'Could not create the PDF')))}>
              <Download className="h-4 w-4 mr-1" /> Download PDF
            </Button>
          )}
        </div>
      </div>

      <Card className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Field label="Reviewed employee" value={a.employee.name} />
        <Field label="Job title" value={a.job_title} />
        <Field label="Sub unit" value={a.department} />
        <Field label="Location" value={a.location} />
        <Field label="Period" value={periodLabel(a)} />
        <Field label="Due date" value={fmtDate(a.due_date)} />
        <Field
          label="Final rating weights"
          value={`Supervisor ${a.weights.supervisor}% · Peers ${a.weights.peer}% · Self ${a.weights.self}%`}
        />
        <Field label="Final rating" value={a.final_rating != null ? fmtRating(a.final_rating) : a.calculated_rating != null ? `${fmtRating(a.calculated_rating)} (calculated so far)` : null} />
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">Evaluators</h2>
        <div className="divide-y border rounded-lg">
          {a.evaluators.map(e => (
            <div key={e.id} className={cn('flex flex-wrap items-center justify-between gap-2 p-3', e.is_me && 'bg-blue-50/50')}>
              <div>
                <p className="text-sm font-medium text-gray-900">
                  {e.code} · {e.person.name} {e.is_me && <span className="text-xs text-blue-600">(you)</span>}
                </p>
                <p className="text-xs text-gray-500">
                  {e.type_label}
                  {e.person.position ? ` · ${e.person.position}` : ''}
                  {e.entered_by ? ` · entered by ${e.entered_by}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {e.overall_rating != null && <span className="text-sm font-semibold tabular-nums">{fmtRating(e.overall_rating)}</span>}
                <PartBadge status={e.status} label={e.status_label} />
                {a.can.enter_on_behalf && !e.is_me && e.status !== 'completed' && (
                  <Button size="sm" variant="outline" onClick={() => setEnterFor(e.id)}>
                    Enter on behalf
                  </Button>
                )}
                {a.can.reopen_evaluator && e.status === 'completed' && (
                  <Button size="sm" variant="ghost" onClick={() => setConfirm({ reopen: e })} aria-label="Reopen evaluation">
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
        {a.status === 'inactive' && <p className="text-sm text-gray-600">Inactive — HR must activate it before anyone can evaluate.</p>}
        {a.my_role === 'employee' && a.status !== 'completed' && (
          <p className="text-sm text-gray-500">The other evaluators&apos; ratings are shown when the appraisal is completed.</p>
        )}
      </Card>

      {enterFor && a.can.enter_on_behalf && (() => {
        const ev = a.evaluators.find(e => e.id === enterFor && e.status !== 'completed');
        return ev ? <MyEvaluation key={ev.id} a={a} me={ev} onBehalf onClose={() => setEnterFor(null)} /> : null;
      })()}

      {a.can.evaluate && me && !enterFor && <MyEvaluation a={a} me={me} />}

      <ReviewsMatrix a={a} />

      {a.can.finalize && (
        <Card className="space-y-3">
          <h2 className="text-lg font-semibold text-gray-900">Finalise appraisal</h2>
          <p className="text-sm text-gray-500">
            Calculated rating: <b>{fmtRating(a.calculated_rating)}</b> (weighted: supervisor {a.weights.supervisor}%, peers {a.weights.peer}%, self{' '}
            {a.weights.self}%).{' '}
            {a.evaluators.some(e => e.status !== 'completed') && 'Evaluators who have not completed are left out.'}
          </p>
          <div className="grid md:grid-cols-[160px_1fr] gap-3">
            <div className="space-y-1.5">
              <Label>Final rating</Label>
              <Input type="number" step="0.01" min={0} max={5} value={finalRating} onChange={e => setFinalRating(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Final comment *{overridden && ' — explain why the final rating differs'}</Label>
              <Textarea rows={3} value={finalComment} onChange={e => setFinalComment(e.target.value)} placeholder="e.g. Successfully completed probation period. Should be confirmed." />
            </div>
          </div>
          <div className="flex justify-end">
            <Button onClick={() => setConfirm('finalize')} disabled={act.isPending || !finalComment.trim()}>
              Complete appraisal
            </Button>
          </div>
        </Card>
      )}

      {a.status === 'completed' && (
        <Card className="grid md:grid-cols-[160px_1fr_160px] gap-4">
          <Field label="Final rating" value={fmtRating(a.final_rating)} />
          <Field label="Final comment" value={<span className="whitespace-pre-line">{a.final_comment}</span>} />
          <Field label="Completed on" value={fmtDate(a.completed_at)} />
        </Card>
      )}

      <Dialog open={emailOpen} onOpenChange={setEmailOpen}>
        <DialogContent className="sm:max-w-[440px]">
          <DialogHeader>
            <DialogTitle>Email this appraisal</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            <Label>Send a summary (evaluators, ratings, final rating) and a link to</Label>
            <Input type="email" value={emailTo} onChange={e => setEmailTo(e.target.value)} placeholder="name@example.org" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEmailOpen(false)}>
              Cancel
            </Button>
            <Button
              disabled={act.isPending || !emailTo.trim()}
              onClick={() =>
                act
                  .mutateAsync({ id: a.id, action: 'send-email', body: { to: emailTo.trim() } })
                  .then(() => {
                    toast.success(`Email sent to ${emailTo.trim()}`);
                    setEmailOpen(false);
                  })
                  .catch(e => toast.error(perfError(e, 'Could not send the email')))
              }
            >
              Send
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmationDialog
        open={!!confirm}
        title={confirm === 'finalize' ? 'Complete this appraisal?' : 'Reopen this evaluation?'}
        description={
          confirm === 'finalize'
            ? `Final rating ${finalRating || '—'} will be recorded and ${a.employee.name} will see the full appraisal.`
            : confirm
            ? `${confirm.reopen.person.name} will be able to change their evaluation and complete it again.`
            : ''
        }
        loading={act.isPending}
        onCancel={() => setConfirm(null)}
        onOk={runConfirm}
      />
    </div>
  );
}
