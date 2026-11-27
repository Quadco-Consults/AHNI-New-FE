'use client';

import { useState } from 'react';

/** Client-side paging for DataTable: returns the visible slice plus the `pagination` prop. */
export function usePaged<T>(rows: T[], pageSize = 10) {
  const [page, setPage] = useState(1);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  // Filters can shrink the list; never point past the last page.
  const current = Math.min(page, pageCount);
  return {
    pageRows: rows.slice((current - 1) * pageSize, current * pageSize),
    pagination: { total: rows.length, pageSize, page: current, onChange: (p: number) => setPage(p) },
  };
}
