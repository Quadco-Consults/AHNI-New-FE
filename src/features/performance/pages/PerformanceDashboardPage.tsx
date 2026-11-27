'use client';

import Link from 'next/link';
import { AlertTriangle, ClipboardCheck, FileCog, PlayCircle, UserCheck } from 'lucide-react';

import Card from '@/components/Card';
import { Button } from '@/components/ui/button';
import { TYPE_LABEL, fmtDate, periodLabel, useAppraisals, usePerformanceSummary } from '../api';
import { PageHeader, PerformanceNav, StatusBadge } from '../components';

function Stat({ label, value, icon: Icon, tone, href }: { label: string; value: number | string; icon: any; tone: string; href?: string }) {
  const body = (
    <Card className="p-4 h-full hover:shadow-md transition-shadow">
      <div className="flex items-center justify-between">
        <p className="text-sm text-gray-600">{label}</p>
        <span className={`p-2 rounded-lg ${tone}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2 text-3xl font-bold text-gray-900 tabular-nums">{value}</p>
    </Card>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

export default function PerformanceDashboardPage() {
  const { data: s } = usePerformanceSummary();
  const { data: mine } = useAppraisals({ scope: 'mine', size: 20 });
  const { data: todo } = useAppraisals({ scope: 'evaluate', size: 20 });
  const actionable = [
    ...(mine?.results ?? []).filter(a => a.can.evaluate).map(a => ({ a, what: 'Complete your self evaluation' })),
    ...(todo?.results ?? [])
      .filter(a => a.can.evaluate || a.can.finalize)
      .map(a => ({
        a,
        what: a.can.evaluate ? `Evaluate ${a.employee.name}` : `Finalise ${a.employee.name}'s appraisal`,
      })),
  ];

  return (
    <div className="space-y-6">
      <PerformanceNav />
      <PageHeader
        title="Performance"
        subtitle="Introductory (probation) appraisals for new staff and 360 performance appraisals: self, supervisor and peer evaluations."
      />

      <div className="grid gap-4 grid-cols-2 lg:grid-cols-4">
        <Stat label="My pending self evaluations" value={s?.my_pending_self ?? 0} icon={ClipboardCheck} tone="bg-blue-50 text-blue-500" href="/dashboard/performance/my-reviews" />
        <Stat label="Evaluations I must do" value={s?.my_pending_evaluations ?? 0} icon={UserCheck} tone="bg-yellow-50 text-yellow-600" href="/dashboard/performance/evaluations" />
        <Stat
          label="Appraisals in progress"
          value={(s?.by_status.activated ?? 0) + (s?.by_status.in_progress ?? 0)}
          icon={PlayCircle}
          tone="bg-purple-50 text-purple-500"
          href={s?.is_hr ? '/dashboard/performance/reviews' : undefined}
        />
        <Stat label="Overdue" value={s?.overdue ?? 0} icon={AlertTriangle} tone="bg-red-50 text-red-500" href={s?.is_hr ? '/dashboard/performance/reviews' : undefined} />
      </div>

      {s?.is_hr && (
        <Card className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
          {(['inactive', 'activated', 'in_progress', 'completed'] as const).map(k => (
            <div key={k}>
              <p className="text-xs text-gray-500 capitalize">{k.replace('_', ' ')}</p>
              <p className="text-xl font-semibold tabular-nums">{s.by_status[k] ?? 0}</p>
            </div>
          ))}
          {(['probation', '360', 'promotion'] as const).map(k => (
            <div key={k}>
              <p className="text-xs text-gray-500">{TYPE_LABEL[k]}</p>
              <p className="text-xl font-semibold tabular-nums">{s.by_type[k] ?? 0}</p>
            </div>
          ))}
        </Card>
      )}

      <Card className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900">Action required</h2>
          {s?.is_hr && (
            <Link href="/dashboard/performance/templates">
              <Button variant="outline" size="sm">
                <FileCog className="h-4 w-4 mr-1" /> Templates ({s.templates})
              </Button>
            </Link>
          )}
        </div>
        {actionable.length === 0 ? (
          <p className="text-sm text-gray-500">Nothing waiting for you.</p>
        ) : (
          <div className="divide-y">
            {actionable.map(({ a, what }) => (
              <div key={`${a.id}-${what}`} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="text-sm font-medium text-gray-900">{what}</p>
                  <p className="text-xs text-gray-500">
                    {a.cycle_name} · {periodLabel(a)} · due {fmtDate(a.due_date)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={a.status} label={a.status_label} />
                  <Link href={`/dashboard/performance/reviews/${a.id}`}>
                    <Button size="sm">Open</Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
