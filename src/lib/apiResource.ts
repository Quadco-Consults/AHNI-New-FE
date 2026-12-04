/**
 * Small react-query helpers for a DRF resource with workflow actions:
 *
 *   const R = apiResource("admins/inventory/stock-releases/");
 *   R.useList({ status }), R.useOne(id), R.useSave(), R.useAction()
 *
 * Responses come wrapped ({status, message, data}); refusals keep the server's sentences
 * (action messages, DRF field errors, `detail`) as `problemsOf(error)`.
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { useGetUserProfile } from "@/features/auth/controllers/userController";
import {
  ProblemsError,
  extractProblems,
  problemsOf,
  unwrap,
  unwrapList,
} from "@/features/procurement/controllers/complianceController";

export { problemsOf, unwrap, unwrapList };

type Filters = Record<string, string | number | boolean | undefined | null>;

const clean = (f: Filters = {}) =>
  Object.fromEntries(Object.entries(f).filter(([, v]) => v !== undefined && v !== null && v !== ""));

export async function apiCall<T = any>(fn: () => Promise<{ data: any }>): Promise<T> {
  try {
    const res = await fn();
    return res.data as T;
  } catch (e: any) {
    throw new ProblemsError(extractProblems(e), e?.response?.status);
  }
}

/** JSON, or multipart when any value is a File (nested values are sent as JSON strings). */
function toBody(payload: Record<string, any>) {
  const hasFile = Object.values(payload).some((v) => typeof File !== "undefined" && v instanceof File);
  if (!hasFile) return payload;
  const fd = new FormData();
  Object.entries(payload).forEach(([k, v]) => {
    if (v === undefined || v === null) return;
    if (v instanceof File) fd.append(k, v);
    else if (typeof v === "object") fd.append(k, JSON.stringify(v));
    else fd.append(k, String(v));
  });
  return fd;
}

export function apiResource<T = any>(base: string) {
  const key = base;
  return {
    key,
    useList: (filters: Filters = {}, enabled = true) =>
      useQuery<T[]>({
        queryKey: [key, "list", clean(filters)],
        queryFn: async () =>
          unwrapList<T>(await apiCall(() => AxiosWithToken.get(base, { params: { page: 1, size: 500, ...clean(filters) } }))),
        enabled,
        refetchOnWindowFocus: false,
      }),
    useOne: (id?: string | null, enabled = true) =>
      useQuery<T>({
        queryKey: [key, "one", id],
        queryFn: async () => unwrap<T>(await apiCall(() => AxiosWithToken.get(`${base}${id}/`))),
        enabled: enabled && !!id,
        refetchOnWindowFocus: false,
      }),
    useSave: () => {
      const qc = useQueryClient();
      return useMutation({
        mutationFn: async ({ id, payload }: { id?: string | null; payload: Record<string, any> }) => {
          const body = toBody(payload);
          const res = await apiCall(() =>
            id ? AxiosWithToken.patch(`${base}${id}/`, body) : AxiosWithToken.post(base, body)
          );
          return unwrap<T>(res);
        },
        onSuccess: () => qc.invalidateQueries({ queryKey: [key] }),
      });
    },
    useAction: () => {
      const qc = useQueryClient();
      return useMutation({
        mutationFn: async ({ id, action, payload }: { id: string; action: string; payload?: Record<string, any> }) => {
          const body = await apiCall<any>(() => AxiosWithToken.post(`${base}${id}/${action}/`, payload || {}));
          const message = typeof body?.message === "string" ? body.message : "";
          return { message, record: unwrap<T>(body) };
        },
        onSuccess: () => qc.invalidateQueries({ queryKey: [key] }),
      });
    },
  };
}

/** A GET that is not a CRUD resource (reports, trackers). */
export function useApiGet<T = any>(path: string, params: Filters = {}, enabled = true) {
  return useQuery<T>({
    queryKey: [path, clean(params)],
    queryFn: async () => unwrap<T>(await apiCall(() => AxiosWithToken.get(path, { params: clean(params) }))),
    enabled,
    refetchOnWindowFocus: false,
  });
}

/** The signed-in user, with the name the backend prints in *_by_name fields. */
export function useMe() {
  const { data, isLoading } = useGetUserProfile();
  const u: any = (data as any)?.data ?? data;
  const fullName = [u?.first_name, u?.last_name].filter(Boolean).join(" ");
  return {
    isLoading,
    id: u?.id as string | undefined,
    email: (u?.email as string | undefined) || "",
    name: fullName || u?.email || "",
    department: String(u?.department?.name ?? u?.department ?? ""),
    position: String(u?.position?.name ?? u?.position ?? ""),
    /** true when a *_by_name value from the API is this user */
    is: (byName?: string | null) => !!byName && (byName === fullName || byName === u?.email),
  };
}
