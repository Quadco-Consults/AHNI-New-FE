"use client";

/**
 * Opening stock upload: load what each store holds on the go-live date. Each row (item, store,
 * quantity, unit cost, date) becomes the first entry on that item's bin card in that store.
 * Check the file first (nothing is saved), then post it (every row, or none).
 */
import { useRef, useState } from "react";
import { Download, FileSpreadsheet, Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  InfoNote,
  ListTable,
  OkNote,
  PageHeader,
  ReasonButton,
  SectionCard,
  ServerProblems,
  money,
  qty,
  td,
  tdNum,
} from "@/components/workflow/RecordUi";
import { OpeningResult, downloadOpeningTemplate, useOpeningStock } from "@/features/admin/controllers/stockController";

const COLUMNS: [string, string][] = [
  ["item_name", "Required. Matched to an existing item by name; a new name creates the item."],
  ["category", "Needed for a new item: a category under Consumables (e.g. Office Consumables)."],
  ["uom", "Needed for a new item: the unit (Ream, Box, Piece, Bottle...)."],
  ["store", "Required. The store code (e.g. BOR-01) or the store's name."],
  ["opening_quantity", "Required. What the store holds, counted on the date below."],
  ["unit_cost", "Optional. Cost of one unit in naira; gives the stock value."],
  ["as_of_date", "Required. The count date, YYYY-MM-DD. The bin card starts on this date."],
  ["re_order_level", "Optional. Reorder when the store's stock falls to this level."],
  ["buffer_stock", "Optional. Safety stock the store keeps back (issues can't go below it)."],
  ["description", "Optional. For a new item."],
];

export default function OpeningStockUpload() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<OpeningResult | null>(null);
  const [checkedFile, setCheckedFile] = useState<File | null>(null);
  const run = useOpeningStock();

  const choose = (f: File | null) => {
    setFile(f);
    setResult(null);
    setCheckedFile(null);
  };

  const send = async (commit: boolean) => {
    if (!file) return;
    const r = await run.mutateAsync({ file, commit });
    setResult(r);
    if (!commit && r.ok) setCheckedFile(file);
    if (commit && r.ok) {
      toast.success(r.message);
      setCheckedFile(null);
    }
  };

  const postReason = !file
    ? "Choose a file first."
    : result?.committed
      ? "This file has been posted."
      : checkedFile !== file
        ? "Check the file first; it posts when every row is correct."
        : run.isPending
          ? "Working..."
          : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Opening stock upload"
        backHref="/dashboard/admin/inventory-management/consumable"
        backLabel="Consumables"
        subtitle="Load the stock each store holds on the day you start using the system. Each row becomes the opening balance on that item's bin card in that store. Receipts (GRNs), issues and transfers then carry the balance forward."
      />

      <SectionCard
        title="1. Get the template"
        subtitle="A CSV file that opens in Excel. Keep the header row; one row per item per store."
        actions={
          <Button variant="outline" onClick={() => downloadOpeningTemplate().catch(() => toast.error("The template could not be downloaded."))}>
            <Download size={16} /> Download template
          </Button>
        }
      >
        <div className="grid gap-x-8 gap-y-2 text-sm md:grid-cols-2">
          {COLUMNS.map(([c, help]) => (
            <div key={c}>
              <span className="font-mono text-xs font-semibold text-gray-900">{c}</span>
              <span className="text-gray-600"> - {help}</span>
            </div>
          ))}
        </div>
        <InfoNote className="mt-4">
          An opening balance is loaded once per item per store. If a store already holds the item (it has bin card
          entries), that row is refused: correct the stock with a stock adjustment instead. Only the store keeper of a
          store, or HQ, can load its stock.
        </InfoNote>
      </SectionCard>

      <SectionCard title="2. Check the file" subtitle="Checking saves nothing. Every row is validated and shown below.">
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx"
            className="hidden"
            aria-label="Opening stock file"
            onChange={(e) => choose(e.target.files?.[0] || null)}
          />
          <Button variant="outline" onClick={() => fileRef.current?.click()}>
            <FileSpreadsheet size={16} /> {file ? "Choose another file" : "Choose file (.csv or .xlsx)"}
          </Button>
          {file && <span className="text-sm text-gray-700">{file.name}</span>}
          <ReasonButton disabledReason={!file ? "Choose a file first." : run.isPending ? "Working..." : null} onClick={() => send(false)}>
            Check file
          </ReasonButton>
        </div>
        {result && result.problems.length > 0 && <div className="mt-4"><ServerProblems problems={result.problems} /></div>}
        {result && result.rows.length > 0 && (
          <div className="mt-4 space-y-3">
            {result.ok ? (
              <OkNote>{result.message}</OkNote>
            ) : (
              <ServerProblems problems={[result.message]} title="The file needs correcting" />
            )}
            {result.summary && (
              <p className="text-sm text-gray-700">
                {result.summary.rows} rows, {result.summary.stores} store(s), {result.summary.new_items} new item(s), total quantity{" "}
                {qty(result.summary.total_quantity)}, value {money(result.summary.total_value, "NGN ")}.
              </p>
            )}
            <ListTable head={["Row", "Item", "Store", "Opening qty", "Unit cost", "Value", "As of", "Re-order / buffer", "Check"]}>
              {result.rows.map((r) => (
                <tr key={r.row} className={`border-t border-gray-100 ${r.errors.length ? "bg-red-50" : ""}`}>
                  <td className={td}>{r.row}</td>
                  <td className={td}>
                    <div className="font-medium text-gray-900">{r.item_name || "-"}</div>
                    <div className="text-xs text-gray-500">
                      {[r.category, r.uom].filter(Boolean).join(", ")}
                      {r.new_item ? " (new item)" : ""}
                    </div>
                  </td>
                  <td className={td}>
                    <div>{r.store || "-"}</div>
                    <div className="text-xs text-gray-500">{r.office}</div>
                  </td>
                  <td className={tdNum}>{qty(r.opening_quantity)}</td>
                  <td className={tdNum}>{r.unit_cost ? money(r.unit_cost) : "-"}</td>
                  <td className={tdNum}>{r.value ? money(r.value) : "-"}</td>
                  <td className={td}>{r.as_of_date || "-"}</td>
                  <td className={tdNum}>
                    {qty(r.re_order_level)} / {qty(r.buffer_stock)}
                  </td>
                  <td className={td}>
                    {r.errors.length ? (
                      <ul className="list-disc space-y-1 pl-4 text-xs text-red-700">
                        {r.errors.map((e, i) => (
                          <li key={i}>{e}</li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-xs text-green-700">{result.committed ? "Posted" : "Ready"}</span>
                    )}
                  </td>
                </tr>
              ))}
            </ListTable>
          </div>
        )}
      </SectionCard>

      <SectionCard title="3. Post the opening stock" subtitle="Posts every row, or none if any row has a problem.">
        <ReasonButton disabledReason={postReason} onClick={() => send(true)}>
          <Upload size={16} /> Post opening stock
        </ReasonButton>
        {result?.committed && (
          <OkNote className="mt-4">
            {result.message} Open a consumable to see its bin card.
          </OkNote>
        )}
      </SectionCard>
    </div>
  );
}
