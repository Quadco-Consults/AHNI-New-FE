/**
 * Export helpers for the Time Management reports and analytics pages.
 *
 * Each report is built once as a set of sections (summary figures + tables)
 * from the timesheets the page already has (real API data), then written as:
 *  - PDF   – AHNI-branded (AhniPdf), landscape for the wide tables
 *  - Excel – .xlsx workbook, one sheet per section (xlsx)
 *  - CSV   – the sections one after another in a single .csv file
 */

import * as XLSX from 'xlsx';
import { format, parseISO } from 'date-fns';
import { toast } from 'sonner';
import type { Timesheet, TimeEntry } from '../../shared/types';
import { AhniPdf } from '@/utils/ahniPdf';
import { downloadBlob } from '@/utils/pdfDownloader';

export type ReportKind = 'employee' | 'project' | 'attendance';
export type ExportFormat = 'pdf' | 'excel' | 'csv';

/** Filters shown on the report (already applied to the timesheets). */
export interface ReportFilters {
  employee?: string;
  period?: string;
}

interface Section {
  title: string;
  head: string[];
  rows: (string | number)[][];
  /** Column alignment / width hints for the PDF table. */
  columnStyles?: Record<number, Record<string, unknown>>;
}

interface Report {
  title: string;
  code: string;
  stats: [string, string | number][];
  sections: Section[];
}

// ---------------------------------------------------------------- helpers

const d = (iso?: string) => {
  if (!iso) return '-';
  try {
    return format(parseISO(iso), 'dd MMM yyyy');
  } catch {
    return iso;
  }
};
const h = (n: number) => n.toFixed(2);
const pct = (n: number) => `${n.toFixed(1)}%`;
const RIGHT = { halign: 'right' };

/** Hours on an entry: its duration, or the from/to span. */
export function entryHours(e: TimeEntry): number {
  if (typeof e.duration === 'number') return e.duration;
  if (e.startTime && e.endTime) {
    const [sh, sm] = e.startTime.split(':').map(Number);
    const [eh, em] = e.endTime.split(':').map(Number);
    const mins = eh * 60 + em - (sh * 60 + sm);
    return mins > 0 ? mins / 60 : 0;
  }
  return 0;
}

const activityOf = (e: TimeEntry) => e.activityName || e.customActivity || 'Unknown Activity';

/**
 * Format timesheet data for export
 */
export function formatTimesheetForExport(timesheet: Timesheet): Record<string, any> {
  return {
    'Employee': timesheet.employeeName || 'Unknown',
    'Period': `${format(parseISO(timesheet.startDate), 'MMM dd, yyyy')} - ${format(parseISO(timesheet.endDate), 'MMM dd, yyyy')}`,
    'Total Hours': timesheet.totalHours.toFixed(2),
    'Entries': timesheet.entries.length,
    'Status': timesheet.status.toUpperCase(),
    'Submitted': timesheet.submittedAt ? format(parseISO(timesheet.submittedAt), 'MMM dd, yyyy') : '-',
    'Approved By': timesheet.approvedBy || '-',
    'Approved Date': timesheet.approvedAt ? format(parseISO(timesheet.approvedAt), 'MMM dd, yyyy') : '-',
  };
}

/**
 * Format time entry data for export
 */
export function formatEntryForExport(entry: TimeEntry): Record<string, any> {
  return {
    'Date': format(parseISO(entry.date), 'MMM dd, yyyy'),
    'Project': entry.projectName || 'Unknown',
    'Activity': activityOf(entry),
    'Duration (hours)': entryHours(entry).toFixed(2),
    'Start Time': entry.startTime || '-',
    'End Time': entry.endTime || '-',
    'Comment': entry.comment || '-',
  };
}

/**
 * Generate report summary statistics
 */
export function generateReportSummary(timesheets: Timesheet[]): string {
  const totalHours = timesheets.reduce((sum, ts) => sum + ts.totalHours, 0);
  const avgHours = timesheets.length > 0 ? totalHours / timesheets.length : 0;
  const approvedCount = timesheets.filter(ts => ts.status === 'approved').length;
  const approvalRate = timesheets.length > 0 ? (approvedCount / timesheets.length) * 100 : 0;

  return `
Report Summary:
--------------
Total Timesheets: ${timesheets.length}
Total Hours: ${totalHours.toFixed(2)}
Average Hours: ${avgHours.toFixed(2)}
Approved: ${approvedCount} (${approvalRate.toFixed(1)}%)
Generated: ${format(new Date(), 'MMM dd, yyyy HH:mm')}
  `.trim();
}

