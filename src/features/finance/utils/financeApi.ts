/**
 * Small helpers shared by the finance control screens: reading the server's message out of an
 * error, unwrapping the {status, data} envelope, the signed-in user, and naira amounts.
 */
import { getCurrentUser } from "@/utils/auth";

/** The server's own words for a failed request: {message}, {detail}, drf-standardized-errors
 *  ({errors: [{detail, attr}]}) or DRF field errors ({field: ["..."]}). */
export const apiMessage = (e: any, fallback = "The request failed."): string => {
  const d = e?.response?.data;
  if (!d) return e?.message || fallback;
  if (typeof d === "string") return d.length < 300 ? d : fallback;
  if (Array.isArray(d.errors) && d.errors.length) {
    const first = d.errors[0];
    const text = first?.detail || first?.message;
    if (text) return first?.attr && first.attr !== "non_field_errors" ? `${prettyField(first.attr)}: ${text}` : String(text);
  }
  if (d.message && typeof d.message === "string") return d.message;
  if (d.detail && typeof d.detail === "string") return d.detail;
  const fieldErrors = (d.errors && typeof d.errors === "object" && !Array.isArray(d.errors)) ? d.errors
    : (d.data && typeof d.data === "object" && !Array.isArray(d.data)) ? d.data : d;
  for (const [k, v] of Object.entries(fieldErrors || {})) {
    if (k === "status" || k === "type") continue;
    const text = Array.isArray(v) ? v[0] : v;
    if (typeof text === "string" && text) {
      return k === "non_field_errors" || k === "detail" ? text : `${prettyField(k)}: ${text}`;
    }
  }
  return fallback;
};

const prettyField = (k: string) => k.replace(/_id$/, "").replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/** Object from a response that may or may not be wrapped as {status, data}. */
export const unwrap = <T = any>(body: any): T => {
  if (body && typeof body === "object" && "data" in body && ("status" in body || "message" in body)) {
    return body.data as T;
  }
  return body as T;
};

/** Peel every {status, message, data} envelope (some actions are wrapped twice). */
export const unwrapAll = <T = any>(body: any): T => {
  let cur = body;
  for (let i = 0; i < 3; i++) {
    if (cur && typeof cur === "object" && !Array.isArray(cur) && "data" in cur && ("status" in cur || "message" in cur)
        && cur.data && typeof cur.data === "object") {
      cur = cur.data;
    } else break;
  }
  return cur as T;
};

/** The success message of an action response, from the innermost envelope that has one. */
export const okMessage = (body: any, fallback = "Done"): string => {
  const inner = body?.data;
  if (inner && typeof inner === "object" && typeof inner.message === "string" && inner.message) return inner.message;
  return (typeof body?.message === "string" && body.message) || fallback;
};

/** Rows from a list response: {data: {results}}, {results}, {data: []} or []. */
export const listRows = (body: any): any[] => {
  if (!body) return [];
  if (Array.isArray(body)) return body;
  if (Array.isArray(body.results)) return body.results;
  if (Array.isArray(body.data)) return body.data;
  if (Array.isArray(body.data?.results)) return body.data.results;
  return [];
};

export type Me = { id: string; name: string; isAdmin: boolean; inFinance: boolean };

/** The signed-in user (from the login response kept in local storage). */
export const getMe = (): Me => {
  const u: any = getCurrentUser() || {};
  const name = u.full_name || [u.first_name, u.last_name].filter(Boolean).join(" ").trim() || u.email || "";
  const dept = String((u.department && (u.department.name || u.department)) || "").toUpperCase();
  return { id: String(u.id || u.user_id || ""), name, isAdmin: !!(u.is_superuser || u.is_staff), inFinance: dept === "FINANCE" };
};

export const sameId = (a: any, b: any) => !!a && !!b && String(a) === String(b);

export const naira = (v: any) =>
  `₦${(Number(v) || 0).toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export const shortDate = (v?: string | null) => {
  if (!v) return "";
  const d = new Date(v);
  return isNaN(d.getTime()) ? String(v) : d.toLocaleDateString("en-GB");
};

/** AHNi finance limits (Shared Services Manual v1.8), mirrored from modules/finance/policy.py. */
export const CASH_PAYMENT_MAX = 10000;
export const PETTY_CASH_MAX_PAYMENT = 10000;
export const PETTY_CASH_FLOAT_CEILING = 200000;
