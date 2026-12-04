"use client";

import { format } from "date-fns";
import logoPng from "assets/imgs/logo.png";
import { AHNI_ADDRESS, AHNI_NAME } from "./DocumentShell";

type GrnSigner = { name: string; position?: string; date?: string | null; done: boolean };

/** Data from GET .../good-receive-notes/{id}/form/ (staff) or the vendor portal equivalent. */
export type GrnFormData = {
  serial_number: string;
  consignor: string;
  receipt_date?: string | null;
  invoice_number?: string;
  waybill_number?: string;
  po_number?: string;
  store?: string;
  status?: string;
  status_display?: string;
  items: { description: string; unit: string; quantity_ordered: number; quantity_delivered: number; remark: string }[];
  remark?: string;
  procurement_officer: GrnSigner;
  requestor: GrnSigner;
  inventory_office: GrnSigner;
  received_by: GrnSigner;
};

const d = (v?: string | null) => (v ? format(new Date(v.length === 10 ? `${v}T12:00:00` : v), "d MMMM yyyy") : "");
const n = (v: number) => Number(v || 0).toLocaleString("en-NG");

function SignLine({ label, who }: { label: string; who: GrnSigner }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_150px_150px] items-end gap-3 py-2 text-[13px]">
      <p className="flex items-end gap-1 whitespace-nowrap">{label}
        <span className="min-w-0 flex-1 truncate border-b border-black px-1 font-medium">{who.name ? `${who.name}${who.position ? `, ${who.position}` : ""}` : "\u00a0"}</span>
      </p>
      <p className="flex items-end gap-1">Sign
        <span className="flex-1 border-b border-black px-1 text-[11px] italic">{who.done ? "confirmed in AHNi ERP" : "\u00a0"}</span>
      </p>
      <p className="flex items-end gap-1">Date
        <span className="flex-1 border-b border-black px-1">{d(who.date) || "\u00a0"}</span>
      </p>
    </div>
  );
}

/** AHNi's Goods Received Note, laid out as the paper form. */
export default function GrnForm({ data }: { data: GrnFormData }) {
  const rows = [...data.items, ...Array.from({ length: Math.max(0, 6 - data.items.length) }, () => null)];
  return (
    <div className="mx-auto w-full max-w-[760px] bg-white px-8 py-7 text-black print:max-w-full print:px-4 print:py-2" style={{ fontFamily: '"Times New Roman", Times, serif' }}>
      <img src={(logoPng as any).src || logoPng} alt="AHNi" width={130} />
      <p className="mt-2 text-[13px] font-bold">{AHNI_NAME}</p>
      <p className="text-[12px]">{AHNI_ADDRESS}</p>
      <h1 className="mt-2 text-center text-lg font-bold tracking-wide">GOODS RECEIVED NOTE</h1>

      <div className="mt-4 grid grid-cols-[1fr_auto] gap-6 text-[13px]">
        <div className="flex items-start gap-3">
          <span className="pt-1 font-bold">CONSIGNOR:</span>
          <div className="min-h-[56px] flex-1 border border-black px-2 py-1 text-[15px]">{data.consignor}</div>
        </div>
        <dl className="grid grid-cols-[auto_auto] gap-x-2 gap-y-1 font-bold">
          <dt>S/NO:</dt><dd className="font-normal">{data.serial_number}</dd>
          <dt>RECEIPT DATE:</dt><dd className="font-normal">{d(data.receipt_date)}</dd>
          <dt>INVOICE NO:</dt><dd className="font-normal">{data.invoice_number}</dd>
          <dt>WAYBILL NO:</dt><dd className="font-normal">{data.waybill_number}</dd>
          <dt>P.O No:</dt><dd className="font-normal">{data.po_number}</dd>
        </dl>
      </div>

      <table className="mt-4 w-full border-collapse text-[13px]">
        <thead>
          <tr>
            {["ITEM DESCRIPTION", "UNIT OF MEASURE", "QTY ORDERED", "QTY DELIVERED", "REMARKS"].map((h) => (
              <th key={h} className="border border-black px-2 py-1 text-left text-[11px] font-bold">{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="h-8">
              <td className="border border-black px-2 py-1">{r?.description}</td>
              <td className="border border-black px-2 py-1">{r?.unit}</td>
              <td className="border border-black px-2 py-1 text-right">{r ? n(r.quantity_ordered) : ""}</td>
              <td className="border border-black px-2 py-1 text-right">{r ? n(r.quantity_delivered) : ""}</td>
              <td className="border border-black px-2 py-1">{r?.remark}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-4 border border-black px-3 py-2">
        <p className="text-[12px]">1. Procurement unit confirm vendor, item(s), pricing information are as per the purchase order issued.</p>
        <SignLine label="Name (Procurement Officer)" who={data.procurement_officer} />
        <div className="my-1 border-t border-black" />
        <p className="text-[12px]">2. The goods are in accordance with the terms of the order as regards quality/specification and are acceptable for use.</p>
        <SignLine label="Requestor Name" who={data.requestor} />
        <SignLine label="Inventory Office Name" who={data.inventory_office} />
        <div className="my-1 border-t border-black" />
        <SignLine label="Goods received by (store)" who={data.received_by} />
      </div>

      {(data.remark || data.status_display) && (
        <p className="mt-3 text-[11px]">
          {data.status_display ? `Status: ${data.status_display}${data.store ? `, ${data.store}` : ""}. ` : ""}
          {data.remark ? `Remarks: ${data.remark}` : ""}
        </p>
      )}
    </div>
  );
}
