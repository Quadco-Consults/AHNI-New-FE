"use client";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
// import { TAssetSingleData } from "@/features/admin/types/inventory-management/asset";
// import { ColumnDef } from "@tanstack/react-table";
import DescriptionCard from "@/components/DescriptionCard";
import { LoadingSpinner } from "@/components/Loading";
import { useSearchParams, useParams } from "next/navigation";
import BackNavigation from "@/components/BackNavigation";
import { useGetSingleItemQuery } from "@/features/modules/controllers";
import { ColumnDef } from "@tanstack/react-table";
import TableFilters from "@/components/TableFilters";
import DataTable from "@/components/DataTable";
import {
  useGetAssetHistoryQuery,
  AssetHistoryData,
} from "@/features/admin/controllers/assetHistoryController";
import { useState, useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import AxiosWithToken from "@/constants/api_management/MyHttpHelperWithToken";

export default function AssetDetails() {
  const params = useSearchParams();
  const routeParams = useParams();
  // the id comes from the address (/assets/<id>/...) or, from older links, ?id=
  const assetId = params.get("id") || (routeParams?.id && routeParams.id !== ":id" ? String(routeParams.id) : null);
  const [historyPage, setHistoryPage] = useState(1);

  const { data: asset, isLoading } = useGetSingleItemQuery(
    assetId || "",
    !!assetId
  );

  // Determine if this is a vehicle based on category or asset type
  const isVehicle = useMemo(() => {
    if (!asset?.data) return false;

    // Check category name
    const categoryName =
      typeof asset.data.category === 'object' && asset.data.category?.name
        ? asset.data.category.name.toLowerCase()
        : asset.data.category_detail?.name?.toLowerCase() || "";

    // Check asset type name as fallback
    const assetTypeName = asset.data.asset_type?.name?.toLowerCase() || "";

    // Check if it's categorized as a vehicle
    const hasVehicleCategory = categoryName.includes("vehicle") || assetTypeName.includes("vehicle");

    // Additional safety check: Only show vehicle fields if it actually HAS vehicle data
    // This prevents incorrectly categorized assets from showing vehicle fields
    const hasVehicleData = !!(
      asset.data.plate_number ||
      asset.data.chasis_number ||
      asset.data.engine_number ||
      asset.data.make ||
      asset.data.odometer_reading
    );

    // Only consider it a vehicle if BOTH conditions are true:
    // 1. It's in a vehicle category
    // 2. It has at least one vehicle-specific field populated
    const isVehicleAsset = hasVehicleCategory && hasVehicleData;

    return isVehicleAsset;
  }, [asset]);

  const { data: assetHistory, isLoading: isHistoryLoading } =
    useGetAssetHistoryQuery({
      asset_id: assetId || "",
      page: historyPage,
      size: 10,
      enabled: !!assetId,
    });

  // Client-side filter to ensure only history for this asset is shown
  // This is a temporary workaround until backend properly filters by asset_id
  const filteredAssetHistory = useMemo(() => {
    if (!assetHistory?.data?.results || !assetId) return [];

    return assetHistory.data.results.filter(
      (history) => history.asset?.id === assetId
    );
  }, [assetHistory, assetId]);

  return (
    <>
      <BackNavigation />

      <Card>
        <CardHeader className='font-bold'>
          {asset?.data?.name}
          <Separator className='mt-4' />
        </CardHeader>

        {isLoading ? (
          <LoadingSpinner />
        ) : (
          asset && (
            <>
              <CardContent className='grid grid-cols-4 gap-y-8 gap-x-4'>
                <DescriptionCard
                  label='Asset Name'
                  description={asset?.data?.name}
                />

                <DescriptionCard
                  label='Assignee'
                  description={
                    asset?.data?.assignee?.first_name &&
                    asset?.data?.assignee?.last_name
                      ? `${asset?.data?.assignee?.first_name} ${asset?.data?.assignee?.last_name}`
                      : asset?.data?.assignee?.full_name || asset?.data?.assignee?.name || "Not assigned"
                  }
                />

                <DescriptionCard
                  label='Asset Code'
                  description={asset?.data?.asset_code || "N/A"}
                />

                <DescriptionCard
                  label='Acquisition Date'
                  description={asset?.data?.acquisition_date || "N/A"}
                />

                <DescriptionCard
                  label='Asset Type'
                  description={asset?.data?.asset_type?.name || "N/A"}
                />
                <DescriptionCard
                  label='Serial Number'
                  description={asset?.data?.serial_number || asset?.data?.asset_type?.serial_number || "N/A"}
                />
                <DescriptionCard
                  label='Funding Source'
                  description={
                    asset?.data?.project?.funding_sources?.length > 0
                      ? asset.data?.project?.funding_sources
                          .map((source) => source.name)
                          .join(", ")
                      : "N/A"
                  }
                />

                <DescriptionCard
                  label='State'
                  description={asset?.data?.state || "N/A"}
                />

                {!isVehicle && (
                  <DescriptionCard
                    label='Model'
                    description={asset?.data?.model || "N/A"}
                  />
                )}

                <DescriptionCard
                  label='Assigned To'
                  description={asset?.data?.assignee?.full_name || "N/A"}
                />

                <DescriptionCard
                  label='Asset Condition'
                  description={asset?.data?.asset_condition?.name || "N/A"}
                />

                <DescriptionCard
                  label='Manufacturer'
                  description={
                    (asset?.data as any)?.manufacturer ||
                    (asset?.data as any)?.asset_type?.manufacturer ||
                    "N/A"
                  }
                />

                <div>
                  <DescriptionCard
                    label='Location'
                    description={asset?.data?.location?.name || "N/A"}
                  />
                  <p className='text-xs text-gray-500 mt-1'>
                    Office and custodian change only through an approved asset movement request.{" "}
                    <Link className='text-blue-700 underline' href='/dashboard/admin/asset-request/create'>Request a movement</Link>
                  </p>
                </div>

                <DescriptionCard
                  label='Useful Life (years)'
                  description={asset?.data?.estimated_life_span || "N/A"}
                />

                <DescriptionCard
                  label='Asset Classification'
                  description={asset?.data?.classification?.name || "N/A"}
                />

                <DescriptionCard
                  label='USD Cost'
                  description={`$${asset?.data?.usd_cost}` || "N/A"}
                />

                <DescriptionCard
                  label='NGN Cost'
                  description={`₦${asset?.data?.ngn_cost}` || "N/A"}
                />

                <DescriptionCard
                  label='Unit'
                  description={asset?.data?.unit || "N/A"}
                />

                <DescriptionCard
                  label='Implementer'
                  description={asset?.data?.implementer?.name || "N/A"}
                />

                {isVehicle && (
                  <>
                    {/* Section Header: Basic Vehicle Information */}
                    <div className='col-span-4 mt-6'>
                      <h3 className='font-bold text-lg text-gray-800 border-b-2 border-gray-300 pb-2'>
                        Basic Vehicle Information
                      </h3>
                    </div>

                    <DescriptionCard
                      label='Plate Number'
                      description={asset?.data?.plate_number || "N/A"}
                    />

                    <DescriptionCard
                      label='VIN Number'
                      description={asset?.data?.chasis_number || "N/A"}
                    />

                    <DescriptionCard
                      label='Engine Number'
                      description={asset?.data?.engine_number || "N/A"}
                    />

                    <DescriptionCard
                      label='Make'
                      description={asset?.data?.make || "N/A"}
                    />

                    <DescriptionCard
                      label='Model'
                      description={asset?.data?.model || "N/A"}
                    />

                    <DescriptionCard
                      label='Current Odometer Reading'
                      description={
                        asset?.data?.odometer_reading
                          ? `${Number(asset.data.odometer_reading).toLocaleString()} km`
                          : "N/A"
                      }
                    />

                    {/* Section Header: Additional Vehicle Details */}
                    <div className='col-span-4 mt-6'>
                      <h3 className='font-bold text-lg text-gray-800 border-b-2 border-gray-300 pb-2'>
                        Additional Vehicle Details
                      </h3>
                    </div>

                    <DescriptionCard
                      label='Manufacture Year'
                      description={asset?.data?.manufacture_year || "N/A"}
                    />

                    <DescriptionCard
                      label='Vehicle Color'
                      description={asset?.data?.vehicle_color || "N/A"}
                    />

                    <DescriptionCard
                      label='Fuel Type'
                      description={asset?.data?.fuel_type || "N/A"}
                    />

                    <DescriptionCard
                      label='Seating Capacity'
                      description={
                        asset?.data?.seating_capacity
                          ? `${asset.data.seating_capacity} seats`
                          : "N/A"
                      }
                    />

                    <DescriptionCard
                      label='Fuel tank capacity'
                      description={
                        (asset?.data as any)?.fuel_tank_capacity
                          ? `${Number((asset?.data as any).fuel_tank_capacity).toLocaleString()} litres`
                          : "Not recorded"
                      }
                    />

                    <DescriptionCard
                      label='Vehicle Type'
                      description={asset?.data?.vehicle_type || "N/A"}
                    />

                    {/* Section Header: Registration & Insurance */}
                    <div className='col-span-4 mt-6'>
                      <h3 className='font-bold text-lg text-gray-800 border-b-2 border-gray-300 pb-2'>
                        Registration & Insurance
                      </h3>
                    </div>

                    <DescriptionCard
                      label='Registration Number'
                      description={asset?.data?.registration_number || "N/A"}
                    />

                    <DescriptionCard
                      label='Registration Expiry Date'
                      description={
                        asset?.data?.registration_expiry_date
                          ? new Date(asset.data.registration_expiry_date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })
                          : "N/A"
                      }
                    />

                    <DescriptionCard
                      label='Insurance Policy Number'
                      description={asset?.data?.insurance_policy_number || "N/A"}
                    />

                    <DescriptionCard
                      label='Insurance Provider'
                      description={asset?.data?.insurance_provider || "N/A"}
                    />

                    <DescriptionCard
                      label='Insurance Expiry Date'
                      description={
                        asset?.data?.insurance_expiry_date
                          ? new Date(asset.data.insurance_expiry_date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })
                          : "N/A"
                      }
                    />

                    {/* Section Header: Maintenance Schedule */}
                    <div className='col-span-4 mt-6'>
                      <h3 className='font-bold text-lg text-gray-800 border-b-2 border-gray-300 pb-2'>
                        Maintenance Schedule
                      </h3>
                    </div>

                    <DescriptionCard
                      label='Last Service Date'
                      description={
                        asset?.data?.last_service_date
                          ? new Date(asset.data.last_service_date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })
                          : "N/A"
                      }
                    />

                    <DescriptionCard
                      label='Next Service Date'
                      description={
                        asset?.data?.next_service_date
                          ? new Date(asset.data.next_service_date).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'long',
                              day: 'numeric'
                            })
                          : "N/A"
                      }
                    />

                    <DescriptionCard
                      label='Service Interval'
                      description={
                        asset?.data?.service_interval_km
                          ? `Every ${Number(asset.data.service_interval_km).toLocaleString()} km`
                          : "N/A"
                      }
                    />
                  </>
                )}

                <div className='col-span-3'>
                  <DescriptionCard
                    label='Description'
                    description={asset?.data?.description || "N/A"}
                  />
                </div>
              </CardContent>

              <CardHeader className='font-bold text-lg'>
                <Separator className='my-4' />
                Asset history
                <p className='text-sm font-normal text-gray-600'>
                  Moves and reassignments, repairs, receipt, disposal approval and disposal.
                </p>
              </CardHeader>

              <div className='px-5 pb-6'>
                {isHistoryLoading ? (
                  <div className='flex justify-center items-center py-8'>
                    <LoadingSpinner />
                  </div>
                ) : filteredAssetHistory.length === 0 ? (
                  <div className='text-center py-8 text-gray-500'>
                    <p className='text-sm'>Nothing recorded for this asset yet.</p>
                    <p className='text-xs mt-2'>Approved movements, repairs, receipts and disposals appear here.</p>
                  </div>
                ) : (
                  <TableFilters>
                    <DataTable
                      data={filteredAssetHistory}
                      columns={columns}
                      isLoading={false}
                      pagination={{
                        total: assetHistory?.data?.pagination?.count ?? filteredAssetHistory.length,
                        pageSize: assetHistory?.data.pagination.page_size ?? 10,
                        onChange: (page: number) => setHistoryPage(page),
                      }}
                    />
                  </TableFilters>
                )}
              </div>

              <CardHeader className='font-bold text-lg'>
                <Separator className='my-4' />
                Maintenance history
              </CardHeader>
              <div className='px-5 pb-6'>
                <MaintenanceHistory assetId={assetId || ""} />
              </div>
            </>
          )
        )}
      </Card>
    </>
  );
}

