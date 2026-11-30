'use client';

import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import Card from '@/components/Card';
import ConfirmationDialog from '@/components/ConfirmationDialog';
import EditIcon from '@/components/icons/EditIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import {
  ANSWERED_LABEL,
  KIND_LABEL,
  TYPE_LABEL,
  perfError,
  useDeleteTemplate,
  useSaveTemplate,
  useTemplates,
  type AnsweredBy,
  type AppraisalType,
  type SectionKind,
  type Template,
  type TemplateSection,
} from '../api';
import { PageHeader, PerformanceNav } from '../components';

type Draft = Omit<Template, 'id' | 'appraisal_type_label' | 'in_use'> & { id?: string };

const blankSection = (kind: SectionKind = 'competencies'): TemplateSection => ({
  title: '',
  kind,
  weight: 0,
  answered_by: kind === 'potential' ? 'supervisor' : 'all',
  include_job_kpis: false,
  items: kind === 'potential' ? [{ group: '', title: '', weight: 0, options: [{ label: '', value: 1 }] }] : [],
});

const blank = (): Draft => ({
  name: '',
  appraisal_type: 'probation',
  heading: '',
  subtitle: '',
  period_months: 3,
  self_weight: 0,
  supervisor_weight: 100,
  peer_weight: 0,
  is_active: true,
  sections: [blankSection()],
});

