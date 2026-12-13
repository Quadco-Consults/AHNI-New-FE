"use client";

// The reconciling items, entered line by line under the four headings of AHNi's Bank Reconciliation
// Statement. The totals the reconciliation uses are worked out from these lines by the server.
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export type ReconSection = "book_payment" | "statement_receipt" | "statement_payment" | "book_receipt";
export type ReconItem = {
  section: ReconSection;
  date: string;
  reference: string;
  party: string;
  description: string;
  amount: string;
};

export const RECON_SECTIONS: { key: ReconSection; heading: string; reference?: string; party?: string; sign: 1 | -1 }[] = [
  { key: "book_payment", heading: "Less payments in accounts, not on statement (e.g. unpresented cheques, returned cheques)", reference: "Chq #", party: "Payee", sign: -1 },
  { key: "statement_receipt", heading: "Less receipts on statements not in accounts (e.g. income received by bank)", reference: "Teller #", party: "Deposited by", sign: -1 },
  { key: "statement_payment", heading: "Plus payments on statements not in accounts (e.g. bank charges)", sign: 1 },
  { key: "book_receipt", heading: "Plus receipts in accounts not on statement (e.g. income not yet banked)", reference: "Ref", party: "Paid by", sign: 1 },
];

const blank = (section: ReconSection): ReconItem => ({ section, date: "", reference: "", party: "", description: "", amount: "" });
const num = (v: string) => Number(v || 0) || 0;

export function reconTotals(items: ReconItem[]) {
  const by = (k: ReconSection) => items.filter((i) => i.section === k).reduce((t, i) => t + num(i.amount), 0);
  return Object.fromEntries(RECON_SECTIONS.map((s) => [s.key, by(s.key)])) as Record<ReconSection, number>;
}

export default function ReconcilingItemsEditor({
  items,
  onChange,
  money,
}: {
  items: ReconItem[];
  onChange: (items: ReconItem[]) => void;
  money: (v: number) => string;
}) {
  const totals = reconTotals(items);
  const set = (idx: number, patch: Partial<ReconItem>) => onChange(items.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  return (
    <div className="space-y-4">
      {RECON_SECTIONS.map((sec) => (
        <div key={sec.key} className="rounded-md border p-3">
          <div className="mb-2 flex items-start justify-between gap-2">
            <p className="text-sm font-medium">{sec.heading}</p>
            <span className="whitespace-nowrap text-sm font-mono">
              {sec.sign < 0 ? "Total deduction" : "Total addition"}: {money(totals[sec.key])}
            </span>
          </div>
          {items.map((it, idx) =>
            it.section !== sec.key ? null : (
              <div key={idx} className="mb-2 grid grid-cols-12 gap-2">
                <Input className="col-span-2" type="date" value={it.date} onChange={(e) => set(idx, { date: e.target.value })} />
                {sec.reference ? (
                  <Input className="col-span-2" placeholder={sec.reference} value={it.reference} onChange={(e) => set(idx, { reference: e.target.value })} />
                ) : <div className="col-span-2" />}
                {sec.party ? (
                  <Input className="col-span-2" placeholder={sec.party} value={it.party} onChange={(e) => set(idx, { party: e.target.value })} />
                ) : <div className="col-span-2" />}
                <Input className="col-span-3" placeholder="Description" value={it.description} onChange={(e) => set(idx, { description: e.target.value })} />
                <Input className="col-span-2 text-right" type="number" step="0.01" placeholder="Amount" value={it.amount} onChange={(e) => set(idx, { amount: e.target.value })} />
                <Button type="button" variant="ghost" size="icon" className="col-span-1" aria-label="Remove line"
                        onClick={() => onChange(items.filter((_, i) => i !== idx))}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ),
          )}
          <Button type="button" variant="outline" size="sm" onClick={() => onChange([...items, blank(sec.key)])}>
            <Plus className="mr-1 h-4 w-4" /> Add line
          </Button>
        </div>
      ))}
    </div>
  );
}