const personName = (u: any): string | null => {
  if (!u) return null;
  if (typeof u === "string") return null; // a bare id (not nested)
  return u.full_name || [u.first_name, u.last_name].filter(Boolean).join(" ") || u.email || null;
};

const TYPE_LABEL: Record<string, string> = {
  MOVEMENT: "Moved / reassigned",
  DISPOSAL: "Disposal approved",
  DISPOSED: "Disposed (Finance)",
  MAINTENANCE: "Repaired",
  RECEIVED: "Received (GRN)",
  REGISTERED: "Added to the register",
};

const TYPE_COLOUR: Record<string, string> = {
  MOVEMENT: "bg-blue-100 text-blue-800",
  DISPOSAL: "bg-orange-100 text-orange-800",
  DISPOSED: "bg-red-100 text-red-800",
  MAINTENANCE: "bg-yellow-100 text-yellow-800",
  RECEIVED: "bg-green-100 text-green-800",
  REGISTERED: "bg-gray-100 text-gray-800",
};

const naira = (v: any) =>
  v == null || v === "" ? "-" : new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(Number(v));

const columns: ColumnDef<any>[] = [
  {
    header: "Date",
    accessorKey: "created_datetime",
    cell: ({ row }) => {
      const d = new Date(row.original.created_datetime);
      return isNaN(d.getTime()) ? "-" : d.toLocaleDateString("en-GB", { year: "numeric", month: "short", day: "numeric" });
    },
  },
  {
    header: "What happened",
    accessorKey: "type",
    cell: ({ row }) => {
      const t = row.original.type;
      return (
        <span className={`px-2 py-1 rounded-full text-xs font-medium ${TYPE_COLOUR[t] || "bg-gray-100 text-gray-800"}`}>
          {TYPE_LABEL[t] || t}
        </span>
      );
    },
  },
  {
    header: "Office",
    id: "office",
    cell: ({ row }) => {
      const f = row.original.from_location?.name;
      const t = row.original.to_location?.name;
      if (f && t && f !== t) return `${f} to ${t}`;
      return t || f || "-";
    },
  },
  {
    header: "Custodian",
    id: "custodian",
    cell: ({ row }) => {
      const before = personName(row.original.from_assignee);
      const now = personName(row.original.assignee);
      if (before && now && before !== now) return `${before} to ${now}`;
      return now || before || "-";
    },
  },
  {
    header: "Details",
    id: "note",
    cell: ({ row }) => <span className='text-sm'>{row.original.note || "-"}</span>,
    size: 280,
  },
  {
    header: "Reference",
    accessorKey: "reference",
    cell: ({ row }) => row.original.reference || "-",
  },
  {
    header: "Amount",
    accessorKey: "amount",
    cell: ({ row }) => (row.original.amount != null ? naira(row.original.amount) : "-"),
  },
];

