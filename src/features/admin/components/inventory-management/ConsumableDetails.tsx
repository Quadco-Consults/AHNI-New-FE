"use client";

import { useState, useEffect } from "react";
import { LoadingSpinner } from "@/components/Loading";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useParams, useSearchParams } from "next/navigation";
import { useGetSingleItemQuery } from "@/features/modules/controllers/config/itemController";
import { useGetAllConsumableStockCardsQuery } from "@/features/admin/controllers/consumableController";
import { useGetItemStocksByItem } from "@/features/admin/controllers/itemStoreStockController";
import ConsumableStockCard from "./ConsumableStockCard";
import ItemStoreStockCard from "./ItemStoreStockCard";
import ConsumableRequisitions from "./ConsumableRequisitions";
import { Package, FileText, ShoppingCart } from "lucide-react";

export default function ConsumableDetails() {
  const { id: consumableId } = useParams();
  const searchParams = useSearchParams();
  const tabParam = searchParams.get("tab");
  const storeIdParam = searchParams.get("store"); // Get store ID if viewing from store context

  // Default to "overview" if no tab param, otherwise use the param
  const [activeTab, setActiveTab] = useState(tabParam || "overview");

  // Update active tab when URL param changes
  useEffect(() => {
    if (tabParam) {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const { data: consumable, isLoading } = useGetSingleItemQuery(
    consumableId || "",
    !!consumableId
  );

  // Fetch stock movement data for Stock Card tab
  // Filter by store if storeIdParam is provided (when viewing from store context)
  const { data: stockCardData, isLoading: stockCardLoading, error: stockCardError } = useGetAllConsumableStockCardsQuery(
    consumableId || "",
    activeTab === "stock",
    storeIdParam || undefined // Pass store ID to filter movements
  );

  // Fetch item stock across stores
  const { data: itemStocksData, isLoading: itemStocksLoading } = useGetItemStocksByItem(
    consumableId || "",
    !!consumableId
  );

  const itemStocks = itemStocksData?.data?.results || [];

  // Find the store name if viewing from store context
  const storeName = storeIdParam
    ? itemStocks.find((stock: any) => stock.store === storeIdParam)?.store_detail?.name
    : undefined;

  return (
    <div>
      <Card className='px-3'>
        {isLoading ? (
          <LoadingSpinner />
        ) : (
          consumable && (
            <>
              <CardHeader className='border-b font-bold'>
                {consumable?.data?.name}
              </CardHeader>
              <CardContent className='space-y-5 pt-6'>
                <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
                  <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent mb-6">
                    <TabsTrigger
                      value="overview"
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-indigo-600 data-[state=active]:bg-transparent data-[state=active]:text-indigo-700"
                    >
                      <Package className="w-4 h-4 mr-2" />
                      Overview
                    </TabsTrigger>
                    <TabsTrigger
                      value="stock"
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-indigo-600 data-[state=active]:bg-transparent data-[state=active]:text-indigo-700"
                    >
                      <FileText className="w-4 h-4 mr-2" />
                      Stock Card
                    </TabsTrigger>
                    <TabsTrigger
                      value="requisitions"
                      className="rounded-none border-b-2 border-transparent data-[state=active]:border-indigo-600 data-[state=active]:bg-transparent data-[state=active]:text-indigo-700"
                    >
                      <ShoppingCart className="w-4 h-4 mr-2" />
                      Requisitions
                    </TabsTrigger>
                  </TabsList>

                  {/* Overview Tab */}
                  <TabsContent value="overview" className="mt-0 space-y-6">
                    {/* Item Details */}
                    <div className='border-b py-2'>
                      {consumable?.data.description}
                    </div>

                    {/* Store Stock Cards */}
                    {itemStocks.length > 0 && (
                      <div className="mt-6">
                        <h3 className="text-lg font-semibold mb-4">Stock Across Stores</h3>
                        <ItemStoreStockCard stocks={itemStocks} isLoading={itemStocksLoading} />
                      </div>
                    )}

                    {/* Item facts. Re-order level, buffer stock and quantities are per store (cards above). */}
                    <div className='grid grid-cols-2 md:grid-cols-3 gap-8 mt-6'>
                      {[
                        ["Category", consumable?.data?.category?.name],
                        ["Unit", (consumable?.data as any)?.uom],
                        [
                          "Total in all stores",
                          itemStocks.length
                            ? itemStocks.reduce((sum: number, st: any) => sum + Number(st?.quantity || 0), 0).toLocaleString()
                            : "0",
                        ],
                        [
                          "Unit cost",
                          (consumable?.data as any)?.item_cost
                            ? `NGN ${Number((consumable?.data as any).item_cost).toLocaleString("en-NG", { minimumFractionDigits: 2 })}`
                            : null,
                        ],
                        ["Expiry date", (consumable?.data as any)?.expiry_date],
                        [
                          "Last supplier",
                          typeof (consumable?.data as any)?.most_recent_vendor === "object"
                            ? (consumable?.data as any)?.most_recent_vendor?.name
                            : (consumable?.data as any)?.most_recent_vendor,
                        ],
                      ]
                        .filter(([, v]) => v !== null && v !== undefined && v !== "")
                        .map(([label, value]) => (
                          <div key={String(label)} className='space-y-2'>
                            <h4 className='text-base font-semibold'>{label}</h4>
                            <p className='text-gray-dark text-body-base'>{String(value)}</p>
                          </div>
                        ))}
                    </div>
                    <p className='text-xs text-gray-500'>
                      Re-order level and buffer stock are set for each store and shown on the store cards above.
                    </p>
                  </TabsContent>

                  {/* Stock Card Tab */}
                  <TabsContent value="stock" className="mt-0">
                    <ConsumableStockCard
                      stockCard={stockCardData}
                      loading={stockCardLoading}
                      error={stockCardError}
                      itemStocks={itemStocks}
                      itemName={consumable?.data?.name || "Unknown Item"}
                      storeName={storeName}
                    />
                  </TabsContent>

                  {/* Requisitions Tab */}
                  <TabsContent value="requisitions" className="mt-0">
                    <ConsumableRequisitions consumableId={consumableId as string || ""} />
                  </TabsContent>
                </Tabs>
              </CardContent>
            </>
          )
        )}
      </Card>
    </div>
  );
}
