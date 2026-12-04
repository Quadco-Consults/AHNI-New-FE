// The server's own message from an API error (DRF field errors, {message}, {error}, {detail}), so screens
// show why something was refused instead of a generic "failed".
export function serverMessage(error: any, fallback = "Something went wrong. Please try again."): string {
  const data = error?.response?.data ?? error?.data ?? error;
  const pick = (v: any): string | null => {
    if (v == null) return null;
    if (typeof v === "string") return v;
    if (Array.isArray(v)) return v.map(pick).filter(Boolean).join(" ") || null;
    if (typeof v === "object") {
      for (const k of ["message", "error", "detail"]) {
        const m = pick(v[k]);
        if (m) return m;
      }
      if (v.errors) {
        const m = pick(v.errors);
        if (m) return m;
      }
      const parts = Object.entries(v)
        .filter(([k]) => !["status", "data", "success"].includes(k))
        .map(([, val]) => pick(val))
        .filter(Boolean);
      return parts.length ? parts.join(" ") : null;
    }
    return String(v);
  };
  return pick(data) || error?.message || fallback;
}

// The payload of a response that may or may not be wrapped in {status, message, data}.
export function unwrap<T = any>(res: any): T {
  const d = res?.data;
  if (d && typeof d === "object" && "data" in d && d.data && typeof d.data === "object") return d.data as T;
  return d as T;
}
