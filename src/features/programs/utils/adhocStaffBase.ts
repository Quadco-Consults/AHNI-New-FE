/**
 * The Adhoc Staff Database is reachable from HR (/dashboard/hr/adhoc/staff) and from Programs
 * (/dashboard/programs/adhoc-database). Links stay within whichever section the user is in.
 */
export function adhocStaffBase(pathname?: string | null) {
  const p = pathname ?? (typeof window !== "undefined" ? window.location.pathname : "");
  return p.startsWith("/dashboard/programs") ? "/dashboard/programs/adhoc-database" : "/dashboard/hr/adhoc/staff";
}
