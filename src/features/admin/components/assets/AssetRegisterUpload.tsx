"use client";

/**
 * Asset register upload: load existing (historic) assets, one row per tagged asset. Check the file
 * first (nothing is saved), then add every row (or none, if any row has a problem). Added assets
 * appear in the asset register and in Finance's fixed asset register for depreciation.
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
  td,
  tdNum,
} from "@/components/workflow/RecordUi";
import { UploadResult, downloadFile, useUploadCheckPost } from "@/features/admin/controllers/stockController";

type AssetRow = {
  asset_code: string;
  name: string;
  category: string;
  asset_type: string | null;
  asset_type_new?: boolean;
  classification: string | null;
  serial_number: string;
  project: string;
  donor: string;
  office: string;
  custodian: string;
  acquisition_date: string | null;
  cost_ngn: string | null;
  condition: string;
};

const COLUMNS: [string, string][] = [
  ["asset_code", "Required. The tag on the asset; unique."],
  ["name", "Required. What the asset is (e.g. Dell Latitude 5420 laptop)."],
  ["category", "Required. A category under Assets (IT Equipment, Office Furniture...)."],
  ["asset_type", "Optional. What the asset is (Laptop, Printer, Generator); a new type is added to the list."],
  ["classification", "Optional. Left blank, it is the category (the asset class)."],
  ["serial_number", "Optional. Manufacturer's serial or chassis number."],
  ["model / manufacturer", "Optional."],
  ["project / donor", "Optional. Project ID or title; funder name."],
  ["office", "Required. The office the asset is in."],
  ["custodian", "Optional. Email of the staff member holding it."],
  ["acquisition_date", "Required. YYYY-MM-DD."],
  ["cost_ngn / cost_usd", "Optional. Purchase cost."],
  ["condition", "Optional. One of the asset conditions set up in Admin."],
  ["estimated_life_span / depreciation_rate", "Optional. For depreciation."],
];

export default function AssetRegisterUpload() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [checked, setChecked] = useState<File | null>(null);
  const [result, setResult] = useState<UploadResult<AssetRow> | null>(null);
  const run = useUploadCheckPost<AssetRow>("config/items/asset-register-upload/", [["items"]]);

  const send = async (commit: boolean) => {
    if (!file) return;
    const r = await run.mutateAsync({ file, commit });
    setResult(r);
    if (!commit && r.ok) setChecked(file);
    if (commit && r.ok) {
      toast.success(r.message);
      setChecked(null);
    }
  };
  const postReason = !file
    ? "Choose a file first."
    : result?.committed
      ? "This file has been added."
      : checked !== file
        ? "Check the file first; it is added when every row is correct."
        : run.isPending
          ? "Working..."
          : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Asset register upload"
        backHref="/dashboard/admin/inventory-management/assets"
        backLabel="Assets"
        subtitle="Load the assets AHNi already holds, one row per tagged asset. They join the asset register and Finance's fixed asset register for depreciation."
      />
      <SectionCard
        title="1. Get the template"
        subtitle="A CSV file that opens in Excel. Keep the header row."
        actions={
          <Button variant="outline" onClick={() => downloadFile("config/items/asset-register-template/", "asset-register-template.csv").catch(() => toast.error("The template could not be downloaded."))}>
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
          A tag already in the register is refused, so a file can't add the same asset twice. A state office loads its
          own office's assets; HQ loads any office.
        </InfoNote>
      </SectionCard>

      <SectionCard title="2. Check the file" subtitle="Checking saves nothing.">
        <div className="flex flex-wrap items-center gap-3">
          <input ref={fileRef} type="file" accept=".csv,.xlsx" className="hidden" aria-label="Asset register file" onChange={(e) => { setFile(e.target.files?.[0] || null); setResult(null); setChecked(null); }} />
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
            {result.ok ? <OkNote>{result.message}</OkNote> : <ServerProblems problems={[result.message]} title="The file needs correcting" />}
            <ListTable head={["Row", "Tag", "Asset", "Office / custodian", "Project / donor", "Acquired", "Cost (NGN)", "Condition", "Check"]}>
              {result.rows.map((r) => (
                <tr key={r.row} className={`border-t border-gray-100 ${r.errors.length ? "bg-red-50" : ""}`}>
                  <td className={td}>{r.row}</td>
                  <td className={`${td} font-mono text-xs`}>{r.asset_code || "-"}</td>
                  <td className={td}>
                    <div className="font-medium text-gray-900">{r.name || "-"}</div>
                    <div className="text-xs text-gray-500">{[r.category, r.asset_type && `type ${r.asset_type}${r.asset_type_new ? " (new)" : ""}`, r.classification && `class ${r.classification}`, r.serial_number].filter(Boolean).join(", ")}</div>
                  </td>
                  <td className={td}>
                    <div>{r.office || "-"}</div>
                    <div className="text-xs text-gray-500">{r.custodian || "No custodian"}</div>
                  </td>
                  <td className={td}>{[r.project, r.donor].filter(Boolean).join(" / ") || "-"}</td>
                  <td className={td}>{r.acquisition_date || "-"}</td>
                  <td className={tdNum}>{r.cost_ngn ? money(r.cost_ngn) : "-"}</td>
                  <td className={td}>{r.condition || "-"}</td>
                  <td className={td}>
                    {r.errors.length ? (
                      <ul className="list-disc space-y-1 pl-4 text-xs text-red-700">
                        {r.errors.map((e, i) => <li key={i}>{e}</li>)}
                      </ul>
                    ) : (
                      <span className="text-xs text-green-700">{result.committed ? "Added" : "Ready"}</span>
                    )}
                  </td>
                </tr>
              ))}
            </ListTable>
          </div>
        )}
      </SectionCard>

      <SectionCard title="3. Add the assets" subtitle="Adds every row, or none if any row has a problem.">
        <ReasonButton disabledReason={postReason} onClick={() => send(true)}>
          <Upload size={16} /> Add to the register
        </ReasonButton>
      </SectionCard>
    </div>
  );
}
