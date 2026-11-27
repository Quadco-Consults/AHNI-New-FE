/**
 * Route → field-help map registry for the ⓘ InfoTips (see components/ui/field-help-context.tsx).
 * The longest matching prefix wins. Each map is code-split and loaded only on its pages.
 */

import type { InfoContent } from '@/components/ui/info-tip';

type HelpMap = Record<string, InfoContent>;

/** A module's own help wins; common fields (location, FCO, salary...) fall back to the general map. */
const withGeneral = (load: () => Promise<HelpMap>) => () =>
  Promise.all([load(), import('./general').then(m => m.generalHelp as HelpMap)]).then(([own, general]) => ({ ...general, ...own }));

export const fieldHelpRegistry: { prefix: string; load: () => Promise<HelpMap> }[] = [
  // Dashboard modules
  { prefix: '/dashboard/hr', load: withGeneral(() => import('./hr').then(m => m.hrHelp)) },
  { prefix: '/dashboard/admin', load: withGeneral(() => import('./admin').then(m => m.adminHelp)) },
  { prefix: '/dashboard/programs', load: withGeneral(() => import('./programs').then(m => m.programsHelp)) },
  { prefix: '/dashboard/c-and-g', load: withGeneral(() => import('./contractsGrants').then(m => m.contractsGrantsHelp)) },
  { prefix: '/dashboard/finance', load: withGeneral(() => import('./finance').then(m => m.financeHelp)) },
  { prefix: '/dashboard/projects', load: withGeneral(() => import('./projects').then(m => m.projectsHelp)) },
  { prefix: '/dashboard/procurement', load: withGeneral(() => import('./procurement').then(m => m.procurementHelp)) },
  { prefix: '/dashboard/procurement-management', load: withGeneral(() => import('./procurement').then(m => m.procurementHelp)) },
  { prefix: '/procurement-management', load: withGeneral(() => import('./procurement').then(m => m.procurementHelp)) },
  // New Leave & Time Management modules pass help explicitly (leave.ts / timesheet.ts);
  // give them an empty map so the general fallback below never applies there.
  { prefix: '/dashboard/leave', load: async () => ({}) },
  { prefix: '/dashboard/time-management', load: async () => ({}) },
  // Everything else in the dashboard (users, authorization, modules, adhoc requisition, support, …)
  { prefix: '/dashboard', load: () => import('./general').then(m => m.generalHelp) },
  // Public portals
  { prefix: '/vendor-portal', load: () => import('./portals').then(m => m.portalsHelp) },
  { prefix: '/consultant-portal', load: () => import('./portals').then(m => m.portalsHelp) },
  { prefix: '/apply', load: () => import('./portals').then(m => m.portalsHelp) },
  { prefix: '/eoi', load: () => import('./portals').then(m => m.portalsHelp) },
  { prefix: '/rfq', load: () => import('./portals').then(m => m.portalsHelp) },
  { prefix: '/rfp', load: () => import('./portals').then(m => m.portalsHelp) },
  { prefix: '/jobs', load: () => import('./portals').then(m => m.portalsHelp) },
  { prefix: '/consultant-jobs', load: () => import('./portals').then(m => m.portalsHelp) },
  { prefix: '/adhoc-jobs', load: () => import('./portals').then(m => m.portalsHelp) },
  { prefix: '/preboarding', load: () => import('./portals').then(m => m.portalsHelp) },
];
