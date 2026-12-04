/**
 * Consumables stock: the consumables list with stock per store, the bin card of one item in one
 * store, and the opening stock upload. Backend:
 *   config/items/consumables/                         (modules/config/endpoints/item.py)
 *   admins/inventory/stock-movements/bin-card/        (modules/config/endpoints/item_store_stock.py)
 *   admins/inventory/item-store-stocks/opening-stock/ (modules/config/opening_stock.py)
 */
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { apiCall, unwrap } from "@/lib/apiResource";
import { extractProblems } from "@/features/procurement/controllers/complianceController";

export type StoreStock = {
  id: string;
  store_id: string;
  store_name: string;
  store_code: string;
  location_name: string;
  quantity: number;
  available_quantity: number;
  reserved_quantity: number;
  re_order_level: number;
  buffer_stock: number;
  stock_status: "OUT_OF_STOCK" | "CRITICAL" | "LOW" | "OK";
};

export type Consumable = {
  id: string;
  name: string;
  description?: string | null;
  uom?: string | null;
  category?: { id: string; name: string; parent?: { id: string; name: string } | null } | string | null;
  category_name?: string | null;
  store_stocks?: StoreStock[] | null;
};

export type ConsumableFilters = { search?: string; category?: string; store?: string; stock_status?: string; page?: number; size?: number };

export const STOCK_STATUS: Record<string, string> = {
  OK: "In stock",
  LOW: "At re-order level",
  CRITICAL: "At buffer stock",
  OUT_OF_STOCK: "Out of stock",
};

export function useConsumables(f: ConsumableFilters) {
  const params = Object.fromEntries(Object.entries({ ...f, expand: "store_stocks" }).filter(([, v]) => v !== undefined && v !== ""));
  return useQuery({
    queryKey: ["consumables-stock", params],
    queryFn: async () => {
      const body = await apiCall<any>(() => AxiosWithToken.get("config/items/consumables/", { params }));
      // the endpoint answers {status, message, data: {results, pagination}}, sometimes wrapped once more
      const d = body?.data?.data ?? body?.data ?? body;
      return { results: (d?.results ?? []) as Consumable[], count: Number(d?.pagination?.count ?? 0) };
    },
    refetchOnWindowFocus: false,
  });
}

export type BinCardEntry = {
  id: string;
  date: string;
  type: string;
  type_label: string;
  reference: string;
  received: string | null;
  issued: string | null;
  balance: string;
  unit_cost: string | null;
  remark: string | null;
  by: string | null;
};

export type BinCard = {
  item: { id: string; name: string; uom: string | null; category: string | null };
  store: { id: number; name: string; code: string; office: string; store_keeper: string | null };
  re_order_level: string;
  buffer_stock: string;
  stock_quantity: string;
  reserved_quantity: string;
  balance: string;
  agrees: boolean;
  entries: BinCardEntry[];
};

export function useBinCard(item?: string | null, store?: string | null) {
  return useQuery<BinCard>({
    queryKey: ["bin-card", item, store],
    queryFn: async () =>
      unwrap<BinCard>(await apiCall(() => AxiosWithToken.get("admins/inventory/stock-movements/bin-card/", { params: { item, store } }))),
    enabled: !!item && !!store,
    refetchOnWindowFocus: false,
  });
}

/** Stock records (item x store) the user can see, for the bin card pickers. */
export function useStockRecords(params: { store?: string; item?: string; search?: string }) {
  return useQuery({
    queryKey: ["stock-records", params],
    queryFn: async () => {
      const body = await apiCall<any>(() =>
        AxiosWithToken.get("admins/inventory/item-store-stocks/", { params: { page: 1, size: 1000, ...params } })
      );
      const d = body?.data ?? body;
      return (d?.results ?? d ?? []) as any[];
    },
    refetchOnWindowFocus: false,
  });
}

export type OpeningRow = {
  row: number;
  item_name: string;
  new_item: boolean;
  category: string | null;
  uom: string | null;
  store: string;
  store_code: string | null;
  office: string | null;
  opening_quantity: string | null;
  unit_cost: string | null;
  value: string | null;
  as_of_date: string | null;
  re_order_level: string | null;
  buffer_stock: string | null;
  errors: string[];
};

export type OpeningResult = {
  ok: boolean;
  message: string;
  committed: boolean;
  summary?: { rows: number; ok: number; errors: number; new_items: number; stores: number; total_quantity: string; total_value: string };
  rows: OpeningRow[];
  problems: string[];
};

/** Check (commit=false) or post (commit=true) an upload file; refusals keep the per-row results. */
export function useUploadCheckPost<R = any>(url: string, invalidate: string[][] = []) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ file, commit }: { file: File; commit: boolean }): Promise<UploadResult<R>> => {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("commit", commit ? "true" : "false");
      try {
        const res = await AxiosWithToken.post(url, fd);
        // some endpoints come wrapped once more ({status, message, data: {status, message, data}})
        const b = res.data?.data?.data?.rows ? res.data.data : res.data;
        return { ok: true, message: b?.message || "", committed: !!b?.data?.committed, summary: b?.data?.summary, rows: b?.data?.rows || [], problems: [] };
      } catch (e: any) {
        const b = e?.response?.data;
        const inner = b?.data?.rows ? b.data : b?.data?.data?.rows ? b.data.data : null;
        if (inner) return { ok: false, message: b?.message || "", committed: false, summary: inner.summary, rows: inner.rows, problems: [] };
        return { ok: false, message: "", committed: false, rows: [], problems: extractProblems(e) };
      }
    },
    onSuccess: (r) => {
      if (r.committed) invalidate.forEach((k) => qc.invalidateQueries({ queryKey: k }));
    },
  });
}

export type UploadResult<R> = { ok: boolean; message: string; committed: boolean; summary?: any; rows: (R & { row: number; errors: string[] })[]; problems: string[] };

export function useOpeningStock() {
  return useUploadCheckPost<OpeningRow>("admins/inventory/item-store-stocks/opening-stock/", [["consumables-stock"], ["stock-records"]]);
}

/** Download a server-made CSV (templates). */
export async function downloadFile(url: string, filename: string) {
  const res = await AxiosWithToken.get(url, { responseType: "blob" });
  const href = URL.createObjectURL(res.data as Blob);
  const a = document.createElement("a");
  a.href = href;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(href);
}

export const downloadOpeningTemplate = () =>
  downloadFile("admins/inventory/item-store-stocks/opening-stock-template/", "opening-stock-template.csv");

/** Save rows as a CSV file (the consumables export). */
export function downloadCsv(filename: string, rows: (string | number | null | undefined)[][]) {
  const esc = (v: unknown) => {
    const s = v === null || v === undefined ? "" : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const blob = new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
