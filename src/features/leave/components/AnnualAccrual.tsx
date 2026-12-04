/**
 * Annual leave accrual (Manual 5.5.1): 26 workdays a year earned at 2.17 a month; only earned leave
 * can be taken (up to 5 days in advance with MD approval); up to 10 days carry over and must be used
 * by the end of the next calendar year.
 */
'use client';

import { format, parseISO } from 'date-fns';
import { formatDays } from '../lib/leaveEngine';
import type { ServerBalance } from '../store/leaveStore';

export function AnnualAccrual({ balance, compact = false }: { balance?: ServerBalance; compact?: boolean }) {
  if (!balance || (balance.accrued === undefined && !balance.carriedForward)) return null;
  const expires = balance.carriedForwardExpiresOn ? format(parseISO(balance.carriedForwardExpiresOn), 'dd MMM yyyy') : '';
  return (
    <dl className={`grid grid-cols-2 gap-x-3 gap-y-1 text-xs ${compact ? '' : 'mt-3 rounded-md bg-gray-50 px-3 py-2'}`}>
      {balance.accrued !== undefined && (
        <>
          <dt className="text-gray-500" title="Annual leave is earned at 2.17 workdays a month (5.5.1)">
            Earned so far
          </dt>
          <dd className="text-right tabular-nums text-gray-900">{formatDays(balance.accrued)}</dd>
        </>
      )}
      {balance.earnedAvailable !== undefined && (
        <>
          <dt className="text-gray-500" title="Only earned leave can be taken; up to 5 days in advance with the MD's approval (5.5.1)">
            Earned and available
          </dt>
          <dd className="text-right tabular-nums font-medium text-gray-900">{formatDays(Math.max(balance.earnedAvailable, 0))}</dd>
        </>
      )}
      {balance.carriedForward > 0 && (
        <p className="col-span-2 text-amber-800">
          Carried over {formatDays(balance.carriedForward)} day(s){expires ? `, expires ${expires}` : ''} (5.5.1)
        </p>
      )}
      {!compact && balance.accrued !== undefined && (
        <p className="col-span-2 text-gray-500">2.17 days are earned each month (5.5.1).</p>
      )}
    </dl>
  );
}
