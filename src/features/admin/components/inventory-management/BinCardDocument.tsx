"use client";

/**
 * Bin card: every receipt, issue, transfer, return and adjustment of one item in one store, oldest
 * first, with the running balance. The last balance is checked against the store's stock figure.
 * Opened from a consumable (?item=&store=) or by choosing the store and item here.
 */
import { useMemo } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  DocFields,
  DocSection,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  DocumentToolbar,
  docDate,
  docMoney,
  docNumber,
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";
import { inputClass } from "@/components/workflow/RecordUi";
import { useBinCard, useStockRecords } from "@/features/admin/controllers/stockController";
import { useGetAllStores } from "@/features/admin/controllers/storeController";

export default function BinCardDocument() {
  const router = useRouter();
  const sp = useSearchParams();
  const item = sp?.get("item") || "";
  const store = sp?.get("store") || "";
  const go = (s: string, i: string) =>
    router.replace(`/dashboard/admin/inventory-management/bin-card?${new URLSearchParams({ ...(s ? { store: s } : {}), ...(i ? { item: i } : {}) })}`);

  const { data: storesData } = useGetAllStores({ page: 1, size: 200 } as any);
  const stores: any[] = (storesData as any)?.data?.results || (storesData as any)?.results || [];
  const { data: records = [] } = useStockRecords({ store: store || undefined });
  const items = useMemo(
    () =>
      records
        .map((r: any) => ({ id: String(r.item_detail?.id || r.item), name: r.item_detail?.name || r.item_name || "" }))
        // an item held in several stores came once per store (duplicate entries in the list)
        .filter((x: any, i: number, all: any[]) => all.findIndex((y) => y.id === x.id) === i)
        .sort((a, b) => a.name.localeCompare(b.name)),
    [records]
  );
  const { data: card, isLoading, error } = useBinCard(item, store);

  return (
    <div className="bg-gray-50 p-4 print:bg-white print:p-0">
      <DocumentToolbar onBack={() => router.back()} onPrint={card ? () => window.print() : undefined} printLabel="Print or save as PDF">
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <select aria-label="Store" className={`${inputClass} w-64`} value={store} onChange={(e) => go(e.target.value, "")}>
            <option value="">Choose a store</option>
            {stores.map((s) => (
              <option key={s.id} value={String(s.id)}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
          <select
            aria-label="Item"
            className={`${inputClass} w-64`}
            value={item}
            disabled={!store}
            title={!store ? "Choose the store first" : undefined}
            onChange={(e) => go(store, e.target.value)}
          >
            <option value="">{!store ? "Choose the store first" : items.length ? "Choose an item" : "This store holds no items yet"}</option>
            {items.map((i) => (
              <option key={i.id} value={i.id}>
                {i.name}
              </option>
            ))}
          </select>
        </div>
      </DocumentToolbar>

      {!item || !store ? (
        <p className="text-center text-sm text-gray-600">Choose a store and an item to see its bin card.</p>
      ) : isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading...</p>
      ) : error || !card ? (
        <p className="text-center text-sm text-gray-600">{(error as Error)?.message || "This bin card could not be loaded."}</p>
      ) : (
        <DocumentPage wide>
          <DocumentHeader title="Bin Card" reference={card.store.code} referenceLabel="Store" date={new Date()} dateLabel="Printed" />
          <DocSection title="Item and store">
            <DocFields
              rows={[
                ["Item", card.item.name],
                ["Unit", card.item.uom || ""],
                ["Category", card.item.category || ""],
                ["Store", `${card.store.name} (${card.store.code})`],
                ["Office", card.store.office],
                ["Store keeper", card.store.store_keeper || "Not assigned"],
                ["Re-order level", docNumber(card.re_order_level)],
                ["Buffer stock", docNumber(card.buffer_stock)],
              ]}
            />
          </DocSection>
          <DocSection title="Entries">
            <table className={docTable}>
              <thead>
                <tr>
                  <th className={docTh}>Date</th>
                  <th className={docTh}>Entry</th>
                  <th className={docTh}>Reference</th>
                  <th className={docThRight}>Received</th>
                  <th className={docThRight}>Issued</th>
                  <th className={docThRight}>Balance</th>
                  <th className={docThRight}>Unit cost</th>
                  <th className={docTh}>Details / by</th>
                </tr>
              </thead>
              <tbody>
                {card.entries.length === 0 ? (
                  <tr>
                    <td className={docTd} colSpan={8}>
                      No entries yet. Load an opening balance or receive the item through a GRN.
                    </td>
                  </tr>
                ) : (
                  card.entries.map((e) => (
                    <tr key={e.id}>
                      <td className={docTd}>{docDate(e.date)}</td>
                      <td className={docTd}>{e.type_label}</td>
                      <td className={docTd}>{e.reference}</td>
                      <td className={docTdRight}>{e.received ? docNumber(e.received) : ""}</td>
                      <td className={docTdRight}>{e.issued ? docNumber(e.issued) : ""}</td>
                      <td className={`${docTdRight} font-bold`}>{docNumber(e.balance)}</td>
                      <td className={docTdRight}>{e.unit_cost ? docMoney(e.unit_cost) : ""}</td>
                      <td className={docTd}>
                        {e.remark}
                        {e.by ? ` (${e.by})` : ""}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </DocSection>
          <DocumentFooter
            note={
              card.agrees
                ? `Balance ${docNumber(card.balance)} ${card.item.uom || ""} agrees with the store's stock figure.`
                : `Balance ${docNumber(card.balance)} does not agree with the store's stock figure (${docNumber(card.stock_quantity)}). Report this to Admin.`
            }
          />
        </DocumentPage>
      )}
    </div>
  );
}
