"use client";

/**
 * Consumables: every consumable item with what each store holds. A state office sees its own
 * stores; HQ sees every office. Search, filter by category, store and stock level, export to CSV,
 * open an item's bin card.
 */
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Download, Plus, Store, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { ListTable, PageHeader, inputClass, qty, td, tdNum } from "@/components/workflow/RecordUi";
import { useApiGet } from "@/lib/apiResource";
import BulkAssignToStoreDialog from "./BulkAssignToStoreDialog";
import { Consumable, STOCK_STATUS, StoreStock, downloadCsv, useConsumables } from "@/features/admin/controllers/stockController";
import { useGetAllStores } from "@/features/admin/controllers/storeController";

const PAGE = 20;
const TONE: Record<string, "approved" | "warning" | "rejected" | "pending"> = {
  OK: "approved",
  LOW: "warning",
  CRITICAL: "pending",
  OUT_OF_STOCK: "rejected",
};

const catName = (c: Consumable) =>
  (c as any).category_detail?.name || (typeof c.category === "object" && c.category ? c.category.name : "") || "";

/** The worst status across the stores, for the row's summary pill. */
function overall(stocks: StoreStock[]) {
  if (!stocks.length) return null;
  for (const s of ["OUT_OF_STOCK", "CRITICAL", "LOW"] as const) if (stocks.some((x) => x.stock_status === s)) return s;
  return "OK";
}