// ---------------------------------------------------------------- sections

function timesheetSection(timesheets: Timesheet[]): Section {
  return {
    title: 'Timesheets',
    head: ['Employee', 'Department', 'Period', 'Total Hours', 'Entries', 'Status', 'Submitted', 'Approved By', 'Approved Date'],
    rows: timesheets.map(ts => [
      ts.employeeName || 'Unknown',
      ts.employeeDepartment || '-',
      `${d(ts.startDate)} - ${d(ts.endDate)}`,
      h(ts.totalHours),
      ts.entries.length,
      ts.status.toUpperCase(),
      d(ts.submittedAt),
      ts.approvedBy || '-',
      d(ts.approvedAt),
    ]),
    columnStyles: { 3: RIGHT, 4: RIGHT },
  };
}

function projectSections(timesheets: Timesheet[]): { stats: Report['stats']; sections: Section[] } {
  const owner = new Map(timesheets.map(t => [t.id, t.employeeName || 'Unknown']));
  const entries = timesheets.flatMap(t => t.entries);
  const projects = new Map<string, { name: string; hours: number; entries: number; activities: Map<string, { hours: number; entries: number }> }>();
  entries.forEach(e => {
    const p = projects.get(e.projectId) ?? { name: e.projectName || 'Unknown Project', hours: 0, entries: 0, activities: new Map() };
    const hrs = entryHours(e);
    p.hours += hrs;
    p.entries += 1;
    const a = p.activities.get(activityOf(e)) ?? { hours: 0, entries: 0 };
    a.hours += hrs;
    a.entries += 1;
    p.activities.set(activityOf(e), a);
    projects.set(e.projectId, p);
  });
  const list = [...projects.values()].sort((a, b) => b.hours - a.hours);
  const total = list.reduce((s, p) => s + p.hours, 0);
  const share = (n: number) => (total > 0 ? pct((n / total) * 100) : '0.0%');

  const byProject: Section = {
    title: 'Hours by project and activity',
    head: ['Project', 'Activity', 'Hours', 'Entries', 'Share of total'],
    rows: list.flatMap(p => [
      [p.name, 'All activities', h(p.hours), p.entries, share(p.hours)],
      ...[...p.activities.entries()]
        .sort((a, b) => b[1].hours - a[1].hours)
        .map(([name, a]) => ['', name, h(a.hours), a.entries, share(a.hours)]),
    ]),
    columnStyles: { 2: RIGHT, 3: RIGHT, 4: RIGHT },
  };
  const detail: Section = {
    title: 'Time entries',
    head: ['Date', 'Employee', 'Project', 'Activity', 'Hours', 'Start', 'End', 'Comment'],
    rows: [...entries]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(e => [
        d(e.date),
        owner.get(e.timesheetId) || '-',
        e.projectName || 'Unknown',
        activityOf(e),
        h(entryHours(e)),
        e.startTime || '-',
        e.endTime || '-',
        e.comment || '-',
      ]),
    columnStyles: { 4: RIGHT, 7: { cellWidth: 70 } },
  };
  return {
    stats: [
      ['Projects', list.length],
      ['Activities', list.reduce((s, p) => s + p.activities.size, 0)],
      ['Time entries', entries.length],
      ['Total hours', h(total)],
    ],
    sections: [byProject, detail],
  };
}

function attendanceSection(timesheets: Timesheet[]): Section {
  const map = new Map<string, { name: string; total: number; draft: number; submitted: number; approved: number; rejected: number; hours: number }>();
  timesheets.forEach(ts => {
    const r = map.get(ts.employeeId) ?? { name: ts.employeeName || 'Unknown', total: 0, draft: 0, submitted: 0, approved: 0, rejected: 0, hours: 0 };
    r.total += 1;
    r.hours += ts.totalHours;
    r[ts.status] += 1;
    map.set(ts.employeeId, r);
  });
  return {
    title: 'Attendance by employee',
    head: ['Employee', 'Timesheets', 'Draft', 'Submitted', 'Approved', 'Rejected', 'Total Hours', 'Avg Hours', 'Submission Rate', 'Approval Rate'],
    rows: [...map.values()]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(r => {
        const sent = r.submitted + r.approved + r.rejected;
        return [
          r.name,
          r.total,
          r.draft,
          r.submitted,
          r.approved,
          r.rejected,
          h(r.hours),
          h(r.total ? r.hours / r.total : 0),
          pct(r.total ? (sent / r.total) * 100 : 0),
          pct(sent ? (r.approved / sent) * 100 : 0),
        ];
      }),
    columnStyles: Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => [i, RIGHT])),
  };
}

