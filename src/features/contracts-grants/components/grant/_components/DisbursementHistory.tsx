"use client";

import React, { useMemo, useState } from "react";
import { TotalIncomeSvg, TotalExpenditureSvg } from "assets/svgs/CAndGSvgs";
import DataTable from "@/components/Table/DataTable";
import { IGrantSingleData } from "@/features/contracts-grants/types/grants";
import { useParams } from "next/navigation";
import { formatNumberCurrency } from "@/utils/utls";
import { ColumnDef } from "@tanstack/react-table";
import { IDisbursementPaginatedData } from "../../../types/grants";
import { Badge } from "@/components/ui/badge";
import { useGetAllDisbursements } from "../../../controllers/disbursementController";
import { Button } from "@/components/ui/button";
import { useAppDispatch } from "@/hooks/useStore";
import { openDialog } from "@/store/ui";
import { DialogType } from "@/constants/dialogs";

// Calculate total disbursed amount from real data
const calculateTotalDisbursed = (disbursements: IDisbursementPaginatedData[] = []) => {
    return disbursements.reduce((total, disbursement) => {
        const amount = parseFloat(disbursement.amount || "0") || 0;
        return total + amount;
    }, 0).toString();
};

// Disbursement table columns
const makeDisbursementColumns = (currency: string = "USD"): ColumnDef<IDisbursementPaginatedData>[] => [
    {
        accessorKey: "disbursement_date",
        header: "Date",
        cell: ({ row }) => {
            const date = new Date(row.original.disbursement_date);
            return <span>{date.toLocaleDateString()}</span>;
        },
    },
    {
        accessorKey: "description",
        header: "Description",
        cell: ({ row }) => (
            <div className="max-w-xs">
                <p className="font-medium">{row.original.description}</p>
                {row.original.reference_number && (
                    <p className="text-sm text-gray-500">Ref: {row.original.reference_number}</p>
                )}
            </div>
        ),
    },
    {
        accessorKey: "amount",
        header: "Amount",
        cell: ({ row }) => {
            return (
                <span className="font-semibold text-green-600">
                    {formatNumberCurrency(row.original.amount, currency)}
                </span>
            );
        },
    },
    {
        accessorKey: "disbursement_method",
        header: "Method",
        cell: ({ row }) => {
            if (!row.original.disbursement_method) return <span>-</span>;
            return (
                <Badge variant="outline" className="text-xs">
                    {row.original.disbursement_method}
                </Badge>
            );
        },
    },
    {
        accessorKey: "created_datetime",
        header: "Recorded On",
        cell: ({ row }) => {
            const date = new Date(row.original.created_datetime);
            return <span className="text-sm text-gray-500">{date.toLocaleDateString()}</span>;
        },
    },
];

