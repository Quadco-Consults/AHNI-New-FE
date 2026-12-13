/**
 * Stores policy records (Shared Services manual 4.25), backend
 * modules/adminapp/endpoints/inventory_management/stores_policy.py:
 * Return/Repair to Vendor (goods returns), Store Inspection Reports and Stock Release Forms,
 * plus the lookups their forms need (stores, store stock, GRNs, partners, projects, staff).
 */
import { apiResource, useApiGet, unwrapList } from "@/lib/apiResource";
import type { Tone } from "@/components/workflow/RecordUi";

const INV = "admins/inventory/";

// ------------------------------------------------------------------ Goods returns
export type GoodsReturnItem = {
  id?: string;
  grn_item: number | string;
  item_name?: string | null;
  received?: string;
  quantity: string | number;
  unit_value?: string | number | null;
  value?: string;
};

export type GoodsReturn = {
  id: string;
  return_number: string;
  grn: string;
  purchase_order?: string | null;
  vendor?: string | null;
  rga_number: string;
  reason: string;
  reason_details: string;
  remedy: string;
  shipping_paid_by_vendor: boolean;
  return_date?: string | null;
  status: "DRAFT" | "AUTHORISED" | "RETURNED" | "CLOSED" | "CANCELLED";
  items: GoodsReturnItem[];
  total_value: string;
  authorised_by_name?: string | null;
  authorised_at?: string | null;
  created_by_name?: string | null;
  outcome_note?: string;
  created_datetime?: string;
};

export const RETURN_REASONS: { value: string; label: string }[] = [
  { value: "SPECIFICATION", label: "Failed the specification or quality benchmark" },
  { value: "DAMAGED", label: "Breakage or damaged packaging" },
  { value: "INCOMPLETE", label: "Incomplete or missing components" },
  { value: "NON_CONFORMING", label: "Not what was ordered" },
  { value: "WARRANTY", label: "Failed OEM certification / warranty" },
  { value: "ORDER_ERROR", label: "AHNi ordering error" },
];
export const RETURN_REMEDIES = [
  { value: "REPLACEMENT", label: "Replacement" },
  { value: "REPAIR", label: "Repair" },
  { value: "CREDIT", label: "Credit" },
  { value: "REFUND", label: "Refund" },
];
export const RETURN_STATUS: Record<string, string> = {
  DRAFT: "Draft",
  AUTHORISED: "Return authorised",
  RETURNED: "Returned to vendor",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};
export const RETURN_TONES: Record<string, Tone> = {
  DRAFT: "outline",
  AUTHORISED: "underReview",
  RETURNED: "pending",
  CLOSED: "approved",
  CANCELLED: "rejected",
};
export const labelOf = (list: { value: string; label: string }[], v?: string | null) =>
  list.find((x) => x.value === v)?.label || v || "-";

export const goodsReturns = apiResource<GoodsReturn>(`${INV}goods-returns/`);

// ------------------------------------------------------------------ Store inspections
export type InspectionLine = {
  id: string;
  item: string;
  item_name: string;
  system_quantity: string;
  physical_count: string | null;
  variance: string | null;
  condition: "GOOD" | "DAMAGED" | "EXPIRED" | "OBSOLETE";
  remark: string;
};
export type StoreInspection = {
  id: string;
  report_number: string;
  store: string;
  store_name: string;
  inspection_date: string;
  inspected_by: string;
  inspected_by_name?: string | null;
  witnessed_by?: string | null;
  witnessed_by_name?: string | null;
  status: "DRAFT" | "SUBMITTED" | "REVIEWED";
  general_condition: string;
  lines: InspectionLine[];
  reviewed_by_name?: string | null;
  reviewed_at?: string | null;
  review_note?: string;
};
export const CONDITIONS = [
  { value: "GOOD", label: "Good" },
  { value: "DAMAGED", label: "Damaged" },
  { value: "EXPIRED", label: "Expired" },
  { value: "OBSOLETE", label: "Obsolete / unusable" },
];
export const INSPECTION_TONES: Record<string, Tone> = { DRAFT: "outline", SUBMITTED: "underReview", REVIEWED: "approved" };
export const storeInspections = apiResource<StoreInspection>(`${INV}store-inspections/`);

// ------------------------------------------------------------------ Stock releases
export type StockReleaseItem = { id?: string; item: string; item_name?: string; quantity: string | number; remark: string };
export type StockRelease = {
  id: string;
  release_number: string;
  store: string;
  store_name: string;
  recipient_type: "PARTNER" | "FIELD_OFFICE" | "SITE" | "OTHER";
  partner?: string | null;
  recipient_location?: string | null;
  recipient_name: string;
  receiving_officer: string;
  project?: string | null;
  purpose: string;
  waybill_number: string;
  status: "DRAFT" | "APPROVED" | "RELEASED" | "CANCELLED";
  items: StockReleaseItem[];
  created_by_name?: string | null;
  approved_by_name?: string | null;
  approved_at?: string | null;
  released_by_name?: string | null;
  released_at?: string | null;
  created_datetime?: string;
};
export const RECIPIENT_TYPES = [
  { value: "PARTNER", label: "Partner" },
  { value: "FIELD_OFFICE", label: "Field office" },
  { value: "SITE", label: "Operational site / facility" },
  { value: "OTHER", label: "Other location" },
];
export const RELEASE_TONES: Record<string, Tone> = { DRAFT: "outline", APPROVED: "underReview", RELEASED: "approved", CANCELLED: "rejected" };
export const stockReleases = apiResource<StockRelease>(`${INV}stock-releases/`);