function timesheetStats(timesheets: Timesheet[]): Report['stats'] {
  const total = timesheets.reduce((s, t) => s + t.totalHours, 0);
  const approved = timesheets.filter(t => t.status === 'approved').length;
  return [
    ['Timesheets', timesheets.length],
    ['Employees', new Set(timesheets.map(t => t.employeeId)).size],
    ['Total hours', h(total)],
    ['Average hours', h(timesheets.length ? total / timesheets.length : 0)],
    ['Approved', `${approved} (${pct(timesheets.length ? (approved / timesheets.length) * 100 : 0)})`],
  ];
}

function buildReport(kind: ReportKind, timesheets: Timesheet[]): Report {
  if (kind === 'project') {
    const p = projectSections(timesheets);
    return { title: 'Project Time Report', code: 'TPR', ...p };
  }
  if (kind === 'attendance') {
    return {
      title: 'Attendance Summary Report',
      code: 'TAR',
      stats: timesheetStats(timesheets),
      sections: [attendanceSection(timesheets)],
    };
  }
  return {
    title: 'Employee Timesheet Report',
    code: 'TER',
    stats: timesheetStats(timesheets),
    sections: [timesheetSection(timesheets)],
  };
}

/** Analytics: utilisation, status breakdown, weekly trend, time by project and activity. */
function buildAnalytics(timesheets: Timesheet[], expectedWeeklyHours = 40): Report {
  const total = timesheets.reduce((s, t) => s + t.totalHours, 0);
  const n = timesheets.length;
  const avg = n ? total / n : 0;
  const count = (s: Timesheet['status']) => timesheets.filter(t => t.status === s).length;
  const entries = timesheets.flatMap(t => t.entries);

  const byWeek = new Map<string, { hours: number; sheets: number }>();
  timesheets.forEach(t => {
    const w = byWeek.get(t.startDate) ?? { hours: 0, sheets: 0 };
    w.hours += t.totalHours;
    w.sheets += 1;
    byWeek.set(t.startDate, w);
  });

  const group = (key: (e: TimeEntry) => string) => {
    const m = new Map<string, { hours: number; entries: number }>();
    entries.forEach(e => {
      const g = m.get(key(e)) ?? { hours: 0, entries: 0 };
      g.hours += entryHours(e);
      g.entries += 1;
      m.set(key(e), g);
    });
    const sum = [...m.values()].reduce((s, g) => s + g.hours, 0);
    return [...m.entries()]
      .sort((a, b) => b[1].hours - a[1].hours)
      .map(([name, g]) => [name, h(g.hours), g.entries, sum ? pct((g.hours / sum) * 100) : '0.0%']);
  };

  return {
    title: 'Timesheet Analytics Report',
    code: 'TAN',
    stats: [
      ['Timesheets', n],
      ['Total entries', entries.length],
      ['Unique projects', new Set(entries.map(e => e.projectId)).size],
      ['Total hours', h(total)],
      ['Utilisation', `${pct((avg / expectedWeeklyHours) * 100)} (${avg.toFixed(1)}h / ${expectedWeeklyHours}h)`],
    ],
    sections: [
      {
        title: 'Timesheet status',
        head: ['Status', 'Timesheets', 'Share'],
        rows: (['approved', 'submitted', 'draft', 'rejected'] as const).map(s => [
          s.toUpperCase(),
          count(s),
          n ? pct((count(s) / n) * 100) : '0.0%',
        ]),
        columnStyles: { 1: RIGHT, 2: RIGHT },
      },
      {
        title: 'Hours trend by period',
        head: ['Period starting', 'Timesheets', 'Total Hours', 'Avg Hours'],
        rows: [...byWeek.entries()]
          .sort((a, b) => a[0].localeCompare(b[0]))
          .map(([start, w]) => [d(start), w.sheets, h(w.hours), h(w.sheets ? w.hours / w.sheets : 0)]),
        columnStyles: { 1: RIGHT, 2: RIGHT, 3: RIGHT },
      },
      {
        title: 'Time by project',
        head: ['Project', 'Hours', 'Entries', 'Share'],
        rows: group(e => e.projectName || 'Unknown Project'),
        columnStyles: { 1: RIGHT, 2: RIGHT, 3: RIGHT },
      },
      {
        title: 'Time by activity',
        head: ['Activity', 'Hours', 'Entries', 'Share'],
        rows: group(activityOf),
        columnStyles: { 1: RIGHT, 2: RIGHT, 3: RIGHT },
      },
    ],
  };
}