const DisbursementHistory: React.FC<any> = ({
    total_disbursement_amount,
    total_obligation_amount,
    project_id,
    currency,
}: IGrantSingleData & { total_disbursement_amount?: string; currency?: string }) => {
    const cur = currency || "USD";
    const { id } = useParams();
    const grantId = typeof id === 'string' ? id : Array.isArray(id) ? id[0] : undefined;

    const [page, setPage] = useState(1);

    const { data, isFetching, error } = useGetAllDisbursements({
        grantId: grantId || "",
        page,
        size: 20,
        enabled: !!grantId,
    });

    // Calculate total disbursed from real data
    const actualTotalDisbursed = useMemo(() => {
        if (data?.data?.results) {
            return calculateTotalDisbursed(data.data.results);
        }
        return "0";
    }, [data?.data?.results]);

    const StatsCard = useMemo(() => {
        // Calculate pending disbursements: Total Obligation - Total Disbursed
        // Handle potential type conversion issues that might occur in backend
        let obligation = 0;
        let disbursed = 0;
        let pending = 0;

        try {
            obligation = parseFloat(total_obligation_amount?.toString() || "0") || 0;
            disbursed = parseFloat(actualTotalDisbursed || "0") || 0; // Use real calculated amount
            pending = obligation - disbursed;
        } catch (error) {
            console.warn("Error calculating disbursement balance:", error);
            pending = 0;
        }

        return [
            {
                id: 1,
                name: "Total Obligation",
                stat: total_obligation_amount
                    ? formatNumberCurrency(total_obligation_amount, cur)
                    : formatNumberCurrency("0", cur),
                icon: <TotalIncomeSvg />,
                borderColor: "border-l-green-600",
                textColor: "text-green-700"
            },
            {
                id: 2,
                name: "Total Disbursed",
                stat: formatNumberCurrency(disbursed.toString(), cur),
                icon: <TotalExpenditureSvg />,
                borderColor: "border-l-blue-600",
                textColor: "text-blue-700"
            },
            {
                id: 3,
                name: "Pending Disbursement",
                stat: formatNumberCurrency(pending.toString(), cur),
                icon: <TotalIncomeSvg />,
                borderColor: "border-l-amber-600",
                textColor: "text-amber-700"
            },
        ];
    }, [actualTotalDisbursed, total_obligation_amount]);

    // Log errors only when they occur
    if (error) {
        console.error("Disbursement API Error:", error);
    }

    const dispatch = useAppDispatch();
    // Donor money received is recorded here, on the project (Finance): currency, rate and the
    // project bank account it went into; it posts to the project's books at its naira value.
    const recordDisbursement = () =>
        dispatch(openDialog({
            type: DialogType.ADD_DISBURSEMENT_MODAL,
            dialogProps: { header: "Record donor disbursement", width: "max-w-lg", grantId, projectId: grantId },
        }));

    return (
        <section className="w-full flex flex-col px-5 space-y-[1.25rem]">
            {grantId && (
                <div className="flex justify-end">
                    <Button type="button" onClick={recordDisbursement}>Record donor disbursement</Button>
                </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {StatsCard.map((item, index) => {
                    return (
                        <div
                            className={`bg-white border border-gray-200 ${item.borderColor} border-l-4 px-6 py-5 rounded-lg flex items-center justify-between`}
                            key={index}
                        >
                            <div className="flex-shrink-0 opacity-60">
                                {item.icon}
                            </div>
                            <div className="text-end space-y-1">
                                <p className="text-xs font-medium text-gray-500 uppercase">{item.name}</p>
                                <p className={`text-2xl font-bold ${item.textColor}`}>
                                    {item.stat}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>
            <div className="w-full bg-white border rounded-lg p-2">
                {error && (
                    <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
                        <p className="text-red-800 font-medium">Error loading disbursement data:</p>
                        <p className="text-red-600 text-sm mt-1">{error.message}</p>
                        {error.message && error.message.includes("decimal.InvalidOperation") && (
                            <div className="mt-2 p-2 bg-yellow-50 border border-yellow-200 rounded">
                                <p className="text-yellow-800 text-xs font-medium">Backend Decimal Error:</p>
                                <p className="text-yellow-700 text-xs">The backend is encountering invalid decimal operations. This usually means there are NULL or invalid values in the financial data. The backend team needs to add null-safe decimal handling in the disbursement calculations.</p>
                            </div>
                        )}
                    </div>
                )}
                {!grantId && (
                    <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                        <p className="text-yellow-800 font-medium">No Grant ID found</p>
                        <p className="text-yellow-600 text-sm mt-1">Unable to load disbursement data without a valid grant ID</p>
                    </div>
                )}
                <DataTable
                    columns={makeDisbursementColumns(cur)}
                    data={data?.data?.results || []}
                    isLoading={isFetching}
                    pagination={{
                        total: data?.data?.paginator?.count ?? 0,
                        pageSize: data?.data?.paginator?.page_size ?? 0,
                        onChange: (page: number) => setPage(page),
                    }}
                />
            </div>
        </section>
    );
};

export default DisbursementHistory;