// ------------------------------------------------------------------ Lookups
export type StoreOption = { id: string; name: string; code?: string; locationName?: string };
export const useStoreOptions = () => {
  const q = useApiGet<any>(`${INV}stores/`, { page: 1, size: 500, is_active: true });
  return { ...q, data: unwrapList<any>(q.data).map((s) => ({ id: String(s.id), name: s.name, code: s.code, locationName: s.locationName })) as StoreOption[] };
};

export type StockRow = { item: string; name: string; uom?: string; quantity: number; available: number };
export const useStoreStock = (store?: string | null) => {
  const q = useApiGet<any>(`${INV}item-store-stocks/`, { store: store || "", size: 1000 }, !!store);
  return {
    ...q,
    data: unwrapList<any>(q.data).map((s) => ({
      item: String(s.item),
      name: s.item_detail?.name || s.itemName || "Item",
      uom: s.item_detail?.uom,
      quantity: Number(s.quantity ?? 0),
      available: Number(s.available_quantity ?? s.quantity ?? 0),
    })) as StockRow[],
  };
};

export const useGrnOptions = () => {
  const q = useApiGet<any>(`${INV}good-receive-notes/`, { page: 1, size: 500 });
  return {
    ...q,
    data: unwrapList<any>(q.data).map((g) => ({
      id: String(g.id),
      number: g.grn_number || g.id,
      vendor: g.vendor as string | undefined,
      po: typeof g.purchase_order === "string" ? g.purchase_order : g.purchase_order?.purchase_order_number,
      status: g.status as string | undefined,
      delivery_date: g.delivery_date as string | undefined,
    })),
  };
};

/** One GRN with its received lines, as the goods return form needs them. */
export const useGrn = (id?: string | null) => {
  const q = useApiGet<any>(`${INV}good-receive-notes/${id}/`, {}, !!id);
  const g = q.data;
  const po = g?.purchase_order && typeof g.purchase_order === "object" ? g.purchase_order : null;
  return {
    ...q,
    grn: g
      ? {
          id: String(g.id),
          number: g.grn_number as string,
          po_number: (po?.purchase_order_number as string) || "",
          vendor: (po?.vendor_detail?.company_name || po?.vendor_name || "") as string,
          store: g.destination_store_detail?.name as string | undefined,
          delivery_date: g.delivery_date as string | undefined,
          items: (g.grn_items || []).map((it: any) => ({
            id: it.id,
            name: it.purchase_order_item_detail?.item_detail?.name || it.purchase_order_item_detail?.description || `Line ${it.id}`,
            uom: it.purchase_order_item_detail?.uom || it.purchase_order_item_detail?.item_detail?.uom || "",
            received: Number(it.received_quantity ?? it.quantity_received ?? 0),
            unit_price: Number(it.purchase_order_item_detail?.unit_price ?? 0),
          })) as { id: number; name: string; uom: string; received: number; unit_price: number }[],
        }
      : null,
  };
};

export const usePartnerOptions = () => {
  const q = useApiGet<any>("projects/partners/", { page: 1, size: 500 });
  return { ...q, data: unwrapList<any>(q.data).map((p) => ({ id: String(p.id), name: p.name || p.organisation_name || p.partner_name || String(p.id) })) };
};

export const useProjectOptions = () => {
  const q = useApiGet<any>("projects/", { page: 1, size: 500 });
  return {
    ...q,
    data: unwrapList<any>(q.data).map((p) => ({ id: String(p.id), name: [p.project_id, p.title || p.name].filter(Boolean).join(" - ") })),
  };
};

export const useLocationOptions = () => {
  const q = useApiGet<any>("config/locations/", { page: 1, size: 500 });
  return { ...q, data: unwrapList<any>(q.data).map((l) => ({ id: String(l.id), name: l.name as string })) };
};

export const useStaffOptions = () => {
  const q = useApiGet<any>("users/", { page: 1, size: 1000 });
  const all = unwrapList<any>(q.data);
  // staff have a position; vendor and consultant portal accounts do not
  const staff = all.some((u) => u.position) ? all.filter((u) => u.position) : all;
  return {
    ...q,
    data: staff.map((u) => ({
      id: String(u.id),
      name: [u.first_name, u.last_name].filter(Boolean).join(" ") || u.email,
      position: u.position?.name as string | undefined,
      locationName: (u.location?.name ?? (typeof u.location === "string" ? u.location : undefined)) as string | undefined,
    })),
  };
};