const move = <T,>(arr: T[], i: number, d: number) => {
  const next = [...arr];
  const j = i + d;
  if (j < 0 || j >= next.length) return arr;
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

function TemplateEditor({ open, onOpenChange, initial }: { open: boolean; onOpenChange: (o: boolean) => void; initial: Draft | null }) {
  const save = useSaveTemplate();
  const [t, setT] = useState<Draft>(blank());
  useEffect(() => {
    if (open) setT(initial ? JSON.parse(JSON.stringify(initial)) : blank());
  }, [open, initial]);

  const setSec = (i: number, patch: Partial<TemplateSection>) =>
    setT(p => ({ ...p, sections: p.sections.map((s, k) => (k === i ? { ...s, ...patch } : s)) }));
  const setItem = (si: number, ii: number, patch: any) =>
    setSec(si, { items: t.sections[si].items.map((it, k) => (k === ii ? { ...it, ...patch } : it)) });

  const ratedWeight = t.sections.filter(s => s.kind === 'competencies' || s.kind === 'goals').reduce((a, s) => a + Number(s.weight || 0), 0);

  const submit = async () => {
    if (!t.name.trim()) return toast.error('Give the template a name.');
    if (!t.sections.some(s => (s.kind === 'competencies' && (s.items.length || s.include_job_kpis)) || s.kind === 'goals'))
      return toast.error('Add at least one competencies or goals section.');
    if (t.sections.some(s => !s.title.trim())) return toast.error('Every section needs a title.');
    try {
      await save.mutateAsync({
        ...t,
        sections: t.sections.map(s => ({
          ...s,
          items: s.items
            .filter(i => i.title.trim())
            .map(i => ({ ...i, options: s.kind === 'potential' ? i.options.filter(o => o.label.trim()) : [] })),
        })),
      } as any);
      toast.success('Template saved. Appraisals already activated keep their own copy.');
      onOpenChange(false);
    } catch (e) {
      toast.error(perfError(e, 'Could not save the template'));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[900px] max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t.id ? 'Edit template' : 'New appraisal template'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-5">
          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label>Name *</Label>
              <Input value={t.name} onChange={e => setT({ ...t, name: e.target.value })} placeholder="e.g. Probation Appraisal" />
            </div>
            <div className="space-y-1.5">
              <Label>Kind</Label>
              <Select value={t.appraisal_type} onValueChange={v => setT({ ...t, appraisal_type: v as AppraisalType })}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(TYPE_LABEL).map(([k, v]) => (
                    <SelectItem key={k} value={k}>
                      {v}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Form heading (printed)</Label>
              <Input value={t.heading} onChange={e => setT({ ...t, heading: e.target.value })} placeholder="INTRODUCTORY PERFORMANCE ASSESSMENT" />
            </div>
            <div className="space-y-1.5">
              <Label>Sub-heading (printed)</Label>
              <Input value={t.subtitle} onChange={e => setT({ ...t, subtitle: e.target.value })} placeholder="To be completed within the first 90 days of employment" />
            </div>
            <div className="space-y-1.5">
              <Label>Default period (months)</Label>
              <Input type="number" min={1} value={t.period_months} onChange={e => setT({ ...t, period_months: Number(e.target.value) })} />
            </div>
            <label className="flex items-center gap-2 text-sm self-end pb-2">
              <Switch checked={t.is_active} onCheckedChange={v => setT({ ...t, is_active: v })} /> Active (can be used for new appraisals)
            </label>
          </div>

          <div className="rounded-lg border p-3 space-y-2">
            <p className="text-sm font-medium">Final rating — weight of each evaluator type (%)</p>
            <div className="grid grid-cols-3 gap-3">
              {(['supervisor_weight', 'peer_weight', 'self_weight'] as const).map(k => (
                <div key={k} className="space-y-1">
                  <Label className="text-xs">{k === 'supervisor_weight' ? 'Supervisor' : k === 'peer_weight' ? 'Peers (averaged)' : 'Self'}</Label>
                  <Input type="number" min={0} value={t[k]} onChange={e => setT({ ...t, [k]: e.target.value })} />
                </div>
              ))}
            </div>
            <p className="text-xs text-gray-500">On AHNi&apos;s probation form the final rating equals the supervisor&apos;s, so self is 0 there.</p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">
                Sections <span className="text-gray-500 font-normal">(rated section weights total {ratedWeight})</span>
              </p>
              <Button size="sm" variant="outline" onClick={() => setT({ ...t, sections: [...t.sections, blankSection()] })}>
                <Plus className="h-4 w-4 mr-1" /> Add section
              </Button>
            </div>
            {t.sections.map((s, si) => (
              <div key={si} className="rounded-lg border p-3 space-y-3">
                <div className="grid gap-2 md:grid-cols-[1.5fr_1fr_90px_1fr_auto] items-end">
                  <div className="space-y-1">
                    <Label className="text-xs">Section title *</Label>
                    <Input value={s.title} onChange={e => setSec(si, { title: e.target.value })} placeholder="PERFORMANCE INDICATORS" />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Type</Label>
                    <Select
                      value={s.kind}
                      onValueChange={v => setSec(si, { ...blankSection(v as SectionKind), title: s.title, weight: s.weight })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(KIND_LABEL).map(([k, v]) => (
                          <SelectItem key={k} value={k}>
                            {v}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Weight</Label>
                    <Input
                      type="number"
                      min={0}
                      disabled={s.kind === 'questions' || s.kind === 'potential'}
                      value={s.weight}
                      onChange={e => setSec(si, { weight: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label className="text-xs">Answered by</Label>
                    <Select value={s.answered_by} onValueChange={v => setSec(si, { answered_by: v as AnsweredBy })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(ANSWERED_LABEL).map(([k, v]) => (
                          <SelectItem key={k} value={k}>
                            {v}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex gap-1">
                    <Button size="icon" variant="ghost" aria-label="Move up" onClick={() => setT({ ...t, sections: move(t.sections, si, -1) })}>
                      <ArrowUp className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" aria-label="Move down" onClick={() => setT({ ...t, sections: move(t.sections, si, 1) })}>
                      <ArrowDown className="h-4 w-4" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="text-red-600"
                      aria-label="Remove section"
                      onClick={() => setT({ ...t, sections: t.sections.filter((_, k) => k !== si) })}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>

                {s.kind === 'competencies' && (
                  <label className="flex items-center gap-2 text-xs text-gray-600">
                    <Checkbox checked={s.include_job_kpis} onCheckedChange={v => setSec(si, { include_job_kpis: !!v })} /> Also add the KPIs set up for
                    the employee&apos;s job title
                  </label>
                )}
                {s.kind === 'goals' && (
                  <p className="text-xs text-gray-500">
                    The employee&apos;s goals for the period (from Goal Setting) are used, weighted by each goal&apos;s weight. The items below are used
                    only when the employee has no goals.
                  </p>
                )}

                <div className="space-y-2">
                  {s.items.map((it, ii) => (
                    <div key={ii} className="rounded-md bg-gray-50 p-2 space-y-2">
                      <div className="grid gap-2 md:grid-cols-[1fr_1.6fr_90px_auto] items-center">
                        {s.kind === 'competencies' ? (
                          <Input value={it.group} onChange={e => setItem(si, ii, { group: e.target.value })} placeholder="Group (e.g. PERFORMANCE INDICATORS)" />
                        ) : (
                          <span className="hidden md:block" />
                        )}
                        <Input
                          value={it.title}
                          onChange={e => setItem(si, ii, { title: e.target.value })}
                          placeholder={s.kind === 'questions' || s.kind === 'potential' ? 'Question' : 'Competency / item'}
                        />
                        <Input
                          type="number"
                          min={0}
                          disabled={s.kind === 'questions' || s.kind === 'potential'}
                          value={it.weight}
                          onChange={e => setItem(si, ii, { weight: e.target.value })}
                          aria-label="Item weight"
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Remove item"
                          onClick={() => setSec(si, { items: s.items.filter((_, k) => k !== ii) })}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      {s.kind === 'potential' && (
                        <div className="space-y-1 pl-2">
                          <p className="text-xs text-gray-500">Answers and their rating</p>
                          {it.options.map((o, oi) => (
                            <div key={oi} className="grid grid-cols-[1fr_80px_auto] gap-2">
                              <Input
                                value={o.label}
                                onChange={e => setItem(si, ii, { options: it.options.map((x, k) => (k === oi ? { ...x, label: e.target.value } : x)) })}
                                placeholder="e.g. Capable of attaining the next level"
                              />
                              <Input
                                type="number"
                                value={o.value}
                                onChange={e =>
                                  setItem(si, ii, { options: it.options.map((x, k) => (k === oi ? { ...x, value: Number(e.target.value) } : x)) })
                                }
                                aria-label="Answer rating"
                              />
                              <Button
                                size="icon"
                                variant="ghost"
                                aria-label="Remove answer"
                                onClick={() => setItem(si, ii, { options: it.options.filter((_, k) => k !== oi) })}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => setItem(si, ii, { options: [...it.options, { label: '', value: it.options.length + 1 }] })}
                          >
                            <Plus className="h-4 w-4 mr-1" /> Add answer
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setSec(si, {
                        items: [
                          ...s.items,
                          { group: s.items[s.items.length - 1]?.group ?? '', title: '', weight: 0, options: s.kind === 'potential' ? [{ label: '', value: 1 }] : [] },
                        ],
                      })
                    }
                  >
                    <Plus className="h-4 w-4 mr-1" /> Add {s.kind === 'questions' || s.kind === 'potential' ? 'question' : 'item'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={save.isPending}>
            {save.isPending ? 'Saving…' : 'Save template'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function TemplatesPage() {
  const { data: templates = [], isLoading } = useTemplates();
  const del = useDeleteTemplate();
  const [editing, setEditing] = useState<Draft | null>(null);
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState<Template | null>(null);

  const edit = (t: Template | null, copy = false) => {
    if (!t) setEditing(null);
    else {
      const { appraisal_type_label, in_use, ...rest } = t;
      setEditing(copy ? { ...rest, id: undefined, name: `${t.name} (copy)` } : rest);
    }
    setOpen(true);
  };

  return (
    <div className="space-y-6">
      <PerformanceNav />
      <PageHeader
        title="Appraisal Templates"
        subtitle="The form each kind of appraisal uses: weighted sections of competencies, goals, questions and potential assessment."
      >
        <Button onClick={() => edit(null)}>
          <Plus className="h-4 w-4 mr-1" /> New template
        </Button>
      </PageHeader>

      {isLoading && <p className="text-sm text-gray-500">Loading…</p>}
      <div className="grid gap-4 lg:grid-cols-2">
        {templates.map(t => (
          <Card key={t.id} className="space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-gray-900">{t.name}</h2>
                <p className="text-sm text-gray-500">
                  {t.appraisal_type_label} · {t.period_months} month(s)
                </p>
              </div>
              <Badge
                variant="default"
                className={cn('p-1 rounded-lg shadow-none hover:bg-inherit', t.is_active ? 'bg-green-50 text-green-500' : 'bg-gray-100 text-gray-600')}
              >
                {t.is_active ? 'Active' : 'Inactive'}
              </Badge>
            </div>
            {t.subtitle && <p className="text-sm italic text-gray-600">{t.subtitle}</p>}
            <ul className="text-sm space-y-1">
              {t.sections.map(s => (
                <li key={s.id} className="flex justify-between gap-2">
                  <span>
                    {s.title} <span className="text-xs text-gray-500">· {KIND_LABEL[s.kind].split(' (')[0]} · {ANSWERED_LABEL[s.answered_by]}</span>
                  </span>
                  <span className="text-gray-500 whitespace-nowrap">
                    {s.kind === 'competencies' || s.kind === 'goals' ? `Weight ${Number(s.weight)}` : ''} · {s.items.length} item(s)
                  </span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-gray-500">
              Final rating: supervisor {Number(t.supervisor_weight)}% · peers {Number(t.peer_weight)}% · self {Number(t.self_weight)}%
            </p>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" variant="outline" onClick={() => edit(t)}>
                <EditIcon /> Edit
              </Button>
              <Button size="sm" variant="outline" onClick={() => edit(t, true)}>
                <Copy className="h-4 w-4 mr-1" /> Duplicate
              </Button>
              {!t.in_use && (
                <Button size="sm" variant="outline" className="text-red-600" onClick={() => setDeleting(t)}>
                  <Trash2 className="h-4 w-4 mr-1" /> Delete
                </Button>
              )}
            </div>
          </Card>
        ))}
      </div>

      <TemplateEditor open={open} onOpenChange={setOpen} initial={editing} />
      <ConfirmationDialog
        open={!!deleting}
        title="Delete this template?"
        description={`"${deleting?.name}" isn't used by any appraisal and will be removed.`}
        loading={del.isPending}
        onCancel={() => setDeleting(null)}
        onOk={async () => {
          try {
            await del.mutateAsync(deleting!.id);
            toast.success('Template deleted');
          } catch (e) {
            toast.error(perfError(e));
          } finally {
            setDeleting(null);
          }
        }}
      />
    </div>
  );
}