// ---------------------------------------------------------------- writers

const filterPairs = (filters: ReportFilters): [string, string][] => [
  ['Employee', filters.employee || 'All employees'],
  ['Period', filters.period || 'All time'],
  ['Generated', format(new Date(), 'dd MMM yyyy HH:mm')],
];

async function writePdf(report: Report, filters: ReportFilters, filename: string) {
  const wide = report.sections.some(s => s.head.length > 6);
  const pdf = await AhniPdf.create({
    title: report.title,
    ref: `${report.code}/${format(new Date(), 'yyyyMMdd')}`,
    orientation: wide ? 'landscape' : 'portrait',
  });
  pdf.details(filterPairs(filters), 3);
  pdf.heading('Summary');
  pdf.stats(report.stats);
  report.sections.forEach(s => {
    pdf.heading(s.title);
    pdf.table(
      s.head,
      s.rows.length ? s.rows : [[{ content: 'No records', colSpan: s.head.length }]],
      s.columnStyles,
      s.head.length > 6 ? 8 : 9
    );
  });
  pdf.save(filename);
}

function writeExcel(report: Report, filters: ReportFilters, filename: string) {
  const wb = XLSX.utils.book_new();
  const info = XLSX.utils.aoa_to_sheet([
    ['Achieving Health Nigeria Initiative'],
    [report.title],
    [],
    ...filterPairs(filters),
    [],
    ...report.stats,
  ]);
  info['!cols'] = [{ wch: 22 }, { wch: 40 }];
  XLSX.utils.book_append_sheet(wb, info, 'Summary');
  report.sections.forEach(s => {
    const ws = XLSX.utils.aoa_to_sheet([s.head, ...s.rows]);
    ws['!cols'] = s.head.map(col => ({ wch: Math.max(12, col.length + 2) }));
    XLSX.utils.book_append_sheet(wb, ws, s.title.slice(0, 31));
  });
  const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  downloadBlob(
    new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }),
    filename
  );
}

function writeCsv(report: Report, filters: ReportFilters, filename: string) {
  const esc = (v: string | number) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const line = (r: (string | number)[]) => r.map(esc).join(',');
  const parts: string[] = [
    line([report.title]),
    ...filterPairs(filters).map(line),
    '',
    ...report.stats.map(line),
  ];
  report.sections.forEach(s => {
    parts.push('', line([s.title]), line(s.head), ...s.rows.map(line));
  });
  // BOM so Excel opens the UTF-8 file correctly
  downloadBlob(new Blob(['﻿' + parts.join('\n')], { type: 'text/csv;charset=utf-8' }), filename);
}

async function write(report: Report, exportFormat: ExportFormat, filters: ReportFilters, baseFilename: string) {
  const ext = exportFormat === 'pdf' ? 'pdf' : exportFormat === 'excel' ? 'xlsx' : 'csv';
  const filename = `${baseFilename}-${format(new Date(), 'yyyy-MM-dd-HHmm')}.${ext}`;
  try {
    if (exportFormat === 'pdf') await writePdf(report, filters, filename);
    else if (exportFormat === 'excel') writeExcel(report, filters, filename);
    else writeCsv(report, filters, filename);
    toast.success(`Downloaded ${filename}`);
  } catch (err) {
    console.error('Export failed:', err);
    toast.error(`Could not export the ${exportFormat.toUpperCase()} file`);
  }
}

// ---------------------------------------------------------------- public API

/**
 * Export one of the Reports page tabs (employee / project / attendance)
 * built from the timesheets currently shown.
 */
export async function exportReport(
  kind: ReportKind,
  timesheets: Timesheet[],
  exportFormat: ExportFormat,
  baseFilename: string,
  filters: ReportFilters = {}
): Promise<void> {
  if (timesheets.length === 0) {
    toast.error('No data to export');
    return;
  }
  await write(buildReport(kind, timesheets), exportFormat, filters, baseFilename);
}

/** Export the Analytics dashboard figures. */
export async function exportAnalytics(
  timesheets: Timesheet[],
  exportFormat: ExportFormat,
  filters: ReportFilters = {},
  expectedWeeklyHours = 40
): Promise<void> {
  if (timesheets.length === 0) {
    toast.error('No data to export');
    return;
  }
  await write(buildAnalytics(timesheets, expectedWeeklyHours), exportFormat, filters, 'timesheet-analytics-report');
}
