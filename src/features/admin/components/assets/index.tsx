"use client";

import DataTable from "@/components/Table/DataTable";
import TableFilters from "@/components/Table/TableFilters";
import { Button } from "@/components/ui/button";
import { FileText, Plus, Upload } from "lucide-react";
import Link from "next/link";
import Card from "@/components/Card";
import { useState } from "react";
import { assetColumn } from "@/features/admin/components/table-columns/inventory-management/asset";
import { useGetAllItemsQuery } from "@/features/modules/controllers/config/itemController";
import { useGetAllLocationsQuery } from "@/features/modules/controllers/config/locationController";

export default function AssetHomePage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [office, setOffice] = useState("");
  const { data: locations } = useGetAllLocationsQuery({ page: 1, size: 200 } as any);
  const offices: any[] = (locations as any)?.data?.results || (locations as any)?.results || [];

  const { data: asset, isLoading } = useGetAllItemsQuery({
    page,
    size: 20,
    search,
    // Assets = items with an asset code (wherever they are filed, e.g. AC units under Consumables)
    // or under the Assets category (Vehicles, IT Equipment...). Was a fixed category id only.
    is_asset: true,
    ...(office ? { location: office } : {}),
    // Expand all related fields to get full nested objects
    expand: "category,assignee,asset_type,project,donor,asset_condition,location,classification,implementer",
  });

  return (
    <div className='space-y-5'>
      <div className='flex justify-end items-center gap-3'>
        <select
          aria-label="Office"
          className="h-10 rounded-md border border-input bg-background px-3 text-sm"
          value={office}
          onChange={(e) => { setOffice(e.target.value); setPage(1); }}
          title="A state office sees its own office's assets; HQ sees every office"
        >
          <option value="">All my offices</option>
          {offices.map((o) => (
            <option key={o.id} value={o.id}>{o.name}</option>
          ))}
        </select>
        <Link href="/dashboard/admin/assets/register">
          <Button variant="outline">
            <FileText size={20} />
            Print asset register
          </Button>
        </Link>
        <Link href="/dashboard/admin/inventory-management/assets/upload">
          <Button variant="outline">
            <Upload size={20} />
            Upload asset register
          </Button>
        </Link>
        <Link href='/dashboard/admin/assets/create'>
          <Button>
            <Plus size={20} />
            Create Asset
          </Button>
        </Link>
      </div>

      <Card className='space-y-4'>
        <TableFilters
          onSearchChange={(e) => {
            setSearch(e.target.value);
            setPage(1); // Reset to page 1 when searching
          }}
        >
          <DataTable
            data={asset?.data?.results || []}
            columns={assetColumn}
            isLoading={isLoading}
            pagination={{
              total: asset?.data?.pagination?.count ?? 0,
              pageSize: asset?.data?.pagination?.page_size ?? 0,
              onChange: (page: number) => setPage(page),
            }}
          />
        </TableFilters>
      </Card>
    </div>
  );
}

{
  /* <div className="flex gap-x-4 justify-end">
                <Button variant="outline">
                    <span>
                        <UploadFileSvg />
                    </span>
                    Upload
                </Button>
                <Button variant="custom">
                    <span>
                        <FileDown size={18} />
                    </span>
                    Download
                </Button>
            </div> */
}

/*   <TableFilters
                    // filterAction={<FilterAction />}
                    // leftAction={asset.length > 0 ? <AssetAction /> : ""}
                >
                    <DataTable columns={assestColum} data={drivedData} />
                </TableFilters> */