export default function ConsumablesHomePage() {
  const [search, setSearch] = useState("");
  const [debounced, setDebounced] = useState("");
  const [category, setCategory] = useState("");
  const [store, setStore] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [assignOpen, setAssignOpen] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setDebounced(search.trim());
      setPage(1);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const filters = { search: debounced, category, store, stock_status: status };
  const { data, isLoading, error } = useConsumables({ ...filters, page, size: PAGE });
  const rows = data?.results || [];
  const total = data?.count || 0;
  const pages = Math.max(1, Math.ceil(total / PAGE));

  const { data: storesData } = useGetAllStores({ page: 1, size: 200 });
  const stores: any[] = (storesData as any)?.data?.results || [];
  const { data: catData } = useApiGet<any>("config/category/", { page: 1, size: 500 });
  const cats: any[] = Array.isArray(catData) ? catData : catData?.results || [];
  const consumableCats = useMemo(() => {
    const top = (cats as any[]).find((c) => !c.parent && String(c.name).toLowerCase() === "consumables");
    return top ? (cats as any[]).filter((c) => c.parent === top.id).sort((a, b) => a.name.localeCompare(b.name)) : [];
  }, [cats]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      const params = Object.fromEntries(Object.entries({ ...filters, expand: "store_stocks", page: 1, size: 5000 }).filter(([, v]) => v !== ""));
      const res = await AxiosWithToken.get("config/items/consumables/", { params });
      const d = res.data?.data?.data ?? res.data?.data ?? res.data;
      const list: Consumable[] = d?.results || [];
      const out: (string | number | null)[][] = [["Item", "Category", "Unit", "Store", "Office", "Quantity", "Available", "Re-order level", "Buffer stock", "Status"]];
      list.forEach((c) => {
        const ss = c.store_stocks || [];
        if (!ss.length) out.push([c.name, catName(c), c.uom || "", "", "", 0, 0, "", "", "No stock record"]);
        ss.forEach((s) =>
          out.push([c.name, catName(c), c.uom || "", `${s.store_name} (${s.store_code})`, s.location_name, s.quantity, s.available_quantity, s.re_order_level, s.buffer_stock, STOCK_STATUS[s.stock_status] || s.stock_status])
        );
      });
      downloadCsv(`consumables-stock-${new Date().toISOString().slice(0, 10)}.csv`, out);
    } catch {
      toast.error("The export could not be prepared. Try again.");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Consumables"
        subtitle="Items used up in operations, with what each store holds. Re-order level and buffer stock are set per store."
        actions={
          <>
            <Button variant="outline" onClick={exportCsv} disabled={exporting || total === 0} title={total === 0 ? "Nothing to export" : undefined}>
              <Download size={16} /> {exporting ? "Preparing..." : "Export CSV"}
            </Button>
            <Button variant="outline" onClick={() => setAssignOpen(true)}>
              <Store size={16} /> Assign to store
            </Button>
            <Link href="/dashboard/admin/inventory-management/opening-stock">
              <Button variant="outline">
                <Upload size={16} /> Upload opening stock
              </Button>
            </Link>
            <Link href="/dashboard/admin/inventory-management/consumable/create">
              <Button>
                <Plus size={16} /> Add consumable
              </Button>
            </Link>
          </>
        }
      />

      <div className="grid gap-3 md:grid-cols-4">
        <input aria-label="Search" className={inputClass} placeholder="Search item name or description" value={search} onChange={(e) => setSearch(e.target.value)} />
        <select aria-label="Category" className={inputClass} value={category} onChange={(e) => { setCategory(e.target.value); setPage(1); }}>
          <option value="">All categories</option>
          {consumableCats.map((c: any) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
        <select aria-label="Store" className={inputClass} value={store} onChange={(e) => { setStore(e.target.value); setPage(1); }}>
          <option value="">All my stores</option>
          {stores.map((s) => (
            <option key={s.id} value={String(s.id)}>{s.name} ({s.code})</option>
          ))}
        </select>
        <select aria-label="Stock level" className={inputClass} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">Any stock level</option>
          <option value="REORDER">Needs re-ordering (at or below re-order level)</option>
          <option value="LOW">At re-order level</option>
          <option value="CRITICAL">At buffer stock</option>
          <option value="OUT_OF_STOCK">Out of stock</option>
          <option value="OK">In stock</option>
        </select>
      </div>

      <ListTable head={["Item", "Category", "Unit", "Stock by store", "Total", "Level", ""]} isLoading={isLoading} error={error} empty={!rows.length}>
        {rows.map((c) => {
          const ss = c.store_stocks || [];
          const sum = ss.reduce((a, s) => a + Number(s.quantity || 0), 0);
          const lvl = overall(ss);
          return (
            <tr key={c.id} className="border-t border-gray-100">
              <td className={td}>
                <Link className="font-medium text-gray-900 hover:underline" href={`/dashboard/admin/inventory-management/consumable/${c.id}/details`}>
                  {c.name}
                </Link>
                {c.description && <div className="text-xs text-gray-500">{c.description}</div>}
              </td>
              <td className={td}>{catName(c) || "-"}</td>
              <td className={td}>{c.uom || "-"}</td>
              <td className={td}>
                {ss.length === 0 ? (
                  <span className="text-xs text-gray-500">No store holds it yet</span>
                ) : (
                  <div className="space-y-1">
                    {ss.map((s) => (
                      <Link
                        key={s.id}
                        href={`/dashboard/admin/inventory-management/bin-card?store=${s.store_id}&item=${c.id}`}
                        className="flex items-center justify-between gap-3 text-xs hover:underline"
                        title="Open the bin card"
                      >
                        <span>{s.store_name} ({s.store_code})</span>
                        <span className="tabular-nums font-medium">{qty(s.quantity)}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </td>
              <td className={tdNum}>{qty(sum)}</td>
              <td className={td}>{lvl ? <Badge variant={TONE[lvl]}>{STOCK_STATUS[lvl]}</Badge> : "-"}</td>
              <td className={td}>
                <Link className="text-sm text-red-700 hover:underline" href={`/dashboard/admin/inventory-management/consumable/create?id=${c.id}`}>
                  Edit
                </Link>
              </td>
            </tr>
          );
        })}
      </ListTable>
      {!isLoading && !rows.length && (debounced || category || store || status) && (
        <p className="text-sm text-gray-500">No consumable matches these filters.</p>
      )}

      <div className="flex items-center justify-between text-sm text-gray-600">
        <span>{total} item(s)</span>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span>Page {page} of {pages}</span>
          <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</Button>
        </div>
      </div>

      <BulkAssignToStoreDialog open={assignOpen} onOpenChange={setAssignOpen} />
    </div>
  );
}
