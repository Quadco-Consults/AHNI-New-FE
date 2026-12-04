"use client";

/**
 * The printed Asset Register: one line per asset with its tag, description, serial number, category,
 * office, custodian, project / donor, acquisition date, cost, accumulated depreciation, net book value
 * and condition, with totals. Filters: office, project, donor, category, and in use / disposed.
 * Office scoping is the server's: HQ sees every office, a state office its own.
 * Backend: config/items/asset-register-document/ (modules/config/endpoints/item.py)
 */
import { useRouter, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";
import { apiCall, unwrap } from "@/lib/apiResource";
import {
  DocFields,
  DocSection,
  DocumentFooter,
  DocumentHeader,
  DocumentPage,
  DocumentToolbar,
  docDate,
  docMoney,
  docTable,
  docTd,
  docTdRight,
  docTh,
  docThRight,
} from "@/components/documents/DocumentShell";
import { inputClass } from "@/components/workflow/RecordUi";
import { useGetAllLocationsQuery } from "@/features/modules/controllers/config/locationController";
import { useGetAllProjects } from "@/features/projects/controllers/projectController";
import { useGetAllCategories } from "@/features/modules/controllers/config/categoryController";
import { useGetAllFundingSourcesManager } from "@/features/modules/controllers/project/fundingSourceController";

type Row = {
  id: string;
  tag: string | null;
  description: string;
  serial_number: string | null;
  category: string | null;
  office: string | null;
  custodian: string | null;
  project: string | null;
  project_title: string | null;
  donor: string | null;
  acquisition_date: string | null;
  cost: string;
  accumulated_depreciation: string;
  net_book_value: string;
  condition: string | null;
  status: string;
};
type Register = {
  title: string;
  as_at: string;
  prepared_by: string;
  scope: string;
  filters: Record<string, string>;
  status: string;
  count: number;
  rows: Row[];
  totals: { cost: string; accumulated: string; nbv: string };
};

const FILTERS = ["location", "project", "donor", "category", "status"] as const;
const list = (d: any): any[] => d?.data?.results || d?.results || [];

export default function AssetRegisterDocument() {
  const router = useRouter();
  const sp = useSearchParams();
  const f = Object.fromEntries(FILTERS.map((k) => [k, sp?.get(k) || ""])) as Record<(typeof FILTERS)[number], string>;
  const set = (k: string, v: string) => {
    const next = { ...f, [k]: v };
    const q = new URLSearchParams(Object.entries(next).filter(([, x]) => x) as [string, string][]);
    router.replace(`/dashboard/admin/assets/register${q.toString() ? `?${q}` : ""}`);
  };

  const { data: locs } = useGetAllLocationsQuery({ page: 1, size: 200 } as any);
  const { data: projects } = useGetAllProjects({ page: 1, size: 200 });
  const { data: cats } = useGetAllCategories({ page: 1, size: 200 });
  const { data: donors } = useGetAllFundingSourcesManager({ page: 1, size: 200 });
  const assetCats = list(cats).filter((c: any) => c.parent && /^assets$/i.test(c.parent?.name || c.parent_name || ""));
  const categoryOptions = assetCats.length ? assetCats : list(cats).filter((c: any) => !/consumable|medical supplies/i.test(c.name));

  const { data: reg, isLoading, error } = useQuery<Register>({
    queryKey: ["asset-register-document", f],
    queryFn: async () =>
      unwrap<Register>(
        await apiCall(() =>
          AxiosWithToken.get("config/items/asset-register-document/", {
            params: Object.fromEntries(Object.entries(f).filter(([, v]) => v)),
          })
        )
      ),
    refetchOnWindowFocus: false,
  });

  const select = (k: string, label: string, options: { value: string; label: string }[], all: string) => (
    <select aria-label={label} title={label} className={inputClass} style={{ width: 200 }} value={(f as any)[k]} onChange={(e) => set(k, e.target.value)}>
      <option value="">{all}</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  );

  const filtersText = reg
    ? [
        reg.filters.office && `Office: ${reg.filters.office}`,
        reg.filters.project && `Project: ${reg.filters.project}`,
        reg.filters.donor && `Donor: ${reg.filters.donor}`,
        reg.filters.category && `Category: ${reg.filters.category}`,
      ].filter(Boolean)
    : [];

  return (
    <div className="bg-gray-50 p-4 print:bg-white print:p-0">
      <DocumentToolbar onBack={() => router.back()} onPrint={reg && reg.rows.length ? () => window.print() : undefined} printLabel="Print or save as PDF">
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          {select("location", "Office", list(locs).map((o: any) => ({ value: String(o.id), label: o.name })), "All my offices")}
          {select("project", "Project", list(projects).map((p: any) => ({ value: String(p.id), label: p.project_id ? `${p.project_id} - ${p.title}` : p.title })), "All projects")}
          {select("donor", "Donor", list(donors).map((d: any) => ({ value: String(d.id), label: d.name })), "All donors")}
          {select("category", "Category", categoryOptions.map((c: any) => ({ value: String(c.id), label: c.name })), "All categories")}
          {select("status", "Status", [{ value: "disposed", label: "Disposed" }, { value: "all", label: "In use and disposed" }], "In use")}
        </div>
      </DocumentToolbar>

      {isLoading ? (
        <p className="text-center text-sm text-gray-500">Loading...</p>
      ) : error || !reg ? (
        <p className="text-center text-sm text-gray-600">{(error as any)?.problems?.join(" ") || (error as Error)?.message || "The asset register could not be loaded."}</p>
      ) : (
        <DocumentPage wide>
          <DocumentHeader title="Asset Register" subtitle={reg.scope} date={reg.as_at} dateLabel="As at" />
          <DocSection>
            <DocFields
              rows={[
                ["Offices", reg.scope],
                ["Showing", reg.status === "disposed" ? "Disposed assets" : reg.status === "all" ? "Assets in use and disposed" : "Assets in use"],
                ["Filters", filtersText.length ? filtersText.join("; ") : "None"],
                ["Number of assets", String(reg.count)],
              ]}
            />
          </DocSection>
          <DocSection title="Assets">
            <table className={`${docTable} !text-[11px]`}>
              <thead>
                <tr>
                  <th className={docTh}>S/N</th>
                  <th className={docTh}>Tag</th>
                  <th className={docTh}>Description</th>
                  <th className={docTh}>Serial no.</th>
                  <th className={docTh}>Category</th>
                  <th className={docTh}>Office</th>
                  <th className={docTh}>Custodian</th>
                  <th className={docTh}>Project / donor</th>
                  <th className={docTh}>Acquired</th>
                  <th className={docThRight}>Cost (NGN)</th>
                  <th className={docThRight}>Accum. depreciation</th>
                  <th className={docThRight}>Net book value</th>
                  <th className={docTh}>Condition</th>
                </tr>
              </thead>
              <tbody>
                {reg.rows.length === 0 ? (
                  <tr>
                    <td className={docTd} colSpan={13}>
                      No assets match these filters. Change the filters, or add assets (upload the register or receive them through a GRN).
                    </td>
                  </tr>
                ) : (
                  reg.rows.map((r, i) => (
                    <tr key={r.id}>
                      <td className={docTd}>{i + 1}</td>
                      <td className={docTd}>{r.tag || "No tag"}</td>
                      <td className={docTd}>
                        {r.description}
                        {r.status !== "In use" ? ` (${r.status})` : ""}
                      </td>
                      <td className={docTd}>{r.serial_number || ""}</td>
                      <td className={docTd}>{r.category || ""}</td>
                      <td className={docTd}>{r.office || ""}</td>
                      <td className={docTd}>{r.custodian || "Unassigned"}</td>
                      <td className={docTd}>{[r.project, r.donor].filter(Boolean).join(" / ")}</td>
                      <td className={docTd}>{docDate(r.acquisition_date)}</td>
                      <td className={docTdRight}>{docMoney(r.cost)}</td>
                      <td className={docTdRight}>{docMoney(r.accumulated_depreciation)}</td>
                      <td className={docTdRight}>{docMoney(r.net_book_value)}</td>
                      <td className={docTd}>{r.condition || ""}</td>
                    </tr>
                  ))
                )}
              </tbody>
              {reg.rows.length > 0 && (
                <tfoot>
                  <tr>
                    <td className={`${docTd} font-bold`} colSpan={9}>
                      Total ({reg.count} assets)
                    </td>
                    <td className={`${docTdRight} font-bold`}>{docMoney(reg.totals.cost)}</td>
                    <td className={`${docTdRight} font-bold`}>{docMoney(reg.totals.accumulated)}</td>
                    <td className={`${docTdRight} font-bold`}>{docMoney(reg.totals.nbv)}</td>
                    <td className={docTd}></td>
                  </tr>
                </tfoot>
              )}
            </table>
          </DocSection>
          <DocumentFooter note={`Prepared by ${reg.prepared_by}. Depreciation is straight line, posted monthly; net book value = cost - accumulated depreciation.`} />
        </DocumentPage>
      )}
    </div>
  );
}