function MaintenanceHistory({ assetId }: { assetId: string }) {
  const { data, isLoading } = useQuery({
    queryKey: ["asset-maintenance", "for-asset", assetId],
    queryFn: async () => (await AxiosWithToken.get("/admins/assets/maintenance/", { params: { asset: assetId, size: 50 } })).data,
    enabled: !!assetId,
    refetchOnWindowFocus: false,
  });
  const rows: any[] = (data as any)?.data?.results || (data as any)?.results || [];
  if (isLoading) return <div className='flex justify-center py-6'><LoadingSpinner /></div>;
  if (!rows.length) {
    return (
      <div className='text-center py-6 text-gray-500 text-sm'>
        No maintenance recorded for this asset. Repairs are requested and recorded under Admin &gt; Asset Maintenance.
      </div>
    );
  }
  return (
    <div className='overflow-x-auto'>
      <table className='w-full text-sm'>
        <thead>
          <tr className='text-left text-gray-600 border-b'>
            <th className='py-2 pr-4'>Requested</th>
            <th className='py-2 pr-4'>Type</th>
            <th className='py-2 pr-4'>Status</th>
            <th className='py-2 pr-4'>Repaired by</th>
            <th className='py-2 pr-4'>Date repaired</th>
            <th className='py-2 pr-4 text-right'>Estimate</th>
            <th className='py-2 pr-4 text-right'>Actual cost</th>
            <th className='py-2'></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((m) => (
            <tr key={m.id} className='border-b last:border-0'>
              <td className='py-2 pr-4'>{m.maintenance_datetime ? new Date(m.maintenance_datetime).toLocaleDateString("en-GB") : "-"}</td>
              <td className='py-2 pr-4'>{m.maintenance_type || "-"}</td>
              <td className='py-2 pr-4'>{m.status === "COMPLETED" ? "Completed (repaired)" : m.status}</td>
              <td className='py-2 pr-4'>{m.repair?.vendor || "-"}</td>
              <td className='py-2 pr-4'>{m.repair?.completed_date || "-"}</td>
              <td className='py-2 pr-4 text-right'>{naira(m.total_cost_estimate)}</td>
              <td className='py-2 pr-4 text-right'>{m.repair?.actual_cost != null ? naira(m.repair.actual_cost) : "-"}</td>
              <td className='py-2'><Link className='text-blue-700 underline' href={`/dashboard/admin/asset-maintenance/${m.id}`}>Open</Link></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
